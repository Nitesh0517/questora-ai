import {
  ArrowUpRight,
  Bot,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  FileText,
  History,
  Loader2,
  Send,
  Wrench,
  XCircle,
} from 'lucide-react'
import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { EmptyState, ErrorBanner } from '../components/Feedback'
import { PdfAnalyzerPanel } from '../components/PdfAnalyzerPanel'
import { api } from '../services/api'
import type { AgentRunResult } from '../types'

const REGISTERED_TOOLS = [
  'search_events',
  'tavily_web_search',
  'calculate_event_match',
  'check_eligibility',
  'identify_skill_gaps',
  'generate_readiness_plan',
  'recommend_teammates',
  'create_application_checklist',
  'create_reminder',
]

export function AssistantPage() {
  const [mode, setMode] = useState<'orchestrator' | 'tavily_research' | 'pdf_rules'>('orchestrator')
  const [mobilePanel, setMobilePanel] = useState<'history' | 'workspace' | 'timeline'>('workspace')
  const [goal, setGoal] = useState('')
  const [running, setRunning] = useState(false)
  const [activeRun, setActiveRun] = useState<AgentRunResult | null>(null)
  const [logs, setLogs] = useState<AgentRunResult[]>([])
  const [expandedStep, setExpandedStep] = useState<number | null>(1)
  const [error, setError] = useState('')

  const loadLogs = async () => {
    try {
      const res = await api.assistantLogs()
      setLogs(res.logs)
      if (!activeRun && res.logs[0]) setActiveRun(res.logs[0])
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not fetch agent logs.')
    }
  }

  useEffect(() => {
    loadLogs()
  }, [])

  const starters = [
    'Check my eligibility for AI Agent Hackathon 2026, compute match score, identify skill gaps, and add prep tasks.',
    'Search Cosmicraft Labs PlayByte ecosystem via Tavily and compare Level 0 Game Jam with Level 1 Hackathon.',
    'Recommend open teams for evt-ai-agent-hackathon and create a submission reminder.',
  ]

  const handleRun = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!goal.trim()) return
    setRunning(true)
    setError('')
    try {
      const res = await api.runAssistant(goal.trim(), mode)
      setActiveRun(res)
      setLogs((prev) => [res, ...prev.slice(0, 14)])
      setExpandedStep(res.steps[0]?.step ?? null)
      setGoal('')
      setMobilePanel('workspace')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Agent execution failed.')
    } finally {
      setRunning(false)
    }
  }

  const totalLatency = activeRun ? activeRun.steps.reduce((acc, s) => acc + (s.durationMs || 0), 0) : 0

  return (
    <div className="mx-auto max-w-[1440px] space-y-5 px-4 py-6 sm:px-6">
      {/* Studio Header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-[var(--brand)]">Three-Panel Workspace</p>
          <h1 className="mt-1 font-display text-3xl font-bold">Agent Studio</h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              ['orchestrator', 'Orchestrator', Bot],
              ['tavily_research', 'Tavily Research', Wrench],
              ['pdf_rules', 'PDF Rules', FileText],
            ] as const
          ).map(([key, label, Icon]) => (
            <button
              key={key}
              type="button"
              onClick={() => setMode(key)}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                mode === key ? 'btn-ink' : 'border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]'
              }`}
            >
              <Icon className="h-3.5 w-3.5" /> {label}
            </button>
          ))}
        </div>
      </div>

      {error && <ErrorBanner message={error} onRetry={loadLogs} />}

      {/* Mobile/Tablet Panel Switcher */}
      <div className="flex gap-2 lg:hidden">
        {(['history', 'workspace', 'timeline'] as const).map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => setMobilePanel(p)}
            className={`flex-1 rounded-xl py-2 text-xs font-semibold capitalize ${
              mobilePanel === p ? 'bg-[var(--brand-soft)] text-[var(--brand)]' : 'border border-[var(--border-subtle)] bg-[var(--bg-surface)]'
            }`}
          >
            {p}
          </button>
        ))}
      </div>

      {/* Three-Panel Studio Layout */}
      <div className="grid gap-4 lg:grid-cols-12">
        {/* LEFT PANEL: History + Tool Registry */}
        <aside className={`space-y-4 lg:col-span-3 ${mobilePanel !== 'history' ? 'hidden lg:block' : 'block'}`}>
          <div className="card-editorial space-y-3 p-4">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
              <History className="h-3.5 w-3.5 text-[var(--brand)]" /> Run History ({logs.length})
            </div>
            {logs.length === 0 ? (
              <p className="text-xs text-[var(--text-muted)]">No executions logged yet.</p>
            ) : (
              <div className="max-h-64 space-y-1.5 overflow-y-auto pr-1">
                {logs.map((l) => (
                  <button
                    key={l.id}
                    type="button"
                    onClick={() => {
                      setActiveRun(l)
                      setMode(l.mode === 'tavily_research' ? 'tavily_research' : 'orchestrator')
                      setMobilePanel('workspace')
                    }}
                    className={`w-full rounded-xl border p-2.5 text-left text-xs transition ${
                      activeRun?.id === l.id
                        ? 'border-[var(--brand)]/40 bg-[var(--brand-soft)] font-semibold text-[var(--brand)]'
                        : 'border-transparent hover:bg-[var(--bg-surface-muted)]'
                    }`}
                  >
                    <div className="truncate">{l.goal}</div>
                    <div className="mt-1 flex items-center justify-between font-mono text-[10px] text-[var(--text-muted)]">
                      <span>{l.steps.length} step(s)</span>
                      <span>{l.status}</span>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="card-editorial space-y-2.5 p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">Backend Tools</span>
              <Link to="/settings" className="text-[10px] font-semibold text-[var(--brand)] hover:underline">Keys</Link>
            </div>
            <ul className="space-y-1 font-mono text-[11px] text-[var(--text-secondary)]">
              {REGISTERED_TOOLS.map((t) => (
                <li key={t} className="rounded-lg bg-[var(--bg-page)] px-2.5 py-1">{t}()</li>
              ))}
            </ul>
          </div>
        </aside>

        {/* CENTER PANEL: Composer + Output OR PDF Rules Analyzer */}
        <section className={`space-y-4 lg:col-span-5 ${mobilePanel !== 'workspace' ? 'hidden lg:block' : 'block'}`}>
          {mode === 'pdf_rules' ? (
            <div className="card-editorial p-5">
              <PdfAnalyzerPanel />
            </div>
          ) : (
            <>
              <form onSubmit={handleRun} className="card-editorial space-y-3 p-4">
                <textarea
                  rows={3}
                  value={goal}
                  onChange={(e) => setGoal(e.target.value)}
                  placeholder="Give EventPilot an autonomous multi-step goal..."
                  className="w-full resize-none rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] p-3 text-sm"
                />
                <div className="flex flex-wrap gap-1.5">
                  {starters.map((s, i) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setGoal(s)}
                      className="rounded-lg bg-[var(--bg-surface-muted)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-secondary)] hover:text-[var(--brand)]"
                    >
                      Preset {i + 1}
                    </button>
                  ))}
                </div>
                <div className="flex justify-end">
                  <button type="submit" disabled={running} className="btn-ember inline-flex items-center gap-2 rounded-xl px-5 py-2 text-xs font-semibold disabled:opacity-60">
                    {running ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
                    {running ? 'Executing tools...' : 'Run Agent'}
                  </button>
                </div>
              </form>

              {activeRun ? (
                <div className="card-editorial space-y-4 p-5">
                  <div className="flex flex-wrap items-start justify-between gap-2 border-b border-[var(--border-subtle)] pb-3">
                    <h2 className="font-display text-base font-bold leading-snug">{activeRun.goal}</h2>
                    <span className="rounded-full bg-[var(--bg-surface-muted)] px-2.5 py-0.5 font-mono text-[10px] font-semibold">
                      {activeRun.provider}
                    </span>
                  </div>
                  <div className="whitespace-pre-wrap text-sm leading-relaxed text-[var(--text-primary)]">
                    {activeRun.finalResponse}
                  </div>
                  {activeRun.citations.length > 0 && (
                    <div className="space-y-2 border-t border-[var(--border-subtle)] pt-3">
                      <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--sage)]">
                        Grounded Sources ({activeRun.citations.length})
                      </div>
                      <div className="grid gap-1.5">
                        {activeRun.citations.map((c) => (
                          <a
                            key={c.url}
                            href={c.url}
                            target="_blank"
                            rel="noreferrer"
                            className="flex items-center justify-between gap-2 rounded-lg bg-[var(--bg-page)] px-3 py-1.5 text-xs hover:text-[var(--brand)]"
                          >
                            <span className="truncate font-medium">{c.title}</span>
                            <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-[var(--brand)]" />
                          </a>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <EmptyState
                  icon={Bot}
                  title="No active execution"
                  description="Choose a preset or enter a goal above to invoke real backend tools with full traceability."
                />
              )}
            </>
          )}
        </section>

        {/* RIGHT PANEL: Activity Timeline & Expandable Tool Payloads */}
        <aside className={`lg:col-span-4 ${mobilePanel !== 'timeline' ? 'hidden lg:block' : 'block'}`}>
          <div className="card-editorial space-y-4 p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 font-display text-base font-bold">
                <Wrench className="h-4 w-4 text-[var(--brand)]" /> Activity Timeline
              </div>
              {activeRun && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[var(--bg-surface-muted)] px-2.5 py-0.5 font-mono text-[10px] font-semibold">
                  <Clock className="h-3 w-3" /> {totalLatency}ms
                </span>
              )}
            </div>

            {activeRun && activeRun.steps.length > 0 ? (
              <ol className="relative space-y-3 border-l-2 border-[var(--border-subtle)] pl-4">
                {activeRun.steps.map((st) => {
                  const open = expandedStep === st.step
                  const widthPct = totalLatency ? Math.max(8, Math.round((st.durationMs / totalLatency) * 100)) : 20
                  return (
                    <li key={`${activeRun.id}-${st.step}`} className="relative rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] p-3 text-xs">
                      <span
                        className={`absolute -left-[23px] top-3.5 flex h-3.5 w-3.5 items-center justify-center rounded-full ring-4 ring-[var(--bg-surface)] ${
                          st.status === 'done' ? 'bg-[var(--sage)]' : 'bg-rose-500'
                        }`}
                      />
                      <button
                        type="button"
                        onClick={() => setExpandedStep(open ? null : st.step)}
                        className="flex w-full items-center justify-between gap-2 text-left"
                      >
                        <span className="inline-flex items-center gap-1.5 font-mono font-semibold">
                          {st.status === 'done' ? (
                            <CheckCircle2 className="h-3.5 w-3.5 text-[var(--sage)]" />
                          ) : (
                            <XCircle className="h-3.5 w-3.5 text-rose-500" />
                          )}
                          {st.step}. {st.tool}()
                        </span>
                        <span className="inline-flex items-center gap-1 font-mono text-[10px] text-[var(--text-muted)]">
                          {st.durationMs}ms {open ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
                        </span>
                      </button>
                      <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-[var(--bg-surface-muted)]">
                        <div className="h-full rounded-full bg-[var(--brand)]" style={{ width: `${widthPct}%` }} />
                      </div>
                      <p className="mt-1.5 text-[11px] text-[var(--text-secondary)]">{st.summary}</p>
                      {open && (
                        <div className="mt-2.5 space-y-2 border-t border-[var(--border-subtle)] pt-2 font-mono text-[10px]">
                          <div>
                            <div className="mb-0.5 font-bold uppercase text-[var(--text-muted)]">Args</div>
                            <pre className="overflow-x-auto rounded-lg bg-[var(--bg-surface)] p-2">{JSON.stringify(st.args, null, 2)}</pre>
                          </div>
                          {st.outputPreview && (
                            <div>
                              <div className="mb-0.5 font-bold uppercase text-[var(--text-muted)]">Output Preview</div>
                              <pre className="max-h-36 overflow-auto whitespace-pre-wrap rounded-lg bg-[var(--bg-surface)] p-2">{st.outputPreview}</pre>
                            </div>
                          )}
                        </div>
                      )}
                    </li>
                  )
                })}
              </ol>
            ) : (
              <p className="rounded-xl border border-dashed border-[var(--border-subtle)] p-6 text-center text-xs text-[var(--text-muted)]">
                Every backend tool call, latency bar, argument payload, and result appears here live.
              </p>
            )}
          </div>
        </aside>
      </div>
    </div>
  )
}
