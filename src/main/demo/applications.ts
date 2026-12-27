import { newApplication, type Application } from '../../shared/applications'
import type { Thread } from '../../shared/workspace'

export function jobDemo(): { applications: Application[]; threads: Thread[] } {
  const rows = [
    [
      'Northstar',
      'Product Designer',
      'Interviewing',
      'Jamie Park',
      'San Francisco · Hybrid',
      'Needs your reply',
    ],
    [
      'Forma',
      'Senior Product Designer',
      'Applied',
      'Alex Rivera',
      'Remote',
      'Waiting on them',
    ],
    [
      'Meridian',
      'Design Engineer',
      'Saved',
      '',
      'Toronto · Hybrid',
      'No action',
    ],
    [
      'Acme Studio',
      'UX Designer',
      'Applied',
      'Morgan Lee',
      'New York · Remote',
      'Waiting on them',
    ],
    [
      'Lumen',
      'Product Designer',
      'Offer',
      'Taylor Chen',
      'Remote',
      'Needs your reply',
    ],
    ['Arcadia', 'Brand Designer', 'Saved', '', 'Vancouver', 'No action'],
    [
      'Fieldwork',
      'Senior Designer',
      'Interviewing',
      'Jordan Ellis',
      'Remote',
      'Waiting on them',
    ],
    ['Orbit', 'UX Researcher', 'Closed', 'Sam Wilson', 'Toronto', 'No action'],
  ] as const
  const threads: Thread[] = []
  const applications = rows.map(
    ([company, role, stage, recruiter, location, actionState], i) => {
      const app = {
        ...newApplication(stage),
        id: `job-demo-${i}`,
        company,
        role,
        recruiter,
        location,
        actionState,
        source: 'Company website',
        salary: i === 4 ? '$110,000–$130,000 CAD' : '',
        notes: '',
        appliedAt:
          stage === 'Saved'
            ? null
            : new Date(Date.now() - 86400000 * (i + 3))
                .toISOString()
                .slice(0, 10),
        nextAction:
          i === 0
            ? 'Confirm availability for Thursday'
            : i === 4
              ? 'Review the offer details'
              : '',
        resume: stage === 'Saved' ? '' : 'Design resume · v2',
        closedReason: stage === 'Closed' ? ('Rejected' as const) : null,
      }
      if (i === 3) app.followUpAt = new Date().toISOString().slice(0, 10)
      if (recruiter) {
        const id = `job-thread-${i}`
        app.email = `${recruiter.split(' ')[0]?.toLowerCase()}@${company.toLowerCase().replaceAll(' ', '')}.example`
        app.threadIds = [id]
        threads.push({
          id,
          subject: `${role} at ${company}`,
          person: recruiter,
          email: app.email,
          tracked: true,
          messages: [
            {
              id: `${id}-1`,
              sender: recruiter,
              sentAt: new Date(Date.now() - i * 3600000).toISOString(),
              body:
                i === 0
                  ? `Hi, thanks for speaking with us about the ${role} role. We'd love to arrange a second interview. Are you available Thursday morning?\n\nBest,\nJamie`
                  : i === 4
                    ? `We're pleased to offer you the ${role} position. Please review the offer details and let us know if you have any questions.\n\nTaylor`
                    : stage === 'Closed'
                      ? 'Thank you for your time. We have decided to move forward with another candidate.'
                      : `Thanks for your interest in the ${role} role at ${company}. We will be in touch with next steps.`,
            },
          ],
        })
      }
      return app
    },
  )
  return { applications, threads }
}
