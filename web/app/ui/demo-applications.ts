import { newApplication, type Application } from '../lib/applications'

const demoCreatedAt = '2025-01-15T12:00:00.000Z'

const examples = [
  { company: 'Thomson Reuters', role: 'Research Engineer Intern', stage: 'Applied', recruiter: '', location: 'Toronto, ON, Canada', actionState: 'No action', appliedAt: '2024-12-24' },
  { company: 'Stripe', role: 'Software Engineer Intern', stage: 'Applied', recruiter: '', location: 'Toronto, ON, Canada', actionState: 'No action', appliedAt: '2024-12-23' },
  { company: 'TikTok', role: 'Category Management Project Intern', stage: 'Applied', recruiter: '', location: 'Toronto, ON, Canada', actionState: 'No action', appliedAt: '2024-12-23' },
  { company: 'Rio Tinto', role: 'Data Engineer Intern', stage: 'Applied', recruiter: '', location: 'Labrador City, NL, Canada + 2 more', actionState: 'No action', appliedAt: '2024-12-23' },
  { company: 'Shell', role: 'Shell Assessment Internship', stage: 'Applied', recruiter: '', location: 'Toronto, ON, Canada', actionState: 'No action', appliedAt: '2024-12-23' },
] as const

export const demoApplications: Application[] = examples.map((example, index) => {
  const appliedAt = example.appliedAt ?? null
  return { ...newApplication(example.stage), ...example, id: `web-demo-${index}`, source: 'Company website', resume: 'Design resume · v2', appliedAt, createdAt: demoCreatedAt, updatedAt: demoCreatedAt } as Application
})
