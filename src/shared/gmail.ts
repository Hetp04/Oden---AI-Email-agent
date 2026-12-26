import { z } from 'zod'
export const gmailStatusSchema = z.strictObject({
  configured: z.boolean(),
  connected: z.boolean(),
  email: z.string().nullable(),
  scopes: z.array(z.string()),
  lastChecked: z.string().nullable(),
  state: z.enum([
    'disconnected',
    'connecting',
    'ready',
    'syncing',
    'offline',
    'reconnect',
    'rate-limited',
  ]),
  nextRetryAt: z.string().nullable(),
  hasMore: z.boolean(),
})
export type GmailStatus = z.infer<typeof gmailStatusSchema>
