// Energy TLDR: card decks. Daily and weekly briefs are written by the scheduled routine
// (autopilot/routines/energy-tldr.md) from the terminal's own data; lessons are evergreen.
const files = import.meta.glob('../tldr/**/*.json', { eager: true, import: 'default' })
export const decks = Object.values(files).filter((d) => d?.id && Array.isArray(d.cards))
export const briefs = decks.filter((d) => d.kind === 'daily' || d.kind === 'weekly').sort((a, b) => (b.date + b.kind).localeCompare(a.date + a.kind))
export const lessons = decks.filter((d) => d.kind === 'lesson').sort((a, b) => a.title.localeCompare(b.title))
export const deckById = (id) => decks.find((d) => d.id === id) || null
export const latestBrief = () => briefs[0] || null
// one lesson a day, in rotation
export const lessonOfDay = (t = Date.now()) => (lessons.length ? lessons[Math.floor(t / 864e5) % lessons.length] : null)
