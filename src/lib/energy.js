export const PILLARS = [
  { key: 'oil-gas', label: 'Oil & Gas' },
  { key: 'power', label: 'Power' },
  { key: 'ai-infra', label: 'AI Infra' },
  { key: 'capital', label: 'Capital' },
]

export const pillarLabel = (key) => PILLARS.find((p) => p.key === key)?.label ?? key

// v1 posts have no `pillar` field; map their first matching tag instead.
const TAG_TO_PILLAR = { energy: 'oil-gas', oil: 'oil-gas', gas: 'oil-gas', power: 'power', ai: 'ai-infra', macro: 'capital', credit: 'capital', markets: 'capital' }
export function pillarOf(post) {
  if (post.pillar) return post.pillar
  for (const t of post.tags) if (TAG_TO_PILLAR[t]) return TAG_TO_PILLAR[t]
  return null
}

export const signed = (v, digits = 2) => `${v > 0 ? '+' : ''}${v.toFixed(digits)}%`
