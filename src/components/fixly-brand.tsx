export function FixlyBrand({ compact = false }: { compact?: boolean }) {
  if (compact) {
    return (
      <svg className="fixly-mark" aria-hidden="true" viewBox="0 0 64 64" fill="none" strokeWidth="9" strokeLinecap="round">
        <path d="m18 18 28 28" stroke="currentColor" />
        <path d="M46 18 18 46" stroke="var(--fixly-lavender-logo)" />
      </svg>
    )
  }

  return (
    <svg className="fixly-wordmark" aria-hidden="true" viewBox="0 0 232 116" fill="none" strokeWidth="13" strokeLinecap="round" strokeLinejoin="round">
      <g stroke="currentColor">
        <path d="M13 12V80M13 12H46M13 45H40M70 40V80M92 40l38 40M154 12V80M176 40l22 40M218 40l-30 64" />
      </g>
      <path d="M130 40 92 80" stroke="var(--fixly-lavender-logo)" />
      <circle cx="70" cy="15" r="8.5" fill="currentColor" />
    </svg>
  )
}
