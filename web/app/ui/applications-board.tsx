'use client'

import { useEffect, useMemo, useState } from 'react'
import { ArrowDownUp, ArrowUpRight, BriefcaseBusiness, ChevronDown, Columns3, LayoutList, Plus, Search } from 'lucide-react'
import { DndContext, PointerSensor, useDraggable, useDroppable, useSensor, useSensors, type DragEndEvent } from '@dnd-kit/core'
import { applicationSchema, attention, moveApplication, newApplication, stages, type Application, type Stage } from '../lib/applications'
import { demoApplications } from './demo-applications'

const storageKey = 'loop.jobs.applications.v1'

function JobCard({ application, onMove }: { application: Application; onMove: (app: Application, stage: Stage) => void }) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({ id: application.id })
  const reminder = attention(application) || application.nextAction
  return <article ref={setNodeRef} className={`job-card ${isDragging ? 'dragging' : ''}`} style={transform ? { transform: `translate3d(${transform.x}px, ${transform.y}px, 0)` } : undefined}>
    <div className="card-content" {...attributes} {...listeners}>
      <span className="company-mark" aria-hidden="true">{application.company.slice(0, 1)}</span>
      <div className="card-heading"><p className="company-name">{application.company}</p><h3>{application.role}</h3></div>
      <p className="card-location">{application.location || 'Location not specified'}</p>
      {reminder && <span className={`action-label ${reminder.toLowerCase().includes('reply') || reminder.toLowerCase().includes('overdue') ? 'attention' : ''}`}>{reminder}</span>}
      <div className="card-footer"><span>{application.recruiter || (application.appliedAt ? `Applied ${new Date(`${application.appliedAt}T12:00:00`).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}` : 'Saved opportunity')}</span><span aria-label={application.threadIds.length ? 'Email linked' : undefined}>{application.threadIds.length ? '✉' : ''}</span></div>
    </div>
    <label className="card-move"><span className="sr-only">Move {application.company}</span><select aria-label={`Move ${application.company}`} value={application.stage} onChange={(event) => onMove(application, event.target.value as Stage)}>{stages.map((stage) => <option key={stage}>{stage}</option>)}</select><ArrowUpRight size={14} aria-hidden="true" /></label>
  </article>
}

function Column({ stage, applications, onMove, onAdd }: { stage: Stage; applications: Application[]; onMove: (app: Application, stage: Stage) => void; onAdd: (stage: Stage) => void }) {
  const { setNodeRef, isOver } = useDroppable({ id: stage })
  const [limit, setLimit] = useState(25)
  return <section ref={setNodeRef} className={`job-column ${isOver ? 'drop-target' : ''}`} aria-label={`${stage} applications`}>
    <header className="column-header"><span className={`stage-dot stage-${stage.toLowerCase()}`} /><h2>{stage}</h2><span className="count">{applications.length}</span><button className="icon-button" aria-label={`Add to ${stage}`} onClick={() => onAdd(stage)}><Plus size={16} /></button></header>
    <div className="column-body">{applications.slice(0, limit).map((app) => <JobCard key={app.id} application={app} onMove={onMove} />)}{applications.length > limit && <button className="column-add" onClick={() => setLimit(limit + 25)}>Show more ({applications.length - limit} left)</button>}{applications.length === 0 && <p className="column-empty">No applications yet</p>}<button className="column-add" onClick={() => onAdd(stage)}><Plus size={15} /> Add application</button></div>
  </section>
}

export function ApplicationsBoard() {
  // Keep the first render identical on the server and client. Browser storage
  // is loaded after hydration so a previous local board cannot change the SSR
  // markup before React attaches event handlers.
  const [applications, setApplications] = useState<Application[]>(demoApplications)
  const [storageReady, setStorageReady] = useState(false)
  const [query, setQuery] = useState('')
  const [view, setView] = useState<'board' | 'list'>('board')
  const [filter, setFilter] = useState<'all' | 'attention' | 'archived'>('all')
  const [stageFilter, setStageFilter] = useState('all')
  const [notice, setNotice] = useState('')
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 8 } }))

  useEffect(() => {
    let active = true
    const timer = window.setTimeout(() => {
      try {
        const saved = window.localStorage.getItem(storageKey)
        if (saved) {
          const value: unknown = JSON.parse(saved)
          if (Array.isArray(value)) {
            const parsed = value.map((item) => applicationSchema.safeParse(item))
            if (active && parsed.every((item) => item.success)) setApplications(parsed.map((item) => item.data))
          }
        }
      } catch {
        // Invalid or unavailable storage leaves the deterministic demo board intact.
      } finally {
        if (active) setStorageReady(true)
      }
    }, 0)
    return () => {
      active = false
      window.clearTimeout(timer)
    }
  }, [])

  useEffect(() => {
    if (!storageReady) return
    window.localStorage.setItem(storageKey, JSON.stringify(applications))
  }, [applications, storageReady])

  const filtered = useMemo(() => applications.filter((app) => app.archived === (filter === 'archived') && (stageFilter === 'all' || app.stage === stageFilter) && (filter !== 'attention' || !!attention(app)) && `${app.company} ${app.role} ${app.recruiter} ${app.email} ${app.location} ${app.notes} ${app.nextAction}`.toLowerCase().includes(query.toLowerCase())).sort((a, b) => (a.followUpAt ?? '9999').localeCompare(b.followUpAt ?? '9999') || b.updatedAt.localeCompare(a.updatedAt)), [applications, filter, query, stageFilter])

  function move(app: Application, stage: Stage) {
    setApplications((current) => current.map((item) => item.id === app.id ? { ...moveApplication(item, stage), version: item.version + 1, updatedAt: new Date().toISOString() } : item))
  }

  function add(stage: Stage) {
    const company = window.prompt('Company name')?.trim()
    if (!company) return
    const role = window.prompt('Role title')?.trim()
    if (!role) return
    const app = { ...newApplication(stage), company, role }
    setApplications((current) => [app, ...current])
    setNotice(`${role} at ${company} added to ${stage}.`)
  }

  function drop(event: DragEndEvent) {
    const app = applications.find((item) => item.id === event.active.id)
    const target = stages.find((item) => item === event.over?.id)
    if (app && target && app.stage !== target) move(app, target)
  }

  return <div className="app-shell">
    <aside className="sidebar"><div className="brand"><span className="brand-icon">∞</span><span>Loop Jobs</span></div><nav aria-label="Main navigation"><a href="#applications" aria-current="page"><BriefcaseBusiness size={18} /><span>Applications</span></a></nav><div className="sidebar-bottom"><span className="avatar">L</span><span>Local workspace</span><ChevronDown size={15} /></div></aside>
    <main id="applications" className="workspace"><header className="page-header"><div><p className="eyebrow">YOUR JOB SEARCH</p><h1>Applications</h1><p className="subtitle">Keep every opportunity moving forward.</p></div><button className="primary" onClick={() => add('Saved')}><Plus size={16} /> Add application</button></header>
      {notice && <p className="notice" role="status">{notice}</p>}
      <section className="board-panel" aria-label="Application board"><div className="view-toolbar"><div className="view-tabs" aria-label="Board view"><button className={view === 'board' ? 'selected' : ''} aria-pressed={view === 'board'} onClick={() => setView('board')}><Columns3 size={16} /> Board</button><button className={view === 'list' ? 'selected' : ''} aria-pressed={view === 'list'} onClick={() => setView('list')}><LayoutList size={16} /> List</button></div><div className="filter-controls"><label className="search"><Search size={16} /><span className="sr-only">Search applications</span><input aria-label="Search applications" placeholder="Search applications" value={query} onChange={(event) => setQuery(event.target.value)} /></label><label className="select-wrap"><ArrowDownUp size={14} /><span className="sr-only">Filter applications</span><select aria-label="Filter applications" value={filter} onChange={(event) => setFilter(event.target.value as typeof filter)}><option value="all">All applications</option><option value="attention">With next actions</option><option value="archived">Archived</option></select></label><label className="select-wrap"><span className="sr-only">Filter stage</span><select aria-label="Filter stage" value={stageFilter} onChange={(event) => setStageFilter(event.target.value)}><option value="all">All stages</option>{stages.map((item) => <option key={item}>{item}</option>)}</select></label></div></div>
      {view === 'board' ? <DndContext sensors={sensors} onDragEnd={drop}><div className="jobs-board">{stages.map((item) => <Column key={item} stage={item} applications={filtered.filter((app) => app.stage === item)} onMove={move} onAdd={add} />)}</div></DndContext> : <div className="table-scroll"><table><thead><tr><th>Role</th><th>Company</th><th>Stage</th><th>Recruiter</th><th>Next action</th></tr></thead><tbody>{filtered.map((app) => <tr key={app.id}><td>{app.role}</td><td>{app.company}</td><td><span className={`stage-label stage-label-${app.stage.toLowerCase()}`}>{app.stage}</span></td><td>{app.recruiter || '—'}</td><td>{app.nextAction || attention(app) || '—'}</td></tr>)}</tbody></table>{filtered.length === 0 && <p className="empty-state">No applications match these filters.</p>}</div>}
      </section><footer className="workspace-footer">Changes are saved in this browser on this device.</footer>
    </main>
  </div>
}
