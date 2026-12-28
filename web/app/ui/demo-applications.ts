import { newApplication, type Application } from '../lib/applications'

const demoCreatedAt = '2025-01-15T12:00:00.000Z'

const examples = [
  { company: 'Northstar', role: 'Product Designer', stage: 'Interviewing', recruiter: 'Jamie Park', location: 'San Francisco · Hybrid', actionState: 'Needs your reply', nextAction: 'Confirm availability for Thursday' },
  { company: 'Forma', role: 'Senior Product Designer', stage: 'Applied', recruiter: 'Alex Rivera', location: 'Remote', actionState: 'Waiting on them' },
  { company: 'Meridian', role: 'Design Engineer', stage: 'Saved', recruiter: '', location: 'Toronto · Hybrid', actionState: 'No action' },
  { company: 'Acme Studio', role: 'UX Designer', stage: 'Applied', recruiter: 'Morgan Lee', location: 'New York · Remote', actionState: 'Waiting on them', followUpAt: '2025-01-20' },
  { company: 'Lumen', role: 'Product Designer', stage: 'Offer', recruiter: 'Taylor Chen', location: 'Remote', actionState: 'Needs your reply', nextAction: 'Review the offer details', salary: '$110,000–$130,000 CAD' },
  { company: 'Arcadia', role: 'Brand Designer', stage: 'Saved', recruiter: '', location: 'Vancouver', actionState: 'No action' },
  { company: 'Fieldwork', role: 'Senior Designer', stage: 'Interviewing', recruiter: 'Jordan Ellis', location: 'Remote', actionState: 'Waiting on them' },
  { company: 'Orbit', role: 'UX Researcher', stage: 'Closed', recruiter: 'Sam Wilson', location: 'Toronto', actionState: 'No action', closedReason: 'Rejected' },
] as const

export const demoApplications: Application[] = examples.map((example, index) => {
  const appliedAt = example.stage === 'Saved' ? null : `2025-01-${String(12 - index).padStart(2, '0')}`
  const app = { ...newApplication(example.stage), ...example, id: `web-demo-${index}`, source: 'Company website', resume: example.stage === 'Saved' ? '' : 'Design resume · v2', appliedAt, createdAt: demoCreatedAt, updatedAt: demoCreatedAt }
  if (example.recruiter) app.email = `${example.recruiter.split(' ')[0]?.toLowerCase()}@${example.company.toLowerCase().replaceAll(' ', '')}.example`
  return app as Application
})
