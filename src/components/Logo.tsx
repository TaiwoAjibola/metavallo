import { cn } from '../lib/utils'

export function LogoMark({ size = 32, className }: { size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <rect width="40" height="40" rx="12" fill="#1F7049" />
      <path
        d="M8 25.5h5.2l3.1-9.4 4.6 13 3.6-8.6h3.5"
        stroke="#FFFFFF"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="30" cy="20.5" r="1.9" fill="#9BC7AB" />
    </svg>
  )
}

export function Logo({
  size = 30,
  withWordmark = true,
  className,
}: {
  size?: number
  withWordmark?: boolean
  className?: string
}) {
  return (
    <span className={cn('inline-flex items-center gap-2.5', className)}>
      <LogoMark size={size} />
      {withWordmark && (
        <span className="font-display text-[1.35rem] font-semibold tracking-[-0.03em] text-brand-900">
          metavallo
        </span>
      )}
    </span>
  )
}
