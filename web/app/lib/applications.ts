import { z } from 'zod'

export const stages = [
  'Saved',
  'Applied',
  'Interviewing',
  'Offer',
  'Closed',
] as const
export const actionStates = [
  'No action',
  'Needs your reply',
  'Waiting on them',
] as const
const text = (max: number) => z.string().trim().max(max)
export const applicationSchema = z.strictObject({
  id: z.string().min(1).max(200),
  version: z.int().positive(),
  company: text(160).min(1),
  role: text(240).min(1),
  stage: z.enum(stages),
  recruiter: text(160),
  email: z.union([z.email(), z.literal('')]),
  location: text(200),
  salary: text(200),
  url: z.union([z.url().refine((v) => /^https?:\/\//.test(v)), z.literal('')]),
  source: text(120),
  resume: text(200),
  notes: text(20000),
  appliedAt: z.iso.date().nullable(),
  followUpAt: z.iso.date().nullable(),
  interviewAt: z.iso.datetime().nullable(),
  nextAction: text(300),
  actionState: z.enum(actionStates),
  closedReason: z
    .enum(['Rejected', 'Withdrawn', 'Accepted', 'Other'])
    .nullable(),
  archived: z.boolean(),
  threadIds: z.array(z.string().min(1).max(200)).max(100),
  reviewedAt: z.iso.datetime().nullable(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
})
export type Application = z.infer<typeof applicationSchema>
export type Stage = Application['stage']
export const historySchema = z.object({
  id: z.string(),
  applicationId: z.string(),
  text: z.string(),
  at: z.iso.datetime(),
})
export const chatSchema = z.object({
  id: z.string(),
  role: z.enum(['user', 'assistant']),
  text: z.string(),
  at: z.iso.datetime(),
  applicationIds: z.array(z.string()),
})
export const jobsSnapshotSchema = z.object({
  applications: z.array(applicationSchema),
  history: z.array(historySchema),
  chat: z.array(chatSchema),
  drafts: z.record(z.string(), z.string()),
  initialized: z.boolean(),
  canUndo: z.boolean(),
  ai: z.object({
    enabled: z.boolean(),
    configured: z.boolean(),
    model: z.string(),
  }),
})
export type JobsSnapshot = z.infer<typeof jobsSnapshotSchema>
export const aiConfigSchema = z.object({
  enabled: z.boolean(),
  model: z.string().min(1).max(120),
  key: z.string().max(500).optional(),
})
export const askSchema = z.object({
  prompt: text(4000).min(1),
  applicationId: z.string().nullable(),
})
export function newApplication(stage: Stage = 'Saved'): Application {
  const now = new Date().toISOString()
  return {
    id: crypto.randomUUID(),
    version: 1,
    company: '',
    role: '',
    stage,
    recruiter: '',
    email: '',
    location: '',
    salary: '',
    url: '',
    source: '',
    resume: '',
    notes: '',
    appliedAt: null,
    followUpAt: null,
    interviewAt: null,
    nextAction: '',
    actionState: 'No action',
    closedReason: stage === 'Closed' ? 'Other' : null,
    archived: false,
    threadIds: [],
    reviewedAt: null,
    createdAt: now,
    updatedAt: now,
  }
}
export function localDate(now = new Date()): string {
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
}
export function moveApplication(app: Application, stage: Stage): Application {
  return {
    ...app,
    stage,
    appliedAt:
      stage === 'Applied' ? (app.appliedAt ?? localDate()) : app.appliedAt,
    closedReason: stage === 'Closed' ? (app.closedReason ?? 'Other') : null,
  }
}
export function attention(app: Application, today = localDate()): string {
  if (app.stage === 'Closed' || app.archived) return ''
  if (app.actionState === 'Needs your reply') return app.actionState
  if (app.followUpAt && app.followUpAt <= today)
    return app.followUpAt === today ? 'Follow up today' : 'Follow-up overdue'
  if (app.followUpAt)
    return `Follow up ${new Date(app.followUpAt + 'T12:00:00').toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}`
  return app.actionState === 'No action' ? '' : app.actionState
}
