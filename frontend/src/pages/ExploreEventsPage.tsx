import { ArrowUpRight, Bookmark, Calendar, CheckCircle2, Globe, Loader2, MapPin, Plus, Search, ShieldCheck, Users } from 'lucide-react'
import React, { useEffect, useMemo, useState } from 'react'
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
import { OfficialBadge, SamplePill } from '../components/Badges'
import { EligibilityPill, EmptyState, ErrorBanner, LoadingSkeleton, SuccessBanner } from '../components/Feedback'
import { Modal } from '../components/Modal'
import { useAuth } from '../context/AuthContext'
import { api } from '../services/api'
import type { EligibilityVerdict, EventCategory, EventMode, EventRecord, TavilySearchResponse } from '../types'

const POSTER_CLASS: Record<string, string> = {
  ember: 'poster-ember',
  sage: 'poster-sage',
  ochre: 'poster-ochre',
  ink: 'poster-ink',
}

export function ExploreEventsPage() {
  const { user } = useAuth()
  const [events, setEvents] = useState<EventRecord[]>([])
  const [personalizedFor, setPersonalizedFor] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState<'all' | EventCategory>('all')
  const [mode, setMode] = useState<'all' | EventMode>('all')
  const [selected, setSelected] = useState<EventRecord | null>(null)
  const [liveEligibility, setLiveEligibility] = useState<EligibilityVerdict | null>(null)
  const [checkingElig, setCheckingElig] = useState(false)

  // Live Tavily Search
  const [tavilyQuery, setTavilyQuery] = useState('Cosmicraft Labs AI Agent Hackathon 2026')
  const [tavilyLoading, setTavilyLoading] = useState(false)
  const [tavilyRes, setTavilyRes] = useState<TavilySearchResponse | null>(null)
  const [tavilyErr, setTavilyErr] = useState('')

  const load = async () => {
    setLoading(true)
    setError('')
    try {
      const res = await api.listEvents()
      setEvents(res.events)
      setPersonalizedFor(res.personalizedFor)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load events.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [user])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return events.filter((ev) => {
      if (category !== 'all' && ev.category !== category) return false
      if (mode !== 'all' && ev.mode !== mode) return false
      if (!q) return true
      return (
        ev.title.toLowerCase().includes(q) ||
        ev.description.toLowerCase().includes(q) ||
        ev.domains.some((d) => d.toLowerCase().includes(q)) ||
        ev.requiredSkills.some((s) => s.toLowerCase().includes(q))
      )
    })
  }, [events, query, category, mode])

  const openDetails = async (ev: EventRecord) => {
    setSelected(ev)
    setLiveEligibility(ev.eligibility || null)
    setCheckingElig(true)
    try {
      const verdict = await api.checkEligibility(ev.id, user?.preferredTeamSize || 3)
      setLiveEligibility(verdict)
    } catch {
      // Keep fallback eligibility already loaded on event
    } finally {
      setCheckingElig(false)
    }
  }

  const handleSave = async (ev: EventRecord) => {
    if (!user) {
      setError('Sign in to bookmark events directly to your account.')
      return
    }
    try {
      const res = await api.toggleSaveEvent(ev.id)
      setEvents((prev) => prev.map((x) => (x.id === ev.id ? { ...x, saved: res.saved } : x)))
      setNotice(res.saved ? `Saved "${ev.title}".` : `Removed "${ev.title}" from saved.`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save event.')
    }
  }

  const handleTrackApplication = async (ev: EventRecord) => {
    try {
      const res = await api.createApplication(ev.id, 'in_progress')
      setNotice(res.alreadyExists ? `Already tracking "${ev.title}" in Applications.` : `Added "${ev.title}" to Applications!`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to track application.')
    }
  }

  const handleTavilySearch = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!tavilyQuery.trim()) return
    setTavilyLoading(true)
    setTavilyErr('')
    try {
      setTavilyRes(await api.tavilySearch(tavilyQuery.trim(), 5))
    } catch (err) {
      setTavilyRes(null)
      setTavilyErr(err instanceof Error ? err.message : 'Tavily search failed.')
    } finally {
      setTavilyLoading(false)
    }
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-[var(--brand)]">
            {personalizedFor === 'account' ? 'Personalised to your profile' : 'Ranked by match score'}
          </p>
          <h1 className="mt-1 font-display text-3xl font-bold sm:text-4xl">Explore Events</h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Real weighted matching, eligibility checks, application tracking & live Tavily web discovery.
          </p>
        </div>
        <Link to="/assistant" className="btn-ember rounded-xl px-4 py-2.5 text-sm font-semibold">
          Open Agent Studio
        </Link>
      </div>

      {error && <ErrorBanner message={error} onRetry={load} />}
      {notice && <SuccessBanner message={notice} />}

      {/* Filters */}
      <div className="card-editorial flex flex-col gap-3 p-3.5 md:flex-row md:items-center">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-2.5 h-4 w-4 text-[var(--text-muted)]" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter by title, skill, or domain..."
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] py-2 pl-10 pr-3 text-sm"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <select value={category} onChange={(e) => setCategory(e.target.value as 'all' | EventCategory)} className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3 py-2 text-sm">
            <option value="all">All formats</option>
            <option value="hackathon">Hackathons</option>
            <option value="game_jam">Game Jams</option>
            <option value="workshop">LearnByte Labs</option>
          </select>
          <select value={mode} onChange={(e) => setMode(e.target.value as 'all' | EventMode)} className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3 py-2 text-sm">
            <option value="all">All modes</option>
            <option value="online">Online</option>
            <option value="hybrid">Hybrid</option>
            <option value="offline">Offline</option>
          </select>
        </div>
      </div>

      {loading ? (
        <LoadingSkeleton rows={4} />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={Search}
          title="No matching events"
          description="Try clearing your search or switching category/mode filters, or use Tavily live search below."
        />
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {filtered.map((ev) => (
            <article key={ev.id} className="card-editorial card-editorial-hover flex flex-col overflow-hidden">
              <div className={`${POSTER_CLASS[ev.posterTheme || 'ember']} flex h-28 flex-col justify-between p-5 text-white`}>
                <div className="flex items-center justify-between">
                  <span className="rounded-full bg-white/15 px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wide backdrop-blur-sm">
                    {ev.playbyteLevel}
                  </span>
                  <span className="font-mono text-sm font-extrabold">{ev.matchScore ?? 0}% match</span>
                </div>
                <h2 className="font-display text-xl font-extrabold leading-tight">{ev.title}</h2>
              </div>

              <div className="flex flex-1 flex-col justify-between p-5">
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center gap-2">
                    {ev.isVerified ? <OfficialBadge /> : <SamplePill />}
                    {ev.eligibility && <EligibilityPill status={ev.eligibility.status} label={ev.eligibility.label} />}
                  </div>
                  <p className="text-sm leading-relaxed text-[var(--text-secondary)]">{ev.description}</p>
                  {ev.matchReasons && ev.matchReasons.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 text-[11px] text-[var(--sage)]">
                      {ev.matchReasons.slice(0, 2).map((r) => (
                        <span key={r} className="rounded-md bg-[var(--sage-soft)] px-2 py-0.5 font-medium">{r}</span>
                      ))}
                    </div>
                  )}
                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-[var(--text-muted)]">
                    <span className="inline-flex items-center gap-1"><MapPin className="h-3.5 w-3.5" /> {ev.mode}</span>
                    <span className="inline-flex items-center gap-1"><Calendar className="h-3.5 w-3.5" /> {ev.registrationDeadline}</span>
                    <span className="inline-flex items-center gap-1"><Users className="h-3.5 w-3.5" /> {ev.teamSizeMin}–{ev.teamSizeMax} members</span>
                  </div>
                </div>

                <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-[var(--border-subtle)] pt-4">
                  <button type="button" onClick={() => openDetails(ev)} className="btn-ink rounded-xl px-3.5 py-2 text-xs font-semibold">
                    Match & Eligibility
                  </button>
                  <button type="button" onClick={() => handleTrackApplication(ev)} className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] px-3 py-2 text-xs font-semibold hover:border-[var(--border-strong)]">
                    <Plus className="h-3.5 w-3.5" /> Track
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSave(ev)}
                    className={`inline-flex items-center gap-1 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                      ev.saved ? 'border-[var(--sage)]/40 bg-[var(--sage-soft)] text-[var(--sage)]' : 'border-[var(--border-subtle)] text-[var(--text-secondary)]'
                    }`}
                  >
                    <Bookmark className="h-3.5 w-3.5" /> {ev.saved ? 'Saved' : 'Save'}
                  </button>
                  <a href={ev.sourceUrl} target="_blank" rel="noreferrer" className="ml-auto inline-flex items-center gap-1 text-xs font-semibold text-[var(--brand)] hover:underline">
                    Source <ArrowUpRight className="h-3.5 w-3.5" />
                  </a>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Live Tavily Web Search */}
      <section className="card-editorial space-y-4 p-6">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.14em] text-[var(--brand)]">
              <Globe className="h-3.5 w-3.5" /> Live Tavily Search
            </div>
            <h2 className="mt-1 font-display text-xl font-bold">Verify announcements & rules on the live web</h2>
          </div>
          <Link to="/settings" className="text-xs font-semibold text-[var(--brand)] hover:underline">
            API Key settings →
          </Link>
        </div>
        <form onSubmit={handleTavilySearch} className="flex flex-col gap-2 sm:flex-row">
          <input
            value={tavilyQuery}
            onChange={(e) => setTavilyQuery(e.target.value)}
            placeholder="Search live hackathons, deadlines, or documentation..."
            className="flex-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] px-4 py-2.5 text-sm"
          />
          <button type="submit" disabled={tavilyLoading} className="btn-ember inline-flex items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold disabled:opacity-60">
            {tavilyLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
            Search Web
          </button>
        </form>
        {tavilyErr && <ErrorBanner message={tavilyErr} />}
        {tavilyRes && (
          <div className="space-y-3 pt-1">
            {tavilyRes.answer && (
              <div className="rounded-xl bg-[var(--bg-surface-muted)] p-4 text-sm leading-relaxed">
                <div className="mb-1 text-[10px] font-bold uppercase tracking-wider text-[var(--sage)]">Tavily Summary</div>
                {tavilyRes.answer}
              </div>
            )}
            <div className="grid gap-3 md:grid-cols-2">
              {tavilyRes.results.map((r) => (
                <a key={r.url} href={r.url} target="_blank" rel="noreferrer" className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] p-3.5 transition hover:border-[var(--border-strong)]">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-xs font-bold">{r.title}</h3>
                    <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-[var(--brand)]" />
                  </div>
                  <p className="mt-1 line-clamp-2 text-[11px] text-[var(--text-secondary)]">{r.content}</p>
                </a>
              ))}
            </div>
          </div>
        )}
      </section>

      <Modal open={Boolean(selected)} onClose={() => setSelected(null)} title={selected?.title || ''} subtitle={selected?.playbyteLevel}>
        {selected && (
          <div className="space-y-5">
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] p-4">
              <div className="mb-2 flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold">
                  <ShieldCheck className="h-4 w-4 text-[var(--brand)]" /> Eligibility Check
                </span>
                {checkingElig ? (
                  <Loader2 className="h-4 w-4 animate-spin text-[var(--text-muted)]" />
                ) : (
                  liveEligibility && <EligibilityPill status={liveEligibility.status} label={liveEligibility.label} />
                )}
              </div>
              {liveEligibility && (
                <ul className="space-y-1.5 text-xs">
                  {liveEligibility.checks.map((chk) => (
                    <li key={chk.rule} className="flex items-start gap-2">
                      <CheckCircle2 className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${chk.passed ? 'text-[var(--sage)]' : 'text-[var(--ochre)]'}`} />
                      <span><strong>{chk.rule}:</strong> <span className="text-[var(--text-secondary)]">{chk.note}</span></span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {selected.matchBreakdown && (
              <div className="h-48 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={[
                      { f: 'Skills', s: selected.matchBreakdown.skills },
                      { f: 'Domain', s: selected.matchBreakdown.domain },
                      { f: 'Eligibility', s: selected.matchBreakdown.eligibility },
                      { f: 'Experience', s: selected.matchBreakdown.experience },
                      { f: 'Availability', s: selected.matchBreakdown.availability },
                    ]}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(122,114,102,0.18)" />
                    <XAxis dataKey="f" tick={{ fontSize: 11, fill: '#7a7266' }} />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#7a7266' }} />
                    <Tooltip contentStyle={{ backgroundColor: '#171512', border: 'none', borderRadius: '0.75rem', color: '#faf8f4', fontSize: '12px' }} />
                    <Bar dataKey="s" fill="#de4a24" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}

            <div className="flex flex-wrap justify-end gap-2">
              <button type="button" onClick={() => handleTrackApplication(selected)} className="btn-ink rounded-xl px-4 py-2 text-xs font-semibold">
                Add to Applications
              </button>
              <Link to="/readiness" className="btn-ember rounded-xl px-4 py-2 text-xs font-semibold">
                Open Readiness
              </Link>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
