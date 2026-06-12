/**
 * Shared Qibla compass dial variants — 'minimal' and 'geometric'.
 * (The 'classic' brass dial lives in components/QiblaDial.tsx and the
 * full-size version in app/(tabs)/qibla.tsx.)
 *
 * Everything is drawn in a 104×104 viewBox so the same artwork scales from
 * the small HomeHero dial to the full Qibla screen. Each style is split in
 * two layers so both consumers can compose it their own way:
 *
 *  - <XxxFace>   — static dial face (ring, ticks, cardinals)
 *  - <XxxNeedle> — Qibla needle + center bearing
 *
 * QiblaDial (home) renders Face static and spins the Needle by
 * qibla − heading. The Qibla screen renders the composed <MinimalDial> /
 * <GeometricDial> (Face + Needle fixed at qiblaAngle) and rotates the whole
 * SVG by −heading.
 */

import Svg, { Circle, G, Line, Path, Rect, Text as SvgText } from 'react-native-svg';

import { colors } from '@/constants/colors';

// Internal coordinate space — rendering scales via viewBox
export const DIAL_VB = 104;
const C = DIAL_VB / 2;

function polar(deg: number, r: number): { x: number; y: number } {
  const rad = (deg * Math.PI) / 180;
  return { x: C + r * Math.sin(rad), y: C - r * Math.cos(rad) };
}

const TICKS_72 = Array.from({ length: 72 }, (_, i) => i * 5);

interface DialLayerProps {
  aligned: boolean;
}

// ─── Minimal — clean dark watch face ─────────────────────────────────────────

const MINIMAL_CARDINALS: { deg: number; label: string }[] = [
  { deg: 0,   label: 'N' },
  { deg: 90,  label: 'E' },
  { deg: 180, label: 'S' },
  { deg: 270, label: 'W' },
];

export function MinimalFace({ aligned }: DialLayerProps) {
  const ringColor = aligned ? colors.success : colors.teal.bright;

  return (
    <G>
      {/* Face */}
      <Circle
        cx={C} cy={C} r={C - 4.5}
        fill={colors.bg.overlay}
        stroke={ringColor}
        strokeWidth={0.75}
        strokeOpacity={aligned ? 0.8 : 1}
      />

      {/* Ticks: short every 5°, long teal every 90° */}
      {TICKS_72.map((deg) => {
        const major = deg % 90 === 0;
        const a = polar(deg, C - 6);
        const b = polar(deg, C - (major ? 11.2 : 8.2));
        return (
          <Line
            key={deg}
            x1={a.x} y1={a.y} x2={b.x} y2={b.y}
            stroke={major ? colors.teal.bright : 'rgba(32,178,170,0.3)'}
            strokeWidth={major ? 0.75 : 0.4}
            strokeLinecap="round"
          />
        );
      })}

      {/* Cardinals — N highlighted in teal */}
      {MINIMAL_CARDINALS.map(({ deg, label }) => {
        const p = polar(deg, C - 16.5);
        return (
          <SvgText
            key={label}
            x={p.x} y={p.y + 1.8}
            fill={label === 'N' ? colors.teal.bright : colors.text.secondary}
            fontSize={4.8} fontFamily="Inter" fontWeight="600"
            textAnchor="middle"
          >
            {label}
          </SvgText>
        );
      })}
    </G>
  );
}

export function MinimalNeedle({ aligned }: DialLayerProps) {
  const tip = aligned ? colors.success : colors.gold;

  return (
    <G>
      {/* tail */}
      <Line
        x1={C} y1={C} x2={C} y2={C + 29}
        stroke="rgba(255,255,255,0.2)" strokeWidth={0.75} strokeLinecap="round"
      />
      {/* shaft */}
      <Line
        x1={C} y1={C} x2={C} y2={C - 29.5}
        stroke={tip} strokeWidth={0.75} strokeLinecap="round"
      />
      {/* pointed tip */}
      <Path
        d={`M ${C} ${C - 34} L ${C - 1.9} ${C - 29.2} L ${C + 1.9} ${C - 29.2} Z`}
        fill={tip}
      />
      {/* Miniature Kaaba at the tip */}
      <Rect
        x={C - 1.9} y={C - 40} width={3.8} height={3.8} rx={0.55}
        fill="#171210" stroke={colors.gold} strokeWidth={0.45}
      />
      <Rect x={C - 1.9} y={C - 38.9} width={3.8} height={0.7} fill={colors.gold} />

      {/* Center bearing + ruby pivot */}
      <Circle cx={C} cy={C} r={2.2} fill={colors.bg.card} stroke={colors.teal.bright} strokeWidth={0.55} />
      <Circle cx={C} cy={C} r={0.95} fill="#B3122E" />
    </G>
  );
}

// ─── Geometric — Islamic 8-pointed star frame ────────────────────────────────

const GEO_DIAMONDS = Array.from({ length: 16 }, (_, i) => i * 22.5);

const GEO_CARDINALS: { deg: number; label: string }[] = [
  { deg: 0,   label: 'ش' },  // شمال
  { deg: 90,  label: 'ش' },  // شرق
  { deg: 180, label: 'ج' },  // جنوب
  { deg: 270, label: 'غ' },  // غرب
];

/** Path for an n-pointed star (outer/inner radii alternating). */
function starPath(outerR: number, innerR: number, points: number): string {
  const step = 360 / points;
  const parts: string[] = [];
  for (let i = 0; i < points; i++) {
    const o = polar(i * step, outerR);
    const n = polar(i * step + step / 2, innerR);
    parts.push(`${i === 0 ? 'M' : 'L'} ${o.x} ${o.y}`);
    parts.push(`L ${n.x} ${n.y}`);
  }
  return `${parts.join(' ')} Z`;
}

/** Rub el Hizb: one square of the two-square overlap, as a Path string. */
function squarePath(circumR: number, rotated: boolean): string {
  const start = rotated ? 0 : 45;
  const pts = [0, 1, 2, 3].map((i) => polar(start + i * 90, circumR));
  return `M ${pts[0].x} ${pts[0].y} L ${pts[1].x} ${pts[1].y} L ${pts[2].x} ${pts[2].y} L ${pts[3].x} ${pts[3].y} Z`;
}

/** Small diamond centered on a dial-polar point. */
function diamondPath(deg: number, r: number, halfDiag: number): string {
  const c = polar(deg, r);
  return `M ${c.x} ${c.y - halfDiag} L ${c.x + halfDiag} ${c.y} L ${c.x} ${c.y + halfDiag} L ${c.x - halfDiag} ${c.y} Z`;
}

export function GeometricFace({ aligned }: DialLayerProps) {
  const diamondFill = aligned ? colors.success : colors.gold;

  return (
    <G>
      {/* Deep navy ground */}
      <Circle cx={C} cy={C} r={C - 2.2} fill="#050D1A" />

      {/* Inscribed circle behind the star */}
      <Circle cx={C} cy={C} r={46} fill="rgba(17,34,64,0.8)" />

      {/* Rub el Hizb — two overlapping squares rotated 45° */}
      <Path d={squarePath(C - 4.5, false)} stroke={colors.gold} strokeWidth={0.55} fill="none" />
      <Path d={squarePath(C - 4.5, true)}  stroke={colors.gold} strokeWidth={0.55} fill="none" />

      {/* Border ring: 16 gold diamonds */}
      {GEO_DIAMONDS.map((deg) => (
        <Path
          key={deg}
          d={diamondPath(deg, 43.8, 1.56)}
          fill={diamondFill}
          fillOpacity={aligned ? 1 : 0.5}
        />
      ))}

      {/* Dashed inner ring */}
      <Circle
        cx={C} cy={C} r={37}
        fill="none" stroke="rgba(201,168,76,0.3)" strokeWidth={0.4}
        strokeDasharray="1.9,1.9"
      />

      {/* Degree ring: alternating gold/teal ticks */}
      {TICKS_72.map((deg, i) => {
        const gold = i % 2 === 0;
        const a = polar(deg, 34.2);
        const b = polar(deg, 34.2 - (gold ? 2.2 : 1.5));
        return (
          <Line
            key={deg}
            x1={a.x} y1={a.y} x2={b.x} y2={b.y}
            stroke={gold ? 'rgba(201,168,76,0.7)' : 'rgba(32,178,170,0.6)'}
            strokeWidth={0.4}
            strokeLinecap="round"
          />
        );
      })}

      {/* Cardinals — Arabic letters in Amiri (keyed by degree: ش repeats) */}
      {GEO_CARDINALS.map(({ deg, label }) => {
        const p = polar(deg, 30.5);
        return (
          <SvgText
            key={deg}
            x={p.x} y={p.y + 2}
            fill={colors.gold}
            fontSize={5.9} fontFamily="Amiri" fontWeight="bold"
            textAnchor="middle"
          >
            {label}
          </SvgText>
        );
      })}
    </G>
  );
}

export function GeometricNeedle({ aligned }: DialLayerProps) {
  const goldLight = aligned ? '#9FE3A8' : colors.gold;
  const goldDark  = aligned ? '#3E9A52' : '#8F6E2F';

  return (
    <G>
      {/* upper half: elongated gold diamond, dark left / light right */}
      <Path d={`M ${C} ${C - 34.9} L ${C - 3} ${C - 8.9} L ${C} ${C} Z`} fill={goldDark} />
      <Path d={`M ${C} ${C - 34.9} L ${C + 3} ${C - 8.9} L ${C} ${C} Z`} fill={goldLight} />
      {/* lower half: slim teal steel */}
      <Path d={`M ${C} ${C} L ${C - 1.3} ${C + 5.2} L ${C} ${C + 28.2} Z`} fill={colors.teal.DEFAULT} />
      <Path d={`M ${C} ${C} L ${C + 1.3} ${C + 5.2} L ${C} ${C + 28.2} Z`} fill={colors.teal.light} />

      {/* Miniature Kaaba at the Qibla tip */}
      <Rect x={C - 3.4} y={C - 43.1} width={6.8} height={6.8} rx={0.9}
        fill="#171210" stroke={colors.gold} strokeWidth={0.65} />
      <Rect x={C - 3.4} y={C - 41} width={6.8} height={1.3} fill={colors.gold} />
      <Rect x={C + 0.6} y={C - 39.2} width={1.5} height={2.4} rx={0.3} fill="#C9A84C" fillOpacity={0.85} />

      {/* Center bearing: small 8-pointed star + ruby pivot */}
      <Path d={starPath(3.7, 1.7, 8)} fill={colors.gold} stroke="rgba(0,0,0,0.35)" strokeWidth={0.3} />
      <Circle cx={C} cy={C} r={0.95} fill="#B3122E" />
    </G>
  );
}

// ─── Composed dials (Qibla screen) ───────────────────────────────────────────
// Face + needle in one SVG, needle fixed at qiblaAngle. The caller rotates
// the whole thing by −heading (Animated.View), same as the classic dial.

export interface ComposedDialProps {
  size:       number;
  qiblaAngle: number;
  aligned:    boolean;
}

export function MinimalDial({ size, qiblaAngle, aligned }: ComposedDialProps) {
  return (
    <Svg width={size} height={size} viewBox={`0 0 ${DIAL_VB} ${DIAL_VB}`}>
      <MinimalFace aligned={aligned} />
      <G rotation={qiblaAngle} originX={C} originY={C}>
        <MinimalNeedle aligned={aligned} />
      </G>
    </Svg>
  );
}

export function GeometricDial({ size, qiblaAngle, aligned }: ComposedDialProps) {
  return (
    <Svg width={size} height={size} viewBox={`0 0 ${DIAL_VB} ${DIAL_VB}`}>
      <GeometricFace aligned={aligned} />
      <G rotation={qiblaAngle} originX={C} originY={C}>
        <GeometricNeedle aligned={aligned} />
      </G>
    </Svg>
  );
}
