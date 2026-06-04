// ui.jsx — phone frame, status bar, bottom nav, geometric pattern + small primitives
// Shares via window. Reads theme through CSS vars set on the frame.

let _patCount = 0;

// Seamless 8-point "khatam" lattice — restrained texture, not decoration.
function GeoPattern({ opacity, scale = 46, style }) {
  const id = React.useMemo(() => 'geo' + (_patCount++), []);
  const op = opacity != null ? opacity : 'var(--pattern-op)';
  return (
    <svg aria-hidden style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', opacity: op, color: 'var(--pattern)', pointerEvents: 'none', ...style }}>
      <defs>
        <pattern id={id} width={scale} height={scale} patternUnits="userSpaceOnUse">
          <path d="M23 0 L46 23 L23 46 L0 23 Z" fill="none" stroke="currentColor" strokeWidth="1"/>
          <path d="M6.74 6.74 H39.26 V39.26 H6.74 Z" fill="none" stroke="currentColor" strokeWidth="1"/>
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${id})`}/>
    </svg>
  );
}

function StatusBar({ tone = 'auto' }) {
  const c = tone === 'light' ? '#fff' : 'var(--bar-ink)';
  return (
    <div dir="ltr" style={{ height: 40, flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 22px 0 24px', position: 'relative', zIndex: 5 }}>
      <span style={{ fontFamily: FONTS.sans, fontSize: 14.5, fontWeight: 700, letterSpacing: '.2px', color: c }}>3:29</span>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: c }}>
        <svg width="17" height="12" viewBox="0 0 18 12"><path d="M1 8.5h2v3H1zM5 6h2v5.5H5zM9 3.5h2v8H9zM13 1h2v10.5h-2z" fill="currentColor"/></svg>
        <svg width="16" height="12" viewBox="0 0 16 12"><path d="M8 11.2 1 4.4a9.7 9.7 0 0 1 14 0L8 11.2Z" fill="currentColor"/></svg>
        <svg width="24" height="12" viewBox="0 0 26 12"><rect x="1" y="1.5" width="21" height="9" rx="2.5" fill="none" stroke="currentColor" strokeWidth="1.3" opacity="0.5"/><rect x="3" y="3.3" width="16" height="5.4" rx="1.2" fill="currentColor"/><rect x="23" y="4" width="2" height="4" rx="1" fill="currentColor" opacity="0.6"/></svg>
      </div>
    </div>
  );
}

function GestureBar({ tone = 'auto' }) {
  return (
    <div style={{ height: 22, flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ width: 128, height: 5, borderRadius: 3, background: tone === 'light' ? 'rgba(255,255,255,.85)' : 'var(--bar-ink)', opacity: tone === 'light' ? 0.85 : 0.32 }}/>
    </div>
  );
}

function PhoneFrame({ vars, children }) {
  return (
    <div style={{ ...vars, fontFamily: FONTS.sans, width: 392, height: 844, borderRadius: 46, padding: 0, background: '#0a0b0c', border: '1px solid rgba(255,255,255,0.07)', boxShadow: '0 50px 110px rgba(20,40,34,0.30), 0 8px 30px rgba(0,0,0,0.25)', position: 'relative', flexShrink: 0 }}>
      <div style={{ position: 'absolute', inset: 9, borderRadius: 38, overflow: 'hidden', background: 'var(--bg)', color: 'var(--text)', display: 'flex', flexDirection: 'column' }}>
        {children}
      </div>
    </div>
  );
}

// Bottom navigation
function BottomNav({ active, onNav }) {
  const { t, uiFont } = useL();
  const items = [
    { id: 'home', icon: 'home' },
    { id: 'quran', icon: 'quran' },
    { id: 'qibla', icon: 'qibla' },
    { id: 'tracker', icon: 'tracker' },
    { id: 'more', icon: 'more' },
  ];
  return (
    <div style={{ flexShrink: 0, display: 'flex', justifyContent: 'space-around', alignItems: 'stretch', padding: '8px 8px 4px', background: 'color-mix(in srgb, var(--surface) 88%, transparent)', backdropFilter: 'blur(14px)', borderTop: '1px solid var(--line)' }}>
      {items.map((it, i) => {
        const on = active === it.id;
        return (
          <button key={it.id} onClick={() => onNav(it.id)} style={{ flex: 1, border: 'none', background: 'none', cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, padding: '4px 0', color: on ? 'var(--primary)' : 'var(--faint)', fontFamily: uiFont }}>
            <div style={{ position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center', width: 46, height: 26, borderRadius: 13, background: on ? 'var(--soft)' : 'transparent', transition: 'background .2s' }}>
              <Icon name={it.icon} size={21} stroke={on ? 2 : 1.7}/>
            </div>
            <span style={{ fontSize: 10.5, fontWeight: on ? 700 : 600, letterSpacing: '.1px' }}>{t.nav[i]}</span>
          </button>
        );
      })}
    </div>
  );
}

// Toggle switch
function Toggle({ on, onChange, size = 1 }) {
  const w = 42 * size, h = 25 * size, k = (h - 6 * size);
  return (
    <button onClick={(e) => { e.stopPropagation(); onChange(!on); }} style={{ width: w, height: h, borderRadius: h, border: 'none', cursor: 'pointer', padding: 0, position: 'relative', background: on ? 'var(--primary)' : 'color-mix(in srgb, var(--text) 16%, transparent)', transition: 'background .22s' }}>
      <span style={{ position: 'absolute', top: 3 * size, left: on ? w - k - 3 * size : 3 * size, width: k, height: k, borderRadius: '50%', background: '#fff', boxShadow: '0 1px 3px rgba(0,0,0,.3)', transition: 'left .22s' }}/>
    </button>
  );
}

// Progress ring
function Ring({ value = 0, total = 5, size = 56, stroke = 5, color = 'var(--primary)', track = 'var(--line)', children }) {
  const r = (size - stroke) / 2, c = 2 * Math.PI * r, pct = Math.max(0, Math.min(1, value / total));
  return (
    <div style={{ position: 'relative', width: size, height: size, flexShrink: 0 }}>
      <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
        <circle cx={size/2} cy={size/2} r={r} fill="none" stroke={track} strokeWidth={stroke}/>
        <circle cx={size/2} cy={size/2} r={r} fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - pct)} style={{ transition: 'stroke-dashoffset .5s' }}/>
      </svg>
      <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{children}</div>
    </div>
  );
}

// Section heading
function SectionLabel({ fr, action, onAction }) {
  const { rtl } = useL();
  return (
    <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', padding: '0 2px 10px' }}>
      <span style={{ fontSize: 13, fontWeight: 700, letterSpacing: rtl ? 0 : '.3px', textTransform: rtl ? 'none' : 'uppercase', color: 'var(--faint)' }}>{fr}</span>
      {action && <button onClick={onAction} style={{ border: 'none', background: 'none', cursor: 'pointer', whiteSpace: 'nowrap', color: 'var(--primary)', fontSize: 13, fontWeight: 700, fontFamily: 'inherit' }}>{action}</button>}
    </div>
  );
}

Object.assign(window, { GeoPattern, StatusBar, GestureBar, PhoneFrame, BottomNav, Toggle, Ring, SectionLabel });
