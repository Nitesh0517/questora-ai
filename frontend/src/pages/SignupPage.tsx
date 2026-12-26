import { Loader2 } from 'lucide-react'
import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { api } from '../services/api'

export function SignupPage() {
  const { setSession } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    password: '',
    college: '',
    educationLevel: '2nd Year B.Tech CSE',
    technicalSkills: 'React, Python, FastAPI',
    languages: 'Python, TypeScript',
    preferredDomains: 'AI Agents, Web Platforms',
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      const res = await api.signup({
        fullName: form.fullName,
        email: form.email,
        password: form.password,
        college: form.college,
        educationLevel: form.educationLevel,
        technicalSkills: form.technicalSkills.split(',').map((s) => s.trim()).filter(Boolean),
        languages: form.languages.split(',').map((s) => s.trim()).filter(Boolean),
        preferredDomains: form.preferredDomains.split(',').map((s) => s.trim()).filter(Boolean),
      })
      setSession(res.token, res.user)
      navigate('/profile')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Signup failed.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
      <div className="card-editorial space-y-6 p-7">
        <div>
          <h1 className="font-display text-3xl font-bold">Create your profile</h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">Your skills power event matching and complementary team discovery.</p>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <input required value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} placeholder="Full name" className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3.5 py-2.5 text-sm" />
            <input required type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="Email address" className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3.5 py-2.5 text-sm" />
            <input required type="password" minLength={6} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder="Password (min 6 chars)" className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3.5 py-2.5 text-sm" />
            <input value={form.college} onChange={(e) => setForm({ ...form, college: e.target.value })} placeholder="College / Organisation" className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3.5 py-2.5 text-sm" />
          </div>
          <input value={form.technicalSkills} onChange={(e) => setForm({ ...form, technicalSkills: e.target.value })} placeholder="Technical skills (comma-separated)" className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3.5 py-2.5 text-sm" />
          <input value={form.languages} onChange={(e) => setForm({ ...form, languages: e.target.value })} placeholder="Languages (comma-separated)" className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3.5 py-2.5 text-sm" />
          <input value={form.preferredDomains} onChange={(e) => setForm({ ...form, preferredDomains: e.target.value })} placeholder="Preferred domains (comma-separated)" className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3.5 py-2.5 text-sm" />
          {error && <p className="text-xs font-medium text-rose-600">{error}</p>}
          <div className="flex items-center justify-between pt-2">
            <Link to="/login" className="text-xs font-semibold text-[var(--text-muted)] hover:text-[var(--brand)]">Already have an account?</Link>
            <button type="submit" disabled={loading} className="btn-ember inline-flex items-center gap-2 rounded-xl px-6 py-2.5 text-sm font-semibold">
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              Create account
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
