import { Loader2 } from 'lucide-react'
import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { api } from '../services/api'

export function LoginPage() {
  const { setSession } = useAuth()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      const res = await api.login(email, password)
      setSession(res.token, res.user)
      navigate('/events')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign in failed.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="mx-auto max-w-md px-4 py-14">
      <div className="card-editorial space-y-6 p-7">
        <div>
          <h1 className="font-display text-2xl font-bold">Sign in to EventPilot</h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">Pick up your saved events, readiness plan, and agent runs.</p>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email address" className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3.5 py-2.5 text-sm" />
          <input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password" className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3.5 py-2.5 text-sm" />
          {error && <p className="text-xs font-medium text-rose-600">{error}</p>}
          <button type="submit" disabled={loading} className="btn-ember flex w-full items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-semibold">
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            Sign in
          </button>
        </form>
        <p className="text-center text-xs text-[var(--text-muted)]">
          New here? <Link to="/signup" className="font-semibold text-[var(--brand)] hover:underline">Create an account</Link>
        </p>
      </div>
    </div>
  )
}
