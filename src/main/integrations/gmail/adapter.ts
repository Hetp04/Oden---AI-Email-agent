import { z } from 'zod'
import { gmail, type gmail_v1 } from 'googleapis/build/src/apis/gmail/index.js'
import type { OAuth2Client } from 'google-auth-library'
import { simpleParser } from 'mailparser'
import type { Thread } from '../../../shared/workspace'
import { ProviderError, type MailProvider } from '../provider'

export function classifyGmailError(error: unknown): ProviderError {
  if (error instanceof ProviderError) return error
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? error.code
      : null
  const details = z
    .object({
      response: z.object({
        data: z.object({
          error: z.object({
            errors: z.array(z.object({ reason: z.string() })).optional(),
          }),
        }),
      }),
    })
    .safeParse(error)
  const reasons = details.success
    ? (details.data.response.data.error.errors?.map((entry) => entry.reason) ??
      [])
    : []
  if (
    code === 429 ||
    reasons.some((reason) =>
      ['rateLimitExceeded', 'userRateLimitExceeded', 'quotaExceeded'].includes(
        reason,
      ),
    )
  )
    return new ProviderError('rate')
  if (
    code === 401 ||
    code === 403 ||
    (error instanceof Error && error.message.includes('invalid_grant'))
  )
    return new ProviderError('auth')
  if (code === 404) return new ProviderError('not-found')
  return new ProviderError('network')
}
function header(
  payload: gmail_v1.Schema$MessagePart | undefined,
  name: string,
): string {
  return (
    payload?.headers?.find(
      (entry) => entry.name?.toLowerCase() === name.toLowerCase(),
    )?.value ?? ''
  )
}
function textParts(
  part: gmail_v1.Schema$MessagePart | undefined,
): gmail_v1.Schema$MessagePart[] {
  if (!part || part.filename) return []
  if (part.mimeType === 'text/plain' || part.mimeType === 'text/html')
    return [part]
  return (part.parts ?? []).flatMap(textParts)
}
export async function normalizeThread(
  thread: gmail_v1.Schema$Thread,
  full: boolean,
): Promise<Thread> {
  if (!thread.id) throw new ProviderError('network')
  const messages = (thread.messages ?? [])
    .slice(-200)
    .sort(
      (a, b) =>
        Number(a.internalDate) - Number(b.internalDate) ||
        (a.id ?? '').localeCompare(b.id ?? ''),
    )
  const latest = messages.at(-1)
  const latestHeaders = await simpleParser(
    [
      `From: ${header(latest?.payload, 'From')}`,
      `Subject: ${header(latest?.payload, 'Subject')}`,
      '',
      '',
    ].join('\r\n'),
  )
  const result: Thread = {
    id: thread.id,
    subject: latestHeaders.subject?.slice(0, 1000) || '(No subject)',
    person: (
      latestHeaders.from?.value[0]?.name ||
      latestHeaders.from?.text ||
      'Unknown sender'
    ).slice(0, 1000),
    email: latestHeaders.from?.value[0]?.address ?? '',
    tracked: full,
    messages: [],
  }
  for (const message of full ? messages : []) {
    if (!message.id) continue
    const parts = textParts(message.payload)
    const plain = parts.filter((part) => part.mimeType === 'text/plain')
    const chosen = plain.length ? plain : parts
    const body: string[] = []
    let remaining = 200_000
    for (const part of chosen) {
      if (!part.body?.data || remaining <= 0) continue
      // Gmail has decoded transfer encoding, but the part's original charset still applies.
      const bytes = Buffer.from(part.body.data, 'base64url').subarray(
        0,
        remaining,
      )
      const parsed = await simpleParser(
        [
          `Content-Type: ${header(part, 'Content-Type') || `${part.mimeType}; charset=utf-8`}`,
          'Content-Transfer-Encoding: base64',
          '',
          bytes.toString('base64'),
        ].join('\r\n'),
        {
          skipHtmlToText: false,
          skipTextToHtml: true,
          skipImageLinks: true,
        },
      )
      body.push(parsed.text ?? '')
      remaining -= bytes.length
    }
    const sender = await simpleParser(
      `From: ${header(message.payload, 'From')}\r\n\r\n`,
    )
    result.messages.push({
      id: message.id,
      sender: (sender.from?.text ?? 'Unknown sender').slice(0, 1000),
      body: body.join('\n').slice(0, 200_000),
      sentAt: new Date(Number(message.internalDate)).toISOString(),
    })
  }
  return result
}
export class GmailAdapter implements MailProvider {
  private readonly api: gmail_v1.Gmail
  constructor(client: OAuth2Client) {
    this.api = gmail({ version: 'v1', auth: client })
  }
  async profile(): Promise<{ email: string; historyId: string }> {
    try {
      const { data } = await this.api.users.getProfile(
        { userId: 'me' },
        { timeout: 30_000, retry: false },
      )
      if (!data.emailAddress || !data.historyId)
        throw new ProviderError('network')
      return {
        email: data.emailAddress.toLowerCase(),
        historyId: data.historyId,
      }
    } catch (error) {
      throw classifyGmailError(error)
    }
  }
  async list(
    query: string,
    pageToken?: string,
  ): Promise<{ threads: Thread[]; nextPageToken?: string }> {
    try {
      const { data } = await this.api.users.threads.list(
        {
          userId: 'me',
          maxResults: 25,
          q: query,
          ...(pageToken ? { pageToken } : {}),
        },
        { timeout: 30_000, retry: false },
      )
      const threads: Thread[] = []
      // Sequential metadata reads keep provider concurrency bounded and never fetch unselected bodies.
      for (const thread of data.threads ?? []) {
        if (!thread.id) continue
        try {
          const response = await this.api.users.threads.get(
            {
              userId: 'me',
              id: thread.id,
              format: 'metadata',
              metadataHeaders: ['Subject', 'From', 'Date'],
            },
            { timeout: 30_000, retry: false },
          )
          threads.push(await normalizeThread(response.data, false))
        } catch (error) {
          if (classifyGmailError(error).kind !== 'not-found') throw error
        }
      }
      return {
        threads,
        ...(data.nextPageToken ? { nextPageToken: data.nextPageToken } : {}),
      }
    } catch (error) {
      throw classifyGmailError(error)
    }
  }
  async thread(id: string): Promise<Thread> {
    try {
      const { data } = await this.api.users.threads.get(
        { userId: 'me', id, format: 'full' },
        { timeout: 30_000, retry: false },
      )
      return await normalizeThread(data, true)
    } catch (error) {
      throw classifyGmailError(error)
    }
  }
  async changes(
    cursor: string,
    pageToken?: string,
  ): Promise<{
    threadIds: string[]
    historyId: string
    nextPageToken?: string
  }> {
    try {
      const { data } = await this.api.users.history.list(
        {
          userId: 'me',
          startHistoryId: cursor,
          maxResults: 500,
          ...(pageToken ? { pageToken } : {}),
        },
        { timeout: 30_000, retry: false },
      )
      if (!data.historyId) throw new ProviderError('network')
      const threadIds = new Set<string>()
      for (const entry of data.history ?? [])
        for (const message of [
          ...(entry.messages ?? []),
          ...(entry.messagesAdded ?? []).map((change) => change.message),
          ...(entry.messagesDeleted ?? []).map((change) => change.message),
        ])
          if (message?.threadId) threadIds.add(message.threadId)
      return {
        threadIds: [...threadIds],
        historyId: data.historyId,
        ...(data.nextPageToken ? { nextPageToken: data.nextPageToken } : {}),
      }
    } catch (error) {
      throw classifyGmailError(error)
    }
  }
}
