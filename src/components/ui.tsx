import {
  Children,
  useEffect,
  useRef,
  type ButtonHTMLAttributes,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from 'react'
import { createPortal } from 'react-dom'
import { ArrowLeft, Check, Info, Loader2, TriangleAlert, X, type LucideIcon } from 'lucide-react'
import { Link } from 'react-router-dom'
import { cn, initials } from '../lib/utils'

/* ---------------------------------- Button --------------------------------- */

type ButtonVariant = 'primary' | 'secondary' | 'soft' | 'ghost' | 'danger'
type ButtonSize = 'sm' | 'md' | 'lg'

const buttonVariants: Record<ButtonVariant, string> = {
  primary: 'bg-brand-600 text-white hover:bg-brand-700 active:bg-brand-800',
  secondary: 'border border-line bg-white text-ink hover:border-brand-300 hover:bg-brand-50',
  soft: 'bg-brand-50 text-brand-700 hover:bg-brand-100',
  ghost: 'text-brand-700 hover:bg-brand-50',
  danger: 'bg-danger text-white hover:opacity-90',
}

const buttonSizes: Record<ButtonSize, string> = {
  sm: 'h-10 px-4 text-[0.82rem]',
  md: 'h-11 px-5 text-[0.9rem]',
  lg: 'h-12 px-6 text-[0.95rem]',
}

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant
  size?: ButtonSize
  loading?: boolean
  full?: boolean
  icon?: ReactNode
}

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  full = false,
  icon,
  className,
  children,
  disabled,
  ...rest
}: ButtonProps) {
  return (
    <button
      className={cn(
        'inline-flex cursor-pointer items-center justify-center gap-2 rounded-full font-semibold transition-colors duration-200 disabled:cursor-not-allowed disabled:opacity-50',
        buttonVariants[variant],
        buttonSizes[size],
        full && 'w-full',
        className,
      )}
      disabled={disabled || loading}
      {...rest}
    >
      {loading ? <Loader2 aria-hidden="true" size={18} className="animate-spin" /> : icon}
      {children}
    </button>
  )
}

export function IconButton({
  label,
  className,
  children,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return (
    <button
      aria-label={label}
      title={label}
      className={cn(
        'inline-flex size-10 cursor-pointer items-center justify-center rounded-full text-muted transition-colors hover:bg-brand-50 hover:text-brand-700',
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  )
}

/* ----------------------------------- Card ---------------------------------- */

export function Card({
  className,
  children,
  as: Tag = 'div',
}: {
  className?: string
  children: ReactNode
  as?: 'div' | 'section' | 'article' | 'li'
}) {
  return <Tag className={cn('rounded-[var(--radius-card)] border border-line bg-surface shadow-soft', className)}>{children}</Tag>
}

/* ---------------------------------- Badge ---------------------------------- */

type BadgeTone = 'neutral' | 'green' | 'amber' | 'red' | 'blue'

const badgeTones: Record<BadgeTone, string> = {
  neutral: 'bg-paper text-muted border-line',
  green: 'bg-brand-50 text-brand-700 border-brand-100',
  amber: 'bg-warn-soft text-warn border-warn/20',
  red: 'bg-danger-soft text-danger border-danger/20',
  blue: 'bg-info-soft text-info border-info/20',
}

export function Badge({
  tone = 'neutral',
  children,
  className,
}: {
  tone?: BadgeTone
  children: ReactNode
  className?: string
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[0.72rem] font-semibold tracking-wide',
        badgeTones[tone],
        className,
      )}
    >
      {children}
    </span>
  )
}

/* ---------------------------------- Inputs --------------------------------- */

export function Field({
  label,
  hint,
  htmlFor,
  children,
  className,
}: {
  label: string
  hint?: string
  htmlFor?: string
  children: ReactNode
  className?: string
}) {
  return (
    <div className={cn('space-y-1.5', className)}>
      <label htmlFor={htmlFor} className="block text-[0.82rem] font-semibold text-ink">
        {label}
      </label>
      {children}
      {hint && <p className="text-[0.78rem] leading-relaxed text-muted">{hint}</p>}
    </div>
  )
}

const controlClasses =
  'w-full rounded-xl border border-line bg-white px-4 py-3 text-[0.92rem] text-ink placeholder:text-muted/60 transition-colors focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20 disabled:bg-paper disabled:text-muted'

export function Input({ className, ...rest }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cn(controlClasses, className)} {...rest} />
}

export function Textarea({ className, ...rest }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={cn(controlClasses, 'min-h-24 resize-y', className)} {...rest} />
}

export function Select({ className, children, ...rest }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select className={cn(controlClasses, 'cursor-pointer appearance-none pr-10', className)} {...rest}>
      {children}
    </select>
  )
}

/* ---------------------------------- Sheet ---------------------------------- */

export function Sheet({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  size = 'md',
}: {
  open: boolean
  onClose: () => void
  title: string
  description?: string
  children: ReactNode
  footer?: ReactNode
  size?: 'md' | 'lg'
}) {
  const panelRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const focusTimer = window.setTimeout(() => panelRef.current?.focus(), 30)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = previous
      window.clearTimeout(focusTimer)
    }
  }, [open, onClose])

  if (!open) return null

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end justify-center md:items-center md:p-6">
      <button
        aria-label="Close"
        onClick={onClose}
        className="absolute inset-0 cursor-default bg-ink/35 backdrop-blur-[2px]"
        tabIndex={-1}
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        className={cn(
          'relative flex max-h-[90dvh] w-full flex-col overflow-hidden rounded-t-[1.75rem] border border-line bg-surface shadow-xl outline-none md:rounded-[1.5rem]',
          size === 'lg' ? 'md:max-w-2xl' : 'md:max-w-lg',
        )}
      >
        <div className="flex items-start justify-between gap-4 border-b border-line px-5 py-4 md:px-6">
          <div>
            <h2 className="text-lg font-semibold text-ink">{title}</h2>
            {description && <p className="mt-0.5 text-[0.82rem] leading-relaxed text-muted">{description}</p>}
          </div>
          <IconButton label="Close" onClick={onClose} className="-mr-2 -mt-1 shrink-0">
            <X size={20} />
          </IconButton>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5 md:px-6">{children}</div>
        {footer && <div className="border-t border-line bg-paper/60 px-5 py-4 md:px-6">{footer}</div>}
      </div>
    </div>,
    document.body,
  )
}

/* -------------------------------- EmptyState ------------------------------- */

export function EmptyState({
  icon: Icon,
  title,
  body,
  action,
  className,
}: {
  icon: LucideIcon
  title: string
  body?: string
  action?: ReactNode
  className?: string
}) {
  return (
    <div className={cn('flex flex-col items-center rounded-[var(--radius-card)] border border-dashed border-line bg-white/60 px-6 py-10 text-center', className)}>
      <span className="mb-3 flex size-12 items-center justify-center rounded-2xl bg-brand-50 text-brand-600">
        <Icon size={22} aria-hidden="true" />
      </span>
      <h3 className="text-[1rem] font-semibold text-ink">{title}</h3>
      {body && <p className="mt-1 max-w-sm text-[0.85rem] leading-relaxed text-muted">{body}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}

/* --------------------------------- Spinner --------------------------------- */

export function Spinner({ className }: { className?: string }) {
  return <Loader2 aria-label="Loading" className={cn('animate-spin text-brand-500', className)} size={22} />
}

export function PageLoader() {
  return (
    <div className="flex min-h-[40vh] items-center justify-center">
      <Spinner />
    </div>
  )
}

/* -------------------------------- Segmented -------------------------------- */

export interface SegmentOption<T extends string> {
  value: T
  label: string
  icon?: LucideIcon
}

export function Segmented<T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
  className,
}: {
  options: SegmentOption<T>[]
  value: T
  onChange: (value: T) => void
  ariaLabel: string
  className?: string
}) {
  return (
    <div
      role="group"
      aria-label={ariaLabel}
      className={cn('no-scrollbar flex gap-1 overflow-x-auto rounded-full border border-line bg-white p-1', className)}
    >
      {options.map((option) => {
        const active = option.value === value
        const Icon = option.icon
        return (
          <button
            key={option.value}
            aria-pressed={active}
            onClick={() => onChange(option.value)}
            className={cn(
              'flex flex-1 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-2 text-[0.82rem] font-semibold transition-colors',
              active ? 'bg-brand-600 text-white' : 'text-muted hover:bg-brand-50 hover:text-brand-700',
            )}
          >
            {Icon && <Icon size={15} aria-hidden="true" />}
            {option.label}
          </button>
        )
      })}
    </div>
  )
}

/* --------------------------------- Progress -------------------------------- */

export function Progress({
  value,
  tone = 'green',
  label,
  className,
}: {
  value: number
  tone?: 'green' | 'amber' | 'red'
  label?: string
  className?: string
}) {
  const tones = { green: 'bg-brand-500', amber: 'bg-warn', red: 'bg-danger' }
  const safe = Math.max(0, Math.min(100, value))
  return (
    <div
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={safe}
      aria-label={label}
      className={cn('h-2 overflow-hidden rounded-full bg-brand-50', className)}
    >
      <div className={cn('h-full rounded-full transition-[width] duration-500', tones[tone])} style={{ width: `${safe}%` }} />
    </div>
  )
}

/* ---------------------------------- Avatar --------------------------------- */

export function Avatar({
  name,
  color = '#1F7049',
  size = 36,
  className,
}: {
  name: string
  color?: string
  size?: number
  className?: string
}) {
  return (
    <span
      aria-hidden="true"
      className={cn('inline-flex shrink-0 items-center justify-center rounded-full font-display font-semibold text-white', className)}
      style={{ width: size, height: size, backgroundColor: color, fontSize: Math.max(11, size * 0.34) }}
    >
      {initials(name)}
    </span>
  )
}

/* ---------------------------------- Banner --------------------------------- */

type BannerTone = 'info' | 'warn' | 'danger' | 'success'

const bannerTones: Record<BannerTone, { wrap: string; icon: string; Icon: LucideIcon }> = {
  info: { wrap: 'border-info/20 bg-info-soft text-info', icon: 'text-info', Icon: Info },
  warn: { wrap: 'border-warn/25 bg-warn-soft text-warn', icon: 'text-warn', Icon: TriangleAlert },
  danger: { wrap: 'border-danger/25 bg-danger-soft text-danger', icon: 'text-danger', Icon: TriangleAlert },
  success: { wrap: 'border-brand-100 bg-brand-50 text-brand-800', icon: 'text-brand-600', Icon: Check },
}

export function Banner({
  tone = 'info',
  title,
  children,
  className,
}: {
  tone?: BannerTone
  title?: string
  children?: ReactNode
  className?: string
}) {
  const config = bannerTones[tone]
  const Icon = config.Icon
  return (
    <div className={cn('flex gap-3 rounded-2xl border px-4 py-3', config.wrap, className)}>
      <Icon size={18} className={cn('mt-0.5 shrink-0', config.icon)} aria-hidden="true" />
      <div className="min-w-0 text-[0.83rem] leading-relaxed">
        {title && <p className="font-semibold">{title}</p>}
        {children}
      </div>
    </div>
  )
}

/* -------------------------------- PageHeader -------------------------------- */

export function PageHeader({
  title,
  subtitle,
  action,
  back,
}: {
  title: string
  subtitle?: string
  action?: ReactNode
  back?: string
}) {
  return (
    <header className="mb-5">
      {back && (
        <Link
          to={back}
          className="mb-3 inline-flex items-center gap-1.5 text-[0.82rem] font-semibold text-muted transition-colors hover:text-brand-700"
        >
          <ArrowLeft size={15} /> Back
        </Link>
      )}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-[1.65rem] font-semibold leading-tight text-ink md:text-[1.8rem]">{title}</h1>
          {subtitle && <p className="mt-1 max-w-xl text-[0.88rem] leading-relaxed text-muted">{subtitle}</p>}
        </div>
        {action}
      </div>
    </header>
  )
}

/* ---------------------------------- Misc ----------------------------------- */

export function Divider({ className }: { className?: string }) {
  return <hr className={cn('border-line', className)} />
}

export function KeyValue({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-1.5 text-[0.85rem]">
      <dt className="shrink-0 text-muted">{label}</dt>
      <dd className="min-w-0 text-right font-medium text-ink">{children}</dd>
    </div>
  )
}

export function Stack({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn('space-y-3', className)}>{Children.toArray(children)}</div>
}
