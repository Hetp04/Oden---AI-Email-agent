import { expect, it } from 'vitest'
import { authorize } from '../../src/main/integrations/gmail/auth'
import {
  normalizeThread,
  classifyGmailError,
} from '../../src/main/integrations/gmail/adapter'

it('distinguishes a 403 quota response from revoked credentials', () => {
  expect(
    classifyGmailError({
      code: 403,
      response: {
        data: { error: { errors: [{ reason: 'userRateLimitExceeded' }] } },
      },
    }).kind,
  ).toBe('rate')
  expect(classifyGmailError({ code: 401 }).kind).toBe('auth')
  expect(classifyGmailError({ code: 404 }).kind).toBe('not-found')
})

it('uses loopback, PKCE and state; rejects a mismatched state and handles denied consent', async () => {
  await expect(
    authorize(
      {
        client_id: 'test.apps.googleusercontent.com',
        client_secret: 'synthetic',
      },
      async (url) => {
        const auth = new URL(url),
          redirect = auth.searchParams.get('redirect_uri')
        expect(auth.hostname).toBe('accounts.google.com')
        expect(auth.searchParams.get('code_challenge_method')).toBe('S256')
        expect(auth.searchParams.get('code_challenge')?.length).toBeGreaterThan(
          40,
        )
        expect(auth.searchParams.get('scope')).toBe(
          'https://www.googleapis.com/auth/gmail.readonly',
        )
        if (!redirect) throw new Error('Missing redirect')
        expect(new URL(redirect).hostname).toBe('127.0.0.1')
        expect((await fetch(`${redirect}?state=wrong&code=bad`)).status).toBe(
          400,
        )
        await fetch(
          `${redirect}?state=${auth.searchParams.get('state')}&error=access_denied`,
        )
      },
      new AbortController().signal,
    ),
  ).rejects.toThrow('cancelled')
})
it('normalizes HTML to inert text and never includes bodies in metadata results', async () => {
  const source = {
    id: 't1',
    messages: [
      {
        id: 'm1',
        internalDate: '1798279200000',
        payload: {
          mimeType: 'text/html',
          headers: [
            { name: 'From', value: 'Alex <alex@example.com>' },
            { name: 'Subject', value: 'Update' },
          ],
          body: {
            data: Buffer.from(
              '<p>Hello <b>Loop</b>.</p><script>alert(1)</script><img src="https://tracker.example/pixel">',
            ).toString('base64url'),
          },
        },
      },
    ],
  }
  expect((await normalizeThread(source, false)).messages).toEqual([])
  const full = await normalizeThread(source, true)
  expect(full.messages[0]?.body).toContain('Hello Loop.')
  expect(full.messages[0]?.body).not.toContain('<script>')
  expect(full.messages[0]?.body).not.toContain('<img')
  expect(full.email).toBe('alex@example.com')
})

it('decodes encoded metadata and preserves non-UTF8 MIME charsets', async () => {
  const source = {
    id: 'encoded',
    messages: [
      {
        id: 'encoded-message',
        internalDate: '1798279200000',
        payload: {
          mimeType: 'text/plain',
          headers: [
            { name: 'From', value: '=?UTF-8?B?Sm9zw6k=?= <jose@example.com>' },
            { name: 'Subject', value: '=?UTF-8?B?Q2Fmw6k=?=' },
            { name: 'Content-Type', value: 'text/plain; charset=iso-8859-1' },
          ],
          body: {
            data: Buffer.from('Caf\xe9', 'latin1').toString('base64url'),
          },
        },
      },
    ],
  }
  const metadata = await normalizeThread(source, false)
  expect(metadata.subject).toBe('Café')
  expect(metadata.person).toBe('José')
  expect(metadata.email).toBe('jose@example.com')
  expect(metadata.messages).toEqual([])
  expect((await normalizeThread(source, true)).messages[0]?.body.trim()).toBe(
    'Café',
  )
})
