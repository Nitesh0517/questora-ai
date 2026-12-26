import { CheckCircle2, Circle, ClipboardCheck } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { EmptyState, ErrorBanner, LoadingSkeleton } from '../components/Feedback'
import { api } from '../services/api'
import type { ApplicationRecord } from '../types'

export function ApplicationsPage() {
  const [apps, setApps] = useState<ApplicationRecord[]>([])
  const [tab, setTab] = useState<'all' | 'saved' | 'in_progress' | 'submitted'>('all')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const load = async () => {
    setLoading(true)
    setError('')
    try {
      const res = await api.listApplications()
      setApps(res.applications)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load applications.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  const toggle = async (appId: string, itemId: string) => {
    try {
      const res = await api.toggleApplicationCheck(appId, itemId)
      setApps((prev) =>
        prev.map((a) => (a.id === appId ? { ...a, status: res.status as ApplicationRecord['status'], checklist: res.checklist } : a))
      )
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update checklist item.')
    }
  }

  const displayed = tab === 'all' ? apps : apps.filter((a) => a.status === tab)

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-[var(--brand)]">Live DB Tracker</p>
          <h1 className="mt-1 font-display text-3xl font-bold">Applications</h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">Persisted submission checklists, team links, and status updates.</p>
        </div>
        <Link to="/events" className="btn-ink rounded-xl px-4 py-2 text-xs font-semibold">Track more events</Link>
      </div>

      {error && <ErrorBanner message={error} onRetry={load} />}

      <div className="flex flex-wrap gap-2">
        {(['all', 'saved', 'in_progress', 'submitted'] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={`rounded-xl px-4 py-1.5 text-xs font-semibold capitalize transition ${
              tab === t ? 'btn-ink' : 'border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]'
            }`}
          >
            {t.replace('_', ' ')}
          </button>
        ))}
      </div>

      {loading ? (
        <LoadingSkeleton rows={2} />
      ) : displayed.length === 0 ? (
        <EmptyState
          icon={ClipboardCheck}
          title="No applications in this status"
          description="Click Track on any event inside Explore Events to create a persisted checklist."
        />
      ) : (
        <div className="space-y-4">
          {displayed.map((app) => {
            const done = app.checklist.filter((c) => c.done).length
            const pct = app.checklist.length ? Math.round((done / app.checklist.length) * 100) : 0
            return (
              <div key={app.id} className="card-editorial p-6">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h2 className="font-display text-lg font-bold">{app.eventTitle}</h2>
                    <p className="text-xs text-[var(--text-muted)]">
                      Deadline: {app.deadline} {app.teamName ? `· Team: ${app.teamName}` : ''}
                    </p>
                  </div>
                  <span className="rounded-full bg-[var(--brand-soft)] px-3 py-1 font-mono text-xs font-semibold capitalize text-[var(--brand)]">
                    {app.status.replace('_', ' ')} · {pct}%
                  </span>
                </div>
                <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-[var(--bg-surface-muted)]">
                  <div className="h-full rounded-full bg-[var(--brand)] transition-all" style={{ width: `${pct}%` }} />
                </div>
                <div className="mt-4 grid gap-2 sm:grid-cols-2">
                  {app.checklist.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => toggle(app.id, c.id)}
                      className="flex items-start gap-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3 py-2 text-left text-xs transition hover:border-[var(--border-strong)]"
                    >
                      {c.done ? (
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[var(--sage)]" />
                      ) : (
                        <Circle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--text-muted)]" />
                      )}
                      <span className={c.done ? 'line-through opacity-70' : ''}>{c.label}</span>
                    </button>
                  ))}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
