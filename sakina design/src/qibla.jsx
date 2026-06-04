// qibla.jsx — interactive Qibla compass. Locale-aware. Drag to rotate; snaps on align.

function KaabaGlyph({ size = 26 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 28 28">
      <rect x="5" y="6" width="18" height="18" rx="2.5" fill="#1A1A1A"/>
      <rect x="5" y="11" width="18" height="2.4" fill="#D4A24A"/>
      <rect x="5" y="6" width="18" height="2.2" fill="#C9982F"/>
      <rect x="12" y="17" width="4" height="7" rx="1" fill="#C9982F" opacity="0.85"/>
    </svg>
  );
}

function Qibla({ onNav }) {
  const { t, rtl, uiFont, city } = useL();
  const BEARING = DATA.qibla.bearing;
  const [heading, setHeading] = React.useState(58);
  const [view, setView] = React.useState('compass');
  const drag = React.useRef(null);
  const boxRef = React.useRef(null);

  const angleAt = (e) => {
    const r = boxRef.current.getBoundingClientRect();
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    const pt = e.touches ? e.touches[0] : e;
    return Math.atan2(pt.clientY - cy, pt.clientX - cx) * 180 / Math.PI;
  };
  const onDown = (e) => { drag.current = { a: angleAt(e), h: heading }; };
  React.useEffect(() => {
    const move = (e) => { if (!drag.current) return; const a = angleAt(e); let nh = (drag.current.h + (drag.current.a - a)) % 360; if (nh < 0) nh += 360; setHeading(nh); };
    const up = () => { drag.current = null; };
    window.addEventListener('pointermove', move); window.addEventListener('pointerup', up);
    return () => { window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); };
  }, []);

  const dist = Math.abs(((heading - BEARING + 540) % 360) - 180);
  const aligned = dist < 5;
  const Dn = 278, R = Dn / 2;

  const ticks = [];
  for (let d = 0; d < 360; d += 5) {
    const major = d % 30 === 0;
    const len = major ? 13 : 7;
    const rad = (d - 90) * Math.PI / 180;
    const x1 = R + (R - 8) * Math.cos(rad), y1 = R + (R - 8) * Math.sin(rad);
    const x2 = R + (R - 8 - len) * Math.cos(rad), y2 = R + (R - 8 - len) * Math.sin(rad);
    ticks.push(<line key={d} x1={x1} y1={y1} x2={x2} y2={y2} stroke="currentColor" strokeWidth={major ? 1.8 : 1} opacity={major ? 0.55 : 0.28} strokeLinecap="round"/>);
  }
  const cardinals = rtl ? [['ش', 0], ['ق', 90], ['ج', 180], ['غ', 270]] : [['N', 0], ['E', 90], ['S', 180], ['O', 270]];
  const kaabaAngle = (BEARING - heading - 90) * Math.PI / 180;
  const kx = R + (R - 40) * Math.cos(kaabaAngle), ky = R + (R - 40) * Math.sin(kaabaAngle);
  const cityName = rtl ? city.ar : city.lat;

  const tabBtn = (id, label) => (
    <button key={id} onClick={() => setView(id)} style={{ flex: 1, padding: '9px', borderRadius: 12, border: 'none', cursor: 'pointer', background: view === id ? 'var(--surface)' : 'transparent', color: view === id ? 'var(--primary)' : 'var(--sub)', fontFamily: uiFont, fontSize: 13.5, fontWeight: 700, boxShadow: view === id ? 'var(--shadow-sm)' : 'none', transition: 'all .18s' }}>{label}</button>
  );

  return (
    <div dir={rtl ? 'rtl' : 'ltr'} style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', fontFamily: uiFont }}>
      <div style={{ flexShrink: 0, display: 'flex', alignItems: 'center', gap: 10, padding: '4px 18px 6px' }}>
        <button onClick={() => onNav('home')} style={{ border: 'none', background: 'none', cursor: 'pointer', color: 'var(--text)', display: 'flex', marginInlineStart: -6 }}><Icon name={rtl ? 'chevR' : 'chevL'} size={24}/></button>
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 17, fontWeight: 800, color: 'var(--text)' }}>{t.qibla}</div>
          <div style={{ fontSize: 12, color: 'var(--faint)' }}>{cityName} → {t.makkahWord}</div>
        </div>
        <span style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '6px 11px', borderRadius: 20, background: 'var(--soft)', color: 'var(--primary)', fontSize: 12, fontWeight: 700 }}>
          <svg width="14" height="12" viewBox="0 0 14 12"><path d="M1 8h2v3H1zM5 5h2v6H5zM9 2h2v9H9z" fill="currentColor"/></svg> {t.accuracy}
        </span>
      </div>

      <div style={{ flexShrink: 0, display: 'flex', gap: 4, margin: '6px 18px', padding: 4, borderRadius: 16, background: 'var(--surface-2)' }}>
        {tabBtn('compass', t.tabCompass)}{tabBtn('map', t.tabMap)}{tabBtn('ar', t.tabAR)}
      </div>

      {view !== 'compass' ? (
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 14, padding: 30, textAlign: 'center', color: 'var(--faint)' }}>
          <div style={{ width: 70, height: 70, borderRadius: 20, background: 'var(--surface)', border: '1px solid var(--line)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--primary)' }}><Icon name={view === 'map' ? 'map' : 'camera'} size={32}/></div>
          <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--sub)' }}>{view === 'map' ? t.mapTitle : t.arTitle}</div>
          <div style={{ fontSize: 13.5, maxWidth: 250, lineHeight: 1.5 }}>{view === 'map' ? t.mapDesc : t.arDesc}</div>
          <button onClick={() => setView('compass')} style={{ marginTop: 4, border: 'none', background: 'var(--soft)', color: 'var(--primary)', fontFamily: uiFont, fontWeight: 700, fontSize: 13.5, padding: '10px 18px', borderRadius: 12, cursor: 'pointer' }}>{t.backCompass}</button>
        </div>
      ) : (
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '0 20px' }}>
          <div style={{ fontSize: 13.5, color: 'var(--sub)', textAlign: 'center', marginBottom: 4, fontWeight: 500 }}>{t.flatGuide}</div>

          <div ref={boxRef} onPointerDown={onDown} style={{ position: 'relative', width: Dn, height: Dn, margin: '14px 0', cursor: 'grab', touchAction: 'none', userSelect: 'none' }}>
            <div style={{ position: 'absolute', top: -2, left: '50%', transform: 'translateX(-50%)', zIndex: 4, color: aligned ? '#1F9E6E' : 'var(--amber)' }}>
              <svg width="22" height="16" viewBox="0 0 22 16"><path d="M11 16 2 2h18L11 16Z" fill="currentColor"/></svg>
            </div>
            <div style={{ position: 'absolute', inset: 0, borderRadius: '50%', background: 'var(--surface)', border: '1px solid var(--line)', boxShadow: aligned ? '0 0 0 4px color-mix(in srgb, #1F9E6E 22%, transparent), var(--shadow)' : 'var(--shadow)', transition: 'box-shadow .25s', overflow: 'hidden' }}>
              <GeoPattern opacity={0.04} scale={40}/>
            </div>

            <svg width={Dn} height={Dn} viewBox={`0 0 ${Dn} ${Dn}`} style={{ position: 'absolute', inset: 0, color: 'var(--text)', transform: `rotate(${-heading}deg)`, transition: drag.current ? 'none' : 'transform .12s linear' }}>
              {ticks}
              {cardinals.map(([c, d]) => {
                const rad = (d - 90) * Math.PI / 180;
                const x = R + (R - 34) * Math.cos(rad), y = R + (R - 34) * Math.sin(rad);
                const isN = d === 0;
                return <text key={d} x={x} y={y} dy="0.36em" textAnchor="middle" style={{ fontFamily: rtl ? FONTS.ar : FONTS.sans, fontSize: isN ? 21 : 16, fontWeight: 800, fill: isN ? 'var(--amber)' : 'var(--sub)' }}>{c}</text>;
              })}
              <line x1={R} y1={R} x2={R + (R - 30) * Math.cos((BEARING - 90) * Math.PI / 180)} y2={R + (R - 30) * Math.sin((BEARING - 90) * Math.PI / 180)} stroke={aligned ? '#1F9E6E' : 'var(--primary)'} strokeWidth="2" strokeDasharray="2 5" opacity="0.5"/>
            </svg>

            <div style={{ position: 'absolute', left: kx - 21, top: ky - 21, width: 42, height: 42, borderRadius: '50%', background: aligned ? '#1F9E6E' : 'var(--primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 6px 16px rgba(0,0,0,.25)', transition: 'background .25s', zIndex: 3, animation: aligned ? 'wmPulse 1.4s ease-in-out infinite' : 'none' }}>
              <KaabaGlyph size={24}/>
            </div>

            <div style={{ position: 'absolute', left: '50%', top: '50%', transform: 'translate(-50%,-50%)', width: 130, height: 130, borderRadius: '50%', background: 'var(--bg)', border: '1px solid var(--line)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', zIndex: 2 }}>
              <div style={{ fontSize: 34, fontWeight: 800, color: 'var(--text)', lineHeight: 1, fontVariantNumeric: 'tabular-nums', fontFamily: FONTS.sans }}>{Math.round(heading)}°</div>
              <div style={{ fontSize: 11, color: 'var(--faint)', fontWeight: 600, marginTop: 3 }}>{t.heading}</div>
              <div style={{ width: 30, height: 1, background: 'var(--line)', margin: '7px 0' }}/>
              <div style={{ fontSize: 12, fontWeight: 700, color: aligned ? '#1F9E6E' : 'var(--primary)', fontFamily: FONTS.sans }}>{t.qibla} {BEARING}°</div>
            </div>
          </div>

          <div style={{ minHeight: 44, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, padding: '0 18px', borderRadius: 22, background: aligned ? 'color-mix(in srgb,#1F9E6E 14%,transparent)' : 'var(--surface)', border: `1px solid ${aligned ? 'color-mix(in srgb,#1F9E6E 40%,transparent)' : 'var(--line)'}`, color: aligned ? '#1F9E6E' : 'var(--sub)', transition: 'all .2s' }}>
            {aligned ? <><Icon name="check" size={19} stroke={2.4}/><span style={{ fontFamily: FONTS.ar, fontSize: 17, fontWeight: 700 }} dir="rtl">{t.foundAr}</span><span style={{ fontSize: 14, fontWeight: 700 }}>{t.found}</span></> : <span style={{ fontSize: 13.5, fontWeight: 600, textAlign: 'center' }}>{t.rotateHint}</span>}
          </div>

          <div style={{ display: 'flex', gap: 10, marginTop: 16, marginBottom: 8, width: '100%', maxWidth: 320 }}>
            {[[t.rDir, `${BEARING}°`], [t.rDist, t.distVal], [t.rCity, t.makkahWord]].map(([k, v], i) => (
              <div key={i} style={{ flex: 1, padding: '11px 8px', borderRadius: 14, background: 'var(--surface)', border: '1px solid var(--line)', textAlign: 'center' }}>
                <div style={{ fontSize: 14.5, fontWeight: 800, color: 'var(--text)', fontFamily: rtl ? FONTS.ar : FONTS.sans }}>{v}</div>
                <div style={{ fontSize: 11, color: 'var(--faint)', fontWeight: 600, marginTop: 2 }}>{k}</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

Object.assign(window, { Qibla });
