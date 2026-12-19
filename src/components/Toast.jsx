import { CheckCircle2, Info, XCircle } from 'lucide-react'
import { useApp } from '../context/AppContext'

export default function Toast() {
  const { toast } = useApp()
  if (!toast) return null

  const styles = {
    success: 'bg-slate-900 text-white',
    info: 'bg-slate-800 text-white',
    error: 'bg-rose-600 text-white',
  }
  const Icon = toast.type === 'error' ? XCircle : toast.type === 'info' ? Info : CheckCircle2

  return (
    <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[60] px-4 w-full max-w-md pointer-events-none">
      <div
        className={`${styles[toast.type] || styles.success} pointer-events-auto mx-auto flex items-center gap-3 px-4 py-3 rounded-lg shadow-lg border border-white/10`}
        role="status"
        aria-live="polite"
      >
        <Icon className="w-5 h-5 shrink-0" />
        <p className="text-sm font-medium">{toast.message}</p>
      </div>
    </div>
  )
}
