import { ReactNode } from 'react'
import { clsx } from 'clsx'
import { Loader2 } from 'lucide-react'

// ─── ResultCard ───────────────────────────────────────────────────────────
interface ResultCardProps {
  label: string
  value: string | number
  unit?: string
  highlight?: boolean
  className?: string
}
export function ResultCard({ label, value, unit, highlight, className }: ResultCardProps) {
  return (
    <div className={clsx(
      'rounded-lg border p-4 transition-all',
      highlight
        ? 'border-primary-600 bg-primary-900/30'
        : 'border-dark-500 bg-dark-700/50',
      className
    )}>
      <p className="metric-label mb-1">{label}</p>
      <p className={clsx('font-mono text-xl font-bold', highlight ? 'text-primary-300' : 'text-primary-200')}>
        {typeof value === 'number' ? formatNumber(value) : value}
        {unit && <span className="ml-1 text-sm font-normal text-primary-600">{unit}</span>}
      </p>
    </div>
  )
}

// ─── SectionHeader ─────────────────────────────────────────────────────────
interface SectionHeaderProps {
  title: string
  subtitle?: string
  icon?: ReactNode
  children?: ReactNode
}
export function SectionHeader({ title, subtitle, icon, children }: SectionHeaderProps) {
  return (
    <div className="mb-6 flex items-start justify-between">
      <div className="flex items-center gap-3">
        {icon && (
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary-900/50 border border-primary-800">
            {icon}
          </div>
        )}
        <div>
          <h1 className="text-xl font-bold text-primary-100">{title}</h1>
          {subtitle && <p className="mt-0.5 text-sm text-primary-600">{subtitle}</p>}
        </div>
      </div>
      {children}
    </div>
  )
}

// ─── FormField ─────────────────────────────────────────────────────────────
interface FormFieldProps {
  label: string
  error?: string
  hint?: string
  children: ReactNode
  required?: boolean
}
export function FormField({ label, error, hint, children, required }: FormFieldProps) {
  return (
    <div>
      <label className="label">
        {label} {required && <span className="text-primary-500">*</span>}
      </label>
      {children}
      {hint && !error && <p className="mt-1 text-[11px] text-primary-700">{hint}</p>}
      {error && <p className="mt-1 text-[11px] text-red-400">{error}</p>}
    </div>
  )
}

// ─── LoadingSpinner ─────────────────────────────────────────────────────────
export function LoadingSpinner({ size = 20, className }: { size?: number; className?: string }) {
  return <Loader2 size={size} className={clsx('animate-spin text-primary-500', className)} />
}

// ─── EmptyState ─────────────────────────────────────────────────────────────
export function EmptyState({ icon, title, description }: { icon: ReactNode; title: string; description: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-dark-700 text-primary-700">
        {icon}
      </div>
      <p className="text-base font-semibold text-primary-400">{title}</p>
      <p className="mt-1 text-sm text-primary-700">{description}</p>
    </div>
  )
}

// ─── Badge ─────────────────────────────────────────────────────────────────
interface BadgeProps {
  children: ReactNode
  variant?: 'green' | 'red' | 'yellow' | 'blue' | 'gray'
}
export function Badge({ children, variant = 'green' }: BadgeProps) {
  const styles = {
    green: 'bg-primary-900/60 text-primary-300 border-primary-800',
    red: 'bg-red-950/60 text-red-400 border-red-900',
    yellow: 'bg-yellow-950/60 text-yellow-400 border-yellow-900',
    blue: 'bg-blue-950/60 text-blue-400 border-blue-900',
    gray: 'bg-dark-600 text-primary-600 border-dark-500',
  }
  return (
    <span className={clsx('inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold', styles[variant])}>
      {children}
    </span>
  )
}

// ─── InfoBox ───────────────────────────────────────────────────────────────
export function InfoBox({ children, title }: { children: ReactNode; title?: string }) {
  return (
    <div className="rounded-lg border border-primary-900 bg-primary-950/30 p-4">
      {title && <p className="mb-2 text-xs font-bold uppercase tracking-wider text-primary-600">{title}</p>}
      <div className="text-sm text-primary-500">{children}</div>
    </div>
  )
}

// ─── Tabs ──────────────────────────────────────────────────────────────────
interface TabsProps {
  tabs: { id: string; label: string }[]
  active: string
  onChange: (id: string) => void
}
export function Tabs({ tabs, active, onChange }: TabsProps) {
  return (
    <div className="flex border-b border-dark-600">
      {tabs.map((tab) => (
        <button
          key={tab.id}
          onClick={() => onChange(tab.id)}
          className={clsx(
            'px-4 py-2.5 text-sm font-medium transition-all',
            active === tab.id ? 'tab-active' : 'tab-inactive'
          )}
        >
          {tab.label}
        </button>
      ))}
    </div>
  )
}

// ─── ExportButton ──────────────────────────────────────────────────────────
import { Download } from 'lucide-react'
import { exportApi } from '@/services/api'
import toast from 'react-hot-toast'

export function ExportButton({ data, filename }: { data: object; filename: string }) {
  const handleExport = async (format: 'json' | 'csv') => {
    try {
      const blob = format === 'json'
        ? await exportApi.toJson(data, filename)
        : await exportApi.toCsv(data, filename)
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `${filename}.${format}`
      a.click()
      URL.revokeObjectURL(url)
      toast.success(`Exported as ${format.toUpperCase()}`)
    } catch {
      toast.error('Export failed')
    }
  }

  return (
    <div className="flex gap-2">
      <button onClick={() => handleExport('json')} className="btn-ghost text-xs">
        <Download size={12} /> JSON
      </button>
      <button onClick={() => handleExport('csv')} className="btn-ghost text-xs">
        <Download size={12} /> CSV
      </button>
    </div>
  )
}

// ─── Helpers ───────────────────────────────────────────────────────────────
function formatNumber(n: number): string {
  if (n === 0) return '0'
  const abs = Math.abs(n)
  if (abs >= 1e6 || (abs < 1e-4 && abs > 0)) return n.toExponential(4)
  if (abs >= 100) return n.toFixed(3)
  if (abs >= 1) return n.toFixed(4)
  return n.toFixed(6)
}
