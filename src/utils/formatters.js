export function formatRelativeTime(dateInput) {
  const date = new Date(dateInput)
  if (Number.isNaN(date.getTime())) return ''
  const diffMs = Date.now() - date.getTime()
  if (diffMs <= 0) return 'Just now'
  const diffSec = Math.floor(diffMs / 1000)
  if (diffSec < 60) return 'Just now'
  const diffMin = Math.floor(diffSec / 60)
  if (diffMin < 60) return `${diffMin}m`
  const diffHr = Math.floor(diffMin / 60)
  if (diffHr < 24) return `${diffHr}h`
  const diffDay = Math.floor(diffHr / 24)
  if (diffDay < 7) return `${diffDay}d`
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

export function getInitials(name = '') {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((n) => n[0].toUpperCase())
    .join('')
}

function escapeXml(value = '') {
  return String(value).replace(/[&<>"']/g, (char) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[char])
}

export function createSvgCover(bg1, bg2, label = '') {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="320" viewBox="0 0 1200 320">
    <defs>
      <linearGradient id="g" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="${escapeXml(bg1)}"/>
        <stop offset="100%" stop-color="${escapeXml(bg2)}"/>
      </linearGradient>
    </defs>
    <rect width="1200" height="320" fill="url(#g)"/>
    <circle cx="980" cy="60" r="180" fill="rgba(255,255,255,0.08)"/>
    <circle cx="180" cy="280" r="140" fill="rgba(255,255,255,0.06)"/>
    <text x="60" y="270" font-family="system-ui, sans-serif" font-size="28" font-weight="600" fill="rgba(255,255,255,0.35)">${escapeXml(label)}</text>
  </svg>`
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`
}

export function createPostIllustration(title, subtitle, accent = '#0a66c2') {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="460" viewBox="0 0 900 460">
    <defs>
      <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#f0f7ff"/>
        <stop offset="100%" stop-color="#e0edff"/>
      </linearGradient>
    </defs>
    <rect width="900" height="460" fill="url(#bg)"/>
    <rect x="48" y="48" width="804" height="364" rx="20" fill="#ffffff" stroke="#cbd5e1" stroke-width="2"/>
    <rect x="84" y="88" width="120" height="12" rx="6" fill="${escapeXml(accent)}"/>
    <text x="84" y="155" font-family="system-ui, sans-serif" font-size="34" font-weight="700" fill="#0f172a">${escapeXml(title)}</text>
    <text x="84" y="205" font-family="system-ui, sans-serif" font-size="20" fill="#475569">${escapeXml(subtitle)}</text>
    <rect x="84" y="255" width="220" height="110" rx="12" fill="#f8fafc" stroke="#e2e8f0"/>
    <rect x="334" y="255" width="220" height="110" rx="12" fill="#f8fafc" stroke="#e2e8f0"/>
    <rect x="584" y="255" width="220" height="110" rx="12" fill="#eef5fc" stroke="#bfdbfe"/>
    <text x="110" y="305" font-family="system-ui, sans-serif" font-size="26" font-weight="700" fill="${escapeXml(accent)}">99.98%</text>
    <text x="110" y="335" font-family="system-ui, sans-serif" font-size="14" fill="#64748b">Uptime &amp; Reliability</text>
    <text x="360" y="305" font-family="system-ui, sans-serif" font-size="26" font-weight="700" fill="#0f172a">3.4x</text>
    <text x="360" y="335" font-family="system-ui, sans-serif" font-size="14" fill="#64748b">Faster Release Cycle</text>
    <text x="610" y="305" font-family="system-ui, sans-serif" font-size="26" font-weight="700" fill="${escapeXml(accent)}">42k+</text>
    <text x="610" y="335" font-family="system-ui, sans-serif" font-size="14" fill="#64748b">Active Engineers</text>
  </svg>`
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`
}
