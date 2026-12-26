import type { Item } from '../../../shared/items'

export interface DemoThread {
  id: string
  subject: string
  person: string
  email: string
  tracked: boolean
  messages: { id: string; sender: string; body: string; sentAt: string }[]
}

export interface Suggestion {
  id: string
  item: Item
  status: 'pending' | 'approved' | 'rejected'
}

export function createDemo(now: Date): {
  items: Item[]
  threads: DemoThread[]
  suggestions: Suggestion[]
} {
  const at = (days: number, hour = 17) => {
    const date = new Date(now)
    date.setDate(date.getDate() + days)
    date.setHours(hour, 0, 0, 0)
    return date.toISOString()
  }
  const threads: DemoThread[] = [
    {
      id: 'recruiter',
      subject: 'Next steps · Product engineer',
      person: 'Sarah Kim',
      email: 'sarah@example.com',
      tracked: true,
      messages: [
        {
          id: 'r1',
          sender: 'You',
          body: 'Thanks, Sarah. Could you send the job description and confirm the interview time?',
          sentAt: at(-2, 10),
        },
        {
          id: 'r2',
          sender: 'Sarah Kim',
          body: 'The interview is Monday at 11 AM. I’ll send the job description tomorrow.',
          sentAt: at(-1, 14),
        },
      ],
    },
    {
      id: 'design',
      subject: 'Review the onboarding flow',
      person: 'Alex Rivera',
      email: 'alex@example.com',
      tracked: true,
      messages: [
        {
          id: 'd1',
          sender: 'Alex Rivera',
          body: 'Could you review the onboarding flow and send your feedback by this afternoon? Please focus on the first-run experience.',
          sentAt: at(-1, 9),
        },
      ],
    },
    {
      id: 'invoice',
      subject: 'December invoice confirmation',
      person: 'Morgan Lee',
      email: 'morgan@example.com',
      tracked: true,
      messages: [
        {
          id: 'i1',
          sender: 'You',
          body: 'I sent the December invoice. Can you confirm when payment will be processed?',
          sentAt: at(-5, 11),
        },
      ],
    },
    {
      id: 'proposal',
      subject: 'Website proposal · next steps',
      person: 'Jamie Chen',
      email: 'jamie@example.com',
      tracked: true,
      messages: [
        {
          id: 'p1',
          sender: 'Jamie Chen',
          body: 'Please send the revised proposal next week, including the accessibility work we discussed.',
          sentAt: at(-1, 15),
        },
      ],
    },
    {
      id: 'notes',
      subject: 'Notes from our project kickoff',
      person: 'Priya Shah',
      email: 'priya@example.com',
      tracked: false,
      messages: [
        {
          id: 'n1',
          sender: 'Priya Shah',
          body: 'Thanks for joining. Here are the notes from our kickoff. No action needed right now.',
          sentAt: at(-1, 16),
        },
      ],
    },
  ]
  const base = { state: 'open', snoozedUntil: null, version: 1 } as const
  const items: Item[] = [
    {
      ...base,
      id: 'review',
      title: 'Review the onboarding flow',
      person: 'Alex Rivera',
      owner: 'me',
      dueAt: at(0),
      followUpAt: null,
      threadId: 'design',
      evidence: threads[1]?.messages[0]?.body ?? null,
    },
    {
      ...base,
      id: 'job',
      title: 'Receive the job description',
      person: 'Sarah Kim',
      owner: 'them',
      dueAt: at(1),
      followUpAt: at(2, 9),
      threadId: 'recruiter',
      evidence: 'I’ll send the job description tomorrow.',
    },
    {
      ...base,
      id: 'payment',
      title: 'Confirm the payment date',
      person: 'Morgan Lee',
      owner: 'them',
      dueAt: null,
      followUpAt: at(-1, 9),
      threadId: 'invoice',
      evidence: 'Can you confirm when payment will be processed?',
    },
    {
      ...base,
      id: 'proposal',
      title: 'Send the revised proposal',
      person: 'Jamie Chen',
      owner: 'me',
      dueAt: at(3),
      followUpAt: null,
      threadId: 'proposal',
      evidence:
        'Please send the revised proposal next week, including the accessibility work we discussed.',
    },
    {
      ...base,
      id: 'interview',
      title: 'Confirm the interview time',
      person: 'Sarah Kim',
      owner: 'them',
      state: 'done',
      dueAt: null,
      followUpAt: null,
      threadId: 'recruiter',
      evidence: 'The interview is Monday at 11 AM.',
    },
  ]
  const suggestions: Suggestion[] = [
    {
      id: 'suggest-accessibility',
      status: 'pending',
      item: {
        ...base,
        id: 'accessibility',
        title: 'Include accessibility work in the proposal',
        person: 'Jamie Chen',
        owner: 'me',
        dueAt: null,
        followUpAt: null,
        threadId: 'proposal',
        evidence: 'including the accessibility work we discussed.',
      },
    },
  ]
  return { items, threads, suggestions }
}
