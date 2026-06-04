// home.jsx — Dashboard. Locale-aware (DZ/MA/Fusha/FR) + RTL. Live countdown.

function useNow() {
  const [now, setNow] = React.useState(() => new Date());
  React.useEffect(() => { const id = setInterval(() => setNow(new Date()), 1000); return () => clearInterval(id); }, []);
  return now;
}
const _toMin = (t) => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
const _pad = (n) => String(n).padStart(2, '0');

function Home({ onOpenAthan, onNav }) {
  const { t, loc, rtl, uiFont, g, city, fill } = useL();
  const now = useNow();
  const nowMin = now.getHours() * 60 + now.getMinutes() + now.getSeconds() / 60;
  const fivePrayers = DATA.prayers.filter(p => !p.minor);

  let next = null, diff = Infinity, tomorrow = false;
  for (const p of fivePrayers) { if (_toMin(p.t) > nowMin) { next = p; diff = _toMin(p.t) - nowMin; break; } }
  if (!next) { next = fivePrayers[0]; diff = (1440 - nowMin) + _toMin(next.t); tomorrow = true; }
  const passedKeys = new Set(fivePrayers.filter(p => _toMin(p.t) <= nowMin).map(p => p.key));
  if (tomorrow) passedKeys.clear();

  const h = Math.floor(diff / 60), m = Math.floor(diff % 60), s = Math.floor((diff * 60) % 60);
  const countdown = loc === 'fr'
    ? (h > 0 ? `${h}h ${_pad(m)}m` : `${m}m ${_pad(s)}s`)
    : (h > 0 ? `${h} ${t.unitH} ${m} ${t.unitMshort}` : `${m} ${t.unitM}`);
  const clock = now.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });

  const idx = fivePrayers.findIndex(p => p.key === next.key);
  const prevMin = idx > 0 ? _toMin(fivePrayers[idx - 1].t) : _toMin(fivePrayers[4].t) - 1440;
  const nextMin = tomorrow ? _toMin(next.t) + 1440 : _toMin(next.t);
  const prog = Math.max(0, Math.min(1, (nowMin - prevMin) / (nextMin - prevMin)));

  const [athanOn, setAthanOn] = React.useState({ fajr: true, shuruq: false, dhuhr: true, asr: true, maghrib: true, isha: true });

  const quick = [
    { icon: 'quran', go: () => onNav('quran') },
    { icon: 'qibla', go: () => onNav('qibla') },
    { icon: 'beads', go: null },
    { icon: 'dua', go: null },
  ];

  const cityName = rtl ? city.ar : city.lat;
  const dateLine = rtl ? `${DATA.hijri.ar}` : `${DATA.greg} · ${DATA.hijri.fr}`;

  return (
    <div dir={rtl ? 'rtl' : 'ltr'} style={{ flex: 1, overflowY: 'auto', overflowX: 'hidden', fontFamily: uiFont }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '6px 20px 14px' }}>
        <div>
          <button style={{ display: 'flex', alignItems: 'center', gap: 5, border: 'none', background: 'none', padding: 0, cursor: 'pointer', color: 'var(--text)', fontFamily: uiFont }}>
            <Icon name="pin" size={17} style={{ color: 'var(--primary)' }}/>
            <span style={{ fontFamily: rtl ? FONTS.ar : FONTS.sans, fontSize: 17, fontWeight: 700 }}>{cityName}</span>
            <Icon name="chevD" size={15} style={{ color: 'var(--faint)' }}/>
          </button>
          <div style={{ fontSize: 12.5, color: 'var(--faint)', marginTop: 2, paddingInlineStart: 1, fontFamily: rtl ? FONTS.ar : FONTS.sans }}>{dateLine}</div>
        </div>
        <button onClick={() => onNav('more')} style={{ width: 42, height: 42, borderRadius: 13, border: '1px solid var(--line)', background: 'var(--surface)', cursor: 'pointer', color: 'var(--text)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Icon name="settings" size={21}/></button>
      </div>

      {/* HERO */}
      <div style={{ padding: '0 16px' }}>
        <button onClick={onOpenAthan} style={{ display: 'block', width: '100%', textAlign: 'start', cursor: 'pointer', border: 'none', padding: 0, borderRadius: 26, overflow: 'hidden', position: 'relative', background: 'var(--primary)', color: '#fff', boxShadow: '0 18px 40px color-mix(in srgb, var(--primary) 34%, transparent)', fontFamily: uiFont }}>
          <GeoPattern opacity={0.13} scale={50} style={{ color: '#fff' }}/>
          <div style={{ position: 'relative', padding: '20px 22px 18px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ fontSize: 13, fontWeight: 700, letterSpacing: rtl ? 0 : '.4px', textTransform: rtl ? 'none' : 'uppercase', color: 'rgba(255,255,255,.72)' }}>{t.next}</span>
              <span style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12.5, fontWeight: 600, color: 'rgba(255,255,255,.82)' }}><span style={{ width: 7, height: 7, borderRadius: '50%', background: 'var(--amber-bright)', boxShadow: '0 0 0 4px color-mix(in srgb, var(--amber-bright) 25%, transparent)' }}/> {t.nowAt} {clock}</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', marginTop: 10 }}>
              <div>
                <div style={{ fontFamily: FONTS.ar, fontSize: 44, fontWeight: 700, lineHeight: 1 }} dir="rtl">{next.ar}</div>
                <div style={{ fontSize: 15, fontWeight: 600, color: 'rgba(255,255,255,.8)', marginTop: 4, fontFamily: FONTS.sans }}>{next.fr} · {next.t}</div>
              </div>
              <div style={{ textAlign: 'end' }}>
                <div style={{ fontSize: 11.5, color: 'rgba(255,255,255,.65)', fontWeight: 600 }}>{t.inLabel}</div>
                <div style={{ fontSize: 28, fontWeight: 800, lineHeight: 1.05, fontVariantNumeric: 'tabular-nums', fontFamily: rtl ? FONTS.ar : FONTS.sans }}>{countdown}</div>
              </div>
            </div>
            <div style={{ height: 5, borderRadius: 3, background: 'rgba(255,255,255,.2)', marginTop: 16, overflow: 'hidden' }}>
              <div style={{ height: '100%', width: `${prog * 100}%`, background: 'var(--amber-bright)', borderRadius: 3 }}/>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 13 }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: 13, fontWeight: 600, color: 'rgba(255,255,255,.85)' }}><Icon name="bell" size={16}/> {t.athanOn}</span>
              <span style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 12.5, fontWeight: 700, color: 'rgba(255,255,255,.9)', background: 'rgba(255,255,255,.16)', padding: '5px 11px', borderRadius: 20 }}>{t.preview} <Icon name={rtl ? 'chevL' : 'chevR'} size={14}/></span>
            </div>
          </div>
        </button>
      </div>

      {/* Times list */}
      <div style={{ padding: '22px 20px 0' }}>
        <SectionLabel fr={t.today} action={t.seeAll} onAction={() => {}}/>
        <div style={{ background: 'var(--surface)', borderRadius: 22, border: '1px solid var(--line)', overflow: 'hidden' }}>
          {DATA.prayers.map((p, i) => {
            const isNext = p.key === next.key;
            const passed = passedKeys.has(p.key);
            return (
              <div key={p.key} style={{ display: 'flex', alignItems: 'center', gap: 13, padding: '13px 15px', borderTop: i ? '1px solid var(--line-2)' : 'none', background: isNext ? 'var(--soft)' : 'transparent', position: 'relative' }}>
                {isNext && <span style={{ position: 'absolute', insetInlineStart: 0, top: 10, bottom: 10, width: 3.5, borderRadius: 3, background: 'var(--primary)' }}/>}
                <div style={{ width: 38, height: 38, borderRadius: 11, display: 'flex', alignItems: 'center', justifyContent: 'center', background: isNext ? 'var(--primary)' : 'var(--surface-2)', color: isNext ? '#fff' : (p.minor ? 'var(--faint)' : 'var(--amber)') }}>
                  <Icon name={p.icon} size={21} stroke={1.7}/>
                </div>
                <div style={{ flex: 1, opacity: p.minor ? 0.7 : 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span style={{ fontFamily: FONTS.ar, fontSize: 18, fontWeight: 700, color: 'var(--text)' }} dir="rtl">{p.ar}</span>
                    {isNext && <span style={{ fontSize: 9.5, fontWeight: 800, letterSpacing: rtl ? 0 : '.5px', textTransform: rtl ? 'none' : 'uppercase', whiteSpace: 'nowrap', color: 'var(--primary)', background: 'var(--surface)', padding: '2px 7px', borderRadius: 6, border: '1px solid var(--soft-line)' }}>{t.upcoming}</span>}
                  </div>
                  <span style={{ fontSize: 12, color: 'var(--faint)', fontFamily: FONTS.sans }}>{p.fr}</span>
                </div>
                <span style={{ fontSize: 16, fontWeight: 700, color: isNext ? 'var(--primary)' : 'var(--text)', fontVariantNumeric: 'tabular-nums', fontFamily: FONTS.sans }}>{p.t}</span>
                {p.minor ? (
                  <span style={{ width: 30 }}/>
                ) : passed ? (
                  <span style={{ width: 30, display: 'flex', justifyContent: 'center', color: 'var(--primary)' }}><Icon name="check" size={19} stroke={2.4}/></span>
                ) : (
                  <button onClick={() => setAthanOn(st => ({ ...st, [p.key]: !st[p.key] }))} style={{ width: 30, height: 30, border: 'none', background: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: athanOn[p.key] ? 'var(--primary)' : 'var(--faint)' }}>
                    <Icon name={athanOn[p.key] ? 'bell' : 'bellOff'} size={19}/>
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Quick actions */}
      <div style={{ padding: '22px 20px 0' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 10 }}>
          {quick.map((q, i) => (
            <button key={i} onClick={q.go || (() => {})} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, padding: '15px 4px', borderRadius: 18, cursor: 'pointer', background: 'var(--surface)', border: '1px solid var(--line)', color: 'var(--text)', fontFamily: uiFont }}>
              <span style={{ width: 42, height: 42, borderRadius: 13, background: 'var(--soft)', color: 'var(--primary)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Icon name={q.icon} size={23}/></span>
              <span style={{ fontSize: 12, fontWeight: 600 }}>{t.qa[i]}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Verse */}
      <div style={{ padding: '22px 20px 0' }}>
        <SectionLabel fr={t.verseLabel}/>
        <div style={{ borderRadius: 22, overflow: 'hidden', position: 'relative', background: 'var(--surface)', border: '1px solid var(--line)' }}>
          <GeoPattern opacity={0.045} scale={42}/>
          <div style={{ position: 'relative', padding: '20px 20px 16px' }}>
            <div style={{ fontFamily: FONTS.quran, fontSize: 27, fontWeight: 400, color: 'var(--text)', lineHeight: 1.7, textAlign: 'center' }} dir="rtl">{DATA.verse.ar}</div>
            <div style={{ fontSize: 14.5, color: 'var(--sub)', lineHeight: 1.5, textAlign: 'center', marginTop: 12, fontStyle: 'italic', fontFamily: FONTS.sans }}>{DATA.verse.fr}</div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 16, paddingTop: 14, borderTop: '1px solid var(--line-2)' }}>
              <span style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--primary)', fontFamily: FONTS.sans }}>{DATA.verse.ref}</span>
              <span style={{ display: 'flex', gap: 16, color: 'var(--faint)' }}>
                <Icon name="bookmark" size={19}/><Icon name="share" size={19}/>
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Progress */}
      <div style={{ padding: '22px 20px 24px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16, padding: '16px 18px', borderRadius: 20, background: 'var(--surface)', border: '1px solid var(--line)' }}>
          <Ring value={passedKeys.size} total={5} size={58} stroke={5.5}>
            <div style={{ textAlign: 'center', lineHeight: 1 }}>
              <div style={{ fontSize: 17, fontWeight: 800, color: 'var(--text)', fontFamily: FONTS.sans }}>{passedKeys.size}<span style={{ fontSize: 11, color: 'var(--faint)' }}>/5</span></div>
            </div>
          </Ring>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--text)' }}>{fill(g(t.progress, t.progressF), { n: passedKeys.size })}</div>
            <div style={{ fontSize: 13, color: 'var(--sub)', marginTop: 2 }}>{t.progressSub}</div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 5, padding: '7px 12px', borderRadius: 20, background: 'var(--amber-soft)', color: 'var(--amber)' }}>
            <Icon name="flame" size={18}/><span style={{ fontSize: 14, fontWeight: 800, fontFamily: FONTS.sans }}>12</span>
          </div>
        </div>
      </div>
    </div>
  );
}

Object.assign(window, { Home });
