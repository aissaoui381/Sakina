// "Industrial / quiet luxury": deep slate backgrounds, glass-toned surfaces,
// muted champagne-gold + crisp teal for accents.
export const darkTheme = {
  bg: {
    primary: '#0F172A',   // slate-900 — main screen
    card: '#1E293B',      // slate-800 — card surface
    cardHover: '#283549', // pressed
    overlay: '#0A0F1C',   // full-screen overlays (athan)
    input: '#162133',
  },
  teal: {
    DEFAULT: '#16554F',
    light: '#1f7068',
    bright: '#2DD4BF',    // crisp teal accent / active indicator
    muted: '#16554F55',
  },
  prayer: {
    onTime: '#4CAF50',
    late: '#FFA726',
    missed: '#EF5350',
    future: '#3A485C',
    current: '#2DD4BF',
  },
  text: {
    primary: '#E8EEF5',
    secondary: '#94A3B8',  // slate-400
    arabic: '#F0E6D3',
    muted: '#5A6B82',
  },
  gold: '#C5A880',         // muted champagne gold — achievements / special
  white: '#FFFFFF',
  error: '#EF5350',
  success: '#4CAF50',
  warning: '#FFA726',
  border: 'rgba(255,255,255,0.08)',
  transparent: 'transparent',
} as const;

export const greenTheme = {
  bg: {
    primary: '#0A0A0A',
    card: '#161616',
    cardHover: '#202020',
    overlay: '#050505',
    input: '#0D0D0D',
  },
  teal: {
    DEFAULT: '#1B4D2E',
    light: '#2A6B45',
    bright: '#4ADE80',
    muted: '#1B4D2E55',
  },
  prayer: {
    onTime: '#4ADE80',
    late: '#FFA726',
    missed: '#EF5350',
    future: '#2A3A2A',
    current: '#4ADE80',
  },
  text: {
    primary: '#E8F4F4',
    secondary: '#8FAAB3',
    arabic: '#F0E6D3',
    muted: '#4A6670',
  },
  gold: '#C5A880',
  white: '#FFFFFF',
  error: '#EF5350',
  success: '#4ADE80',
  warning: '#FFA726',
  border: 'rgba(255,255,255,0.07)',
  transparent: 'transparent',
} as const;

// Backward-compat default export — components that haven't migrated yet get dark theme
export const colors = darkTheme;

export type AppColors = {
  bg: { primary: string; card: string; cardHover: string; overlay: string; input: string };
  teal: { DEFAULT: string; light: string; bright: string; muted: string };
  prayer: { onTime: string; late: string; missed: string; future: string; current: string };
  text: { primary: string; secondary: string; arabic: string; muted: string };
  gold: string;
  white: string;
  error: string;
  success: string;
  warning: string;
  border: string;
  transparent: string;
};
export type ColorKey = keyof AppColors;
