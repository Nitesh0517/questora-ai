import { CheckCircle2, Circle, Info, Loader2, ShieldCheck, Sparkles, Target } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { EstimatedPill } from '../components/Badges'
import { ErrorBanner, LoadingSkeleton, SuccessBanner } from '../components/Feedback'
import { api } from '../services/api'
import type { EventRecord, ReadinessTask, SkillGapItem } from '../types'

interface RubricState {
  dates: string
  window: string
  criteria: { label: string; feature: string; ready: boolean }[]
}

export function ReadinessPage() {
  const [events, setEvents] = useState<EventRecord[]>([])
  const [eventId, setEventId] = useState('evt-ai-agent-hackathon')
  const [tasks, setTasks] = useState<ReadinessTask[]>([])
  const [skillGaps, setSkillGaps] = useState<SkillGapItem[]>([])
  const [rubric, setRubric] = useState<RubricState | null>(null)
  const [loading, setLoading] = useState(true)
  const [generating, setGenerating] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const load = async (targetEventId = eventId) => {
    setLoading(true)
    setError('')
    try {
      const [evRes, rRes, rubRes] = await Promise.all([
        api.listEvents(),
        api.getReadiness(targetEventId),
        api.hackathonRubric(),
      ])
      setEvents(evRes.events)
      setTasks(rRes.tasks)
      setSkillGaps(rRes.skillGaps)
      setRubric(rubRes)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load readiness data.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load(eventId)
  }, [eventId])

  const toggle = async (id: string) => {
    try {
      const res = await api.toggleTask(id)
      setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, completed: res.completed } : t)))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update task.')
    }
  }

  const handleGenerate = async () => {
    setGenerating(true)
    setError('')
    setNotice('')
    try {
      const res = await api.generateReadiness(eventId)
      setNotice(
        res.tasksCreated > 0
          ? `Added ${res.tasksCreated} gap-targeted preparation task(s).`
          : 'All skill-gap tasks for this event are already on your checklist.'
      )
      await load(eventId)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate readiness plan.')
    } finally {
      setGenerating(false)
    }
  }

  const doneCount = tasks.filter((t) => t.completed).length
  const progressPct = tasks.length ? Math.round((doneCount / tasks.length) * 100) : 0
  const rubricReadyCount = rubric ? rubric.criteria.filter((c) => c.ready).length : 0
  const coveredCount = skillGaps.filter((s) => s.status === 'covered').length
  const skillCoveragePct = skillGaps.length ? Math.round((coveredCount / skillGaps.length) * 100) : 0
  const indicativeScore = Math.min(98, Math.round(progressPct * 0.5 + skillCoveragePct * 0.3 + rubricReadyCount * 4))

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-[var(--brand)]">
            {rubric ? `${rubric.dates} · ${rubric.window}` : 'Readiness & Skill Gaps'}
          </p>
          <h1 className="mt-1 font-display text-3xl font-bold">Readiness Dashboard</h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Backend-computed skill-gap analysis paired with your live preparation checklist.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Target event"
            value={eventId}
            onChange={(e) => setEventId(e.target.value)}
            className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs font-semibold"
          >
            {events.map((ev) => (
              <option key={ev.id} value={ev.id}>{ev.title}</option>
            ))}
          </select>
          <button
            type="button"
            onClick={handleGenerate}
            disabled={generating}
            className="btn-ember inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold disabled:opacity-60"
          >
            {generating ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
            Generate Gap Tasks
          </button>
        </div>
      </div>

      {error && <ErrorBanner message={error} onRetry={() => load(eventId)} />}
      {notice && <SuccessBanner message={notice} />}

      {loading ? (
        <LoadingSkeleton rows={4} />
      ) : (
        <>
          <div className="grid gap-4 md:grid-cols-3">
            <div className="card-editorial p-5">
              <div className="flex items-center justify-between text-xs font-semibold text-[var(--text-muted)]">
                <span>Indicative Readiness</span>
                <Target className="h-4 w-4 text-[var(--brand)]" />
              </div>
              <div className="mt-2 font-display text-4xl font-extrabold text-[var(--brand)]">{indicativeScore}%</div>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-[var(--bg-surface-muted)]">
                <div className="h-full rounded-full bg-[var(--brand)] transition-all" style={{ width: `${indicativeScore}%` }} />
              </div>
            </div>
            <div className="card-editorial p-5">
              <div className="text-xs font-semibold text-[var(--text-muted)]">Checklist Progress</div>
              <div className="mt-2 font-display text-4xl font-extrabold">{progressPct}%</div>
              <p className="mt-1 text-xs text-[var(--text-muted)]">{doneCount} of {tasks.length} tasks done</p>
            </div>
            <div className="card-editorial p-5">
              <div className="flex items-center justify-between text-xs font-semibold text-[var(--text-muted)]">
                <span>Official Criteria Live</span>
                <EstimatedPill label="Live check" />
              </div>
              <div className="mt-2 font-display text-4xl font-extrabold text-[var(--sage)]">{rubricReadyCount}/5</div>
              <Link to="/settings" className="mt-1 inline-block text-xs font-semibold text-[var(--brand)] hover:underline">
                Connect API keys →
              </Link>
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-12">
            {/* Real Checklist */}
            <div className="card-editorial p-6 lg:col-span-7">
              <h2 className="mb-4 font-display text-lg font-bold">Preparation Tasks</h2>
              <div className="space-y-2">
                {tasks.map((task) => (
                  <button
                    key={task.id}
                    type="button"
                    onClick={() => toggle(task.id)}
                    className={`flex w-full items-start gap-3 rounded-xl border p-3.5 text-left transition ${
                      task.completed
                        ? 'border-[var(--sage)]/35 bg-[var(--sage-soft)]/50'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-page)] hover:border-[var(--border-strong)]'
                    }`}
                  >
                    {task.completed ? (
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[var(--sage)]" />
                    ) : (
                      <Circle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--text-muted)]" />
                    )}
                    <div className="flex-1">
                      <div className={`text-sm font-medium ${task.completed ? 'line-through opacity-75' : ''}`}>{task.title}</div>
                      <div className="mt-1 font-mono text-[10px] text-[var(--text-muted)]">
                        {task.day} · {task.category} · {task.estMinutes} min
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Real Backend Skill-Gap Analysis */}
            <div className="card-editorial space-y-4 p-6 lg:col-span-5">
              <div>
                <h2 className="font-display text-lg font-bold">Skill-Gap Analysis</h2>
                <p className="text-xs text-[var(--text-muted)]">Computed live from your profile skills vs. selected event requirements.</p>
              </div>
              {skillGaps.length > 0 ? (
                <>
                  <div className="h-56 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={skillGaps} layout="vertical" margin={{ left: 16 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(122,114,102,0.18)" />
                        <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 11, fill: '#7a7266' }} />
                        <YAxis type="category" dataKey="skill" width={88} tick={{ fontSize: 10, fill: '#7a7266' }} />
                        <Tooltip contentStyle={{ backgroundColor: '#171512', border: 'none', borderRadius: '0.75rem', color: '#faf8f4', fontSize: '12px' }} />
                        <Bar dataKey="current" name="Current" fill="#cfc7b8" radius={[0, 4, 4, 0]} />
                        <Bar dataKey="target" name="Target" fill="#de4a24" radius={[0, 4, 4, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {skillGaps.map((g) => (
                      <span
                        key={g.skill}
                        className={`rounded-md px-2 py-0.5 text-[11px] font-semibold ${
                          g.status === 'covered'
                            ? 'bg-[var(--sage-soft)] text-[var(--sage)]'
                            : g.status === 'partial'
                              ? 'bg-[var(--ochre-soft)] text-[var(--ochre)]'
                              : 'bg-[var(--brand-soft)] text-[var(--brand)]'
                        }`}
                      >
                        {g.skill}: {g.status}
                      </span>
                    ))}
                  </div>
                </>
              ) : (
                <p className="text-xs text-[var(--text-muted)]">Select an event with required skills to analyze gaps.</p>
              )}
            </div>
          </div>

          {rubric && (
            <section className="card-editorial space-y-3 p-5">
              <div className="flex items-center gap-2 font-display text-base font-bold">
                <ShieldCheck className="h-4 w-4 text-[var(--sage)]" /> Official AI Agent Criteria (Live Verification)
              </div>
              <div className="grid gap-2.5 md:grid-cols-2 lg:grid-cols-5">
                {rubric.criteria.map((c) => (
                  <div
                    key={c.label}
                    className={`rounded-xl border p-3 text-xs ${
                      c.ready ? 'border-[var(--sage)]/35 bg-[var(--sage-soft)]/50' : 'border-[var(--border-subtle)] bg-[var(--bg-page)]'
                    }`}
                  >
                    <div className="font-semibold">{c.ready ? '✓ ' : '○ '}{c.label}</div>
                    <p className="mt-1 text-[11px] text-[var(--text-secondary)]">{c.feature}</p>
                  </div>
                ))}
              </div>
            </section>
          )}

          <div className="flex items-start gap-2 text-xs text-[var(--text-muted)]">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <span>Readiness score is an indicative product metric — not a prediction of selection or winning probability.</span>
          </div>
        </>
      )}
    </div>
  )
}
