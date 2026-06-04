// quran.jsx — Quran reader (list/translation). Locale-aware chrome; ayahs always RTL.

const TAJWEED_RULES = [
  { test: (c) => 'نمًٌٍ'.includes(c), color: '#1F8F7B', key: 'ghunna' },
  { test: (c) => 'قطبجد'.includes(c), color: 'var(--amber)', key: 'qalqala' },
  { test: (c) => 'آ'.includes(c), color: '#7C6CD6', key: 'madd' },
];
function tajweedSpans(text) {
  return [...text].map((c, i) => {
    const r = TAJWEED_RULES.find(r => r.test(c));
    return <span key={i} style={r ? { color: r.color } : undefined}>{c}</span>;
  });
}

function AyahMedallion({ n, active }) {
  return (
    <span style={{ position: 'relative', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: 30, height: 30, flexShrink: 0, verticalAlign: 'middle' }}>
      <svg width="30" height="30" viewBox="0 0 30 30" style={{ position: 'absolute', color: active ? 'var(--primary)' : 'var(--amber)' }}>
        <g fill="none" stroke="currentColor" strokeWidth="1.1" opacity={active ? 1 : 0.85}>
          <rect x="6" y="6" width="18" height="18"/>
          <rect x="6" y="6" width="18" height="18" transform="rotate(45 15 15)"/>
        </g>
      </svg>
      <span style={{ position: 'relative', fontFamily: FONTS.sans, fontSize: 10.5, fontWeight: 700, color: active ? 'var(--primary)' : 'var(--amber)' }}>{AR.digits(n)}</span>
    </span>
  );
}

function Quran({ onNav }) {
  const { t, loc, rtl, uiFont, fill } = useL();
  const [playing, setPlaying] = React.useState(false);
  const [cur, setCur] = React.useState(1);
  const [tajweed, setTajweed] = React.useState(false);
  const [translit] = React.useState(true);
  const total = DATA.fatiha.length;

  const D = (n) => (rtl ? AR.digits(n) : String(n));
  const meta = `${t.juz} ${D(1)} · ${t.page} ${D(1)} · ${fill(t.ayatCount, { n: D(7) })} · ${t.makki}`;
  const surahMain = 'الفاتحة', surahLat = 'Al-Fâtiha';
  const reciterName = rtl ? DATA.reciter.ar : DATA.reciter.fr;

  const ctrlBtn = (icon, onClick, big) => (
    <button onClick={onClick} style={{ width: big ? 52 : 40, height: big ? 52 : 40, borderRadius: '50%', border: 'none', cursor: 'pointer', background: big ? 'var(--primary)' : 'transparent', color: big ? 'var(--on-primary)' : 'var(--text)', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: big ? '0 8px 20px color-mix(in srgb, var(--primary) 36%, transparent)' : 'none' }}>
      <Icon name={icon} size={big ? 24 : 22}/>
    </button>
  );

  return (
    <div dir={rtl ? 'rtl' : 'ltr'} style={{ flex: 1, display: 'flex', flexDirection: 'column', background: 'var(--paper)', minHeight: 0, fontFamily: uiFont }}>
      {/* header */}
      <div style={{ flexShrink: 0, padding: '4px 16px 12px', borderBottom: '1px solid var(--line)', background: 'var(--surface)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <button onClick={() => onNav('home')} style={{ border: 'none', background: 'none', cursor: 'pointer', color: 'var(--text)', display: 'flex', marginInlineStart: -6 }}><Icon name={rtl ? 'chevR' : 'chevL'} size={24}/></button>
          <button style={{ flex: 1, display: 'flex', alignItems: 'center', gap: 6, border: 'none', background: 'none', cursor: 'pointer', color: 'var(--text)', justifyContent: rtl ? 'flex-start' : 'flex-start' }}>
            <span style={{ fontFamily: FONTS.ar, fontSize: 21, fontWeight: 700 }} dir="rtl">{surahMain}</span>
            <span style={{ fontSize: 14, fontWeight: 600, color: 'var(--sub)', fontFamily: FONTS.sans }}>{surahLat}</span>
            <Icon name="chevD" size={16} style={{ color: 'var(--faint)' }}/>
          </button>
          <button onClick={() => setTajweed(t2 => !t2)} style={{ display: 'flex', alignItems: 'center', gap: 5, padding: '6px 10px', borderRadius: 11, cursor: 'pointer', border: `1px solid ${tajweed ? 'var(--soft-line)' : 'var(--line)'}`, background: tajweed ? 'var(--soft)' : 'transparent', color: tajweed ? 'var(--primary)' : 'var(--sub)', fontFamily: uiFont, fontSize: 12.5, fontWeight: 700 }}>
            <span style={{ width: 9, height: 9, borderRadius: 3, background: 'linear-gradient(135deg,#1F8F7B,var(--amber))' }}/> {t.tajweed}
          </button>
          <button style={{ border: 'none', background: 'none', cursor: 'pointer', color: 'var(--sub)', display: 'flex' }}><Icon name="search" size={21}/></button>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 8, fontSize: 11.5, fontWeight: 600, color: 'var(--faint)', whiteSpace: 'nowrap', fontFamily: uiFont }}>
          {meta}
        </div>
      </div>

      {/* tajweed legend */}
      {tajweed && (
        <div style={{ flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 16, padding: '8px', background: 'var(--surface-2)', borderBottom: '1px solid var(--line)' }}>
          {TAJWEED_RULES.map(r => (
            <span key={r.key} style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 11.5, fontWeight: 600, color: 'var(--sub)' }}>
              <span style={{ width: 8, height: 8, borderRadius: '50%', background: r.color }}/> {t[r.key]}
            </span>
          ))}
        </div>
      )}

      {/* scroll */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '16px 16px 12px' }}>
        <div style={{ position: 'relative', borderRadius: 18, overflow: 'hidden', background: 'var(--surface)', border: '1px solid var(--soft-line)', padding: '18px 20px', marginBottom: 16, textAlign: 'center' }}>
          <GeoPattern opacity={0.05} scale={36}/>
          <div style={{ position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 12 }}>
            <span style={{ height: 1, flex: 1, background: 'linear-gradient(90deg,transparent,var(--soft-line))' }}/>
            <Icon name="sparkle" size={15} style={{ color: 'var(--amber)' }}/>
            <span style={{ height: 1, flex: 1, background: 'linear-gradient(270deg,transparent,var(--soft-line))' }}/>
          </div>
          <div style={{ position: 'relative', fontFamily: FONTS.quran, fontSize: 28, color: 'var(--text)', marginTop: 12, lineHeight: 1.8 }} dir="rtl">بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ</div>
        </div>

        {DATA.fatiha.map(a => {
          const active = playing && cur === a.n;
          return (
            <div key={a.n} onClick={() => setCur(a.n)} style={{ position: 'relative', borderRadius: 16, padding: '16px 16px 14px', marginBottom: 10, cursor: 'pointer', background: active ? 'var(--soft)' : 'var(--surface)', border: `1px solid ${active ? 'var(--soft-line)' : 'var(--line)'}`, transition: 'background .2s' }}>
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }} dir="rtl">
                <AyahMedallion n={a.n} active={active}/>
                <span style={{ flex: 1, fontFamily: FONTS.quran, fontSize: 25, lineHeight: 2.05, color: 'var(--text)', textAlign: 'right' }}>
                  {tajweed ? tajweedSpans(a.ar) : a.ar}
                </span>
              </div>
              {translit && <div style={{ fontSize: 13, color: 'var(--primary)', fontStyle: 'italic', marginTop: 10, opacity: .9, fontFamily: FONTS.sans }} dir="ltr">{a.tr}</div>}
              <div style={{ fontSize: 14, color: 'var(--sub)', lineHeight: 1.5, marginTop: 6, fontFamily: FONTS.sans }} dir="ltr">{a.fr}</div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 18, marginTop: 12, color: 'var(--faint)' }}>
                <button onClick={(e) => { e.stopPropagation(); setCur(a.n); setPlaying(true); }} style={{ border: 'none', background: 'none', cursor: 'pointer', color: active ? 'var(--primary)' : 'var(--faint)', display: 'flex', alignItems: 'center', gap: 5, fontFamily: uiFont, fontSize: 12.5, fontWeight: 700, padding: 0 }}>
                  <Icon name={active ? 'pause' : 'play'} size={17}/> {active ? t.playing : t.listen}
                </button>
                <button onClick={(e) => e.stopPropagation()} style={{ border: 'none', background: 'none', cursor: 'pointer', color: 'var(--faint)', display: 'flex' }}><Icon name="bookmark" size={18}/></button>
                <button onClick={(e) => e.stopPropagation()} style={{ border: 'none', background: 'none', cursor: 'pointer', color: 'var(--faint)', display: 'flex' }}><Icon name="dua" size={18}/></button>
                <div style={{ flex: 1 }}/>
                <button onClick={(e) => e.stopPropagation()} style={{ border: 'none', background: 'none', cursor: 'pointer', color: 'var(--faint)', display: 'flex' }}><Icon name="share" size={18}/></button>
              </div>
            </div>
          );
        })}
        <div style={{ textAlign: 'center', padding: '8px 0 4px', fontSize: 13, color: 'var(--faint)', fontWeight: 600, fontFamily: FONTS.ar }} dir="rtl">صدق الله العظيم</div>
      </div>

      {/* mini player */}
      <div style={{ flexShrink: 0, borderTop: '1px solid var(--line)', background: 'var(--surface)', padding: '10px 16px 12px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ width: 40, height: 40, borderRadius: 11, background: 'var(--soft)', color: 'var(--primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}><Icon name="headphones" size={21}/></div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 13.5, fontWeight: 700, color: 'var(--text)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontFamily: rtl ? FONTS.ar : FONTS.sans }}>{reciterName}</div>
            <div style={{ fontSize: 11.5, color: 'var(--faint)', fontFamily: uiFont }}>{surahLat} · {t.verset} {D(cur)}</div>
          </div>
          <button style={{ border: 'none', background: 'var(--surface-2)', cursor: 'pointer', color: 'var(--sub)', fontFamily: FONTS.sans, fontSize: 12, fontWeight: 700, padding: '5px 9px', borderRadius: 9 }}>1.0×</button>
          <button style={{ border: 'none', background: 'none', cursor: 'pointer', color: 'var(--sub)', display: 'flex' }}><Icon name="repeat" size={19}/></button>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 4 }}>
          {ctrlBtn('prev', () => setCur(c => Math.max(1, c - 1)))}
          {ctrlBtn(playing ? 'pause' : 'play', () => setPlaying(p2 => !p2), true)}
          {ctrlBtn('next', () => setCur(c => Math.min(total, c + 1)))}
        </div>
      </div>
    </div>
  );
}

Object.assign(window, { Quran });
