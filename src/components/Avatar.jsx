import { useState } from 'react'
import { getInitials } from '../utils/formatters'

const COLORS = [
  'bg-blue-600',
  'bg-indigo-600',
  'bg-sky-600',
  'bg-cyan-700',
  'bg-slate-700',
  'bg-teal-600',
]

function pickColor(name = '') {
  let hash = 0
  for (let i = 0; i < name.length; i += 1) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash)
  }
  return COLORS[Math.abs(hash) % COLORS.length]
}

const SIZES = {
  xs: 'w-7 h-7 text-xs',
  sm: 'w-9 h-9 text-xs',
  md: 'w-12 h-12 text-sm',
  profile: 'w-24 h-24 sm:w-32 sm:h-32 text-2xl sm:text-3xl',
  lg: 'w-16 h-16 text-lg',
  xl: 'w-28 h-28 text-2xl',
}

export default function Avatar({ user, size = 'md', className = '' }) {
  const [failed, setFailed] = useState(false)
  const name = user?.name || 'User'
  const sizeClass = SIZES[size] || SIZES.md

  if (user?.avatar && !failed) {
    return (
      <img
        src={user.avatar}
        alt={name}
        loading="lazy"
        onError={() => setFailed(true)}
        className={`${sizeClass} rounded-full object-cover border border-slate-200 shrink-0 ${className}`}
      />
    )
  }

  return (
    <div
      className={`${sizeClass} ${pickColor(name)} rounded-full flex items-center justify-center text-white font-semibold select-none shrink-0 ${className}`}
      aria-label={name}
    >
      {getInitials(name)}
    </div>
  )
}
