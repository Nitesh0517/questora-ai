import { Activity, CheckCircle2, Database, KeyRound, Loader2, RefreshCw, Search, ShieldCheck, Sparkles, Trash2, XCircle } from 'lucide-react'
import React, { useEffect, useState } from 'react'
import { ErrorBanner, SuccessBanner } from '../components/Feedback'
import { api } from '../services/api'
import type { IntegrationStatus } from '../types'

export function SettingsPage() {
  const [status, setStatus] = useState<IntegrationStatus | null>(null)
  const [tavilyKey, setTavilyKey] = useState('')
  const [geminiKey, setGeminiKey] = useState('')
  const [geminiModel, setGeminiModel] = useState('gemini-2.5-flash')
  const [mongodbUri, setMongodbUri] = useState('')
  const [saving, setSaving] = useState(false)
  const [testing, setTesting] = useState<'tavily' | 'gemini' | null>(null)
  const [latencies, setLatencies] = useState<{ tavily?: number; gemini?: number }>({})
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const load = async () => {
    setError('')
    try {
      const s = await api.status()
      setStatus(s)
      if (s.gemini.model) setGeminiModel(s.gemini.model)
    } catch {
      setError('Backend API is unreachable. Ensure FastAPI is running on port 8000.')
    }
  }

  useEffect(() => {
    load()
  }, [])

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setError('')
    setNotice('')
    try {
      const res = await api.saveKeys({
        tavilyApiKey: tavilyKey || undefined,
        geminiApiKey: geminiKey || undefined,
        geminiModel: geminiModel || undefined,
        mongodbUri: mongodbUri || undefined,
      })
      setStatus(res.status)
      setTavilyKey('')
      setGeminiKey('')
      setMongodbUri('')
      setNotice(`Saved securely to backend/.env: ${res.saved.join(', ')}`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save keys.')
    } finally {
      setSaving(false)
    }
  }

  const handleClear = async (keyName: 'TAVILY_API_KEY' | 'GEMINI_API_KEY' | 'MONGODB_URI') => {
    setError('')
    setNotice('')
    try {
      const res = await api.clearKey(keyName)
      setStatus(res.status)
      setNotice(`Cleared ${keyName} from backend/.env.`)
    } catch (err) {
      setError(err instanceof Error ? err.message : `Failed to clear ${keyName}.`)
    }
  }

  const runTest = async (target: 'tavily' | 'gemini') => {
    setTesting(target)
    setError('')
    setNotice('')
    try {
      if (target === 'tavily') {
        const res = await api.testTavily()
        setLatencies((p) => ({ ...p, tavily: res.latencyMs }))
        setNotice(`Tavily healthy (${res.latencyMs}ms) — returned ${res.resultCount} live source(s).`)
      } else {
        const res = await api.testGemini()
        setLatencies((p) => ({ ...p, gemini: res.latencyMs }))
        setNotice(`Gemini healthy (${res.latencyMs}ms) — model "${res.model}" responded.`)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : `${target} health check failed.`)
    } finally {
      setTesting(null)
    }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="mb-1 flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.14em] text-[var(--brand)]">
            <KeyRound className="h-3.5 w-3.5" /> API Health & Keys
          </div>
          <h1 className="font-display text-3xl font-bold">Integrations</h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Masked server-side key management stored in git-ignored <code className="font-mono text-xs">backend/.env</code>.
          </p>
        </div>
        <button type="button" onClick={load} className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-semibold">
          <RefreshCw className="h-3.5 w-3.5" /> Refresh health
        </button>
      </div>

      {error && <ErrorBanner message={error} onRetry={load} />}
      {notice && <SuccessBanner message={notice} />}

      {/* Health Status Strip */}
      <div className="grid gap-4 md:grid-cols-4">
        <div className="card-editorial p-4">
          <div className="flex items-center justify-between text-xs font-semibold">
            <span className="inline-flex items-center gap-1.5"><Activity className="h-4 w-4 text-[var(--brand)]" /> Backend</span>
            {status?.backend?.ok ? <CheckCircle2 className="h-4 w-4 text-[var(--sage)]" /> : <XCircle className="h-4 w-4 text-rose-500" />}
          </div>
          <div className="mt-2 font-display text-lg font-bold">{status?.backend?.ok ? 'Online' : 'Offline'}</div>
          <div className="font-mono text-[10px] text-[var(--text-muted)]">FastAPI · port 8000</div>
        </div>

        <div className="card-editorial p-4">
          <div className="flex items-center justify-between text-xs font-semibold">
            <span className="inline-flex items-center gap-1.5"><Search className="h-4 w-4 text-[var(--brand)]" /> Tavily</span>
            {status?.tavily.configured ? <CheckCircle2 className="h-4 w-4 text-[var(--sage)]" /> : <XCircle className="h-4 w-4 text-[var(--ochre)]" />}
          </div>
          <div className="mt-2 font-display text-lg font-bold">{status?.tavily.configured ? 'Configured' : 'Required'}</div>
          <div className="font-mono text-[10px] text-[var(--text-muted)]">
            {status?.tavily.masked || 'Not set'} {latencies.tavily ? `· ${latencies.tavily}ms` : ''}
          </div>
          <div className="mt-2.5 flex gap-1.5">
            <button type="button" disabled={!status?.tavily.configured || testing === 'tavily'} onClick={() => runTest('tavily')} className="rounded-lg border border-[var(--border-subtle)] px-2.5 py-1 text-[10px] font-semibold disabled:opacity-40">
              {testing === 'tavily' ? <Loader2 className="h-3 w-3 animate-spin" /> : 'Test'}
            </button>
            {status?.tavily.configured && (
              <button type="button" onClick={() => handleClear('TAVILY_API_KEY')} aria-label="Clear Tavily key" className="rounded-lg border border-[var(--border-subtle)] p-1 text-[var(--text-muted)] hover:text-rose-500">
                <Trash2 className="h-3 w-3" />
              </button>
            )}
          </div>
        </div>

        <div className="card-editorial p-4">
          <div className="flex items-center justify-between text-xs font-semibold">
            <span className="inline-flex items-center gap-1.5"><Sparkles className="h-4 w-4 text-[var(--brand)]" /> Gemini</span>
            {status?.gemini.configured ? <CheckCircle2 className="h-4 w-4 text-[var(--sage)]" /> : <XCircle className="h-4 w-4 text-[var(--ochre)]" />}
          </div>
          <div className="mt-2 font-display text-lg font-bold">{status?.gemini.configured ? 'Configured' : 'Not set'}</div>
          <div className="font-mono text-[10px] text-[var(--text-muted)]">
            {status?.gemini.masked || status?.gemini.model} {latencies.gemini ? `· ${latencies.gemini}ms` : ''}
          </div>
          <div className="mt-2.5 flex gap-1.5">
            <button type="button" disabled={!status?.gemini.configured || testing === 'gemini'} onClick={() => runTest('gemini')} className="rounded-lg border border-[var(--border-subtle)] px-2.5 py-1 text-[10px] font-semibold disabled:opacity-40">
              {testing === 'gemini' ? <Loader2 className="h-3 w-3 animate-spin" /> : 'Test'}
            </button>
            {status?.gemini.configured && (
              <button type="button" onClick={() => handleClear('GEMINI_API_KEY')} aria-label="Clear Gemini key" className="rounded-lg border border-[var(--border-subtle)] p-1 text-[var(--text-muted)] hover:text-rose-500">
                <Trash2 className="h-3 w-3" />
              </button>
            )}
          </div>
        </div>

        <div className="card-editorial p-4">
          <div className="flex items-center justify-between text-xs font-semibold">
            <span className="inline-flex items-center gap-1.5"><Database className="h-4 w-4 text-[var(--brand)]" /> Storage</span>
            <CheckCircle2 className="h-4 w-4 text-[var(--sage)]" />
          </div>
          <div className="mt-2 font-display text-lg font-bold">{status?.database.mongodbConfigured ? 'Atlas' : 'SQLite'}</div>
          <div className="font-mono text-[10px] text-[var(--text-muted)]">{status?.database.mode || 'checking...'}</div>
        </div>
      </div>

      {/* Masked Update Form */}
      <form onSubmit={handleSave} className="card-editorial space-y-4 p-6">
        <div className="flex items-start gap-2 rounded-xl bg-[var(--bg-surface-muted)] p-3 text-xs text-[var(--text-secondary)]">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[var(--sage)]" />
          Keys are never returned in full or bundled in frontend code. Leave fields blank to keep existing values.
        </div>
        <div>
          <label className="mb-1 flex justify-between text-xs font-semibold">
            <span>Tavily Search API Key</span>
            <a href="https://app.tavily.com" target="_blank" rel="noreferrer" className="text-[var(--brand)] hover:underline">Get key →</a>
          </label>
          <input type="password" value={tavilyKey} onChange={(e) => setTavilyKey(e.target.value)} placeholder="tvly-..." className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3.5 py-2.5 font-mono text-sm" />
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <label className="mb-1 flex justify-between text-xs font-semibold">
              <span>Google Gemini API Key</span>
              <a href="https://aistudio.google.com/apikey" target="_blank" rel="noreferrer" className="text-[var(--brand)] hover:underline">Get key →</a>
            </label>
            <input type="password" value={geminiKey} onChange={(e) => setGeminiKey(e.target.value)} placeholder="AIzaSy..." className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3.5 py-2.5 font-mono text-sm" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">Model</label>
            <input value={geminiModel} onChange={(e) => setGeminiModel(e.target.value)} className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3.5 py-2.5 font-mono text-sm" />
          </div>
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold">MongoDB Atlas URI (optional)</label>
          <input type="password" value={mongodbUri} onChange={(e) => setMongodbUri(e.target.value)} placeholder="mongodb+srv://..." className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3.5 py-2.5 font-mono text-sm" />
        </div>
        <div className="flex justify-end">
          <button type="submit" disabled={saving} className="btn-ember inline-flex items-center gap-2 rounded-xl px-6 py-2.5 text-sm font-semibold disabled:opacity-60">
            {saving && <Loader2 className="h-4 w-4 animate-spin" />} Save Keys
          </button>
        </div>
      </form>
    </div>
  )
}
