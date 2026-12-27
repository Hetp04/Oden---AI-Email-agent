import {
  ArrowUpRight,
  MessageCircle,
  Clock3,
  CalendarDays,
  Inbox,
} from 'lucide-react'
import { localDate, type Application } from '../../../../shared/applications'

export function Overview({
  applications,
  open,
}: {
  applications: Application[]
  open: (id: string) => void
}) {
  const active = applications.filter((a) => !a.archived && a.stage !== 'Closed')
  const sections = [
    {
      name: 'Needs your reply',
      icon: MessageCircle,
      description: 'Keep the conversation moving.',
      items: active.filter((a) => a.actionState === 'Needs your reply'),
    },
    {
      name: 'Follow-ups due',
      icon: CalendarDays,
      description: 'A good time to check in.',
      items: active.filter((a) => a.followUpAt && a.followUpAt <= localDate()),
    },
    {
      name: 'Waiting on them',
      icon: Clock3,
      description: 'You have done your part.',
      items: active.filter((a) => a.actionState === 'Waiting on them'),
    },
    {
      name: 'Saved opportunities',
      icon: Inbox,
      description: 'Ready when you are.',
      items: active.filter((a) => a.stage === 'Saved'),
    },
  ]
  return (
    <div className="overview-grid">
      {sections.map(({ name, icon: Icon, description, items }) => (
        <section className="overview-section" key={name}>
          <header>
            <Icon size={18} />
            <h2>{name}</h2>
            <span className="count">{items.length}</span>
          </header>
          <p className="muted small">{description}</p>
          {items.map((a) => (
            <button
              className="overview-row"
              key={a.id}
              onClick={() => open(a.id)}
            >
              <span className="company-mark">{a.company[0]}</span>
              <span>
                <strong>{a.company}</strong>
                <small>{a.role}</small>
                <span className="row-next">
                  {a.nextAction || a.followUpAt || a.recruiter}
                </span>
              </span>
              <ArrowUpRight size={16} />
            </button>
          ))}
          {!items.length && (
            <p className="quiet-empty">Nothing here right now.</p>
          )}
        </section>
      ))}
    </div>
  )
}
