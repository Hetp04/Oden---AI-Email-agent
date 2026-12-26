import { OAuth2Client } from 'google-auth-library'
import { z } from 'zod'
import type { GmailStatus } from '../../../shared/gmail'
import type { WorkspaceChange } from '../../../shared/workspace'
import type { MailRepository } from '../../db/mail'
import { ProviderError, type MailProvider } from '../provider'
import { authorize, clientConfigSchema, type ClientConfig } from './auth'
import { GmailAdapter } from './adapter'
import { syncAccount } from '../../sync/sync-account'

const credentialsSchema = z.object({
  access_token: z.string().nullable().default(null),
  refresh_token: z.string().nullable().default(null),
  expiry_date: z.number().nullable().default(null),
  scope: z.string().default(''),
  token_type: z.string().nullable().default(null),
})
export class GmailService {
  private client: OAuth2Client | null = null
  private timer: ReturnType<typeof setTimeout> | null = null
  private flow: AbortController | null = null
  private generation = 0
  private active = false
  private running: Promise<WorkspaceChange> | null = null
  private pageToken: string | undefined
  private query = ''
  private listed: string[] = []
  private failures = 0
  private statusValue: GmailStatus
  constructor(
    private readonly repository: MailRepository,
    private readonly notify: (change: WorkspaceChange) => void,
    private readonly statusChanged: () => void,
    private readonly providerFactory: (client: OAuth2Client) => MailProvider = (
      client,
    ) => new GmailAdapter(client),
  ) {
    const config = this.config()
    const tokens = repository.secret('oauth-tokens')
    this.statusValue = {
      configured: !!config,
      connected: false,
      email: repository.setting('email'),
      scopes: [],
      lastChecked: repository.setting('last-checked'),
      state: 'disconnected',
      nextRetryAt: null,
      hasMore: false,
    }
    if (config && tokens) {
      const credentials = credentialsSchema.parse(tokens)
      const client = new OAuth2Client(config.client_id, config.client_secret)
      client.setCredentials(credentials)
      this.install(client)
    }
  }
  private config(): ClientConfig | null {
    const value = this.repository.secret('oauth-client')
    return value ? clientConfigSchema.shape.installed.parse(value) : null
  }
  status(): GmailStatus {
    return { ...this.statusValue }
  }
  configure(raw: unknown): void {
    const config = clientConfigSchema.parse(raw).installed
    if (this.client && this.config()?.client_id !== config.client_id)
      throw new ProviderError('configuration')
    this.repository.setSecret('oauth-client', config)
    this.statusValue.configured = true
    this.statusChanged()
  }
  private install(client: OAuth2Client): void {
    this.generation++
    client.transporter.defaults.timeout = 30_000
    this.client = client
    client.on('tokens', (tokens) => {
      if (this.client !== client) return
      this.repository.setSecret('oauth-tokens', {
        ...client.credentials,
        ...tokens,
      })
    })
    this.statusValue.connected = true
    this.statusValue.state = 'ready'
    this.statusValue.scopes = client.credentials.scope?.split(' ') ?? []
  }
  async connect(openBrowser: (url: string) => Promise<void>): Promise<void> {
    if (this.flow) throw new ProviderError('configuration')
    const config = this.config()
    if (!config) throw new ProviderError('configuration')
    const flow = new AbortController()
    this.flow = flow
    const generation = this.generation
    this.statusValue.state = 'connecting'
    this.statusChanged()
    try {
      const { client, tokens } = await authorize(
        config,
        openBrowser,
        flow.signal,
      )
      const profile = await this.providerFactory(client).profile()
      if (generation !== this.generation || flow.signal.aborted)
        throw new ProviderError('cancelled')
      const identity = this.repository.setting('email')
      if (identity && profile.email !== identity)
        throw new ProviderError('account')
      this.repository.setSecret('oauth-tokens', tokens)
      this.repository.setSetting('email', profile.email)
      if (!this.repository.setting('history-cursor'))
        this.repository.setSetting('history-cursor', profile.historyId)
      this.statusValue.email = profile.email
      this.install(client)
      this.resume()
    } finally {
      this.flow = null
      if (this.statusValue.state === 'connecting')
        this.statusValue.state = this.client ? 'ready' : 'disconnected'
      this.statusChanged()
    }
  }
  cancel(): void {
    this.flow?.abort()
  }
  dispose(): void {
    this.pause()
    this.client?.removeAllListeners('tokens')
    this.client = null
  }
  pause(): void {
    this.active = false
    this.generation++
    if (this.timer) clearTimeout(this.timer)
    this.timer = null
    this.cancel()
  }
  resume(): void {
    this.active = true
    this.schedule(0)
  }
  private schedule(delay: number): void {
    if (this.timer) clearTimeout(this.timer)
    if (!this.active || !this.client || this.statusValue.state === 'reconnect')
      return
    this.timer = setTimeout(() => {
      void this.check().catch(() => undefined)
    }, delay)
  }
  async disconnect(): Promise<void> {
    this.pause()
    const client = this.client
    this.client = null
    this.repository.removeSetting('oauth-tokens')
    this.statusValue = {
      ...this.statusValue,
      connected: false,
      scopes: [],
      state: 'disconnected',
      nextRetryAt: null,
    }
    this.statusChanged()
    if (client) {
      try {
        await client.revokeCredentials()
      } catch {
        throw new ProviderError('network')
      }
    }
  }
  private provider(): MailProvider {
    if (!this.client) throw new ProviderError('auth')
    return this.providerFactory(this.client)
  }
  async list(query: string, more: boolean): Promise<WorkspaceChange> {
    const generation = this.generation
    if (!more || query !== this.query) {
      this.pageToken = undefined
      this.query = query
    }
    if (more && !this.pageToken) return {}
    const page = await this.provider().list(query, this.pageToken)
    if (generation !== this.generation) throw new ProviderError('cancelled')
    const threads = page.threads.map((thread) =>
      this.repository.saveThread(thread),
    )
    this.pageToken = page.nextPageToken
    this.statusValue.hasMore = !!page.nextPageToken
    this.statusChanged()
    this.listed = more
      ? [...new Set([...this.listed, ...threads.map((thread) => thread.id)])]
      : threads.map((thread) => thread.id)
    return { threads, listedThreadIds: this.listed }
  }
  async track(id: string): Promise<WorkspaceChange> {
    const existing = this.repository.thread(id)
    if (!existing) throw new ProviderError('configuration')
    if (existing.tracked) return { threads: [this.repository.untrack(id)] }
    if (this.repository.trackedIds().length >= 100)
      throw new ProviderError('configuration')
    const generation = this.generation
    const thread = await this.provider().thread(id)
    if (generation !== this.generation || this.repository.thread(id)?.tracked)
      throw new ProviderError('cancelled')
    const saved = this.repository.saveThread(thread)
    this.schedule(0)
    return { threads: [saved] }
  }
  check(): Promise<WorkspaceChange> {
    if (this.running) return this.running
    const provider = this.provider(),
      generation = this.generation
    this.statusValue.state = 'syncing'
    this.statusChanged()
    this.running = syncAccount(
      provider,
      this.repository,
      () => generation === this.generation && this.active,
    )
      .then((threads) => {
        this.failures = 0
        this.statusValue.state = 'ready'
        this.statusValue.lastChecked = this.repository.setting('last-checked')
        this.statusValue.nextRetryAt = null
        const change = { threads }
        this.notify(change)
        return change
      })
      .catch((error: unknown) => {
        if (generation !== this.generation) throw new ProviderError('cancelled')
        const kind = error instanceof ProviderError ? error.kind : 'network'
        this.statusValue.state =
          kind === 'auth'
            ? 'reconnect'
            : kind === 'rate'
              ? 'rate-limited'
              : 'offline'
        this.failures++
        throw error
      })
      .finally(() => {
        this.running = null
        if (generation !== this.generation) {
          if (this.active) this.schedule(0)
          return
        }
        const delay = this.failures
          ? Math.min(30 * 60_000, 2 ** Math.min(this.failures, 8) * 5000) +
            Math.floor(Math.random() * 1000)
          : 120_000
        if (this.failures && this.statusValue.state !== 'reconnect')
          this.statusValue.nextRetryAt = new Date(
            Date.now() + delay,
          ).toISOString()
        this.statusChanged()
        this.schedule(delay)
      })
    return this.running
  }
}
