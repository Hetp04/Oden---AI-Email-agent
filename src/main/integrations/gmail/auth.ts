import { createServer } from 'node:http'
import { randomBytes } from 'node:crypto'
import {
  OAuth2Client,
  CodeChallengeMethod,
  type Credentials,
} from 'google-auth-library'
import { z } from 'zod'
import { ProviderError } from '../provider'

export const clientConfigSchema = z.object({
  installed: z.object({
    client_id: z.string().endsWith('.apps.googleusercontent.com'),
    client_secret: z.string().min(1),
  }),
})
export type ClientConfig = z.infer<typeof clientConfigSchema>['installed']
export const readScope = 'https://www.googleapis.com/auth/gmail.readonly'

export async function authorize(
  config: ClientConfig,
  openBrowser: (url: string) => Promise<void>,
  signal: AbortSignal,
): Promise<{ client: OAuth2Client; tokens: Credentials }> {
  const state = randomBytes(32).toString('base64url')
  const server = createServer()
  await new Promise<void>((resolve, reject) => {
    server.once('error', reject)
    server.listen(0, '127.0.0.1', resolve)
  })
  const address = server.address()
  if (!address || typeof address === 'string') {
    server.close()
    throw new ProviderError('configuration')
  }
  const redirect = `http://127.0.0.1:${address.port}/oauth/callback`
  const client = new OAuth2Client(
    config.client_id,
    config.client_secret,
    redirect,
  )
  client.transporter.defaults.timeout = 30_000
  const verifier = await client.generateCodeVerifierAsync()
  if (!verifier.codeChallenge) {
    server.close()
    throw new ProviderError('configuration')
  }
  let cancel: () => void = () => undefined
  const code = new Promise<string>((resolve, reject) => {
    cancel = () => reject(new ProviderError('cancelled'))
    server.on('request', (request, response) => {
      const url = new URL(request.url ?? '/', redirect)
      if (
        request.method !== 'GET' ||
        url.pathname !== '/oauth/callback' ||
        url.searchParams.get('state') !== state
      ) {
        response.writeHead(400).end('Invalid authorization response.')
        return
      }
      response.setHeader('Content-Type', 'text/plain; charset=utf-8')
      response.setHeader('Cache-Control', 'no-store')
      if (url.searchParams.has('error')) {
        response.end('Authorization was not completed. Return to Loop.')
        reject(new ProviderError('cancelled'))
        return
      }
      const authorizationCode = url.searchParams.get('code')
      if (!authorizationCode) {
        response.writeHead(400).end('Missing authorization code.')
        return
      }
      response.end('Authorization received. You can return to Loop.')
      resolve(authorizationCode)
    })
  })
  // A cancellation can occur while opening the system browser; observe rejection immediately.
  void code.catch(() => undefined)
  const timer = setTimeout(cancel, 120_000)
  signal.addEventListener('abort', cancel, { once: true })
  try {
    if (signal.aborted) throw new ProviderError('cancelled')
    await openBrowser(
      client.generateAuthUrl({
        access_type: 'offline',
        prompt: 'consent',
        scope: [readScope],
        state,
        code_challenge: verifier.codeChallenge,
        code_challenge_method: CodeChallengeMethod.S256,
      }),
    )
    const { tokens } = await client.getToken({
      code: await code,
      codeVerifier: verifier.codeVerifier,
      redirect_uri: redirect,
    })
    if (!tokens.access_token) throw new ProviderError('auth')
    const info = await client.getTokenInfo(tokens.access_token)
    if (!info.scopes.includes(readScope)) throw new ProviderError('auth')
    client.setCredentials({ ...tokens, scope: info.scopes.join(' ') })
    return { client, tokens: client.credentials }
  } finally {
    clearTimeout(timer)
    signal.removeEventListener('abort', cancel)
    server.closeAllConnections()
    server.close()
  }
}
