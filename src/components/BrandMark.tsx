type BrandMarkProps = {
  compact?: boolean;
};

export default function BrandMark({ compact = false }: BrandMarkProps) {
  return (
    <div className={`brand-lockup ${compact ? "brand-lockup--compact" : ""}`}>
      <div className="brand-icon-wrap" aria-hidden="true">
        <svg viewBox="0 0 120 104" className="brand-mortar">
          <defs>
            <linearGradient id="mortarBowl" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#FFFFFF" />
              <stop offset="1" stopColor="#C9E4FF" />
            </linearGradient>
            <linearGradient id="pestleBlue" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#5EBBFF" />
              <stop offset="1" stopColor="#0648B8" />
            </linearGradient>
          </defs>
          <ellipse cx="59" cy="89" rx="37" ry="8" fill="#0A4DBA" opacity=".18" />
          <path d="M77 8 L91 16 L63 58 L50 51 Z" fill="url(#pestleBlue)" />
          <circle cx="85" cy="12" r="10" fill="#0755C9" />
          <path d="M17 43 Q17 34 28 34 H91 Q102 34 102 43 L94 73 Q88 88 60 88 Q32 88 25 73 Z"
            fill="url(#mortarBowl)" stroke="#FFFFFF" strokeWidth="4" />
          <ellipse cx="59.5" cy="42" rx="41" ry="10" fill="#FFFFFF" />
          <ellipse cx="59.5" cy="43" rx="32" ry="6" fill="#0B3D94" />
          <path d="M60 56 V76 M50 66 H70" stroke="#0755C9" strokeWidth="9" strokeLinecap="round" />
          <path d="M30 88 Q60 99 90 88" fill="none" stroke="#0A4DBA" strokeWidth="6" strokeLinecap="round" />
        </svg>
        <span className="brand-spark brand-spark--one" />
        <span className="brand-spark brand-spark--two" />
      </div>
      <div className="brand-wordmark" aria-label="PharmEdu">
        <span>Pharm</span><span className="brand-wordmark-blue">Edu</span>
      </div>
    </div>
  );
}