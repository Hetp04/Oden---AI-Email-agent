import { z } from 'zod'
import type { Item } from './items'

export const idSchema = z.string().min(1).max(200)
const instant = z.iso.datetime().nullable()
export const itemSchema: z.ZodType<Item> = z.strictObject({
  id: idSchema,
  title: z.string().trim().min(1).max(240),
  person: z.string().max(120),
  owner: z.enum(['me', 'them']),
  state: z.enum(['open', 'done', 'archived']),
  dueAt: instant,
  followUpAt: instant,
  snoozedUntil: instant,
  threadId: idSchema.nullable(),
  evidence: z.string().max(50_000).nullable(),
  version: z.int().positive(),
})
export const threadSchema = z.strictObject({
  id: idSchema,
  subject: z.string().max(1000),
  person: z.string().max(1000),
  email: z.string().max(320),
  tracked: z.boolean(),
  messages: z
    .array(
      z.strictObject({
        id: idSchema,
        sender: z.string().max(1000),
        body: z.string().max(200_000),
        sentAt: z.iso.datetime(),
      }),
    )
    .max(200),
})
export type Thread = z.infer<typeof threadSchema>
export const suggestionSchema = z.strictObject({
  id: idSchema,
  item: itemSchema,
  status: z.enum(['pending', 'approved', 'rejected']),
})
export type Suggestion = z.infer<typeof suggestionSchema>
export const activitySchema = z.strictObject({
  id: idSchema,
  itemId: idSchema,
  text: z.string().max(300),
  at: z.iso.datetime(),
})
export type Activity = z.infer<typeof activitySchema>
export const workspaceSchema = z.strictObject({
  items: z.array(itemSchema).max(1000),
  threads: z.array(threadSchema).max(1000),
  suggestions: z.array(suggestionSchema).max(1000),
  activity: z.array(activitySchema).max(1000),
  drafts: z.record(z.string(), z.string().max(50_000)),
  started: z.boolean(),
  canUndo: z.boolean(),
})
export type Workspace = z.infer<typeof workspaceSchema>
export const changeSchema = workspaceSchema.partial().extend({
  removedItemIds: z.array(idSchema).optional(),
  replace: z.boolean().optional(),
})
export type WorkspaceChange = z.infer<typeof changeSchema>
export const publicErrorSchema = z.enum([
  'INVALID_REQUEST',
  'STALE_EDIT',
  'UNAUTHORIZED',
  'STORAGE_ERROR',
])
export type PublicError = z.infer<typeof publicErrorSchema>
export type Result<T> =
  { ok: true; value: T } | { ok: false; code: PublicError }

export const errorMessages: Record<PublicError, string> = {
  INVALID_REQUEST:
    'Some information is invalid. Check your changes and try again.',
  STALE_EDIT:
    'This card changed since you opened it. Review the latest version before trying again.',
  UNAUTHORIZED: 'This window is not authorized to perform that action.',
  STORAGE_ERROR:
    'Your changes could not be saved. Your previous data is unchanged. Try again.',
}
