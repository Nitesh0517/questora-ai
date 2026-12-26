import { Save } from 'lucide-react'
import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { EstimatedPill, RoleBadge } from '../components/Badges'
import { useAuth } from '../context/AuthContext'
import { estimateSkillProfileFromTags } from '../data/demoData'
import { api } from '../services/api'

export function ProfilePage() {
  const { user, refreshUser } = useAuth()
  const [fullName, setFullName] = useState(user?.fullName || '')
  const [college, setCollege] = useState(user?.college || '')
  const [skillsText, setSkillsText] = useState((user?.technicalSkills || ['React', 'Python', 'FastAPI']).join(', '))
  const [langsText, setLangsText] = useState((user?.languages || ['Python', 'TypeScript']).join(', '))
  const [visibilityConsent, setVisibilityConsent] = useState(user?.visibilityConsent ?? true)
  const [contactConsent, setContactConsent] = useState(user?.contactConsent ?? false)
  const [msg, setMsg] = useState('')

  const estimated = estimateSkillProfileFromTags(
    skillsText.split(',').map((s) => s.trim()).filter(Boolean),
    langsText.split(',').map((s) => s.trim()).filter(Boolean)
  )

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user) return
    await api.updateProfile({
      fullName,
      college,
      technicalSkills: skillsText.split(',').map((s) => s.trim()).filter(Boolean),
      languages: langsText.split(',').map((s) => s.trim()).filter(Boolean),
      visibilityConsent,
      contactConsent,
    })
    await refreshUser()
    setMsg('Profile saved to database.')
    setTimeout(() => setMsg(''), 3000)
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-[var(--brand)]">Identity</p>
          <div className="mt-1 flex items-center gap-2.5">
            <h1 className="font-display text-3xl font-bold">Profile</h1>
            {user && <RoleBadge role={user.role} />}
          </div>
        </div>
        {!user && (
          <Link to="/signup" className="btn-ember rounded-xl px-4 py-2 text-xs font-semibold">
            Sign up to persist profile
          </Link>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <form onSubmit={handleSave} className="card-editorial space-y-4 p-6 lg:col-span-7">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold">Full name</label>
              <input value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Your name" className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">College / Organisation</label>
              <input value={college} onChange={(e) => setCollege(e.target.value)} placeholder="Institute" className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3 py-2 text-sm" />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">Technical skills (comma-separated)</label>
            <input value={skillsText} onChange={(e) => setSkillsText(e.target.value)} className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">Programming languages (comma-separated)</label>
            <input value={langsText} onChange={(e) => setLangsText(e.target.value)} className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3 py-2 text-sm" />
          </div>
          <div className="space-y-2 rounded-xl bg-[var(--bg-surface-muted)] p-4 text-xs">
            <label className="flex items-center justify-between">
              <span>Visible in Team Finder recommendations</span>
              <input type="checkbox" checked={visibilityConsent} onChange={(e) => setVisibilityConsent(e.target.checked)} className="h-4 w-4 accent-[#de4a24]" />
            </label>
            <label className="flex items-center justify-between">
              <span>Allow contact details sharing with accepted teammates</span>
              <input type="checkbox" checked={contactConsent} onChange={(e) => setContactConsent(e.target.checked)} className="h-4 w-4 accent-[#de4a24]" />
            </label>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[var(--sage)]">{msg}</span>
            <button type="submit" disabled={!user} className="btn-ember inline-flex items-center gap-2 rounded-xl px-5 py-2 text-sm font-semibold disabled:opacity-45">
              <Save className="h-4 w-4" /> Save
            </button>
          </div>
        </form>

        <div className="card-editorial space-y-4 p-6 lg:col-span-5">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold">Skill Summary</h2>
            <EstimatedPill />
          </div>
          <div className="space-y-3">
            {estimated.map((item) => (
              <div key={item.category}>
                <div className="mb-1 flex justify-between text-xs">
                  <span className="font-semibold">{item.category}</span>
                  <span className="font-mono text-[var(--text-muted)]">{item.level}</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-[var(--bg-surface-muted)]">
                  <div className="h-full rounded-full bg-[var(--brand)] transition-all" style={{ width: `${item.score}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
