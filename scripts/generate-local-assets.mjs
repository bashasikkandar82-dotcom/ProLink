// Regenerates the deterministic local SVG assets used by the demo seed.
// Usage: node scripts/generate-local-assets.mjs
import fs from 'node:fs'
import path from 'node:path'

const root = process.cwd()
const out = (...parts) => path.join(root, 'public', 'assets', ...parts)
const write = (...parts) => {
  const file = out(...parts)
  fs.mkdirSync(path.dirname(file), { recursive: true })
  return file
}

const esc = (value) => String(value).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]))
const initials = (name) => String(name).split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join('').toUpperCase()

const avatarNames = {
  5: 'Sarah Chen', 12: 'Daniel Kim', 13: 'Noah Williams', 16: 'Emily Rodriguez',
  22: 'Ethan Patel', 24: 'Mia Thompson', 29: 'Sophia Lee', 32: 'Priya Sharma',
  33: 'Liam Nguyen', 43: 'Hannah Davis', 44: 'Zoe Wilson', 45: 'Ava Martinez',
  47: 'Alex Morgan', 48: 'Lina Park', 49: 'Olivia Brown', 51: 'Benjamin Carter',
  53: 'Marcus Johnson', 57: 'Lucas Silva', 59: 'Ryan Gupta', 68: 'James Okafor',
}

const avatarPalette = [
  ['#0a66c2', '#004182'], ['#7c3aed', '#4c1d95'], ['#0891b2', '#0e7490'],
  ['#059669', '#065f46'], ['#d97706', '#92400e'], ['#db2777', '#9d174d'],
  ['#4f46e5', '#312e81'], ['#0284c7', '#075985'],
]

Object.entries(avatarNames).forEach(([num, name], i) => {
  const [from, to] = avatarPalette[i % avatarPalette.length]
  const seed = Number(num)
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" role="img" aria-label="${esc(name)}">
  <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop stop-color="${from}"/><stop offset="1" stop-color="${to}"/></linearGradient></defs>
  <rect width="200" height="200" rx="100" fill="url(#g)"/>
  <circle cx="${30 + (seed % 60)}" cy="${170 - (seed % 40)}" r="62" fill="#ffffff" opacity="0.08"/>
  <circle cx="${170 - (seed % 50)}" cy="${35 + (seed % 30)}" r="48" fill="#ffffff" opacity="0.10"/>
  <text x="100" y="100" text-anchor="middle" dominant-baseline="central" fill="#ffffff" font-family="Arial,Helvetica,sans-serif" font-size="72" font-weight="700" letter-spacing="2">${esc(initials(name))}</text>
</svg>`
  fs.writeFileSync(write('avatars', `avatar-${num}.svg`), svg)
})

const coverPalette = [
  ['#0a66c2', '#38bdf8'], ['#312e81', '#818cf8'], ['#064e3b', '#34d399'],
  ['#7c2d12', '#fb923c'], ['#831843', '#f472b6'], ['#0f172a', '#64748b'],
  ['#1e3a8a', '#60a5fa'], ['#4c1d95', '#c084fc'],
]
const makeCover = (label, i) => {
  const [from, to] = coverPalette[i % coverPalette.length]
  const wave = 90 + (i % 5) * 14
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 320" role="img" aria-label="${esc(label)} cover">
  <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop stop-color="${from}"/><stop offset="1" stop-color="${to}"/></linearGradient></defs>
  <rect width="1200" height="320" fill="url(#g)"/>
  <circle cx="${170 + (i % 6) * 140}" cy="${110 + (i % 4) * 30}" r="${wave}" fill="#ffffff" opacity="0.10"/>
  <circle cx="${980 - (i % 5) * 90}" cy="${220 - (i % 3) * 40}" r="120" fill="#ffffff" opacity="0.08"/>
  <path d="M0 260 C 240 ${180 + (i % 4) * 20}, 420 330, 680 220 S 1040 150, 1200 250 L1200 320 L0 320 Z" fill="#ffffff" opacity="0.12"/>
  <text x="48" y="278" fill="#ffffff" opacity="0.78" font-family="Arial,Helvetica,sans-serif" font-size="26" font-weight="700" letter-spacing="3">${esc(label).toUpperCase()}</text>
</svg>`
}
for (let i = 1; i <= 20; i += 1) fs.writeFileSync(write('covers', `cover-${i}.svg`), makeCover(`ProLink ${i}`, i - 1))
for (let i = 1; i <= 14; i += 1) fs.writeFileSync(write('covers', `cover-company-${i}.svg`), makeCover(`Company ${i}`, i + 2))

const companies = [
  ['horizon-labs', 'Horizon Labs', '#0a66c2', 'HL'],
  ['stripe', 'Stripe', '#635bff', 'S'],
  ['microsoft', 'Microsoft', '#0078d4', 'M'],
  ['spotify', 'Spotify', '#1db954', 'SP'],
  ['aws', 'AWS', '#ff9900', 'AWS'],
  ['vercel', 'Vercel', '#111827', 'V'],
  ['figma', 'Figma', '#f24e1e', 'F'],
  ['google-cloud', 'Google Cloud', '#4285f4', 'GC'],
  ['atlassian', 'Atlassian', '#0052cc', 'AT'],
  ['uber', 'Uber', '#111111', 'U'],
  ['lumina-ai', 'Lumina AI', '#7c3aed', 'LA'],
  ['shopify', 'Shopify', '#95bf47', 'SH'],
  ['hubspot', 'HubSpot', '#ff7a59', 'HS'],
  ['netflix', 'Netflix', '#e50914', 'N'],
]
for (const [slug, name, color, mark] of companies) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" role="img" aria-label="${esc(name)} logo">
  <rect width="200" height="200" rx="36" fill="${color}"/>
  <circle cx="160" cy="42" r="48" fill="#ffffff" opacity="0.10"/>
  <text x="100" y="100" text-anchor="middle" dominant-baseline="central" fill="#ffffff" font-family="Arial,Helvetica,sans-serif" font-size="${mark.length > 2 ? 48 : 64}" font-weight="700" letter-spacing="1">${esc(mark)}</text>
</svg>`
  fs.writeFileSync(write('logos', `${slug}.svg`), svg)
}
fs.writeFileSync(write('logos', 'default.svg'), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" role="img" aria-label="Company logo">
  <rect width="200" height="200" rx="36" fill="#e8f1fb"/>
  <path d="M50 132 V68 h50 a32 32 0 0 1 0 64 H50" fill="none" stroke="#0a66c2" stroke-width="18" stroke-linejoin="round"/>
</svg>`)

for (let i = 1; i <= 33; i += 1) {
  const [from, to] = coverPalette[(i + 1) % coverPalette.length]
  const animated = i === 33
  const style = animated
    ? '<style>.a{animation:float 3s ease-in-out infinite}.b{animation:float 4s ease-in-out infinite reverse}@keyframes float{0%,100%{transform:translateY(0)}50%{transform:translateY(-24px)}}</style>'
    : ''
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 700" role="img" aria-label="Local demo post illustration ${i}">
  ${style}
  <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop stop-color="${from}"/><stop offset="1" stop-color="${to}"/></linearGradient></defs>
  <rect width="1200" height="700" fill="url(#g)"/>
  <circle class="a" cx="${240 + (i % 5) * 130}" cy="210" r="${90 + (i % 4) * 30}" fill="#ffffff" opacity="0.12"/>
  <circle class="b" cx="${760 + (i % 4) * 80}" cy="470" r="${110 + (i % 3) * 40}" fill="#ffffff" opacity="0.10"/>
  <rect x="100" y="120" width="${420 + (i % 6) * 70}" height="460" rx="48" fill="#ffffff" opacity="0.12"/>
  <rect x="140" y="170" width="${300 + (i % 5) * 50}" height="22" rx="11" fill="#ffffff" opacity="0.34"/>
  <rect x="140" y="220" width="${360 + (i % 4) * 40}" height="22" rx="11" fill="#ffffff" opacity="0.24"/>
  <rect x="140" y="270" width="${250 + (i % 7) * 30}" height="22" rx="11" fill="#ffffff" opacity="0.18"/>
  ${animated ? '<circle cx="920" cy="200" r="78" fill="#ffffff" opacity="0.90"/><path d="M905 165 L955 200 L905 235 Z" fill="#0a66c2"/>' : '<circle cx="920" cy="200" r="62" fill="#ffffff" opacity="0.28"/>'}
  <text x="100" y="650" fill="#ffffff" opacity="0.75" font-family="Arial,Helvetica,sans-serif" font-size="28" font-weight="700" letter-spacing="3">PROLINK DEMO</text>
</svg>`
  fs.writeFileSync(write('posts', `post-${String(i).padStart(2, '0')}.svg`), svg)
}

console.log('Local demo assets generated in public/assets')
