import { ArrowRight, ArrowUpRight, Compass, KeyRound, Search, ShieldCheck, Target, Users } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { OfficialBadge, SamplePill } from '../components/Badges'
import { EligibilityPill, ErrorBanner, LoadingSkeleton } from '../components/Feedback'
import { api } from '../services/api'
import type { AnalyticsResponse, EventRecord, IntegrationStatus, MatchWeights } from '../types'

const POSTER_CLASS: Record<string, string> = {
  ember: 'poster-ember',
  sage: 'poster-sage',
  ochre: 'poster-ochre',
  ink: 'poster-ink',
}

export function HomePage() {
  const [events, setEvents] = useState<EventRecord[]>([])
  const [stats, setStats] = useState<AnalyticsResponse | null>(null)
  const [status, setStatus] = useState<IntegrationStatus | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [weights, setWeights] = useState<MatchWeights>({
    skills: 30,
    domain: 25,
    eligibility: 20,
    experience: 15,
    availability: 10,
  })

  const loadAll = async () => {
    setLoading(true)
    setError('')
    try {
      const [evRes, stRes, intRes] = await Promise.all([api.listEvents(), api.analytics(), api.status()])
      setEvents(evRes.events)
      setStats(stRes)
      setStatus(intRes)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reach backend API.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadAll()
  }, [])

  const totalWeight = weights.skills + weights.domain + weights.eligibility + weights.experience + weights.availability

  const scoreFor = (ev: EventRecord) => {
    if (!ev.matchBreakdown || totalWeight === 0) return ev.matchScore ?? 0
    return Math.round(
      (ev.matchBreakdown.skills * weights.skills +
        ev.matchBreakdown.domain * weights.domain +
        ev.matchBreakdown.eligibility * weights.eligibility +
        ev.matchBreakdown.experience * weights.experience +
        ev.matchBreakdown.availability * weights.availability) /
        totalWeight
    )
  }

  return (
    <div>
      {/* Sharpened Editorial Hero */}
      <section className="paper-dots border-b border-[var(--border-subtle)]">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-12 sm:px-6 lg:grid-cols-12 lg:py-16">
          <div className="animate-lift space-y-5 lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-1 text-xs font-semibold text-[var(--text-secondary)]">
              <span className="h-2 w-2 rounded-full bg-[var(--brand)]" />
              Cosmicraft Labs · PlayByte + Lobby
            </div>

            <h1 className="font-display text-4xl font-extrabold leading-[1.06] tracking-tight sm:text-5xl lg:text-[3.5rem]">
              From event discovery to{' '}
              <span className="text-[var(--brand)]">submission-ready</span> — powered by real AI agents.
            </h1>

            <p className="max-w-xl text-base leading-relaxed text-[var(--text-secondary)]">
              EventPilot eliminates scattered hackathon prep. Run live <strong>Tavily</strong> web verification, execute multi-step <strong>Gemini</strong> tools, analyze rulebook PDFs with page citations, build adaptive readiness plans, and match complementary teammates.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link to="/assistant" className="btn-ember inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold">
                Launch Agent Studio
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link to="/events" className="btn-ink inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold">
                Explore Events
              </Link>
              <Link to="/settings" className="inline-flex items-center gap-1.5 px-2.5 py-3 text-sm font-semibold text-[var(--text-secondary)] hover:text-[var(--brand)]">
                <KeyRound className="h-4 w-4" />
                API Health
              </Link>
            </div>

            {/* Compact Live Telemetry Strip (real DB & API status) */}
            <div className="flex flex-wrap gap-6 border-t border-[var(--border-subtle)] pt-5 text-xs">
              <div>
                <div className="font-display text-2xl font-extrabold">{stats?.totalEvents ?? '—'}</div>
                <div className="text-[var(--text-muted)]">Tracked events</div>
              </div>
              <div>
                <div className="font-display text-2xl font-extrabold">{stats?.activeTeams ?? '—'}</div>
                <div className="text-[var(--text-muted)]">Open teams</div>
              </div>
              <div>
                <div className="font-display text-2xl font-extrabold">{stats?.agentRuns ?? '—'}</div>
                <div className="text-[var(--text-muted)]">Real agent runs</div>
              </div>
              <div>
                <div className="font-display text-2xl font-extrabold text-[var(--sage)]">
                  {(status?.tavily.configured ? 1 : 0) + (status?.gemini.configured ? 1 : 0)}/2
                </div>
                <div className="text-[var(--text-muted)]">Live AI keys</div>
              </div>
            </div>
          </div>

          {/* Flagship Event Poster */}
          <div className="animate-lift lg:col-span-5">
            <div className="card-editorial overflow-hidden shadow-lg">
              <div className="poster-ember flex h-44 flex-col justify-between p-6 text-white">
                <div className="flex items-center justify-between">
                  <span className="rounded-full bg-white/15 px-3 py-1 text-[11px] font-semibold backdrop-blur-sm">
                    Open Innovation · 30-Hr Sprint
                  </span>
                  <span className="font-mono text-xs text-white/90">26–27 DEC</span>
                </div>
                <div>
                  <div className="text-xs font-medium uppercase tracking-widest text-white/80">Cosmicraft Labs × Unstop</div>
                  <h2 className="mt-1 font-display text-2xl font-extrabold leading-tight">AI Agent Hackathon 2026</h2>
                </div>
              </div>
              <div className="space-y-4 p-5">
                <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                  <em>“How can AI agents solve problems that existing solutions have overlooked?”</em> Registered squad: <strong>Team Ghostecho (3/4)</strong>.
                </p>
                <div className="flex items-center justify-between border-t border-[var(--border-subtle)] pt-3.5 text-xs">
                  <Link to="/readiness" className="font-semibold text-[var(--brand)] hover:underline">
                    Open live rubric checklist →
                  </Link>
                  <a
                    href="https://www.cosmicraftlabs.com/lobby"
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  >
                    Official Lobby <ArrowUpRight className="h-3.5 w-3.5" />
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Personalised Recommendations */}
      <section className="mx-auto max-w-7xl space-y-6 px-4 py-12 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-[var(--brand)]">Personalised For You</p>
            <h2 className="mt-1 font-display text-3xl font-bold">Recommended Events</h2>
          </div>
          <Link to="/events" className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--brand)] hover:underline">
            All events + Tavily search <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {error && <ErrorBanner message={error} onRetry={loadAll} />}

        {loading ? (
          <LoadingSkeleton rows={2} />
        ) : (
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-4">
            {events.map((ev) => (
              <Link
                key={ev.id}
                to="/events"
                className="card-editorial card-editorial-hover flex flex-col overflow-hidden"
              >
                <div className={`${POSTER_CLASS[ev.posterTheme || 'ember']} flex h-24 flex-col justify-between p-4 text-white`}>
                  <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-white/80">
                    {ev.playbyteLevel}
                  </span>
                  <span className="font-mono text-xs font-bold">{scoreFor(ev)}% match</span>
                </div>
                <div className="flex flex-1 flex-col justify-between p-4">
                  <div>
                    <div className="mb-2 flex flex-wrap items-center gap-1.5">
                      {ev.isVerified ? <OfficialBadge /> : <SamplePill />}
                      {ev.eligibility && <EligibilityPill status={ev.eligibility.status} label={ev.eligibility.label} />}
                    </div>
                    <h3 className="font-display text-base font-bold leading-snug">{ev.title}</h3>
                    {ev.matchReasons && ev.matchReasons[0] && (
                      <p className="mt-1.5 text-[11px] font-medium text-[var(--text-secondary)]">
                        {ev.matchReasons[0]}
                      </p>
                    )}
                  </div>
                  <div className="mt-4 flex items-center justify-between border-t border-[var(--border-subtle)] pt-3 text-xs text-[var(--text-muted)]">
                    <span className="capitalize">{ev.mode}</span>
                    <span className="font-semibold text-[var(--brand)]">Inspect →</span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Core Capabilities Strip (clean, no extra cards!) */}
      <section className="border-y border-[var(--border-subtle)] bg-[var(--bg-surface)] py-12">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 sm:px-6 md:grid-cols-2 lg:grid-cols-4">
          {[
            { icon: Search, title: 'Live Tavily Grounding', body: 'Real-time web search and cited sources routed securely through FastAPI.' },
            { icon: ShieldCheck, title: 'PDF Rule Extraction', body: 'Page-cited eligibility, deadline & team-size parsing with zero guessing.' },
            { icon: Target, title: 'Real Skill-Gap Plans', body: 'Persistent readiness tasks generated directly from event requirements.' },
            { icon: Users, title: 'Consent-First Teams', body: 'Complementary role recommendations keeping private contacts protected.' },
          ].map(({ icon: Icon, title, body }) => (
            <div key={title} className="space-y-2">
              <div className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--brand-soft)] text-[var(--brand)]">
                <Icon className="h-4.5 w-4.5" />
              </div>
              <h3 className="font-display text-base font-bold">{title}</h3>
              <p className="text-xs leading-relaxed text-[var(--text-secondary)]">{body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Transparent Match Weight Tuner */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <div className="card-editorial grid gap-6 p-6 lg:grid-cols-12">
          <div className="space-y-3 lg:col-span-5">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.14em] text-[var(--brand)]">
              <Compass className="h-3.5 w-3.5" /> Configurable Ranking
            </div>
            <h2 className="font-display text-2xl font-bold">Adjust recommendation weights</h2>
            <p className="text-xs leading-relaxed text-[var(--text-muted)]">
              Product recommendation weights only — never official organiser judging criteria.
            </p>
            <div className="grid grid-cols-2 gap-2.5 pt-1">
              {(
                [
                  ['skills', 'Skills'],
                  ['domain', 'Domain'],
                  ['eligibility', 'Eligibility'],
                  ['experience', 'Experience'],
                  ['availability', 'Availability'],
                ] as const
              ).map(([key, label]) => (
                <div key={key} className="rounded-xl bg-[var(--bg-page)] p-2.5">
                  <div className="mb-1 flex justify-between text-[11px] font-semibold">
                    <span>{label}</span>
                    <span className="font-mono text-[var(--brand)]">{weights[key]}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={50}
                    step={5}
                    value={weights[key]}
                    onChange={(e) => setWeights((prev) => ({ ...prev, [key]: Number(e.target.value) }))}
                    className="h-1.5 w-full cursor-pointer accent-[#de4a24]"
                  />
                </div>
              ))}
            </div>
          </div>
          <div className="flex flex-col justify-center space-y-3.5 lg:col-span-7">
            {events.map((ev) => {
              const s = scoreFor(ev)
              return (
                <div key={ev.id} className="space-y-1">
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <span className="truncate">{ev.title}</span>
                    <span className="font-mono text-[var(--brand)]">{s}%</span>
                  </div>
                  <div className="h-2.5 overflow-hidden rounded-full bg-[var(--bg-surface-muted)]">
                    <div className="h-full rounded-full bg-[var(--brand)] transition-all duration-300" style={{ width: `${s}%` }} />
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </section>
    </div>
  )
}
