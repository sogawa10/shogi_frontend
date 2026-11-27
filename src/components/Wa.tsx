// 和柄の部品（菊・梅・扇・すやり霞）。すべて装飾用なので aria-hidden にする。

type SvgProps = { className?: string, style?: React.CSSProperties };

// 菊：細長い花びらを放射状に並べる
export function Kiku({ className, style, petals = 16, color = "currentColor", center = "#C99A12" }:
  SvgProps & { petals?: number, color?: string, center?: string }) {
  return (
    <svg viewBox="-100 -100 200 200" className={className} style={style} aria-hidden="true">
      <g fill={color}>
        {Array.from({ length: petals }, (_, i) => (
          <ellipse key={i} cx="0" cy="-52" rx="13" ry="44" transform={`rotate(${(360 / petals) * i})`} />
        ))}
      </g>
      <g fill={color} opacity="0.7">
        {Array.from({ length: petals }, (_, i) => (
          <ellipse key={i} cx="0" cy="-30" rx="9" ry="26" transform={`rotate(${(360 / petals) * i + 180 / petals})`} />
        ))}
      </g>
      <circle r="17" fill={center} />
    </svg>
  );
}

// 梅：丸い花びら5枚
export function Ume({ className, style, color = "currentColor", center = "#C99A12" }:
  SvgProps & { color?: string, center?: string }) {
  return (
    <svg viewBox="-50 -50 100 100" className={className} style={style} aria-hidden="true">
      <g fill={color}>
        {Array.from({ length: 5 }, (_, i) => (
          <circle key={i} cx="0" cy="-24" r="20" transform={`rotate(${72 * i})`} />
        ))}
      </g>
      <circle r="9" fill={center} />
    </svg>
  );
}

// 梅の花びら1枚（舞い散る用）
export function UmePetal({ className, style }: SvgProps) {
  return (
    <svg viewBox="0 0 40 40" className={className} style={style} aria-hidden="true">
      <path d="M20 38 C4 30 2 12 12 5 C16 2 19 5 20 9 C21 5 24 2 28 5 C38 12 36 30 20 38 Z" fill="currentColor" />
    </svg>
  );
}

// 扇：骨と青海波の地紋、金の縁
export function Sensu({ className, style }: SvgProps) {
  const R = 200, r = 56;
  const a0 = -155, a1 = -25;
  const p = (rad: number, deg: number) => {
    const t = (deg * Math.PI) / 180;
    return `${(rad * Math.cos(t)).toFixed(1)} ${(rad * Math.sin(t)).toFixed(1)}`;
  };
  const leaf = `M ${p(r, a0)} L ${p(R, a0)} A ${R} ${R} 0 0 1 ${p(R, a1)} L ${p(r, a1)} A ${r} ${r} 0 0 0 ${p(r, a0)} Z`;
  return (
    <svg viewBox="-210 -210 420 240" className={className} style={style} aria-hidden="true">
      <defs>
        {/* 青海波 */}
        <pattern id="seigaiha" width="28" height="14" patternUnits="userSpaceOnUse">
          {[0, 14, 28].map((x) => (
            <g key={x} fill="none" stroke="#1E3A5F" strokeWidth="1.4">
              <circle cx={x} cy="14" r="13" />
              <circle cx={x} cy="14" r="9" />
              <circle cx={x} cy="14" r="5" />
            </g>
          ))}
          {[0, 28].map((x) => (
            <g key={`b${x}`} fill="none" stroke="#1E3A5F" strokeWidth="1.4">
              <circle cx={x + 14} cy="7" r="13" />
              <circle cx={x + 14} cy="7" r="9" />
              <circle cx={x + 14} cy="7" r="5" />
            </g>
          ))}
        </pattern>
        <linearGradient id="sensu-gold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#F6E3A1" />
          <stop offset="0.5" stopColor="#D9A95B" />
          <stop offset="1" stopColor="#B8862E" />
        </linearGradient>
      </defs>
      {/* 骨 */}
      {Array.from({ length: 13 }, (_, i) => {
        const deg = a0 + ((a1 - a0) / 12) * i;
        return <line key={i} x1="0" y1="0" x2={p(R * 0.98, deg).split(" ")[0]} y2={p(R * 0.98, deg).split(" ")[1]} stroke="#7A5A2E" strokeWidth="3" />;
      })}
      <path d={leaf} fill="#F2EEDD" />
      <path d={leaf} fill="url(#seigaiha)" opacity="0.55" />
      <path d={leaf} fill="none" stroke="url(#sensu-gold)" strokeWidth="7" />
      <circle r="9" fill="#7A5A2E" />
    </svg>
  );
}

// すやり霞：角の丸い横長の帯を重ねた金霞
export function Kasumi({ className, style }: SvgProps) {
  return (
    <svg viewBox="0 0 1200 160" preserveAspectRatio="none" className={className} style={style} aria-hidden="true">
      <defs>
        <linearGradient id="kasumi-gold" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFF4CF" />
          <stop offset="1" stopColor="#E9C96F" />
        </linearGradient>
      </defs>
      <g fill="url(#kasumi-gold)">
        <rect x="40" y="20" width="420" height="44" rx="22" />
        <rect x="300" y="52" width="520" height="44" rx="22" />
        <rect x="700" y="12" width="360" height="40" rx="20" />
        <rect x="880" y="70" width="300" height="40" rx="20" />
        <rect x="120" y="96" width="380" height="40" rx="20" />
      </g>
    </svg>
  );
}
