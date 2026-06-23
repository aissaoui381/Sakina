/**
 * Shared Qibla compass dial variants — 'minimal' (aviation steel),
 * 'geometric' (Ottoman gold), 'astrolabe' (engraved brass) and
 * 'marble' (white marble + gold). All match the visual depth of the
 * classic brass dial in QiblaDial.tsx. Cardinals are Latin N/E/S/W
 * across every style.
 *
 * ViewBox: 104×104  |  C = 52 (centre)
 * Same layer structure as classic:
 *   shadow → outer ring → knurling → bezel → face → ticks → cardinals
 *   → needle (shadow + two halves + Kaaba) → bearing cap + pivot
 *   → glass overlay
 */

import Svg, {
  Circle,
  Defs,
  Ellipse,
  G,
  Line,
  LinearGradient,
  Path,
  RadialGradient,
  Rect,
  Stop,
  Text as SvgText,
} from 'react-native-svg';

import { colors } from '@/constants/colors';

export const DIAL_VB = 104;
const C = DIAL_VB / 2; // 52

function polar(deg: number, r: number): { x: number; y: number } {
  const rad = (deg * Math.PI) / 180;
  return { x: C + r * Math.sin(rad), y: C - r * Math.cos(rad) };
}

const TICKS_72  = Array.from({ length: 72 }, (_, i) => i * 5);
const KNURLS_96 = Array.from({ length: 96 }, (_, i) => (i * 360) / 96);

interface DialLayerProps { aligned: boolean }

export interface ComposedDialProps {
  size:       number;
  qiblaAngle: number;
  aligned:    boolean;
}

// ─── MINIMAL — Precision Aviation / Military Watch ────────────────────────────
// Brushed steel outer rim → dark bezel → anthracite face with lume indices
// Aviation-style needle: white tip, dark tail, silver counterweight cap

const MIN_CARDINALS = [
  { deg: 0,   label: 'N', major: true  },
  { deg: 90,  label: 'E', major: false },
  { deg: 180, label: 'S', major: false },
  { deg: 270, label: 'W', major: false },
];

export function MinimalFace({ aligned }: DialLayerProps) {
  const haloColor = aligned ? colors.success : colors.teal.bright;

  return (
    <G>
      <Defs>
        {/* Brushed steel outer ring */}
        <LinearGradient id="min-steel" x1="0" y1="0" x2="0.3" y2="1">
          <Stop offset="0"    stopColor="#BFD0DC" />
          <Stop offset="0.3"  stopColor="#8099A8" />
          <Stop offset="0.65" stopColor="#4A5D6A" />
          <Stop offset="1"    stopColor="#28363F" />
        </LinearGradient>
        {/* Dark tactical bezel */}
        <LinearGradient id="min-bezel" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0"   stopColor="#3A4550" />
          <Stop offset="0.5" stopColor="#1C2830" />
          <Stop offset="1"   stopColor="#0A1218" />
        </LinearGradient>
        {/* Anthracite dial face */}
        <RadialGradient id="min-face" cx="38%" cy="30%" r="80%">
          <Stop offset="0"   stopColor="#22303C" />
          <Stop offset="0.6" stopColor="#18242E" />
          <Stop offset="1"   stopColor="#0E181F" />
        </RadialGradient>
        {/* Silver bearing cap */}
        <RadialGradient id="min-cap" cx="35%" cy="28%" r="80%">
          <Stop offset="0"   stopColor="#D8E8F2" />
          <Stop offset="0.5" stopColor="#7090A0" />
          <Stop offset="1"   stopColor="#304050" />
        </RadialGradient>
      </Defs>

      {/* Qibla-aligned glow */}
      {aligned && (
        <Circle cx={C} cy={C} r={C - 1} stroke={colors.success} strokeOpacity={0.6} strokeWidth={2} fill="none" />
      )}

      {/* Drop shadow */}
      <Ellipse cx={C} cy={C + 2.5} rx={C - 3} ry={C - 3.5} fill="#000" fillOpacity={0.40} />

      {/* Brushed steel outer ring */}
      <Circle cx={C} cy={C} r={C - 2.5} fill="url(#min-steel)" />

      {/* Knurled rim — alternating light/dark lines */}
      {KNURLS_96.map((deg, i) => {
        const a = polar(deg, C - 2.6);
        const b = polar(deg, C - 5.4);
        return (
          <Line
            key={deg}
            x1={a.x} y1={a.y} x2={b.x} y2={b.y}
            stroke={i % 2 === 0 ? 'rgba(0,0,0,0.45)' : 'rgba(200,220,235,0.35)'}
            strokeWidth={0.7}
          />
        );
      })}

      {/* Dark bezel */}
      <Circle cx={C} cy={C} r={C - 6} fill="url(#min-bezel)" stroke="rgba(0,0,0,0.6)" strokeWidth={0.5} />

      {/* Anthracite dial face */}
      <Circle cx={C} cy={C} r={C - 10} fill="url(#min-face)" stroke="rgba(20,30,40,0.8)" strokeWidth={0.6} />

      {/* Degree ring: minor every 5°, medium every 10°, major every 30° */}
      {TICKS_72.map((deg) => {
        const isCardinal = deg % 90 === 0;
        const isMajor    = deg % 30 === 0;
        const isMedium   = deg % 10 === 0 && !isMajor;
        const outerR = C - 11;
        const innerR = isCardinal ? C - 17.5 : isMajor ? C - 16 : isMedium ? C - 14 : C - 13;
        const a = polar(deg, outerR);
        const b = polar(deg, innerR);
        const stroke = isCardinal
          ? haloColor
          : isMajor ? '#90B0C8' : isMedium ? '#607888' : '#3A5060';
        return (
          <Line
            key={deg}
            x1={a.x} y1={a.y} x2={b.x} y2={b.y}
            stroke={stroke}
            strokeWidth={isCardinal ? 1.1 : isMajor ? 0.75 : 0.4}
            strokeLinecap="round"
          />
        );
      })}

      {/* Degree numerals every 30° (skip cardinals) */}
      {TICKS_72.filter((d) => d % 30 === 0 && d % 90 !== 0).map((deg) => {
        const p = polar(deg, C - 20);
        return (
          <SvgText
            key={deg}
            x={p.x} y={p.y + 1.4}
            fill="#506878" fontSize={3.4} fontFamily="Inter"
            textAnchor="middle"
          >
            {deg}
          </SvgText>
        );
      })}

      {/* Cardinal letters */}
      {MIN_CARDINALS.map(({ deg, label, major }) => {
        const p = polar(deg, C - 22.5);
        return (
          <SvgText
            key={label}
            x={p.x} y={p.y + 2.6}
            fill={major ? haloColor : '#7898A8'}
            fontSize={major ? 7.5 : 5.8}
            fontWeight="bold"
            fontFamily="Inter"
            textAnchor="middle"
          >
            {label}
          </SvgText>
        );
      })}

      {/* North index marker on the bezel */}
      <Path
        d={`M ${C} 7.5 L ${C - 2.2} 11.2 L ${C + 2.2} 11.2 Z`}
        fill="#C0392B"
      />

      {/* Faint inner reference ring */}
      <Circle cx={C} cy={C} r={24} fill="none" stroke="rgba(64,96,112,0.35)" strokeWidth={0.4} />
    </G>
  );
}

export function MinimalNeedle({ aligned }: DialLayerProps) {
  const tipLight = aligned ? '#A0F0B0' : '#EEF6FF';
  const tipDark  = aligned ? '#3E9A52' : '#9AB8CC';

  return (
    <G>
      <Defs>
        <RadialGradient id="min-tailcap" cx="35%" cy="28%" r="80%">
          <Stop offset="0"   stopColor="#C8DCE8" />
          <Stop offset="0.6" stopColor="#607888" />
          <Stop offset="1"   stopColor="#2A3840" />
        </RadialGradient>
      </Defs>

      {/* Needle shadow */}
      <Path
        d={`M ${C + 1.8} ${C - 34} L ${C + 4.2} ${C} L ${C + 1.8} ${C + 28} L ${C - 1.2} ${C} Z`}
        fill="#000" fillOpacity={0.28}
      />

      {/* Upper half — aviation white kite */}
      <Path d={`M ${C} ${C - 36} L ${C - 3} ${C - 6} L ${C} ${C} Z`} fill={tipDark} />
      <Path d={`M ${C} ${C - 36} L ${C + 3} ${C - 6} L ${C} ${C} Z`} fill={tipLight} />

      {/* Centre line on the upper half — lume stripe */}
      <Line
        x1={C} y1={C - 36} x2={C} y2={C - 6}
        stroke="rgba(255,255,255,0.18)" strokeWidth={0.5}
      />

      {/* Lower half — dark tactical counterweight */}
      <Path d={`M ${C} ${C} L ${C - 2} ${C + 8} L ${C} ${C + 28} Z`} fill="#1E2C38" />
      <Path d={`M ${C} ${C} L ${C + 2} ${C + 8} L ${C} ${C + 28} Z`} fill="#2E4050" />

      {/* Silver counterweight cap */}
      <Circle cx={C} cy={C + 27} r={2.8} fill="url(#min-tailcap)" stroke="rgba(0,0,0,0.35)" strokeWidth={0.4} />

      {/* Miniature Kaaba at the Qibla tip */}
      <Rect x={C - 2.1} y={C - 43.5} width={4.2} height={4.2} rx={0.65}
        fill="#171210" stroke={colors.gold} strokeWidth={0.55} />
      <Rect x={C - 2.1} y={C - 42.2} width={4.2} height={0.8} fill={colors.gold} />
      <Rect x={C + 0.5} y={C - 40.8} width={1.3} height={2.0} rx={0.25}
        fill="#C9A84C" fillOpacity={0.9} />

      {/* Sapphire-steel bearing cap */}
      <Circle cx={C} cy={C} r={4.8} fill="url(#min-cap)" stroke="rgba(0,0,0,0.45)" strokeWidth={0.5} />
      {/* Ruby pivot */}
      <Circle cx={C} cy={C} r={1.9} fill="#1A3A8F" />
      {/* Specular highlight */}
      <Circle cx={C - 0.7} cy={C - 0.8} r={0.65} fill="#8AB0FF" fillOpacity={0.9} />
    </G>
  );
}

// Glass dome — same as classic, reused for minimal
function MinimalGlass() {
  return (
    <Svg width="100%" height="100%" viewBox={`0 0 ${DIAL_VB} ${DIAL_VB}`}>
      <Ellipse
        cx={C - 13} cy={C - 17} rx={20} ry={11}
        fill="#FFFFFF" fillOpacity={0.10}
        transform={`rotate(-18 ${C - 13} ${C - 17})`}
      />
      <Path
        d={`M ${C + 29} ${C + 11} A 32 32 0 0 1 ${C + 8} ${C + 32}`}
        stroke="#FFFFFF" strokeOpacity={0.08} strokeWidth={2.2} fill="none" strokeLinecap="round"
      />
      <Circle cx={C} cy={C} r={C - 10} stroke="#000" strokeOpacity={0.10} strokeWidth={2} fill="none" />
    </Svg>
  );
}

// ─── GEOMETRIC — Ottoman Gold / Islamic Heritage Compass ──────────────────────
// Deep indigo ground → ornate gold outer ring → 8-pointed star frame
// → zellige tile ring → degree ring → Arabic cardinals
// Needle: engraved gold diamond, teal steel tail, star-hub bearing

/** n-pointed star path (outer/inner radii) */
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

/** Small diamond shape centred on a polar point */
function diamondPath(deg: number, r: number, d: number): string {
  const p = polar(deg, r);
  return `M ${p.x} ${p.y - d} L ${p.x + d} ${p.y} L ${p.x} ${p.y + d} L ${p.x - d} ${p.y} Z`;
}

// Latin cardinals, consistent across every dial style (N / E / S / W)
const GEO_CARDINALS = [
  { deg: 0,   label: 'N', north: true  },
  { deg: 90,  label: 'E', north: false },
  { deg: 180, label: 'S', north: false },
  { deg: 270, label: 'W', north: false },
];

const GEO_STUDS    = Array.from({ length: 16 }, (_, i) => i * 22.5);
const GEO_MINISTAR = Array.from({ length: 24 }, (_, i) => i * 15);

export function GeometricFace({ aligned }: DialLayerProps) {
  const goldPrimary = aligned ? colors.success : colors.gold;

  return (
    <G>
      <Defs>
        {/* Rich Ottoman gold outer rim */}
        <LinearGradient id="geo-gold" x1="0" y1="0" x2="0.3" y2="1">
          <Stop offset="0"    stopColor="#F0DC90" />
          <Stop offset="0.35" stopColor="#C9A84C" />
          <Stop offset="0.7"  stopColor="#8A6830" />
          <Stop offset="1"    stopColor="#4A3818" />
        </LinearGradient>
        {/* Deep indigo ground */}
        <RadialGradient id="geo-ground" cx="40%" cy="32%" r="85%">
          <Stop offset="0"   stopColor="#0E1830" />
          <Stop offset="0.6" stopColor="#080E1E" />
          <Stop offset="1"   stopColor="#030810" />
        </RadialGradient>
        {/* Gold bearing cap */}
        <RadialGradient id="geo-cap" cx="35%" cy="28%" r="80%">
          <Stop offset="0"   stopColor="#F4E0A0" />
          <Stop offset="0.5" stopColor="#B08A40" />
          <Stop offset="1"   stopColor="#5C3E18" />
        </RadialGradient>
      </Defs>

      {/* Qibla-aligned glow */}
      {aligned && (
        <Circle cx={C} cy={C} r={C - 1} stroke={colors.success} strokeOpacity={0.65} strokeWidth={2.2} fill="none" />
      )}

      {/* Drop shadow */}
      <Ellipse cx={C} cy={C + 2.5} rx={C - 3} ry={C - 3.5} fill="#000" fillOpacity={0.45} />

      {/* Gold outer rim */}
      <Circle cx={C} cy={C} r={C - 2.5} fill="url(#geo-gold)" />

      {/* Knurled gold rim — ornate alternating lines */}
      {KNURLS_96.map((deg, i) => {
        const a = polar(deg, C - 2.6);
        const b = polar(deg, C - 5.6);
        return (
          <Line
            key={deg}
            x1={a.x} y1={a.y} x2={b.x} y2={b.y}
            stroke={i % 2 === 0 ? 'rgba(0,0,0,0.40)' : 'rgba(255,236,160,0.35)'}
            strokeWidth={0.7}
          />
        );
      })}

      {/* Deep indigo inner field */}
      <Circle cx={C} cy={C} r={C - 6} fill="url(#geo-ground)" stroke="rgba(0,0,0,0.6)" strokeWidth={0.5} />

      {/* Outer 8-pointed star (Rub el Hizb) as frame — two squares */}
      <Path
        d={starPath(C - 7.5, C - 10.5, 8)}
        stroke={colors.gold} strokeWidth={0.6}
        fill="rgba(201,168,76,0.06)"
      />

      {/* 16 gold diamond studs on the inner rim */}
      {GEO_STUDS.map((deg) => (
        <Path
          key={deg}
          d={diamondPath(deg, C - 8.8, 1.7)}
          fill={goldPrimary}
          fillOpacity={aligned ? 1 : 0.65}
        />
      ))}

      {/* Second decorative ring: 24 mini 4-pointed stars */}
      {GEO_MINISTAR.map((deg) => {
        const p = polar(deg, C - 13.5);
        return (
          <Path
            key={deg}
            d={`M ${p.x} ${p.y - 1.6} L ${p.x + 0.7} ${p.y} L ${p.x} ${p.y + 1.6} L ${p.x - 0.7} ${p.y} Z`}
            fill={colors.gold}
            fillOpacity={0.35}
          />
        );
      })}

      {/* Dashed intermediate ring */}
      <Circle
        cx={C} cy={C} r={C - 15}
        fill="none" stroke="rgba(201,168,76,0.25)"
        strokeWidth={0.45} strokeDasharray="2.0,2.0"
      />

      {/* Degree ring: gold/teal alternating ticks */}
      {TICKS_72.map((deg) => {
        const isMajor = deg % 30 === 0;
        const a = polar(deg, C - 16);
        const b = polar(deg, C - 16 - (isMajor ? 4.5 : 2.5));
        return (
          <Line
            key={deg}
            x1={a.x} y1={a.y} x2={b.x} y2={b.y}
            stroke={isMajor ? 'rgba(201,168,76,0.85)' : 'rgba(32,178,170,0.5)'}
            strokeWidth={isMajor ? 0.7 : 0.38}
            strokeLinecap="round"
          />
        );
      })}

      {/* Inner 12-pointed Islamic star */}
      <Path
        d={starPath(18, 10, 12)}
        stroke="rgba(201,168,76,0.30)" strokeWidth={0.4}
        fill="rgba(201,168,76,0.04)"
      />

      {/* Cardinal directions — Latin N/E/S/W */}
      {GEO_CARDINALS.map(({ deg, label, north }) => {
        const p = polar(deg, C - 26);
        return (
          <SvgText
            key={deg}
            x={p.x} y={p.y + (north ? 2.6 : 2.0)}
            fill={north ? colors.gold : 'rgba(201,168,76,0.7)'}
            fontSize={north ? 7.5 : 5.8}
            fontWeight="bold"
            fontFamily="Inter"
            textAnchor="middle"
          >
            {label}
          </SvgText>
        );
      })}

      {/* North gold triangle on the outer rim */}
      <Path
        d={`M ${C} 7.5 L ${C - 2.4} 11.5 L ${C + 2.4} 11.5 Z`}
        fill={colors.gold}
      />

    </G>
  );
}

export function GeometricNeedle({ aligned }: DialLayerProps) {
  const goldLight = aligned ? '#A0F0B0' : '#F0DC90';
  const goldDark  = aligned ? '#3E9A52' : '#8A6820';

  return (
    <G>
      {/* Needle shadow */}
      <Path
        d={`M ${C + 1.8} ${C - 35} L ${C + 4.5} ${C} L ${C + 1.8} ${C + 26} L ${C - 1.2} ${C} Z`}
        fill="#000" fillOpacity={0.30}
      />

      {/* Upper half — engraved gold kite */}
      <Path d={`M ${C} ${C - 37} L ${C - 3.5} ${C - 7} L ${C} ${C} Z`} fill={goldDark} />
      <Path d={`M ${C} ${C - 37} L ${C + 3.5} ${C - 7} L ${C} ${C} Z`} fill={goldLight} />

      {/* Engraving lines on upper half */}
      <Line x1={C} y1={C - 37} x2={C} y2={C - 10}
        stroke="rgba(255,255,255,0.18)" strokeWidth={0.5} />
      <Line x1={C - 1.4} y1={C - 28} x2={C + 1.4} y2={C - 20}
        stroke="rgba(255,255,255,0.12)" strokeWidth={0.35} />
      <Line x1={C - 2.4} y1={C - 20} x2={C + 2.4} y2={C - 12}
        stroke="rgba(255,255,255,0.10)" strokeWidth={0.35} />

      {/* Lower half — teal steel */}
      <Path d={`M ${C} ${C} L ${C - 1.8} ${C + 7} L ${C} ${C + 27} Z`} fill={colors.teal.DEFAULT} />
      <Path d={`M ${C} ${C} L ${C + 1.8} ${C + 7} L ${C} ${C + 27} Z`} fill={colors.teal.light} />

      {/* Tail counterweight cap */}
      <Circle cx={C} cy={C + 26} r={2.8}
        fill="url(#geo-cap)" stroke="rgba(0,0,0,0.35)" strokeWidth={0.4} />

      {/* Miniature Kaaba at the Qibla tip */}
      <Rect x={C - 3.2} y={C - 45.5} width={6.4} height={6.4} rx={0.9}
        fill="#171210" stroke={colors.gold} strokeWidth={0.65} />
      <Rect x={C - 3.2} y={C - 43.4} width={6.4} height={1.3} fill={colors.gold} />
      <Rect x={C + 0.5} y={C - 41.5} width={1.5} height={2.4} rx={0.3}
        fill="#C9A84C" fillOpacity={0.88} />

      {/* 8-pointed star center hub */}
      <Path d={starPath(5.2, 2.5, 8)}
        fill="url(#geo-cap)" stroke="rgba(0,0,0,0.40)" strokeWidth={0.3} />
      {/* Ruby pivot */}
      <Circle cx={C} cy={C} r={1.9} fill="#B3122E" />
      {/* Specular highlight */}
      <Circle cx={C - 0.6} cy={C - 0.7} r={0.6} fill="#FF9FB0" fillOpacity={0.85} />
    </G>
  );
}

// ─── ASTROLABE — Antique Engraved Brass / Stereographic ──────────────────────
// Aged-brass case → engraved concentric rings → off-centre tropic circles
// (stereographic projection cue) → fine degree graticule → Latin cardinals
// Needle: slim filigree rule with a brass star hub

const AST_CARDINALS = [
  { deg: 0,   label: 'N', north: true  },
  { deg: 90,  label: 'E', north: false },
  { deg: 180, label: 'S', north: false },
  { deg: 270, label: 'W', north: false },
];

const AST_RINGS = [C - 12, C - 16, C - 21, C - 27];

export function AstrolabeFace({ aligned }: DialLayerProps) {
  const accent = aligned ? colors.success : colors.gold;

  return (
    <G>
      <Defs>
        {/* Aged brass outer rim */}
        <LinearGradient id="ast-brass" x1="0" y1="0" x2="0.3" y2="1">
          <Stop offset="0"    stopColor="#E8CF8A" />
          <Stop offset="0.35" stopColor="#BFA050" />
          <Stop offset="0.7"  stopColor="#86672E" />
          <Stop offset="1"    stopColor="#3F2E10" />
        </LinearGradient>
        {/* Engraved brass field */}
        <RadialGradient id="ast-face" cx="40%" cy="32%" r="88%">
          <Stop offset="0"   stopColor="#6A552A" />
          <Stop offset="0.55" stopColor="#473714" />
          <Stop offset="1"   stopColor="#241A09" />
        </RadialGradient>
        {/* Brass bearing cap */}
        <RadialGradient id="ast-cap" cx="36%" cy="28%" r="80%">
          <Stop offset="0"   stopColor="#F2DC9A" />
          <Stop offset="0.55" stopColor="#B08D45" />
          <Stop offset="1"   stopColor="#4A3817" />
        </RadialGradient>
      </Defs>

      {/* Qibla-aligned glow */}
      {aligned && (
        <Circle cx={C} cy={C} r={C - 1} stroke={colors.success} strokeOpacity={0.6} strokeWidth={2} fill="none" />
      )}

      {/* Drop shadow */}
      <Ellipse cx={C} cy={C + 2.5} rx={C - 3} ry={C - 3.5} fill="#000" fillOpacity={0.45} />

      {/* Brass outer ring */}
      <Circle cx={C} cy={C} r={C - 2.5} fill="url(#ast-brass)" />

      {/* Knurled rim */}
      {KNURLS_96.map((deg, i) => {
        const a = polar(deg, C - 2.6);
        const b = polar(deg, C - 5.4);
        return (
          <Line
            key={deg}
            x1={a.x} y1={a.y} x2={b.x} y2={b.y}
            stroke={i % 2 === 0 ? 'rgba(0,0,0,0.42)' : 'rgba(255,236,160,0.32)'}
            strokeWidth={0.7}
          />
        );
      })}

      {/* Engraved brass field */}
      <Circle cx={C} cy={C} r={C - 6} fill="url(#ast-face)" stroke="rgba(0,0,0,0.55)" strokeWidth={0.5} />

      {/* Concentric engraved rings */}
      {AST_RINGS.map((r) => (
        <Circle key={r} cx={C} cy={C} r={r} fill="none" stroke="rgba(201,168,76,0.45)" strokeWidth={0.4} />
      ))}

      {/* Off-centre tropic circles — stereographic projection cue */}
      <Circle cx={C} cy={C - 6} r={14} fill="none" stroke="rgba(201,168,76,0.30)" strokeWidth={0.4} />
      <Circle cx={C} cy={C - 9} r={9}  fill="none" stroke="rgba(201,168,76,0.22)" strokeWidth={0.4} />

      {/* Degree graticule: minor 5°, major 30° */}
      {TICKS_72.map((deg) => {
        const isCardinal = deg % 90 === 0;
        const isMajor    = deg % 30 === 0;
        const outerR = C - 6.5;
        const innerR = isCardinal ? C - 13 : isMajor ? C - 11 : C - 9;
        const a = polar(deg, outerR);
        const b = polar(deg, innerR);
        return (
          <Line
            key={deg}
            x1={a.x} y1={a.y} x2={b.x} y2={b.y}
            stroke={isCardinal ? accent : isMajor ? 'rgba(201,168,76,0.8)' : 'rgba(180,150,90,0.45)'}
            strokeWidth={isCardinal ? 1.1 : isMajor ? 0.7 : 0.38}
            strokeLinecap="round"
          />
        );
      })}

      {/* Hour-line spokes every 30° (astrolabe rete cue) */}
      {TICKS_72.filter((d) => d % 30 === 0).map((deg) => {
        const a = polar(deg, C - 27);
        return (
          <Line
            key={deg}
            x1={C} y1={C} x2={a.x} y2={a.y}
            stroke="rgba(201,168,76,0.16)" strokeWidth={0.35}
          />
        );
      })}

      {/* Cardinal letters — Latin N/E/S/W */}
      {AST_CARDINALS.map(({ deg, label, north }) => {
        const p = polar(deg, C - 30);
        return (
          <SvgText
            key={label}
            x={p.x} y={p.y + (north ? 2.6 : 2.0)}
            fill={north ? accent : 'rgba(230,205,140,0.85)'}
            fontSize={north ? 7 : 5.4}
            fontWeight="bold"
            fontFamily="Inter"
            textAnchor="middle"
          >
            {label}
          </SvgText>
        );
      })}

      {/* North index triangle */}
      <Path d={`M ${C} 7.5 L ${C - 2.2} 11.2 L ${C + 2.2} 11.2 Z`} fill={colors.gold} />
    </G>
  );
}

export function AstrolabeNeedle({ aligned }: DialLayerProps) {
  const ruleLight = aligned ? '#A0F0B0' : '#F0DC90';
  const ruleDark  = aligned ? '#3E9A52' : '#8A6820';

  return (
    <G>
      <Defs>
        {/* Self-contained so the needle works in QiblaDial's split-Svg layout */}
        <RadialGradient id="ast-needle-cap" cx="36%" cy="28%" r="80%">
          <Stop offset="0"   stopColor="#F2DC9A" />
          <Stop offset="0.55" stopColor="#B08D45" />
          <Stop offset="1"   stopColor="#4A3817" />
        </RadialGradient>
      </Defs>

      {/* Shadow */}
      <Path
        d={`M ${C + 1.2} ${C - 33} L ${C + 2.4} ${C} L ${C + 1.2} ${C + 25} L ${C - 0.6} ${C} Z`}
        fill="#000" fillOpacity={0.28}
      />

      {/* Slim filigree rule — Qibla arm */}
      <Path d={`M ${C} ${C - 35} L ${C - 1.7} ${C - 4} L ${C} ${C} Z`} fill={ruleDark} />
      <Path d={`M ${C} ${C - 35} L ${C + 1.7} ${C - 4} L ${C} ${C} Z`} fill={ruleLight} />
      {/* Pierced openwork dots along the rule */}
      <Circle cx={C} cy={C - 27} r={1.0} fill="#2E2310" />
      <Circle cx={C} cy={C - 20} r={0.8} fill="#2E2310" />

      {/* Tail arm */}
      <Path d={`M ${C} ${C} L ${C - 1.3} ${C + 6} L ${C} ${C + 24} Z`} fill="#3A2C12" />
      <Path d={`M ${C} ${C} L ${C + 1.3} ${C + 6} L ${C} ${C + 24} Z`} fill="#6A552A" />
      <Circle cx={C} cy={C + 23} r={2.4} fill="url(#ast-needle-cap)" stroke="rgba(0,0,0,0.35)" strokeWidth={0.4} />

      {/* Miniature Kaaba at the Qibla tip */}
      <Rect x={C - 2.1} y={C - 42.5} width={4.2} height={4.2} rx={0.65}
        fill="#171210" stroke={colors.gold} strokeWidth={0.55} />
      <Rect x={C - 2.1} y={C - 41.2} width={4.2} height={0.8} fill={colors.gold} />

      {/* Brass star hub */}
      <Path d={starPath(5.0, 2.4, 8)} fill="url(#ast-needle-cap)" stroke="rgba(0,0,0,0.4)" strokeWidth={0.3} />
      <Circle cx={C} cy={C} r={1.7} fill="#5C4520" />
      <Circle cx={C - 0.6} cy={C - 0.7} r={0.6} fill="#F2DC9A" fillOpacity={0.9} />
    </G>
  );
}

// ─── MARBLE — White Marble Face with Gold Inlay ───────────────────────────────
// Polished gold case → veined white marble field → gold ring + ticks
// → Latin cardinals → gold needle with specular highlight

const MAR_CARDINALS = [
  { deg: 0,   label: 'N', north: true  },
  { deg: 90,  label: 'E', north: false },
  { deg: 180, label: 'S', north: false },
  { deg: 270, label: 'W', north: false },
];

export function MarbleFace({ aligned }: DialLayerProps) {
  const accent = aligned ? colors.success : colors.gold;

  return (
    <G>
      <Defs>
        {/* Polished gold rim */}
        <LinearGradient id="mar-gold" x1="0" y1="0" x2="0.3" y2="1">
          <Stop offset="0"    stopColor="#F6E4A6" />
          <Stop offset="0.35" stopColor="#D4B45C" />
          <Stop offset="0.7"  stopColor="#9A7634" />
          <Stop offset="1"    stopColor="#574017" />
        </LinearGradient>
        {/* Veined white marble field */}
        <RadialGradient id="mar-face" cx="38%" cy="30%" r="90%">
          <Stop offset="0"   stopColor="#FFFFFF" />
          <Stop offset="0.55" stopColor="#F1F0EC" />
          <Stop offset="1"   stopColor="#D6D5CF" />
        </RadialGradient>
        {/* Gold bearing cap */}
        <RadialGradient id="mar-cap" cx="36%" cy="28%" r="80%">
          <Stop offset="0"   stopColor="#F8E8B0" />
          <Stop offset="0.55" stopColor="#C8A24E" />
          <Stop offset="1"   stopColor="#6A4E1E" />
        </RadialGradient>
      </Defs>

      {/* Qibla-aligned glow */}
      {aligned && (
        <Circle cx={C} cy={C} r={C - 1} stroke={colors.success} strokeOpacity={0.6} strokeWidth={2} fill="none" />
      )}

      {/* Drop shadow */}
      <Ellipse cx={C} cy={C + 2.5} rx={C - 3} ry={C - 3.5} fill="#000" fillOpacity={0.40} />

      {/* Polished gold outer ring */}
      <Circle cx={C} cy={C} r={C - 2.5} fill="url(#mar-gold)" />

      {/* Knurled gold rim */}
      {KNURLS_96.map((deg, i) => {
        const a = polar(deg, C - 2.6);
        const b = polar(deg, C - 5.2);
        return (
          <Line
            key={deg}
            x1={a.x} y1={a.y} x2={b.x} y2={b.y}
            stroke={i % 2 === 0 ? 'rgba(0,0,0,0.30)' : 'rgba(255,240,190,0.40)'}
            strokeWidth={0.6}
          />
        );
      })}

      {/* Marble field */}
      <Circle cx={C} cy={C} r={C - 6} fill="url(#mar-face)" stroke="rgba(150,130,80,0.5)" strokeWidth={0.5} />

      {/* Marble veins — soft grey strokes */}
      <Path d={`M ${C - 26} ${C - 8} Q ${C - 6} ${C + 4} ${C + 12} ${C - 14}`}
        stroke="rgba(120,122,130,0.22)" strokeWidth={0.7} fill="none" strokeLinecap="round" />
      <Path d={`M ${C - 14} ${C + 22} Q ${C + 2} ${C + 2} ${C + 24} ${C + 10}`}
        stroke="rgba(120,122,130,0.18)" strokeWidth={0.6} fill="none" strokeLinecap="round" />
      <Path d={`M ${C + 6} ${C - 24} Q ${C + 14} ${C - 6} ${C + 8} ${C + 16}`}
        stroke="rgba(120,122,130,0.14)" strokeWidth={0.5} fill="none" strokeLinecap="round" />

      {/* Carved inner shadow ring for depth */}
      <Circle cx={C} cy={C} r={C - 7.5} fill="none" stroke="rgba(0,0,0,0.10)" strokeWidth={1.4} />

      {/* Gold inner ring */}
      <Circle cx={C} cy={C} r={C - 11} fill="none" stroke={colors.gold} strokeOpacity={0.55} strokeWidth={0.6} />

      {/* Degree ring: minor 5°, major 30° in gold */}
      {TICKS_72.map((deg) => {
        const isCardinal = deg % 90 === 0;
        const isMajor    = deg % 30 === 0;
        const outerR = C - 11.5;
        const innerR = isCardinal ? C - 17.5 : isMajor ? C - 16 : C - 14;
        const a = polar(deg, outerR);
        const b = polar(deg, innerR);
        return (
          <Line
            key={deg}
            x1={a.x} y1={a.y} x2={b.x} y2={b.y}
            stroke={isCardinal ? accent : isMajor ? 'rgba(154,118,52,0.85)' : 'rgba(154,118,52,0.40)'}
            strokeWidth={isCardinal ? 1.1 : isMajor ? 0.7 : 0.38}
            strokeLinecap="round"
          />
        );
      })}

      {/* Cardinal letters — Latin N/E/S/W */}
      {MAR_CARDINALS.map(({ deg, label, north }) => {
        const p = polar(deg, C - 22);
        return (
          <SvgText
            key={label}
            x={p.x} y={p.y + (north ? 2.6 : 2.0)}
            fill={north ? accent : '#3A352A'}
            fontSize={north ? 7.5 : 5.8}
            fontWeight="bold"
            fontFamily="Inter"
            textAnchor="middle"
          >
            {label}
          </SvgText>
        );
      })}

      {/* North index triangle */}
      <Path d={`M ${C} 7.5 L ${C - 2.2} 11.2 L ${C + 2.2} 11.2 Z`} fill={colors.gold} />
    </G>
  );
}

export function MarbleNeedle({ aligned }: DialLayerProps) {
  const goldLight = aligned ? '#A0F0B0' : '#F6E4A6';
  const goldDark  = aligned ? '#3E9A52' : '#9A7634';

  return (
    <G>
      <Defs>
        {/* Self-contained so the needle works in QiblaDial's split-Svg layout */}
        <RadialGradient id="mar-needle-cap" cx="36%" cy="28%" r="80%">
          <Stop offset="0"   stopColor="#F8E8B0" />
          <Stop offset="0.55" stopColor="#C8A24E" />
          <Stop offset="1"   stopColor="#6A4E1E" />
        </RadialGradient>
      </Defs>

      {/* Shadow */}
      <Path
        d={`M ${C + 1.6} ${C - 34} L ${C + 4.0} ${C} L ${C + 1.6} ${C + 26} L ${C - 1.0} ${C} Z`}
        fill="#000" fillOpacity={0.22}
      />

      {/* Qibla arm — gold kite */}
      <Path d={`M ${C} ${C - 36} L ${C - 3} ${C - 6} L ${C} ${C} Z`} fill={goldDark} />
      <Path d={`M ${C} ${C - 36} L ${C + 3} ${C - 6} L ${C} ${C} Z`} fill={goldLight} />
      {/* Specular highlight on the bright half */}
      <Line x1={C + 0.8} y1={C - 32} x2={C + 1.6} y2={C - 10}
        stroke="rgba(255,255,255,0.5)" strokeWidth={0.5} strokeLinecap="round" />

      {/* Tail arm — graphite */}
      <Path d={`M ${C} ${C} L ${C - 2} ${C + 8} L ${C} ${C + 26} Z`} fill="#3A3A40" />
      <Path d={`M ${C} ${C} L ${C + 2} ${C + 8} L ${C} ${C + 26} Z`} fill="#5A5A62" />
      <Circle cx={C} cy={C + 25} r={2.6} fill="url(#mar-needle-cap)" stroke="rgba(0,0,0,0.3)" strokeWidth={0.4} />

      {/* Miniature Kaaba at the Qibla tip */}
      <Rect x={C - 2.1} y={C - 43.5} width={4.2} height={4.2} rx={0.65}
        fill="#171210" stroke={colors.gold} strokeWidth={0.55} />
      <Rect x={C - 2.1} y={C - 42.2} width={4.2} height={0.8} fill={colors.gold} />

      {/* Gold bearing cap + pivot */}
      <Circle cx={C} cy={C} r={4.6} fill="url(#mar-needle-cap)" stroke="rgba(0,0,0,0.35)" strokeWidth={0.5} />
      <Circle cx={C} cy={C} r={1.8} fill="#5C4520" />
      <Circle cx={C - 0.7} cy={C - 0.8} r={0.65} fill="#F8E8B0" fillOpacity={0.95} />
    </G>
  );
}

// ─── Composed dials (Qibla screen full-size) ──────────────────────────────────

export function MinimalDial({ size, qiblaAngle, aligned }: ComposedDialProps) {
  return (
    <Svg width={size} height={size} viewBox={`0 0 ${DIAL_VB} ${DIAL_VB}`}>
      <MinimalFace aligned={aligned} />
      <G rotation={qiblaAngle} originX={C} originY={C}>
        <MinimalNeedle aligned={aligned} />
      </G>
      {/* Glass dome — always on top */}
      <Ellipse
        cx={C - 13} cy={C - 17} rx={20} ry={11}
        fill="#FFFFFF" fillOpacity={0.10}
        transform={`rotate(-18 ${C - 13} ${C - 17})`}
      />
      <Path
        d={`M ${C + 29} ${C + 11} A 32 32 0 0 1 ${C + 8} ${C + 32}`}
        stroke="#FFFFFF" strokeOpacity={0.08} strokeWidth={2.2} fill="none" strokeLinecap="round"
      />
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
      {/* Glass dome */}
      <Ellipse
        cx={C - 13} cy={C - 17} rx={20} ry={11}
        fill="#FFFFFF" fillOpacity={0.08}
        transform={`rotate(-18 ${C - 13} ${C - 17})`}
      />
      <Path
        d={`M ${C + 29} ${C + 11} A 32 32 0 0 1 ${C + 8} ${C + 32}`}
        stroke="#FFFFFF" strokeOpacity={0.07} strokeWidth={2.2} fill="none" strokeLinecap="round"
      />
    </Svg>
  );
}

export function AstrolabeDial({ size, qiblaAngle, aligned }: ComposedDialProps) {
  return (
    <Svg width={size} height={size} viewBox={`0 0 ${DIAL_VB} ${DIAL_VB}`}>
      <AstrolabeFace aligned={aligned} />
      <G rotation={qiblaAngle} originX={C} originY={C}>
        <AstrolabeNeedle aligned={aligned} />
      </G>
      {/* Glass dome */}
      <Ellipse
        cx={C - 13} cy={C - 17} rx={20} ry={11}
        fill="#FFFFFF" fillOpacity={0.07}
        transform={`rotate(-18 ${C - 13} ${C - 17})`}
      />
      <Path
        d={`M ${C + 29} ${C + 11} A 32 32 0 0 1 ${C + 8} ${C + 32}`}
        stroke="#FFFFFF" strokeOpacity={0.06} strokeWidth={2.2} fill="none" strokeLinecap="round"
      />
    </Svg>
  );
}

export function MarbleDial({ size, qiblaAngle, aligned }: ComposedDialProps) {
  return (
    <Svg width={size} height={size} viewBox={`0 0 ${DIAL_VB} ${DIAL_VB}`}>
      <MarbleFace aligned={aligned} />
      <G rotation={qiblaAngle} originX={C} originY={C}>
        <MarbleNeedle aligned={aligned} />
      </G>
      {/* Glass dome */}
      <Ellipse
        cx={C - 13} cy={C - 17} rx={20} ry={11}
        fill="#FFFFFF" fillOpacity={0.14}
        transform={`rotate(-18 ${C - 13} ${C - 17})`}
      />
      <Path
        d={`M ${C + 29} ${C + 11} A 32 32 0 0 1 ${C + 8} ${C + 32}`}
        stroke="#FFFFFF" strokeOpacity={0.10} strokeWidth={2.2} fill="none" strokeLinecap="round"
      />
    </Svg>
  );
}

