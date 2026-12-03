/** Naira Rain mark: mint rain falling onto a white naira sign, on an ink square. */
export function LogoMark({ size = 32 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <rect width="32" height="32" fill="#151515"/>
      <path d="M9 3v5M16 3v5M23 3v5" stroke="#bae0cf" stroke-width="2"/>
      <path d="M11 27V13l10 14V13" fill="none" stroke="#fff" stroke-width="2.2"/>
      <path d="M7 18h18M7 22h18" stroke="#fff" stroke-width="1.4"/>
    </svg>
  );
}

export function Logo() {
  return (
    <span className="flex items-center gap-2">
      <LogoMark />
      <span className="text-[15px] font-semibold tracking-tight">Naira Rain</span>
    </span>
  );
}
