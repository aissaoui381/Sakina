// onboarding.jsx — Splash → Dialect selection (the preview moment) → Location.
// Picking a dialect flips the ENTIRE app live (locale lifted to App).

function Logo({ size = 64, round = 22 }) {
  const s = size;
  return (
    <div style={{ width: s, height: s, borderRadius: round, background: 'var(--primary)', position: 'relative', overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 10px 28px color-mix(in srgb, var(--primary) 45%, transparent)' }}>
      <GeoPattern opacity={0.16} scale={s * 0.42} style={{ color: '#fff' }}/>
      <svg width={s * 0.56} height={s * 0.56} viewBox="0 0 48 48" style={{ position: 'relative' }}>
        <g fill="none" stroke="#fff" strokeWidth="2.4" strokeLinejoin="round">
          <rect x="11" y="11" width="26" height="26"/>
          <rect x="11" y="11" width="26" height="26" transform="rotate(45 24 24)"/>
        </g>
        <path d="M30 16a10 10 0 1 0 0 16 8 8 0 1 1 0-16Z" fill="#fff" opacity="0.96"/>
      </svg>
    </div>
  );
}

function Dot({ on }) {
  return <span style={{ width: on ? 22 : 7, height: 7, borderRadius: 4, background: on ? 'var(--primary)' : 'var(--line)', transition: 'all .3s' }}/>;
}

function Onboarding({ onSetLocale, onFinish }) {
  const { t, loc, rtl, uiFont, city } = useL();
  const [step, setStep] = React.useState(0);

  const Btn = ({ children, onClick, disabled }) => (
    <button onClick={onClick} disabled={disabled} style={{ width: '100%', padding: '17px', borderRadius: 18, border: 'none', cursor: disabled ? 'default' : 'pointer', fontFamily: uiFont, background: disabled ? 'color-mix(in srgb, var(--text) 10%, transparent)' : 'var(--primary)', color: disabled ? 'var(--faint)' : 'var(--on-primary)', fontSize: 16.5, fontWeight: 700, letterSpacing: rtl ? 0 : '.2px', boxShadow: disabled ? 'none' : '0 12px 26px color-mix(in srgb, var(--primary) 38%, transparent)', transition: 'all .2s' }}>{children}</button>
  );

  // ── Splash ──
  if (step === 0) {
    return (
      <div dir={rtl ? 'rtl' : 'ltr'} style={{ flex: 1, position: 'relative', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: 32, textAlign: 'center', overflow: 'hidden', fontFamily: uiFont }}>
        <GeoPattern opacity="calc(var(--pattern-op) * 1.6)" scale={64} style={{ maskImage: 'radial-gradient(circle at 50% 38%, #000 0%, transparent 62%)', WebkitMaskImage: 'radial-gradient(circle at 50% 38%, #000 0%, transparent 62%)' }}/>
        <div style={{ position: 'relative' }}><Logo size={92} round={28}/></div>
        <div style={{ fontFamily: FONTS.ar, fontSize: 52, fontWeight: 700, color: 'var(--text)', marginTop: 26, lineHeight: 1, position: 'relative' }} dir="rtl">سكينة</div>
        <div style={{ fontSize: 21, fontWeight: 700, letterSpacing: '4px', color: 'var(--primary)', marginTop: 12, position: 'relative', fontFamily: FONTS.sans }}>SAKÎNA</div>
        <div style={{ fontSize: 16, color: 'var(--sub)', marginTop: 14, maxWidth: 270, lineHeight: 1.5, position: 'relative' }}>{t.tagline}</div>
        <div style={{ position: 'absolute', left: 32, right: 32, bottom: 30 }}>
          <Btn onClick={() => setStep(1)}>{t.start}</Btn>
        </div>
      </div>
    );
  }

  // ── Steps 1 & 2 shell ──
  return (
    <div dir={rtl ? 'rtl' : 'ltr'} style={{ flex: 1, display: 'flex', flexDirection: 'column', position: 'relative', overflow: 'hidden', fontFamily: uiFont }}>
      <GeoPattern opacity="calc(var(--pattern-op) * 1.1)" scale={58} style={{ height: 220, bottom: 'auto', maskImage: 'linear-gradient(#000, transparent)', WebkitMaskImage: 'linear-gradient(#000, transparent)' }}/>
      <div style={{ display: 'flex', alignItems: 'center', gap: 9, padding: '8px 24px 0', position: 'relative' }}>
        {step > 1 && <button onClick={() => setStep(step - 1)} style={{ border: 'none', background: 'none', cursor: 'pointer', color: 'var(--text)', marginInlineStart: -8, display: 'flex' }}><Icon name={rtl ? 'chevR' : 'chevL'} size={24}/></button>}
        <div style={{ flex: 1 }}/>
        <Dot on={step === 1}/><Dot on={step === 2}/>
        <div style={{ flex: 1 }}/>
        <button onClick={onFinish} style={{ border: 'none', background: 'none', cursor: 'pointer', color: 'var(--faint)', fontFamily: uiFont, fontSize: 14, fontWeight: 600 }}>{t.skip}</button>
      </div>

      <div style={{ flex: 1, overflowY: 'auto', padding: '20px 24px 0', position: 'relative' }}>
        {step === 1 && <>
          {/* Pre-selection title is intentionally bilingual */}
          <div style={{ fontFamily: FONTS.ar, fontSize: 33, fontWeight: 700, color: 'var(--text)', lineHeight: 1.2, textAlign: 'center' }} dir="rtl">اختار لغتك</div>
          <div style={{ fontSize: 15, color: 'var(--sub)', marginTop: 6, lineHeight: 1.45, textAlign: 'center', fontFamily: FONTS.sans }}>Choisis ta langue — l’app parlera comme toi.</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 11, marginTop: 22 }}>
            {DIALECTS.map(d => {
              const on = loc === d.id;
              return (
                <button key={d.id} onClick={() => onSetLocale(d.id)} style={{ display: 'flex', alignItems: 'center', gap: 15, padding: '14px 16px', borderRadius: 18, cursor: 'pointer', textAlign: 'start', background: on ? 'var(--soft)' : 'var(--surface)', border: `2px solid ${on ? 'var(--primary)' : 'var(--line)'}`, boxShadow: on ? 'var(--shadow-sm)' : 'none', transition: 'all .18s' }}>
                  <Flag country={d.flag} w={44}/>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      <span style={{ fontFamily: d.id === 'fr' ? FONTS.sans : FONTS.ar, fontSize: d.id === 'fr' ? 17 : 20, fontWeight: 700, color: 'var(--text)' }} dir={d.id === 'fr' ? 'ltr' : 'rtl'}>{d.name}</span>
                      <span style={{ fontSize: 11.5, color: 'var(--faint)', fontWeight: 600, fontFamily: FONTS.sans }}>{d.sub}</span>
                    </div>
                    {/* the preview line — the key UX moment */}
                    <div dir={d.id === 'fr' ? 'ltr' : 'rtl'} style={{ fontFamily: d.id === 'fr' ? FONTS.sans : FONTS.ar, fontSize: 14.5, color: on ? 'var(--primary)' : 'var(--sub)', marginTop: 5, lineHeight: 1.35, fontWeight: on ? 600 : 500 }}>{d.preview}</div>
                  </div>
                  <span style={{ width: 24, height: 24, flexShrink: 0, borderRadius: '50%', border: `2px solid ${on ? 'var(--primary)' : 'var(--line)'}`, background: on ? 'var(--primary)' : 'transparent', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--on-primary)' }}>{on && <Icon name="check" size={15} stroke={2.6}/>}</span>
                </button>
              );
            })}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 7, marginTop: 16, color: 'var(--faint)', fontSize: 12.5, fontWeight: 600, fontFamily: FONTS.sans }}>
            <Icon name="sparkle" size={14} style={{ color: 'var(--amber)' }}/> Tu peux changer à tout moment
          </div>
        </>}

        {step === 2 && <>
          <div style={{ width: 60, height: 60, borderRadius: 18, background: 'var(--soft)', color: 'var(--primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginInline: 'auto' }}><Icon name="pin" size={30}/></div>
          <div style={{ fontFamily: rtl ? FONTS.ar : FONTS.sans, fontSize: rtl ? 32 : 27, fontWeight: 700, color: 'var(--text)', lineHeight: 1.2, textAlign: 'center', marginTop: 18 }}>{t.loc_title}</div>
          <div style={{ fontSize: 15.5, color: 'var(--sub)', marginTop: 10, lineHeight: 1.5, textAlign: 'center' }}>{t.loc_body}</div>

          <div style={{ marginTop: 24, padding: 18, borderRadius: 20, background: 'var(--surface)', border: '1px solid var(--soft-line)', position: 'relative', overflow: 'hidden' }}>
            <GeoPattern opacity={0.05} scale={40}/>
            <div style={{ position: 'relative', display: 'flex', alignItems: 'center', gap: 13 }}>
              <div style={{ width: 44, height: 44, flexShrink: 0, borderRadius: 13, background: 'var(--soft)', color: 'var(--primary)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" strokeLinecap="round"><path d="M12 3.5 5 6v5c0 4.3 3 7.7 7 9 4-1.3 7-4.7 7-9V6l-7-2.5Z"/><path d="m9 12 2 2 4-4.2"/></svg>
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontFamily: rtl ? FONTS.ar : FONTS.sans, fontSize: 19, fontWeight: 700, color: 'var(--text)' }}>{t.noads_title}</div>
                <div style={{ fontSize: 13.5, color: 'var(--sub)', marginTop: 2, lineHeight: 1.4 }}>{t.noads_sub}</div>
              </div>
            </div>
          </div>
        </>}
      </div>

      <div style={{ padding: '14px 24px 22px', position: 'relative', display: 'flex', flexDirection: 'column', gap: 10 }}>
        {step === 1 && <Btn onClick={() => setStep(2)}>{loc === 'fr' ? 'Continuer' : 'متابعة'}</Btn>}
        {step === 2 && <>
          <Btn onClick={onFinish}>{t.loc_allow}</Btn>
          <button onClick={onFinish} style={{ width: '100%', padding: '4px', border: 'none', background: 'none', cursor: 'pointer', color: 'var(--primary)', fontFamily: uiFont, fontSize: 14.5, fontWeight: 700 }}>{t.loc_manual}</button>
        </>}
      </div>
    </div>
  );
}

Object.assign(window, { Onboarding, Logo });
