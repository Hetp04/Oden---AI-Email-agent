import { useState } from 'react'
import {
  DndContext,
  PointerSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core'
import {
  LayoutGrid,
  List,
  Plus,
  Search,
  Mail,
  ArrowUpRight,
} from 'lucide-react'
import {
  stages,
  attention,
  type Application,
  type Stage,
} from '../../../../shared/applications'

function JobCard({
  application: a,
  open,
  move,
}: {
  application: Application
  open: (id: string) => void
  move: (app: Application, stage: Stage) => void
}) {
  const { attributes, listeners, setNodeRef, transform, isDragging } =
    useDraggable({ id: a.id })
  const status = attention(a) || a.nextAction
  return (
    <article
      ref={setNodeRef}
      className={`job-card ${isDragging ? 'dragging' : ''}`}
      style={
        transform
          ? { transform: `translate3d(${transform.x}px,${transform.y}px,0)` }
          : undefined
      }
    >
      <button
        className="card-open"
        {...attributes}
        {...listeners}
        onClick={() => open(a.id)}
        aria-label={`Open ${a.role} at ${a.company}`}
      >
        <span className="company-mark" aria-hidden="true">
          {a.company.slice(0, 1)}
        </span>
        <span className="company-name">{a.company}</span>
        <strong>{a.role}</strong>
        <span className="card-location">
          {a.location || 'Location not specified'}
        </span>
        {status && (
          <span
            className={`action-label ${status.includes('reply') || status.includes('overdue') ? 'attention' : ''}`}
          >
            {status}
          </span>
        )}
        <span className="card-footer">
          <span>
            {a.recruiter ||
              (a.appliedAt
                ? `Applied ${new Date(a.appliedAt + 'T12:00:00').toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}`
                : 'Saved opportunity')}
          </span>
          {a.threadIds.length > 0 && <Mail size={13} />}
        </span>
      </button>
      <label className="card-move">
        <span className="sr-only">Move {a.company}</span>
        <select
          aria-label={`Move ${a.company}`}
          value={a.stage}
          onChange={(e) => move(a, e.target.value as Stage)}
        >
          {stages.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
        <ArrowUpRight size={12} />
      </label>
    </article>
  )
}
function Column({
  stage,
  applications,
  open,
  move,
  add,
}: {
  stage: Stage
  applications: Application[]
  open: (id: string) => void
  move: (a: Application, s: Stage) => void
  add: (s: Stage) => void
}) {
  const [limit, setLimit] = useState(25)
  const { setNodeRef, isOver } = useDroppable({ id: stage })
  return (
    <section
      ref={setNodeRef}
      className={`job-column ${isOver ? 'drop-target' : ''}`}
      aria-label={`${stage} applications`}
    >
      <header>
        <span className={`stage-dot stage-${stage.toLowerCase()}`} />
        <h2>{stage}</h2>
        <span className="count">{applications.length}</span>
        <button
          className="icon-button"
          aria-label={`Add to ${stage}`}
          onClick={() => add(stage)}
        >
          <Plus size={15} />
        </button>
      </header>
      <div className="column-body">
        {applications.slice(0, limit).map((a) => (
          <JobCard key={a.id} application={a} open={open} move={move} />
        ))}
        {applications.length > limit && (
          <button className="column-add" onClick={() => setLimit(limit + 25)}>
            Show more ({applications.length - limit} left)
          </button>
        )}
        {applications.length === 0 && (
          <p className="column-empty">No applications here yet</p>
        )}
        <button className="column-add" onClick={() => add(stage)}>
          <Plus size={14} /> Add application
        </button>
      </div>
    </section>
  )
}
export function Board({
  applications,
  open,
  move,
  add,
}: {
  applications: Application[]
  open: (id: string) => void
  move: (a: Application, s: Stage) => void
  add: (s: Stage) => void
}) {
  const [query, setQuery] = useState(''),
    [view, setView] = useState<'board' | 'list'>('board'),
    [filter, setFilter] = useState('all'),
    [stage, setStage] = useState('all')
  const [listLimit, setListLimit] = useState(50)
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
  )
  const filtered = applications
    .filter(
      (a) =>
        a.archived === (filter === 'archived') &&
        (stage === 'all' || a.stage === stage) &&
        (filter !== 'attention' || !!attention(a)) &&
        `${a.company} ${a.role} ${a.recruiter} ${a.email} ${a.location} ${a.notes} ${a.nextAction}`
          .toLowerCase()
          .includes(query.toLowerCase()),
    )
    .sort(
      (a, b) =>
        (a.followUpAt ?? '9999').localeCompare(b.followUpAt ?? '9999') ||
        b.updatedAt.localeCompare(a.updatedAt),
    )
  function drop(event: DragEndEvent) {
    const app = applications.find((a) => a.id === event.active.id)
    const target = stages.find((s) => s === event.over?.id)
    if (app && target && app.stage !== target) move(app, target)
  }
  return (
    <>
      <div className="view-toolbar">
        <div className="view-tabs">
          <button
            className={view === 'board' ? 'selected' : ''}
            onClick={() => setView('board')}
          >
            <LayoutGrid size={15} /> Board
          </button>
          <button
            className={view === 'list' ? 'selected' : ''}
            onClick={() => setView('list')}
          >
            <List size={15} /> List
          </button>
        </div>
        <div className="filter-controls">
          <label className="search">
            <Search size={15} />
            <input
              aria-label="Search applications"
              placeholder="Search applications…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
          <select
            aria-label="Filter applications"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          >
            <option value="all">All applications</option>
            <option value="attention">With next actions</option>
            <option value="archived">Archived</option>
          </select>
          <select
            aria-label="Filter stage"
            value={stage}
            onChange={(e) => setStage(e.target.value)}
          >
            <option value="all">All stages</option>
            {stages.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
          {(query || filter !== 'all' || stage !== 'all') && (
            <button
              onClick={() => {
                setQuery('')
                setFilter('all')
                setStage('all')
              }}
            >
              Reset
            </button>
          )}
        </div>
      </div>
      {view === 'board' ? (
        <DndContext sensors={sensors} onDragEnd={drop}>
          <div className="jobs-board">
            {stages.map((stage) => (
              <Column
                key={stage}
                stage={stage}
                applications={filtered.filter((a) => a.stage === stage)}
                open={open}
                move={move}
                add={add}
              />
            ))}
          </div>
        </DndContext>
      ) : (
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Role / company</th>
                <th>Stage</th>
                <th>Recruiter</th>
                <th>Applied</th>
                <th>Next action</th>
              </tr>
            </thead>
            <tbody>
              {filtered.slice(0, listLimit).map((a) => (
                <tr key={a.id}>
                  <td>
                    <button className="table-link" onClick={() => open(a.id)}>
                      {a.role}
                      <small>{a.company}</small>
                    </button>
                  </td>
                  <td>{a.stage}</td>
                  <td>{a.recruiter || '—'}</td>
                  <td>{a.appliedAt || '—'}</td>
                  <td>{a.nextAction || attention(a) || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {filtered.length > listLimit && (
            <button onClick={() => setListLimit(listLimit + 50)}>
              Show more ({filtered.length - listLimit} left)
            </button>
          )}
          {!filtered.length && (
            <div className="empty">No applications match these filters.</div>
          )}
        </div>
      )}
    </>
  )
}
