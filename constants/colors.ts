export const colors = {
  bg: {
    primary: '#0A1628',
    card: '#112240',
    cardHover: '#1a3054',
    overlay: '#050D1A',
    input: '#0D1B2E',
  },
  teal: {
    DEFAULT: '#0F4C4C',
    light: '#1a6b6b',
    bright: '#20B2AA',
    muted: '#0F4C4C55',
  },
  prayer: {
    onTime: '#4CAF50',
    late: '#FFA726',
    missed: '#EF5350',
    future: '#37474F',
    current: '#20B2AA',
  },
  text: {
    primary: '#E8F4F4',
    secondary: '#8FAAB3',
    arabic: '#F0E6D3',
    muted: '#4A6670',
  },
  gold: '#C9A84C',
  white: '#FFFFFF',
  error: '#EF5350',
  success: '#4CAF50',
  warning: '#FFA726',
  border: '#1a3054',
  transparent: 'transparent',
} as const;

export type ColorKey = keyof typeof colors;
