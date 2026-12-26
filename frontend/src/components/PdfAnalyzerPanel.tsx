import { FileText, FileUp, Loader2, Send } from 'lucide-react'
import React, { useEffect, useState } from 'react'
import { api } from '../services/api'
import type { PdfCitation, PdfDocumentRecord } from '../types'
import { EmptyState, ErrorBanner, SuccessBanner } from './Feedback'

export function PdfAnalyzerPanel({ eventId = 'evt-ai-agent-hackathon' }: { eventId?: string }) {
  const [docs, setDocs] = useState<PdfDocumentRecord[]>([])
  const [activeId, setActiveId] = useState<string>('')
  const [uploading, setUploading] = useState(false)
  const [question, setQuestion] = useState('What are the eligibility criteria, team size limits, and deadlines?')
  const [asking, setAsking] = useState(false)
  const [answer, setAnswer] = useState<{ text: string; citations: PdfCitation[]; provider: string } | null>(null)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const loadDocs = async () => {
    try {
      const res = await api.listDocuments()
      setDocs(res.documents)
      if (!activeId && res.documents[0]) setActiveId(res.documents[0].id)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load documents.')
    }
  }

  useEffect(() => {
    loadDocs()
  }, [])

  const activeDoc = docs.find((d) => d.id === activeId) || docs[0]

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setUploading(true)
    setError('')
    setNotice('')
    try {
      const created = await api.uploadPdf(file, eventId)
      setDocs((prev) => [created, ...prev])
      setActiveId(created.id)
      setAnswer(null)
      setNotice(`Indexed ${created.filename} (${created.pageCount} page(s)).`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'PDF upload failed.')
    } finally {
      setUploading(false)
      e.target.value = ''
    }
  }

  const handleAsk = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!activeDoc || !question.trim()) return
    setAsking(true)
    setError('')
    try {
      const res = await api.askDocument(activeDoc.id, question.trim())
      setAnswer({ text: res.answer, citations: res.citations, provider: res.provider })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Query failed.')
    } finally {
      setAsking(false)
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-display text-lg font-bold">Evidence-Grounded PDF Rulebook Analyzer</h3>
          <p className="text-xs text-[var(--text-muted)]">
            Extracts deadlines, eligibility, team size & submission rules with exact page citations (`pypdf`).
          </p>
        </div>
        <label className="btn-ember inline-flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold">
          {uploading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <FileUp className="h-3.5 w-3.5" />}
          {uploading ? 'Parsing PDF...' : 'Upload PDF'}
          <input type="file" accept="application/pdf" className="hidden" onChange={handleFile} />
        </label>
      </div>

      {error && <ErrorBanner message={error} onRetry={loadDocs} />}
      {notice && <SuccessBanner message={notice} />}

      {!activeDoc ? (
        <EmptyState
          icon={FileText}
          title="No rulebook PDF uploaded yet"
          description="Upload an event guideline PDF to extract cited eligibility rules, deadlines, and submission criteria."
        />
      ) : (
        <div className="grid gap-4 lg:grid-cols-12">
          <div className="space-y-3 lg:col-span-5">
            <select
              aria-label="Select uploaded PDF"
              value={activeDoc.id}
              onChange={(e) => {
                setActiveId(e.target.value)
                setAnswer(null)
              }}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3 py-2 text-xs font-semibold"
            >
              {docs.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.filename} ({d.pageCount}p)
                </option>
              ))}
            </select>

            <div className="space-y-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] p-4 text-xs">
              {(
                [
                  ['Eligibility Rules', activeDoc.summary.eligibility],
                  ['Deadlines', activeDoc.summary.deadlines],
                  ['Team Size', activeDoc.summary.teamSize],
                  ['Submission Requirements', activeDoc.summary.submission],
                ] as const
              ).map(([label, list]) => (
                <div key={label}>
                  <div className="font-semibold text-[var(--text-primary)]">{label}</div>
                  {list && list.length > 0 ? (
                    <ul className="mt-1 space-y-1 text-[11px] text-[var(--text-secondary)]">
                      {list.slice(0, 2).map((c, idx) => (
                        <li key={idx}>
                          <span className="mr-1 rounded bg-[var(--brand-soft)] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[var(--brand)]">
                            p.{c.page}
                          </span>
                          {c.excerpt}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-0.5 text-[11px] italic text-[var(--text-muted)]">Not explicitly found in extracted text.</p>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="flex flex-col space-y-3 lg:col-span-7">
            <form onSubmit={handleAsk} className="flex gap-2">
              <input
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder="Ask a question about this PDF..."
                className="flex-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3.5 py-2 text-xs"
              />
              <button
                type="submit"
                disabled={asking}
                className="btn-ink inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold disabled:opacity-60"
              >
                {asking ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
                Ask
              </button>
            </form>

            {answer ? (
              <div className="space-y-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] p-4">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-bold uppercase tracking-wider text-[var(--sage)]">Evidence-Grounded Answer</span>
                  <span className="font-mono text-[var(--text-muted)]">{answer.provider}</span>
                </div>
                <p className="whitespace-pre-wrap text-xs leading-relaxed text-[var(--text-primary)]">{answer.text}</p>
                {answer.citations.length > 0 && (
                  <div className="space-y-1.5 border-t border-[var(--border-subtle)] pt-3">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">Cited Pages</div>
                    {answer.citations.map((c, i) => (
                      <div key={i} className="rounded-lg bg-[var(--bg-surface)] px-2.5 py-1.5 text-[11px] text-[var(--text-secondary)]">
                        <span className="mr-1.5 font-mono font-bold text-[var(--brand)]">[Page {c.page}]</span>
                        {c.excerpt}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-[var(--border-subtle)] p-6 text-center text-xs text-[var(--text-muted)]">
                Ask any eligibility or rule question — answers cite exact pages and never guess missing details.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
