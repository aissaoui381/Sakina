// athan.jsx — full-screen Athan takeover. Always dark & dramatic. Locale-aware.
// "الصلاة خير من النوم" line shows for Fajr ONLY (traditional Athan addition).

function Athan({ prayer, onClose }) {
  const { t, rtl, uiFont, city } = useL();
  const p = prayer || { key: 'maghrib', ar: 'المغرب', fr: 'Maghrib', t: '20:38' };
  const [silenced, setSilenced] = React.useState(false);
  const clock = new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  const isFajr = p.key === 'fajr';

  return (
    <div dir={rtl ? 'rtl' : 'ltr'} onClick={onClose} style={{ position: 'absolute', inset: 0, zIndex: 50, cursor: 'pointer', overflow: 'hidden', background: 'radial-gradient(120% 90% at 50% 32%, #11463C 0%, #0A271F 45%, #050F0C 100%)', display: 'flex', flexDirection: 'column', opacity: 1, fontFamily: uiFont }}>
      <GeoPattern opacity={0.07} scale={62} style={{ color: '#EBD6A6' }}/>

      <svg viewBox="0 0 392 240" preserveAspectRatio="xMidYMax meet" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, width: '100%', opacity: 0.5 }}>
        <defs><linearGradient id="archG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#06120E" stopOpacity="0"/><stop offset="1" stopColor="#04100C"/></linearGradient></defs>
        <path d="M0 240 V150 H40 V120 Q40 92 68 92 Q96 92 96 120 V150 H150 V96 Q150 58 196 40 Q242 58 242 96 V150 H296 V120 Q296 92 324 92 Q352 92 352 120 V150 H392 V240 Z" fill="url(#archG)"/>
        <circle cx="196" cy="34" r="5" fill="#EBD6A6" opacity="0.8"/>
        <path d="M193 31a6 6 0 1 0 4 11 4.6 4.6 0 1 1-4-11Z" fill="#EBD6A6" opacity="0.9"/>
      </svg>

      <div style={{ position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center', paddingTop: 22 }}>
        <span style={{ fontFamily: FONTS.ar, fontSize: 15, fontWeight: 600, letterSpacing: rtl ? 0 : '2px', color: 'rgba(235,214,166,.7)' }} dir="rtl">{t.itsTime}</span>
      </div>

      <div style={{ position: 'relative', flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', paddingBottom: 40 }}>
        {!silenced && [0, 1, 2].map(i => (
          <span key={i} style={{ position: 'absolute', width: 200, height: 200, borderRadius: '50%', border: '1.5px solid rgba(235,214,166,.4)', animation: `wmRipple 3.4s cubic-bezier(.2,.6,.3,1) ${i * 1.13}s infinite` }}/>
        ))}
        <div style={{ position: 'absolute', width: 280, height: 280, borderRadius: '50%', background: 'radial-gradient(circle, rgba(63,182,166,.28), transparent 65%)', animation: 'wmBreath 4s ease-in-out infinite' }}/>

        <div style={{ position: 'relative', textAlign: 'center', animation: 'wmBreath 4s ease-in-out infinite' }}>
          <div style={{ fontFamily: FONTS.ar, fontSize: 80, fontWeight: 700, color: '#fff', lineHeight: 1.1, textShadow: '0 4px 40px rgba(63,182,166,.4)' }} dir="rtl">{p.ar}</div>
          <div style={{ fontSize: 18, fontWeight: 600, color: 'rgba(235,214,166,.92)', letterSpacing: '2px', marginTop: 2, fontFamily: FONTS.sans }}>{p.fr.toUpperCase()}</div>
          {isFajr && <div style={{ fontFamily: FONTS.ar, fontSize: 22, fontWeight: 600, color: 'rgba(255,255,255,.78)', marginTop: 14 }} dir="rtl">الصلاة خير من النوم</div>}
        </div>

        <div style={{ position: 'relative', marginTop: 30, textAlign: 'center' }}>
          <div style={{ fontSize: 40, fontWeight: 300, color: '#fff', fontVariantNumeric: 'tabular-nums', letterSpacing: '1px', fontFamily: FONTS.sans }}>{clock}</div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, fontSize: 13.5, color: 'rgba(255,255,255,.55)', marginTop: 4 }}>
            <Icon name="pin" size={14}/> <span style={{ fontFamily: rtl ? FONTS.ar : FONTS.sans }}>{rtl ? city.ar : city.lat}</span>
          </div>
        </div>
      </div>

      <div style={{ position: 'relative', padding: '0 28px 40px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14 }}>
        <button onClick={(e) => { e.stopPropagation(); silenced ? onClose() : setSilenced(true); }} style={{ width: 72, height: 72, borderRadius: '50%', border: '1.5px solid rgba(255,255,255,.25)', background: silenced ? 'rgba(235,214,166,.16)' : 'rgba(255,255,255,.1)', backdropFilter: 'blur(8px)', cursor: 'pointer', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <Icon name={silenced ? 'check' : 'volume'} size={28} stroke={2}/>
        </button>
        <span style={{ fontSize: 14.5, color: 'rgba(255,255,255,.7)', fontWeight: 600 }}>{silenced ? t.silenced : t.silence}</span>
        <span style={{ fontSize: 11.5, color: 'rgba(235,214,166,.5)', fontWeight: 600, letterSpacing: rtl ? 0 : '.4px', fontFamily: rtl ? FONTS.ar : FONTS.sans }}>{t.noAdsShort}</span>
      </div>
    </div>
  );
}

Object.assign(window, { Athan });
