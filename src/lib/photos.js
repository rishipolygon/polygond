// Real photography for research notes. src/lib/photos.json is written by
// `npm run photos` (scripts/photos/fetch.mjs) from each post's `photo:` front
// matter; the image files live in public/photos/. Posts without a photo fall
// back to their monochrome SVG cover.
import manifest from './photos.json'

export function photoFor(slug) {
  const p = manifest[slug]
  if (!p) return null
  return {
    src: `/photos/${slug}.jpg`,
    srcSm: `/photos/${slug}-sm.jpg`,
    alt: p.alt || '',
    focus: p.focus || '50% 50%',
    author: p.author,
    license: p.license,
    page: p.page,
  }
}
