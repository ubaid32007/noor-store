import { useId } from 'react';

const SHAPES = {
  rect: { d: 'M32 40h56a10 10 0 0 1 10 10v92a10 10 0 0 1-10 10H32a10 10 0 0 1-10-10V50a10 10 0 0 1 10-10z', level: 72, label: [44, 86, 32, 40] },
  tall: { d: 'M40 40h40a8 8 0 0 1 8 8v100a8 8 0 0 1-8 8H40a8 8 0 0 1-8-8V48a8 8 0 0 1 8-8z', level: 66, label: [46, 82, 28, 44] },
  flask: { d: 'M44 40h32l22 30v72a10 10 0 0 1-10 10H32a10 10 0 0 1-10-10V70z', level: 78, label: [44, 92, 32, 36] },
  round: { d: 'M8 98a52 52 0 1 0 104 0a52 52 0 1 0-104 0z', level: 76, label: [44, 84, 32, 40] }
};

function shade(hex, amt) {
  const n = parseInt(String(hex).slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  const f = (c) => Math.max(0, Math.min(255, Math.round(amt < 0 ? c + c * amt : c + (255 - c) * amt)));
  return `#${[f(r), f(g), f(b)].map((x) => x.toString(16).padStart(2, '0')).join('')}`;
}

// Drawn bottle used when a product has no photo yet.
export default function Bottle({ color = '#8B5FA8', cap = '#3D2D5C', shape = 'rect', label = '', className = '' }) {
  const id = useId().replace(/:/g, '');
  if (shape === 'vials') {
    const cols = [['#D9628A', '#8C2F52'], ['#E8C766', '#8A6B1C'], ['#3E8FA3', '#1F4551']], xs = [10, 46, 82], hs = [96, 112, 88];
    return (
      <svg className={className} viewBox="0 0 120 170" role="img" aria-label="Sample vials" xmlns="http://www.w3.org/2000/svg">
        {cols.map((c, i) => { const y = 160 - hs[i]; return (
          <g key={i}>
            <rect x={xs[i] + 8} y={y - 14} width="12" height="16" rx="2" fill={c[1]} />
            <rect x={xs[i]} y={y} width="28" height={hs[i]} rx="7" fill="#fff" fillOpacity=".12" stroke="#fff" strokeOpacity=".4" />
            <rect x={xs[i] + 1} y={y + hs[i] * 0.4} width="26" height={hs[i] * 0.6 - 1} rx="6" fill={c[0]} />
            <rect x={xs[i] + 4} y={y + 8} width="4" height={hs[i] - 24} rx="2" fill="#fff" fillOpacity=".3" />
          </g>); })}
      </svg>
    );
  }
  const s = SHAPES[shape] || SHAPES.rect, [lx, ly, lw, lh] = s.label;
  const c2 = shade(color, -0.34), c1 = shade(color, 0.18), capHi = shade(cap, 0.35), capLo = shade(cap, -0.4);
  return (
    <svg className={className} viewBox="0 0 120 170" role="img" aria-label="Perfume bottle" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <clipPath id={`${id}c`}><path d={s.d} /></clipPath>
        <linearGradient id={`${id}k`} x1="0" x2="1"><stop offset="0" stopColor={capLo} /><stop offset=".28" stopColor={capHi} /><stop offset=".55" stopColor={cap} /><stop offset="1" stopColor={capLo} /></linearGradient>
        <linearGradient id={`${id}g`} x1="0" x2="1"><stop offset="0" stopColor="#8A6A22" /><stop offset=".35" stopColor="#F1D88A" /><stop offset=".7" stopColor="#C9A24A" /><stop offset="1" stopColor="#7A5C1B" /></linearGradient>
        <linearGradient id={`${id}s`} x1="0" x2="1"><stop offset="0" stopColor="#fff" stopOpacity=".42" /><stop offset=".3" stopColor="#fff" stopOpacity="0" /><stop offset=".78" stopColor="#000" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity=".3" /></linearGradient>
        <linearGradient id={`${id}l`} x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor={c1} /><stop offset=".55" stopColor={color} /><stop offset="1" stopColor={c2} /></linearGradient>
        <linearGradient id={`${id}h`} x1="0" x2="1" y1="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity=".5" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></linearGradient>
      </defs>
      <ellipse cx="60" cy="163" rx="40" ry="4.5" fill="#000" fillOpacity=".22" />
      <rect x="54" y="30" width="12" height="20" fill={`url(#${id}g)`} />
      <rect x="45" y="5" width="30" height="26" rx="4" fill={`url(#${id}k)`} />
      <rect x="45" y="5" width="30" height="3" rx="1.5" fill="#fff" fillOpacity=".28" />
      <rect x="47" y="30" width="26" height="6" rx="2" fill={`url(#${id}g)`} />
      <path d={s.d} fill="#fff" fillOpacity=".1" />
      <g clipPath={`url(#${id}c)`}>
        <rect x="0" y={s.level} width="120" height={170 - s.level} fill={`url(#${id}l)`} />
        <ellipse cx="60" cy={s.level} rx="70" ry="2.6" fill="#fff" fillOpacity=".42" />
        <rect x="0" y="0" width="120" height="170" fill={`url(#${id}s)`} />
        <path d="M28 52L52 46L36 150L26 150z" fill={`url(#${id}h)`} opacity=".7" />
      </g>
      <path d={s.d} fill="none" stroke="#fff" strokeOpacity=".45" strokeWidth="1.2" />
      <rect x={lx} y={ly} width={lw} height={lh} rx="2" fill="#fff" fillOpacity=".94" />
      <rect x={lx + 2.5} y={ly + 2.5} width={lw - 5} height={lh - 5} rx="1" fill="none" stroke="#C9A24A" strokeWidth=".6" />
      <text x={lx + lw / 2} y={ly + 11} fontSize="5.4" letterSpacing="1.4" textAnchor="middle" fill="#1B1410" fontFamily="Georgia,serif">{(label || 'NOOR').slice(0, 9).toUpperCase()}</text>
      <text x={lx + lw / 2} y={ly + lh / 2 + 3} fontSize="12" fontStyle="italic" textAnchor="middle" fill="#1B1410" fontFamily="Georgia,serif">N°</text>
      <text x={lx + lw / 2} y={ly + lh - 6} fontSize="3.9" letterSpacing=".9" textAnchor="middle" fill="#1B1410" fontFamily="Georgia,serif">EAU DE PARFUM</text>
    </svg>
  );
}
