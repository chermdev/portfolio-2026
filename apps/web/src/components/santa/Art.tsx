import { useEffect, useMemo, useRef, type ReactNode } from 'react';
// Decorative Secret Santa illustrations. Colors come from the scoped --festive-* tokens; all are aria-hidden.

export function Tree({ className = '' }: { className?: string }) {
  return <svg viewBox="0 0 80 100" className={className} aria-hidden="true">
    <rect x="35" y="82" width="10" height="14" rx="2" fill="var(--festive-ink)" />
    <path d="M40 10 L66 48 H52 L72 82 H8 L28 48 H14 Z" fill="var(--festive-green)" />
    <path d="M22 62 Q40 70 60 58" fill="none" stroke="var(--festive-gold)" strokeWidth="2.5" strokeLinecap="round" />
    <path d="M26 40 Q40 46 54 37" fill="none" stroke="var(--festive-gold)" strokeWidth="2.5" strokeLinecap="round" />
    {[[30, 54, 'red'], [50, 50, 'snow'], [40, 72, 'red'], [58, 72, 'gold'], [22, 74, 'snow'], [42, 32, 'red']].map(([x, y, c]) => <circle key={`${x}-${y}`} cx={x} cy={y} r="3.5" fill={`var(--festive-${c})`} />)}
    <path d="M40 2 l2.6 5.4 5.9.8-4.3 4.1 1 5.8L40 15.3l-5.2 2.8 1-5.8-4.3-4.1 5.9-.8z" fill="var(--festive-gold)" />
  </svg>;
}

export function Santa({ className = '' }: { className?: string }) {
  return <svg viewBox="0 0 100 100" className={className} aria-hidden="true">
    <path d="M22 44 Q30 8 66 14 Q84 18 86 44 Z" fill="var(--festive-red)" />
    <path d="M66 14 Q88 10 92 30" fill="none" stroke="var(--festive-red)" strokeWidth="9" strokeLinecap="round" />
    <circle cx="92" cy="32" r="7" fill="var(--festive-snow)" />
    <circle cx="50" cy="56" r="24" fill="var(--festive-skin)" />
    <path d="M24 60 Q26 98 50 98 Q74 98 76 60 Q66 72 50 72 Q34 72 24 60 Z" fill="var(--festive-snow)" />
    <path d="M38 70 Q44 64 50 69 Q56 64 62 70 Q56 74 50 71 Q44 74 38 70 Z" fill="var(--festive-snow)" stroke="var(--border)" strokeWidth="0.6" />
    <rect x="18" y="40" width="64" height="12" rx="6" fill="var(--festive-snow)" />
    <circle cx="41" cy="58" r="2.6" fill="var(--festive-ink)" />
    <circle cx="59" cy="58" r="2.6" fill="var(--festive-ink)" />
    <circle cx="50" cy="64" r="4" fill="var(--festive-red)" opacity="0.75" />
    <circle cx="35" cy="65" r="3.5" fill="var(--festive-red)" opacity="0.18" />
    <circle cx="65" cy="65" r="3.5" fill="var(--festive-red)" opacity="0.18" />
  </svg>;
}

export function Snowman({ className = '' }: { className?: string }) {
  return <svg viewBox="0 0 80 100" className={className} aria-hidden="true">
    <circle cx="40" cy="76" r="22" fill="var(--festive-snow)" stroke="var(--border)" strokeWidth="1.5" />
    <circle cx="40" cy="40" r="16" fill="var(--festive-snow)" stroke="var(--border)" strokeWidth="1.5" />
    <rect x="27" y="8" width="26" height="18" rx="2" fill="var(--festive-ink)" />
    <rect x="22" y="24" width="36" height="5" rx="2.5" fill="var(--festive-ink)" />
    <rect x="27" y="19" width="26" height="4" fill="var(--festive-red)" />
    <circle cx="34" cy="37" r="2.2" fill="var(--festive-ink)" />
    <circle cx="46" cy="37" r="2.2" fill="var(--festive-ink)" />
    <path d="M40 42 L52 45 L40 46 Z" fill="var(--festive-gold)" />
    <path d="M26 54 Q40 60 54 54 L54 58 Q40 64 26 58 Z" fill="var(--festive-red)" />
    <path d="M48 58 L52 72 L46 72 Z" fill="var(--festive-red)" />
    {[66, 78, 90].map(y => <circle key={y} cx="40" cy={y} r="2.2" fill="var(--festive-ink)" />)}
  </svg>;
}

/** A gift whose lid lifts when `open`. */
export function Gift({ open = false, className = '' }: { open?: boolean; className?: string }) {
  return <svg viewBox="0 0 100 100" className={`${open ? 'gift-open ' : ''}${className}`} aria-hidden="true" overflow="visible">
    <rect x="16" y="44" width="68" height="50" rx="4" fill="var(--festive-red)" />
    <rect x="45" y="44" width="10" height="50" fill="var(--festive-gold)" />
    <g className="gift-lid">
      <rect x="10" y="32" width="80" height="14" rx="3" fill="var(--festive-red)" stroke="color-mix(in oklab, var(--festive-ink) 25%, transparent)" strokeWidth="1" />
      <rect x="45" y="32" width="10" height="14" fill="var(--festive-gold)" />
      <path d="M50 32 C36 14 24 24 34 32 Z M50 32 C64 14 76 24 66 32 Z" fill="var(--festive-gold)" />
    </g>
  </svg>;
}

/** Tree, Santa, and snowman on a line of snow. */
export function Scene({ className = '' }: { className?: string }) {
  return <div className={`festive-scene ${className}`} aria-hidden="true"><Tree className="festive-sway h-24 w-auto" /><Santa className="h-20 w-auto" /><Snowman className="h-20 w-auto" /><Tree className="festive-sway hidden h-16 w-auto sm:block" /></div>;
}

/** Gently falling snow behind the page. Hidden for reduced motion by the stylesheet. */
export function Snowfall({ count = 28 }: { count?: number }) {
  // Positions are random per mount; they only exist on the client, after hydration.
  const flakes = useMemo(() => Array.from({ length: count }, () => ({ left: Math.random() * 100, size: 3 + Math.random() * 5, duration: 9 + Math.random() * 10, delay: -Math.random() * 18, drift: (Math.random() - 0.5) * 6 })), [count]);
  return <div className="snowfall" aria-hidden="true">{flakes.map((flake, i) => <span key={i} style={{ left: `${flake.left}%`, width: flake.size, height: flake.size, opacity: 0.5 + flake.size / 16, animationDuration: `${flake.duration}s`, animationDelay: `${flake.delay}s`, ['--drift' as string]: `${flake.drift}rem` }} />)}</div>;
}

const burstColors = ['var(--festive-red)', 'var(--festive-green)', 'var(--festive-gold)', 'var(--festive-snow)'];
/** Confetti and snow from the center of `from` (or the screen). Skipped for reduced motion. */
export function celebrate(from?: Element | null) {
  if (typeof window === 'undefined' || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const box = from?.getBoundingClientRect();
  const burst = document.createElement('div');
  burst.className = 'festive-burst';
  burst.setAttribute('aria-hidden', 'true');
  burst.style.left = `${box ? box.left + box.width / 2 : innerWidth / 2}px`;
  burst.style.top = `${box ? box.top + box.height / 2 : innerHeight / 2}px`;
  for (let i = 0; i < 44; i++) {
    const particle = document.createElement('span');
    const angle = Math.random() * Math.PI * 2, distance = 70 + Math.random() * 170;
    particle.style.setProperty('--dx', `${Math.cos(angle) * distance}px`);
    particle.style.setProperty('--dy', `${Math.sin(angle) * distance + 60}px`);
    particle.style.setProperty('--rot', `${(Math.random() - 0.5) * 720}deg`);
    particle.style.background = burstColors[i % burstColors.length];
    if (i % 3 === 0) particle.style.borderRadius = '9999px';
    particle.style.animationDelay = `${Math.random() * 120}ms`;
    burst.append(particle);
  }
  // The festive tokens are scoped, so the burst lives inside the themed tool.
  (document.querySelector('.festive') ?? document.body).append(burst);
  setTimeout(() => burst.remove(), 1500);
}

// ── Loading animation ────────────────────────────────────────────────────────────────────────────
// One shape that keeps turning into the next Christmas character: snowball → snowman → tree → star → gift →
// Santa's hat → snowball. Every outline is resampled to the same number of points, starting at the top and going
// clockwise, so SMIL can morph `d` between them (CSS `d` animation doesn't work in Safari). Each scene adds its own
// details and motion. Colors are the light festive palette, written out because SMIL can't animate var().
type Point = [number, number];
const POINTS = 48;
const circle = (cx: number, cy: number, r: number, steps = 120): Point[] => Array.from({ length: steps }, (_, i) => { const a = -Math.PI / 2 + (i / steps) * Math.PI * 2; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; });
const inside = ([x, y]: Point, cx: number, cy: number, r: number) => (x - cx) ** 2 + (y - cy) ** 2 < r * r - 0.5;
/** Equal steps along the outline, from the point nearest the top center, clockwise. */
function resample(outline: Point[], n = POINTS): Point[] {
  let pts = outline;
  if (pts.reduce((area, [x, y], i) => { const [nx, ny] = pts[(i + 1) % pts.length]; return area + x * ny - nx * y; }, 0) < 0) pts = [...pts].reverse();
  const start = pts.reduce((best, p, i) => (p[1] - Math.abs(p[0] - 100) * 0.01 < pts[best][1] - Math.abs(pts[best][0] - 100) * 0.01 ? i : best), 0);
  pts = [...pts.slice(start), ...pts.slice(0, start)];
  const edges = pts.map((p, i) => { const q = pts[(i + 1) % pts.length]; return Math.hypot(q[0] - p[0], q[1] - p[1]); });
  const total = edges.reduce((a, b) => a + b, 0);
  const out: Point[] = [];
  let edge = 0, walked = 0;
  for (let k = 0; k < n; k++) {
    const target = (k / n) * total;
    while (walked + edges[edge] < target) walked += edges[edge++];
    const p = pts[edge], q = pts[(edge + 1) % pts.length], f = edges[edge] ? (target - walked) / edges[edge] : 0;
    out.push([p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f]);
  }
  return out;
}
const path = (pts: Point[]) => `M${pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L')}Z`;
// Snowman: the outer edge of a head and a body, ordered around a point inside both.
const snowmanOutline = (): Point[] => [...circle(100, 70, 30).filter(p => !inside(p, 100, 130, 44)), ...circle(100, 130, 44).filter(p => !inside(p, 100, 70, 30))]
  .sort((a, b) => Math.atan2(a[1] - 104, a[0] - 100) - Math.atan2(b[1] - 104, b[0] - 100));
const star = (cx: number, cy: number, outer: number, inner: number): Point[] => Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? inner : outer; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; });

type Motion = (u: number) => { dx?: number; dy?: number; turn?: number };
const scenes: { outline: Point[]; fill: string; pivot: Point; motion: Motion; details: ReactNode }[] = [
  { outline: circle(100, 120, 44), fill: '#ffffff', pivot: [100, 164], motion: u => ({ dy: -Math.abs(Math.sin(u * Math.PI * 3)) * 16 }), details: null },
  { outline: snowmanOutline(), fill: '#ffffff', pivot: [100, 174], motion: u => ({ turn: Math.sin(u * Math.PI * 2) * 5 }), details: <>
    <circle cx="90" cy="64" r="3.5" fill="#3a2a24" /><circle cx="110" cy="64" r="3.5" fill="#3a2a24" />
    <path d="M100 72 L120 76 L100 79 Z" fill="#e5a823" />
    <rect x="74" y="96" width="52" height="9" rx="4.5" fill="#c62f3a" /><rect x="110" y="100" width="9" height="20" rx="4" fill="#c62f3a" />
    {[122, 138, 154].map(y => <circle key={y} cx="100" cy={y} r="3.5" fill="#3a2a24" />)}
  </> },
  { outline: [[100, 26], [128, 66], [116, 66], [144, 104], [128, 104], [158, 146], [110, 146], [110, 170], [90, 170], [90, 146], [42, 146], [72, 104], [56, 104], [84, 66], [72, 66]], fill: '#1f7a4d', pivot: [100, 170], motion: u => ({ turn: Math.sin(u * Math.PI * 2) * 3 }), details: <>
    {([[88, 86, '#c62f3a'], [112, 96, '#e5a823'], [80, 124, '#ffffff'], [104, 118, '#c62f3a'], [126, 132, '#e5a823'], [94, 138, '#ffffff']] as const).map(([cx, cy, fill], i) => <circle key={i} cx={cx} cy={cy} r="5" fill={fill}><animate attributeName="opacity" values="1;0.35;1" dur={`${0.9 + i * 0.15}s`} repeatCount="indefinite" /></circle>)}
    <path d={path(star(100, 24, 12, 5))} fill="#e5a823" />
  </> },
  { outline: star(100, 106, 70, 30), fill: '#e5a823', pivot: [100, 106], motion: u => ({ turn: u * 72, dy: -Math.sin(u * Math.PI) * 6 }), details: <>
    {([[38, 52], [164, 60], [156, 164], [44, 158]] as const).map(([x, y], i) => <path key={i} d={`M${x} ${y - 9} L${x + 2.5} ${y - 2.5} L${x + 9} ${y} L${x + 2.5} ${y + 2.5} L${x} ${y + 9} L${x - 2.5} ${y + 2.5} L${x - 9} ${y} L${x - 2.5} ${y - 2.5} Z`} fill="#e5a823"><animate attributeName="opacity" values="0;1;0" dur="1.2s" begin={`${i * 0.3}s`} repeatCount="indefinite" /></path>)}
  </> },
  { outline: [[46, 72], [154, 72], [154, 94], [148, 94], [148, 170], [52, 170], [52, 94], [46, 94]], fill: '#c62f3a', pivot: [100, 170], motion: u => ({ dy: -Math.max(0, Math.sin(u * Math.PI * 2)) * 14, turn: Math.sin(u * Math.PI * 4) * 2 }), details: <>
    <rect x="93" y="72" width="14" height="98" fill="#e5a823" /><rect x="46" y="78" width="108" height="9" fill="#e5a823" opacity="0.9" />
    <path d="M100 72 C84 48 64 58 80 72 Z M100 72 C116 48 136 58 120 72 Z" fill="#e5a823" />
  </> },
  { outline: [[46, 152], [46, 128], [62, 100], [82, 66], [106, 42], [134, 34], [158, 44], [150, 56], [136, 52], [124, 64], [134, 98], [154, 128], [154, 152]], fill: '#c62f3a', pivot: [100, 152], motion: u => ({ turn: Math.sin(u * Math.PI * 3) * 6 }), details: <>
    <rect x="40" y="124" width="120" height="30" rx="14" fill="#ffffff" stroke="#e4e4e7" strokeWidth="2" />
    <circle cx="160" cy="46" r="14" fill="#ffffff" stroke="#e4e4e7" strokeWidth="2" />
  </> },
];

const SCENE = 2.2, MORPH = 0.6, STEPS = 18, TOTAL = SCENE * scenes.length;
// One timeline for everything: each scene starts with a morph from the previous one, then holds while its motion plays.
const grid = scenes.flatMap((_, i) => [{ t: i * SCENE, scene: i, u: -1 }, ...Array.from({ length: STEPS + 1 }, (_, k) => ({ t: i * SCENE + MORPH + (k / STEPS) * (SCENE - MORPH), scene: i, u: k / STEPS }))]);
const at = (i: number) => scenes[(i + scenes.length) % scenes.length];
const times = [...grid.map(g => (g.t / TOTAL).toFixed(4)), '1'].join(';');
const pose = ({ scene, u }: (typeof grid)[number]) => u < 0 ? { dx: 0, dy: 0, turn: 0, pivot: at(scene).pivot } : { dx: 0, dy: 0, turn: 0, ...at(scene).motion(u), pivot: at(scene).pivot };
const track = (value: (g: (typeof grid)[number]) => string) => [...grid.map(value), value(grid[0])].join(';');
// Morphs ease in and out; holds run straight.
const splines = [...grid.map((_, i) => (grid[i + 1]?.u === 0 ? '0.45 0 0.2 1' : '0 0 1 1'))].join(';');
const shapes = scenes.map(s => path(resample(s.outline)));
const loader = {
  d: track(g => (g.u < 0 ? shapes[(g.scene - 1 + scenes.length) % scenes.length] : shapes[g.scene])),
  fill: track(g => (g.u < 0 ? at(g.scene - 1).fill : at(g.scene).fill)),
  translate: track(g => { const p = pose(g); return `${(p.dx ?? 0).toFixed(1)} ${(p.dy ?? 0).toFixed(1)}`; }),
  rotate: track(g => { const p = pose(g); return `${(p.turn ?? 0).toFixed(2)} ${p.pivot[0]} ${p.pivot[1]}`; }),
  // Details fade in after the morph and out before the next one.
  opacity: (scene: number) => track(g => (g.scene === scene && g.u >= 0 ? String(Math.min(1, g.u / 0.12, (1 - g.u) / 0.12)) : '0')),
};
/** Seconds into the loop where the gift is fully shown: the still frame for reduced motion. */
const GIFT_STILL = 4 * SCENE + MORPH + (SCENE - MORPH) / 2;

export function SantaLoader({ className = '' }: { className?: string }) {
  const svg = useRef<SVGSVGElement>(null);
  useEffect(() => {
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    svg.current?.pauseAnimations();
    svg.current?.setCurrentTime(GIFT_STILL);
  }, []);
  const anim = { dur: `${TOTAL}s`, repeatCount: 'indefinite', keyTimes: times, calcMode: 'spline', keySplines: splines } as const;
  return <svg ref={svg} viewBox="0 0 200 200" className={className} aria-hidden="true">
    <ellipse cx="100" cy="182" rx="56" ry="7" fill="var(--festive-ink)" opacity="0.08" />
    <g>
      <animateTransform attributeName="transform" type="translate" values={loader.translate} {...anim} />
      <g>
        <animateTransform attributeName="transform" type="rotate" values={loader.rotate} {...anim} />
        <path d={shapes[shapes.length - 1]} stroke="#e4e4e7" strokeWidth="2" strokeLinejoin="round">
          <animate attributeName="d" values={loader.d} {...anim} />
          <animate attributeName="fill" values={loader.fill} {...anim} />
        </path>
        {scenes.map((scene, i) => scene.details && <g key={i} opacity="0"><animate attributeName="opacity" values={loader.opacity(i)} {...anim} />{scene.details}</g>)}
      </g>
    </g>
  </svg>;
}
