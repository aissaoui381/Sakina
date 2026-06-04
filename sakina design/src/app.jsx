// app.jsx — shell: locale provider, navigation, Athan overlay, localized stubs, Tweaks.

const TWEAK_DEFAULTS = /*EDITMODE-BEGIN*/{
  "accent": "teal",
  "dark": false,
  "pattern": "Moyen",
  "dialect": "dz",
  "gender": "m"
}/*EDITMODE-END*/;

const PATTERN_MAP = { 'Subtil': 0.04, 'Moyen': 0.07, 'Présent': 0.11 };
const DIALECT_LABELS = { dz: 'Algérien 🇩🇿', ma: 'Marocain 🇲🇦', fusha: 'Fusha', fr: 'Français' };

function ScreenStub({ which, onNav }) {
  const { t, rtl, uiFont } = useL();
  const icon = which === 'tracker' ? 'tracker' : 'more';
  const title = which === 'tracker' ? t.trackerTitle : t.moreTitle;
  const sub = which === 'tracker' ? t.trackerSub : t.moreSub;
  const links = which === 'tracker'
    ? t.trackerLinks.map((fr, i) => ({ fr, icon: ['check', 'quran', 'maghrib', 'sparkle'][i] }))
    : t.moreLinks.map((fr, i) => ({ fr, icon: ['calendar', 'dua', 'beads', 'names', 'mosque', 'tracker'][i] }));

  return (
    <div dir={rtl ? 'rtl' : 'ltr'} style={{ flex: 1, overflowY: 'auto', fontFamily: uiFont }}>
      <div style={{ padding: '8px 20px 4px' }}>
        <div style={{ fontFamily: rtl ? FONTS.ar : FONTS.sans, fontSize: 24, fontWeight: 800, color: 'var(--text)' }}>{title}</div>
      </div>
      <div style={{ padding: '14px 20px' }}>
        <div style={{ position: 'relative', borderRadius: 22, overflow: 'hidden', background: 'var(--primary)', color: '#fff', padding: '22px 22px', boxShadow: '0 16px 36px color-mix(in srgb, var(--primary) 30%, transparent)' }}>
          <GeoPattern opacity={0.13} scale={46} style={{ color: '#fff' }}/>
          <div style={{ position: 'relative', display: 'flex', alignItems: 'center', gap: 14 }}>
            <div style={{ width: 52, height: 52, borderRadius: 15, background: 'rgba(255,255,255,.16)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}><Icon name={icon} size={28}/></div>
            <div style={{ fontSize: 13.5, color: 'rgba(255,255,255,.92)', lineHeight: 1.45 }}>{sub}</div>
          </div>
        </div>
      </div>
      <div style={{ padding: '0 20px' }}>
        <SectionLabel fr={t.comingSoon}/>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
          {links.map((l, i) => (
            <button key={i} onClick={() => l.go && onNav(l.go)} style={{ display: 'flex', alignItems: 'center', gap: 11, padding: '15px 14px', borderRadius: 16, cursor: 'pointer', background: 'var(--surface)', border: '1px solid var(--line)', color: 'var(--text)', textAlign: 'start', fontFamily: uiFont }}>
              <span style={{ width: 38, height: 38, borderRadius: 11, background: 'var(--soft)', color: 'var(--primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}><Icon name={l.icon} size={20}/></span>
              <span style={{ fontSize: 13.5, fontWeight: 700 }}>{l.fr}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

function Shell() {
  const { rtl, uiFont } = useL();
  const [onboarded, setOnboarded] = React.useState(false);
  const [screen, setScreen] = React.useState('home');
  const [athan, setAthan] = React.useState(null);
  const showNav = onboarded && ['home', 'tracker', 'more'].includes(screen);

  const openAthan = () => {
    const now = new Date(), nm = now.getHours() * 60 + now.getMinutes();
    const five = DATA.prayers.filter(p => !p.minor);
    let p = five.find(x => { const [h, m] = x.t.split(':').map(Number); return h * 60 + m > nm; }) || five[0];
    setAthan(p);
  };
  // expose for the Tweaks demo buttons
  window.__openAthan = openAthan;
  window.__replayIntro = () => { setAthan(null); setOnboarded(false); setScreen('home'); };

  let bodyEl;
  if (!onboarded) bodyEl = <Onboarding onSetLocale={(id) => window.__setDialect(id)} onFinish={() => { setOnboarded(true); setScreen('home'); }}/>;
  else if (screen === 'home') bodyEl = <Home onOpenAthan={openAthan} onNav={setScreen}/>;
  else if (screen === 'quran') bodyEl = <Quran onNav={setScreen}/>;
  else if (screen === 'qibla') bodyEl = <Qibla onNav={setScreen}/>;
  else if (screen === 'tracker') bodyEl = <ScreenStub which="tracker" onNav={setScreen}/>;
  else bodyEl = <ScreenStub which="more" onNav={setScreen}/>;

  return (
    <div style={{ position: 'relative', flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
      <StatusBar/>
      <div dir={rtl ? 'rtl' : 'ltr'} style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0, fontFamily: uiFont }}>{bodyEl}</div>
      {showNav && <BottomNav active={screen} onNav={setScreen}/>}
      <GestureBar/>
      {athan && <Athan prayer={athan} onClose={() => setAthan(null)}/>}
    </div>
  );
}

function App() {
  const [tw, setTweak] = useTweaks(TWEAK_DEFAULTS);
  const vars = buildVars({ accentId: tw.accent, dark: tw.dark, patternOpacity: PATTERN_MAP[tw.pattern] ?? 0.07 });
  const bundle = localeBundle(tw.dialect, tw.gender);
  window.__setDialect = (id) => setTweak('dialect', id);

  const dialectLabelToId = (label) => Object.keys(DIALECT_LABELS).find(k => DIALECT_LABELS[k] === label) || 'dz';

  return (
    <div style={{ minHeight: '100vh', width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '28px 16px', background: 'radial-gradient(120% 90% at 50% 0%, #ECE8DF 0%, #E2DDD2 60%, #D9D3C6 100%)', boxSizing: 'border-box' }}>
      <LocaleCtx.Provider value={bundle}>
        <PhoneFrame vars={vars}>
          <Shell/>
        </PhoneFrame>
      </LocaleCtx.Provider>

      <TweaksPanel>
        <TweakSection label="Langue"/>
        <TweakSelect label="Dialecte" value={DIALECT_LABELS[tw.dialect]} options={Object.values(DIALECT_LABELS)} onChange={(label) => setTweak('dialect', dialectLabelToId(label))}/>
        <TweakRadio label="Genre" value={tw.gender === 'f' ? 'Femme' : 'Homme'} options={['Homme', 'Femme']} onChange={(v) => setTweak('gender', v === 'Femme' ? 'f' : 'm')}/>
        <TweakSection label="Apparence"/>
        <TweakColor label="Accent" value={ACCENTS[tw.accent].light}
          options={[ACCENTS.teal.light, ACCENTS.emerald.light, ACCENTS.pine.light]}
          onChange={(hex) => { const id = Object.keys(ACCENTS).find(k => ACCENTS[k].light === hex) || 'teal'; setTweak('accent', id); }}/>
        <TweakToggle label="Mode sombre" value={tw.dark} onChange={(v) => setTweak('dark', v)}/>
        <TweakRadio label="Texture" value={tw.pattern} options={['Subtil', 'Moyen', 'Présent']} onChange={(v) => setTweak('pattern', v)}/>
        <TweakSection label="Démo"/>
        <TweakButton label="Vivre l'Athan" onClick={() => window.__openAthan && window.__openAthan()}/>
        <TweakButton label="Revoir l'intro" onClick={() => window.__replayIntro && window.__replayIntro()}/>
      </TweaksPanel>
    </div>
  );
}

ReactDOM.createRoot(document.getElementById('root')).render(<App/>);
