export const fonts = {
  arabic: 'Amiri',
  quran: 'KFGQPC-Hafs',
  latin: 'Inter',
} as const;

export type FontKey = keyof typeof fonts;
