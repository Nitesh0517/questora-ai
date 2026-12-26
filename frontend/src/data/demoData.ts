/**
 * Heuristic skill-category mapping from self-reported skills/languages.
 * Clearly labeled in the UI as an estimated profile until validated.
 */
export function estimateSkillProfileFromTags(skills: string[], languages: string[]) {
  const normalized = [...skills, ...languages].map((s) => s.toLowerCase())
  const hasAny = (keywords: string[]) => keywords.filter((k) => normalized.some((n) => n.includes(k)))

  const buckets = [
    { category: 'Frontend Development', keys: ['react', 'next', 'vue', 'tailwind', 'html', 'css', 'javascript', 'typescript'] },
    { category: 'Backend Development', keys: ['python', 'fastapi', 'node', 'express', 'django', 'flask', 'java', 'go', 'api'] },
    { category: 'Database & Storage', keys: ['mongo', 'sql', 'postgres', 'redis', 'firebase', 'sqlite'] },
    { category: 'AI / ML & Agents', keys: ['ai', 'ml', 'pytorch', 'gemini', 'llm', 'rag', 'tavily', 'agent', 'nlp'] },
    { category: 'Game Development', keys: ['unity', 'godot', 'unreal', 'c#', 'gdscript', 'blender', 'game'] },
    { category: 'Hardware / IoT', keys: ['arduino', 'esp32', 'pcb', 'robotics', 'c++', 'sensor', 'iot'] },
  ]

  return buckets.map((b) => {
    const matched = hasAny(b.keys)
    const count = matched.length
    const level: 'Beginner' | 'Intermediate' | 'Strong' =
      count >= 3 ? 'Strong' : count >= 1 ? 'Intermediate' : 'Beginner'
    const score = Math.min(95, count === 0 ? 22 : count === 1 ? 48 : count === 2 ? 68 : 78 + Math.min(17, (count - 3) * 6))
    return { category: b.category, level, score, evidenceSkills: matched }
  })
}
