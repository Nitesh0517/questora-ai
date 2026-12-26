import { BarChart3, FileText, Megaphone, ShieldAlert } from 'lucide-react'
import { useEffect, useState } from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { ErrorBanner, LoadingSkeleton, SuccessBanner } from '../components/Feedback'
import { Modal } from '../components/Modal'
import { PdfAnalyzerPanel } from '../components/PdfAnalyzerPanel'
import { api } from '../services/api'
import type { AnalyticsResponse } from '../types'

export function OrganiserDashboardPage() {
  const [stats, setStats] = useState<AnalyticsResponse | null>(null)
  const [tab, setTab] = useState<'analytics' | 'pdf' | 'announcements'>('analytics')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [title, setTitle] = useState('Submission Checkpoint Reminder')
  const [body, setBody] = useState('Ensure your Tavily + Gemini integration and public links are verified before the 30-hour deadline.')
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [sentMsg, setSentMsg] = useState('')

  const load = async () => {
    setLoading(true)
    setError('')
    try {
      setStats(await api.analytics())
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load live analytics.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  const handleApprove = async () => {
    try {
      await api.createAnnouncement({ title, body, confirmed: true })
      setConfirmOpen(false)
      setSentMsg('Announcement approved & sent to in-app Inbox.')
      await load()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to send announcement.')
    }
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-[var(--brand)]">Operations</p>
          <h1 className="mt-1 font-display text-3xl font-bold">Organiser & Analytics</h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">Real database aggregates, PDF rulebooks, and human-approved announcements.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {(
            [
              ['analytics', 'Analytics', BarChart3],
              ['pdf', 'PDF Guidelines', FileText],
              ['announcements', 'Announcements', Megaphone],
            ] as const
          ).map(([key, label, Icon]) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold transition ${
                tab === key ? 'btn-ink' : 'border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]'
              }`}
            >
              <Icon className="h-3.5 w-3.5" /> {label}
            </button>
          ))}
        </div>
      </div>

      {error && <ErrorBanner message={error} onRetry={load} />}
      {sentMsg && <SuccessBanner message={sentMsg} />}

      {tab === 'analytics' && (
        loading ? (
          <LoadingSkeleton rows={3} />
        ) : stats && (
          <div className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
              {[
                ['Accounts', stats.totalUsers],
                ['Events', stats.totalEvents],
                ['Team Fill Rate', `${stats.teamFillPct}%`],
                ['Agent Runs', stats.agentRuns],
                ['Prep Progress', `${stats.readinessCompletionPct}%`],
              ].map(([label, value]) => (
                <div key={String(label)} className="card-editorial p-5">
                  <div className="text-xs font-semibold text-[var(--text-muted)]">{label}</div>
                  <div className="mt-2 font-display text-3xl font-extrabold">{value}</div>
                </div>
              ))}
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
              <div className="card-editorial p-6">
                <h2 className="mb-4 font-display text-base font-bold">Events by Category (Live DB)</h2>
                <div className="h-56 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={stats.eventsByCategory}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(122,114,102,0.18)" />
                      <XAxis dataKey="category" tick={{ fontSize: 11, fill: '#7a7266' }} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#7a7266' }} />
                      <Tooltip contentStyle={{ backgroundColor: '#171512', border: 'none', borderRadius: '0.75rem', color: '#faf8f4', fontSize: '12px' }} />
                      <Bar dataKey="count" fill="#de4a24" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="card-editorial p-6">
                <h2 className="mb-4 font-display text-base font-bold">Agent Tool Usage Frequency</h2>
                {stats.toolUsage.length === 0 ? (
                  <p className="py-12 text-center text-xs text-[var(--text-muted)]">
                    No tool calls logged yet. Run a prompt in Agent Studio to populate live tool telemetry.
                  </p>
                ) : (
                  <div className="h-56 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={stats.toolUsage} layout="vertical" margin={{ left: 24 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(122,114,102,0.18)" />
                        <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11, fill: '#7a7266' }} />
                        <YAxis type="category" dataKey="tool" width={120} tick={{ fontSize: 10, fill: '#7a7266' }} />
                        <Tooltip contentStyle={{ backgroundColor: '#171512', border: 'none', borderRadius: '0.75rem', color: '#faf8f4', fontSize: '12px' }} />
                        <Bar dataKey="calls" fill="#1d6a50" radius={[0, 6, 6, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </div>
            </div>
          </div>
        )
      )}

      {tab === 'pdf' && (
        <div className="card-editorial p-6">
          <PdfAnalyzerPanel />
        </div>
      )}

      {tab === 'announcements' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="card-editorial space-y-4 p-6 lg:col-span-7">
            <h2 className="font-display text-lg font-bold">Announcement Composer (Approval Gate)</h2>
            <input value={title} onChange={(e) => setTitle(e.target.value)} className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3.5 py-2 text-sm" />
            <textarea rows={4} value={body} onChange={(e) => setBody(e.target.value)} className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3.5 py-2 text-sm" />
            <div className="flex justify-end">
              <button type="button" onClick={() => setConfirmOpen(true)} className="btn-ember rounded-xl px-5 py-2 text-sm font-semibold">
                Review & Approve
              </button>
            </div>
          </div>

          <div className="card-editorial space-y-3 p-6 lg:col-span-5">
            <h2 className="font-display text-base font-bold">Sent History</h2>
            {!stats || stats.announcements.length === 0 ? (
              <p className="text-xs text-[var(--text-muted)]">No announcements approved yet.</p>
            ) : (
              <ul className="space-y-2 text-xs">
                {stats.announcements.map((a) => (
                  <li key={a.id} className="rounded-xl bg-[var(--bg-page)] p-3">
                    <div className="font-semibold">{a.title}</div>
                    <div className="mt-0.5 font-mono text-[10px] text-[var(--text-muted)]">{a.status} · {a.recipients} recipient(s)</div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}

      <Modal open={confirmOpen} onClose={() => setConfirmOpen(false)} title="Confirm Announcement" maxWidth="max-w-lg">
        <div className="space-y-4 text-sm">
          <div className="flex items-start gap-2 rounded-xl bg-[var(--ochre-soft)] p-3 text-xs text-[var(--ochre)]">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
            Approving dispatches this announcement as a real in-app notification.
          </div>
          <div>
            <div className="font-semibold">{title}</div>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">{body}</p>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setConfirmOpen(false)} className="rounded-xl border border-[var(--border-subtle)] px-4 py-2 text-xs font-semibold">Cancel</button>
            <button type="button" onClick={handleApprove} className="btn-ember rounded-xl px-4 py-2 text-xs font-semibold">Confirm & Send</button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
