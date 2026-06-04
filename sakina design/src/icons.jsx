// icons.jsx — clean line-icon set (replaces the old app's emoji clutter)
// <Icon name="qibla" size={22} stroke={1.6} /> — inherits color via currentColor
// Prayer-time glyphs are intentionally distinct so the times list reads at a glance.

function Icon({ name, size = 22, stroke = 1.7, fill = 'none', style }) {
  const p = {
    fill, stroke: fill === 'none' ? 'currentColor' : 'none',
    strokeWidth: stroke, strokeLinecap: 'round', strokeLinejoin: 'round',
  };
  const paths = {
    // nav + chrome
    home: <><path {...p} d="M4 11.5 12 4l8 7.5"/><path {...p} d="M6 10.5V20h12v-9.5"/></>,
    quran: <><path {...p} d="M12 6.5C10.6 5.2 8.5 4.6 5.5 4.6 4.7 4.6 4 5.3 4 6.1v11c0 .8.7 1.4 1.5 1.4 3 0 5.1.6 6.5 1.9 1.4-1.3 3.5-1.9 6.5-1.9.8 0 1.5-.6 1.5-1.4v-11c0-.8-.7-1.5-1.5-1.5-3 0-5.1.6-6.5 1.9Z"/><path {...p} d="M12 6.5V20"/></>,
    qibla: <><circle {...p} cx="12" cy="12" r="8.4"/><path fill="currentColor" stroke="none" d="m12 7 2.1 4.4L12 13l-2.1-1.6L12 7Z"/><path {...p} d="M9.9 13.4 7.4 17l4.6-2 4.6 2-2.5-3.6"/></>,
    tracker: <><path {...p} d="M4 19V5"/><path {...p} d="M4 19h16"/><path {...p} d="M8 16v-4M12 16V8M16 16v-6"/></>,
    more: <><circle {...p} cx="5.5" cy="12" r="1.4"/><circle {...p} cx="12" cy="12" r="1.4"/><circle {...p} cx="18.5" cy="12" r="1.4"/></>,
    // home extras
    pin: <><path {...p} d="M12 21s6.5-5.4 6.5-10.3A6.5 6.5 0 0 0 5.5 10.7C5.5 15.6 12 21 12 21Z"/><circle {...p} cx="12" cy="10.4" r="2.3"/></>,
    settings: <><path {...p} d="M5 7h10M5 7a2 2 0 1 0 4 0 2 2 0 0 0-4 0Zm14 0h-4"/><path {...p} d="M9 17h10M9 17a2 2 0 1 1-4 0 2 2 0 0 1 4 0Zm-4 0H5"/></>,
    bell: <><path {...p} d="M6.5 16.5c.9-1 1.3-2.3 1.3-3.7v-1.6a4.2 4.2 0 0 1 8.4 0v1.6c0 1.4.4 2.7 1.3 3.7H6.5Z"/><path {...p} d="M10.4 19.2a1.9 1.9 0 0 0 3.2 0"/></>,
    bellOff: <><path {...p} d="M8.2 8.4a4.2 4.2 0 0 1 7.9 2.8v1.6c0 1.4.4 2.7 1.3 3.7H9"/><path {...p} d="M10.4 19.2a1.9 1.9 0 0 0 3.2 0"/><path {...p} d="m5 4 14 16"/></>,
    chevR: <path {...p} d="m9.5 6 6 6-6 6"/>,
    chevL: <path {...p} d="m14.5 6-6 6 6 6"/>,
    chevD: <path {...p} d="m6 9.5 6 6 6-6"/>,
    search: <><circle {...p} cx="11" cy="11" r="6"/><path {...p} d="m20 20-3.6-3.6"/></>,
    share: <><circle {...p} cx="6" cy="12" r="2.3"/><circle {...p} cx="17" cy="6" r="2.3"/><circle {...p} cx="17" cy="18" r="2.3"/><path {...p} d="m8 11 7-4M8 13l7 4"/></>,
    close: <path {...p} d="m6 6 12 12M18 6 6 18"/>,
    check: <path {...p} d="m5 12.5 4.5 4.5L19 7"/>,
    plus: <path {...p} d="M12 5v14M5 12h14"/>,
    sliders: <><path {...p} d="M5 8h9M5 8a0 0 0 1 0 0 0M16 8h3"/><circle {...p} cx="14" cy="8" r="2"/><path {...p} d="M5 16h3M11 16h8"/><circle {...p} cx="9.5" cy="16" r="2"/></>,
    volume: <><path {...p} d="M4 9.5v5h3l4 3.5V6L7 9.5H4Z"/><path {...p} d="M15 9.2a4 4 0 0 1 0 5.6"/></>,
    flame: <path {...p} d="M12 3.5c.6 2.4-1.2 3.4-2.3 4.8C8.4 9.8 8 11.2 8 12.5a4 4 0 0 0 8 .2c0-1.6-.7-2.6-1.3-3.4-.4 1-1.2 1.3-1.6 1-.8-.5.4-2 .2-3.6-.1-1.2-.8-2.4-1.3-3.2Z"/>,
    bookmark: <path {...p} d="M7 4h10v16l-5-3.4L7 20V4Z"/>,
    headphones: <><path {...p} d="M5 13v-1a7 7 0 0 1 14 0v1"/><path {...p} d="M5 13h2.5v5H6a1 1 0 0 1-1-1v-4ZM19 13h-2.5v5H18a1 1 0 0 0 1-1v-4Z"/></>,
    list: <><path {...p} d="M9 7h10M9 12h10M9 17h10"/><path {...p} d="M5 7h.01M5 12h.01M5 17h.01"/></>,
    // player
    play: <path fill="currentColor" stroke="none" d="M8 5.5v13l11-6.5-11-6.5Z"/>,
    pause: <><rect fill="currentColor" stroke="none" x="7" y="5.5" width="3.4" height="13" rx="1"/><rect fill="currentColor" stroke="none" x="13.6" y="5.5" width="3.4" height="13" rx="1"/></>,
    next: <><path fill="currentColor" stroke="none" d="M6 6.5v11l8-5.5-8-5.5Z"/><rect fill="currentColor" stroke="none" x="15.5" y="6" width="2.6" height="12" rx="1"/></>,
    prev: <><path fill="currentColor" stroke="none" d="M18 6.5v11l-8-5.5 8-5.5Z"/><rect fill="currentColor" stroke="none" x="5.9" y="6" width="2.6" height="12" rx="1"/></>,
    repeat: <><path {...p} d="M6 9V8a3 3 0 0 1 3-3h7"/><path {...p} d="m14 3 2.5 2L14 7"/><path {...p} d="M18 15v1a3 3 0 0 1-3 3H8"/><path {...p} d="m10 21-2.5-2L10 17"/></>,
    // quick actions / features
    beads: <><circle {...p} cx="7" cy="9" r="1.8"/><circle {...p} cx="12" cy="7.4" r="1.8"/><circle {...p} cx="17" cy="9" r="1.8"/><circle {...p} cx="18.4" cy="14" r="1.8"/><circle {...p} cx="5.6" cy="14" r="1.8"/><path {...p} d="M8.6 9.6c2.2 1 4.6 1 6.8 0" opacity=".5"/></>,
    dua: <><path {...p} d="M9 20v-5.5C9 12 7.5 11 7.5 9.2V6a1 1 0 0 1 2 0v2.6M11 20v-6.4M11 13.6V6a1 1 0 0 1 2 0v3"/><path {...p} d="M13 9V7a1 1 0 0 1 2 0v3.6c0 1.8-1 3-2 4.2"/></>,
    mosque: <><path {...p} d="M12 3.4c1.6 1.5 2.6 2.7 2.6 4 0 1.1-1.1 1.8-2.6 1.8S9.4 8.5 9.4 7.4c0-1.3 1-2.5 2.6-4Z"/><path {...p} d="M6 20v-7.5c0-1.4 2.7-2.7 6-2.7s6 1.3 6 2.7V20"/><path {...p} d="M4 20h16M9.5 20v-3a2.5 2.5 0 0 1 5 0v3"/></>,
    calendar: <><rect {...p} x="4" y="5.5" width="16" height="14.5" rx="2.5"/><path {...p} d="M4 9.5h16M8.5 4v3M15.5 4v3"/></>,
    names: <><circle {...p} cx="12" cy="12" r="8.2"/><path {...p} d="M12 3.8v16.4M3.8 12h16.4" opacity=".35"/><path fill="currentColor" stroke="none" d="m12 8.8 1.2 2.5L16 11.7l-2 1.9.5 2.8-2.5-1.4-2.5 1.4.5-2.8-2-1.9 2.8-.4L12 8.8Z"/></>,
    // prayer-time glyphs
    fajr: <><path {...p} d="M3.5 17.5h17"/><path {...p} d="M7.5 17.5a4.5 4.5 0 0 1 9 0"/><path {...p} d="M12 4.5v2.2M5.5 7 7 8.6M18.5 7 17 8.6" opacity=".75"/></>,
    sunrise: <><path {...p} d="M3.5 18h17"/><path {...p} d="M8 14a4 4 0 0 1 8 0"/><path {...p} d="M12 4v4M12 4 9.7 6.3M12 4l2.3 2.3"/></>,
    dhuhr: <><circle {...p} cx="12" cy="12" r="3.6"/><path {...p} d="M12 3.5v2.3M12 18.2v2.3M3.5 12h2.3M18.2 12h2.3M6 6l1.6 1.6M16.4 16.4 18 18M18 6l-1.6 1.6M7.6 16.4 6 18"/></>,
    asr: <><circle {...p} cx="12" cy="13" r="3.2"/><path {...p} d="M12 5.5v1.8M5.5 13h1.4M17.1 13h1.4M6.8 7.8 7.9 9M16.1 9l1.1-1.2"/><path {...p} d="M4 19.5h16" opacity=".5"/></>,
    maghrib: <><path {...p} d="M3.5 18h17"/><path {...p} d="M8 18a4 4 0 0 1 8 0"/><path {...p} d="M12 11V5M12 5 9.7 7.3M12 5l2.3 2.3" transform="rotate(180 12 8)"/></>,
    isha: <path {...p} d="M18.5 14.2A6.6 6.6 0 0 1 10 5.7a6.7 6.7 0 1 0 8.5 8.5Z"/>,
    // misc
    download: <><path {...p} d="M12 4v10M12 14l-3.5-3.5M12 14l3.5-3.5"/><path {...p} d="M5 18.5h14"/></>,
    eye: <><path {...p} d="M2.5 12S6 6 12 6s9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6Z"/><circle {...p} cx="12" cy="12" r="2.4"/></>,
    sparkle: <path fill="currentColor" stroke="none" d="M12 4c.4 3.3 1.7 4.6 5 5-3.3.4-4.6 1.7-5 5-.4-3.3-1.7-4.6-5-5 3.3-.4 4.6-1.7 5-5Z"/>,
    map: <><path {...p} d="M9 4.5 4 6.5v13l5-2 6 2 5-2v-13l-5 2-6-2Z"/><path {...p} d="M9 4.5v13M15 6.5v13" opacity=".5"/></>,
    camera: <><rect {...p} x="3.5" y="7" width="17" height="12" rx="2.5"/><circle {...p} cx="12" cy="13" r="3"/><path {...p} d="M8.5 7 10 4.8h4L15.5 7"/></>,
    wifiOff: <><path {...p} d="M12 18.5h.01"/><path {...p} d="M8.5 15a5 5 0 0 1 7 0M5 11.6a10 10 0 0 1 5-2.6M19 11.6a10 10 0 0 0-3-2.2"/><path {...p} d="m4 4 16 16" opacity=".9"/></>,
  };
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" style={{ display: 'block', flexShrink: 0, ...style }}>
      {paths[name] || null}
    </svg>
  );
}

// Simple, flat country flags (SVG) — on brand, no emoji.
function Flag({ country, w = 34 }) {
  const h = w * 0.66;
  if (country === 'dz') return (
    <svg width={w} height={h} viewBox="0 0 60 40" style={{ borderRadius: 5, display: 'block' }}>
      <rect width="30" height="40" fill="#0a7a4b"/><rect x="30" width="30" height="40" fill="#fff"/>
      <path d="M36 20a8 8 0 1 0 0 .01M37.5 13.5l1.2 3.4 3.4-1.1-2.1 2.9 2.1 2.9-3.4-1.1-1.2 3.4-1.2-3.4" fill="none" stroke="#d21034" strokeWidth="0"/>
      <circle cx="33" cy="20" r="8" fill="#d21034"/><circle cx="35.2" cy="20" r="6.6" fill="#fff"/>
      <path d="M38.3 15.2l1.05 3 3.05-1.1-1.9 2.6 1.9 2.6-3.05-1.1-1.05 3-1.05-3" fill="#d21034"/>
    </svg>
  );
  if (country === 'ma') return (
    <svg width={w} height={h} viewBox="0 0 60 40" style={{ borderRadius: 5, display: 'block' }}>
      <rect width="60" height="40" fill="#c1272d"/>
      <path d="M30 13.5l2.1 6.6h6.9l-5.6 4 2.2 6.6L30 26.7l-5.6 4 2.2-6.6-5.6-4h6.9z" fill="none" stroke="#006233" strokeWidth="1.7"/>
    </svg>
  );
  if (country === 'fr') return (
    <svg width={w} height={h} viewBox="0 0 60 40" style={{ borderRadius: 5, display: 'block' }}>
      <rect width="20" height="40" fill="#0055A4"/><rect x="20" width="20" height="40" fill="#fff"/><rect x="40" width="20" height="40" fill="#EF4135"/>
    </svg>
  );
  if (country === 'fusha') return (
    <svg width={w} height={h} viewBox="0 0 60 40" style={{ borderRadius: 5, display: 'block' }}>
      <rect width="60" height="40" rx="5" fill="#11614A"/>
      <g fill="none" stroke="#fff" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round">
        <path d="M30 13c-2-1.6-5-2.2-8.5-2.2-1 0-1.7.6-1.7 1.4v14c0 .8.8 1.3 1.7 1.3 3.5 0 6.5.7 8.5 2.2"/>
        <path d="M30 13c2-1.6 5-2.2 8.5-2.2 1 0 1.7.6 1.7 1.4v14c0 .8-.8 1.3-1.7 1.3-3.5 0-6.5.7-8.5 2.2"/>
        <path d="M30 13v16.7"/>
      </g>
    </svg>
  );
  if (country === 'tn') return (
    <svg width={w} height={h} viewBox="0 0 60 40" style={{ borderRadius: 5, display: 'block' }}>
      <rect width="60" height="40" fill="#e70013"/><circle cx="30" cy="20" r="10" fill="#fff"/>
      <circle cx="31.5" cy="20" r="7" fill="#e70013"/><circle cx="33.6" cy="20" r="5.6" fill="#fff"/>
      <path d="M35.6 16.8l1 2.9 3-1-1.9 2.5 1.9 2.5-3-1-1 2.9-1-2.9" fill="#e70013"/>
    </svg>
  );
  return null;
}

Object.assign(window, { Icon, Flag });
