export type MangoMood = "idle" | "talking" | "listening" | "happy" | "thinking";

/** Reading Buddy, the fox tutor mascot (Mango "Sunset Pop" brand board). Mouth and ears animate with mood. */
export default function Mango({ size = 96, mood = "idle" }: { size?: number; mood?: MangoMood }) {
  const ink = "#3A2414";
  const fur = "#FF7A1A";
  return (
    <svg
      viewBox="0 0 120 120"
      width={size}
      height={size}
      className={`mascot mascot--${mood}`}
      role="img"
      aria-label="Reading Buddy"
    >
      <g className="mascot__ear">
        <path d="M20 14 L46 40 L22 58 Z" fill={fur} />
        <path d="M26 26 L40 40 L28 48 Z" fill={ink} />
      </g>
      <g className="mascot__ear">
        <path d="M100 14 L74 40 L98 58 Z" fill={fur} />
        <path d="M94 26 L80 40 L92 48 Z" fill={ink} />
      </g>
      <ellipse cx="60" cy="66" rx="44" ry="40" fill={fur} />
      <path d="M18 70 Q60 120 102 70 Q86 86 60 88 Q34 86 18 70 Z" fill="#FFFFFF" />
      {mood === "happy" ? (
        <>
          <path d="M37 59 Q44 50 51 59" stroke={ink} strokeWidth="4" fill="none" strokeLinecap="round" />
          <path d="M69 59 Q76 50 83 59" stroke={ink} strokeWidth="4" fill="none" strokeLinecap="round" />
        </>
      ) : (
        <>
          <circle cx="44" cy="58" r="7" fill={ink} />
          <circle cx="76" cy="58" r="7" fill={ink} />
          <circle cx="46" cy="56" r="2.5" fill="#FFFFFF" />
          <circle cx="78" cy="56" r="2.5" fill="#FFFFFF" />
        </>
      )}
      <circle cx="32" cy="72" r="5" fill="#FF8FAB" opacity="0.7" />
      <circle cx="88" cy="72" r="5" fill="#FF8FAB" opacity="0.7" />
      <ellipse cx="60" cy="74" rx="7" ry="5" fill={ink} />
      <ellipse className="mascot__mouth" cx="60" cy="84" rx={mood === "happy" ? 7 : 4} ry={mood === "talking" || mood === "happy" ? 4 : 1.6} fill={ink} />
    </svg>
  );
}
