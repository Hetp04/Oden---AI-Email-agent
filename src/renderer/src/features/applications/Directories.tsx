import { useMemo, useState } from 'react'
import {
  ArrowUpRight,
  Building2,
  CalendarDays,
  Search,
  Users,
} from 'lucide-react'
import type { Thread } from '../../../../shared/workspace'
import type { Application } from '../../../../shared/applications'

type DirectoryProps = {
  applications: Application[]
  threads: Thread[]
  openApplication: (id: string) => void
}

function SearchField({
  value,
  onChange,
  placeholder,
}: {
  value: string
  onChange: (value: string) => void
  placeholder: string
}) {
  return (
    <label className="directory-search">
      <Search size={15} aria-hidden="true" />
      <input
        aria-label={placeholder}
        placeholder={placeholder}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
    </label>
  )
}

export function Companies({
  applications,
  threads,
  openApplication,
}: DirectoryProps) {
  const [query, setQuery] = useState('')
  const companies = useMemo(() => {
    const grouped = new Map<string, Application[]>()
    for (const application of applications) {
      if (application.archived) continue
      grouped.set(application.company, [
        ...(grouped.get(application.company) ?? []),
        application,
      ])
    }
    return [...grouped.entries()]
      .filter(([company]) =>
        company.toLowerCase().includes(query.toLowerCase()),
      )
      .sort(([a], [b]) => a.localeCompare(b))
  }, [applications, query])
  return (
    <div className="directory-page">
      <div className="directory-toolbar">
        <div>
          <p className="eyebrow">COMPANIES</p>
          <h2>Every opportunity, grouped by company</h2>
          <p className="muted">
            Search the full directory without loading every application into the
            board.
          </p>
        </div>
        <SearchField
          value={query}
          onChange={setQuery}
          placeholder="Search companies…"
        />
      </div>
      <div className="directory-list">
        {companies.map(([company, entries]) => {
          const linked = entries.reduce(
            (count, application) =>
              count +
              application.threadIds.filter((id) =>
                threads.some((thread) => thread.id === id),
              ).length,
            0,
          )
          return (
            <section className="directory-row" key={company}>
              <span className="company-mark large" aria-hidden="true">
                {company.slice(0, 1)}
              </span>
              <div className="directory-main">
                <strong>{company}</strong>
                <span>
                  {entries.length} application{entries.length === 1 ? '' : 's'}{' '}
                  · {linked} conversation{linked === 1 ? '' : 's'}
                </span>
              </div>
              <div className="directory-meta">
                {entries.map((application) => (
                  <button
                    className="directory-chip"
                    key={application.id}
                    onClick={() => openApplication(application.id)}
                  >
                    {application.role}
                    <span>{application.stage}</span>
                    <ArrowUpRight size={13} />
                  </button>
                ))}
              </div>
            </section>
          )
        })}
        {!companies.length && (
          <div className="empty">
            <Building2 size={25} />
            <h3>No companies found</h3>
            <p>Try a different company name.</p>
          </div>
        )}
      </div>
    </div>
  )
}

export function Contacts({ applications, openApplication }: DirectoryProps) {
  const [query, setQuery] = useState('')
  const contacts = useMemo(
    () =>
      applications
        .filter((application) => application.recruiter)
        .map((application) => ({ application, name: application.recruiter }))
        .filter(({ name, application }) =>
          `${name} ${application.company} ${application.role}`
            .toLowerCase()
            .includes(query.toLowerCase()),
        )
        .sort((a, b) => a.name.localeCompare(b.name)),
    [applications, query],
  )
  return (
    <div className="directory-page">
      <div className="directory-toolbar">
        <div>
          <p className="eyebrow">CONTACTS</p>
          <h2>Recruiters and hiring teams</h2>
          <p className="muted">
            People appear here when a linked message or application identifies
            them.
          </p>
        </div>
        <SearchField
          value={query}
          onChange={setQuery}
          placeholder="Search contacts…"
        />
      </div>
      <div className="directory-list">
        {contacts.map(({ application, name }) => (
          <button
            className="directory-row directory-row-button"
            key={`${application.id}-${name}`}
            onClick={() => openApplication(application.id)}
          >
            <span className="person-mark" aria-hidden="true">
              {name.slice(0, 1)}
            </span>
            <div className="directory-main">
              <strong>{name}</strong>
              <span>
                {application.company} · {application.role}
              </span>
            </div>
            <span className="directory-status">{application.actionState}</span>
            <ArrowUpRight size={15} />
          </button>
        ))}
        {!contacts.length && (
          <div className="empty">
            <Users size={25} />
            <h3>No contacts found</h3>
            <p>
              Link a recruiter conversation or add a recruiter to an
              application.
            </p>
          </div>
        )}
      </div>
    </div>
  )
}

export function Calendar({ applications, openApplication }: DirectoryProps) {
  const events = applications
    .filter((application) => application.interviewAt || application.followUpAt)
    .sort((a, b) =>
      (a.interviewAt ?? a.followUpAt ?? '').localeCompare(
        b.interviewAt ?? b.followUpAt ?? '',
      ),
    )
  return (
    <div className="directory-page">
      <div className="directory-toolbar">
        <div>
          <p className="eyebrow">CALENDAR</p>
          <h2>Interviews and follow-ups</h2>
          <p className="muted">
            Local dates from your applications. Provider calendar sync comes
            later.
          </p>
        </div>
        <CalendarDays size={28} className="directory-title-icon" />
      </div>
      <div className="directory-list">
        {events.map((application) => {
          const date = application.interviewAt ?? application.followUpAt
          return (
            <button
              className="directory-row directory-row-button"
              key={application.id}
              onClick={() => openApplication(application.id)}
            >
              <span className="calendar-date">
                {new Date(
                  `${date}${application.interviewAt ? '' : 'T12:00:00'}`,
                ).toLocaleDateString(undefined, {
                  month: 'short',
                  day: 'numeric',
                })}
              </span>
              <div className="directory-main">
                <strong>
                  {application.interviewAt ? 'Interview' : 'Follow-up'} ·{' '}
                  {application.company}
                </strong>
                <span>
                  {application.role} ·{' '}
                  {application.recruiter || 'No contact added'}
                </span>
              </div>
              <ArrowUpRight size={15} />
            </button>
          )
        })}
        {!events.length && (
          <div className="empty">
            <CalendarDays size={25} />
            <h3>No dates yet</h3>
            <p>Add a follow-up date or interview date to an application.</p>
          </div>
        )}
      </div>
    </div>
  )
}
