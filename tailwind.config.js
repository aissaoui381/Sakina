/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './app/**/*.{js,jsx,ts,tsx}',
    './components/**/*.{js,jsx,ts,tsx}',
  ],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        'bg-primary': '#0A1628',
        'bg-card': '#112240',
        'bg-card-hover': '#1a3054',
        'bg-overlay': '#050D1A',
        'bg-input': '#0D1B2E',
        'teal': '#0F4C4C',
        'teal-light': '#1a6b6b',
        'teal-bright': '#20B2AA',
        'teal-muted': 'rgba(15,76,76,0.33)',
        'prayer-on-time': '#4CAF50',
        'prayer-late': '#FFA726',
        'prayer-missed': '#EF5350',
        'prayer-future': '#37474F',
        'prayer-current': '#20B2AA',
        'text-primary': '#E8F4F4',
        'text-secondary': '#8FAAB3',
        'text-arabic': '#F0E6D3',
        'text-muted': '#4A6670',
        'gold': '#C9A84C',
        'app-error': '#EF5350',
        'app-success': '#4CAF50',
        'app-warning': '#FFA726',
        'app-border': '#1a3054',
      },
      fontFamily: {
        arabic: ['Amiri'],
        quran: ['KFGQPC-Hafs'],
        latin: ['Inter'],
      },
    },
  },
  plugins: [],
};
