import { useId, type ReactNode } from 'react'

/* Milos brand artwork: logo, Buddy and the default avatar. Colours are the --color-art-* tokens. */

type BrandProps = {
  /** Width and height in px. */
  size?: number
  /** Accessible label. When omitted the artwork is decorative (aria-hidden). */
  title?: string
}

const art = (name: string) => `var(--color-art-${name})`
const WHITE = { fill: art('white') }
const SMILE = { fill: 'none', stroke: art('white'), strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const }

function Artwork({ size = 32, title, radius, children }: BrandProps & { radius: string; children: ReactNode }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      role={title ? 'img' : undefined}
      aria-hidden={title ? undefined : true}
      focusable="false"
      style={{ display: 'block', flexShrink: 0, borderRadius: radius }}
    >
      {title ? <title>{title}</title> : null}
      {children}
    </svg>
  )
}

function Gradient({ id, color }: { id: string; color: 'orange' | 'blue' | 'buddy' }) {
  return (
    <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" style={{ stopColor: art(`${color}-top`) }} />
      <stop offset="1" style={{ stopColor: art(`${color}-bottom`) }} />
    </linearGradient>
  )
}

export function MilosLogo(props: BrandProps) {
  const orange = useId()
  const blue = useId()
  return (
    <Artwork {...props} radius="28%">
      <defs>
        <Gradient id={orange} color="orange" />
        <Gradient id={blue} color="blue" />
      </defs>
      <rect width="120" height="120" fill={`url(#${orange})`} />
      <circle cx="39.6" cy="41" r="7.8" style={WHITE} />
      <circle cx="80.4" cy="41" r="7.8" style={WHITE} />
      <path d="M42.5 62.5q17.5 8 35 0" style={SMILE} strokeWidth="6.3" />
      <path d="M0 101Q60 76 120 101V120H0z" fill={`url(#${blue})`} />
    </Artwork>
  )
}

/** An orange ball with a blue glow from the bottom left. */
export function BuddyFace({ isAsleep = false, ...props }: BrandProps & { isAsleep?: boolean }) {
  const orange = useId()
  const glow = useId()
  return (
    <Artwork {...props} radius="50%">
      <defs>
        <Gradient id={orange} color="buddy" />
        <radialGradient id={glow} gradientUnits="userSpaceOnUse" cx="77.376" cy="39.201" r="93">
          <stop offset="0.388" style={{ stopColor: art('buddy-clear') }} stopOpacity="0" />
          <stop offset="0.698" style={{ stopColor: art('buddy-glow') }} stopOpacity="0.4" />
          <stop offset="0.881" style={{ stopColor: art('buddy-glow') }} stopOpacity="0.92" />
          <stop offset="0.99" style={{ stopColor: art('buddy-glow') }} />
        </radialGradient>
      </defs>
      <rect width="120" height="120" fill={`url(#${orange})`} />
      <rect width="120" height="120" fill={`url(#${glow})`} />
      {isAsleep ? (
        <path d="M50.5 48q7.5 6.5 15 0M81.5 48q7.5 6.5 15 0" style={SMILE} strokeWidth="5.5" />
      ) : (
        <>
          <ellipse cx="58" cy="49" rx="6.6" ry="8.6" style={WHITE} />
          <ellipse cx="89" cy="49" rx="6.6" ry="8.6" style={WHITE} />
        </>
      )}
      <path d="M60 70q14 7 28-1" style={SMILE} strokeWidth="6" />
    </Artwork>
  )
}

export function DefaultAvatar(props: BrandProps) {
  return (
    <Artwork {...props} radius="50%">
      <rect width="120" height="120" style={{ fill: art('sky') }} />
      <circle cx="80" cy="44" r="15" style={WHITE} />
      <path d="M0 80Q34 46 66 78T120 74V120H0z" style={{ fill: art('hill') }} />
      <path d="M0 100Q44 72 82 92T120 96V120H0z" style={{ fill: art('blue-bottom') }} />
    </Artwork>
  )
}
