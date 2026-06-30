/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./App.tsx', './src/**/*.{js,jsx,ts,tsx}'],
  presets: [require('nativewind/preset')],
  darkMode: 'class',
  theme: {
    extend: {
      // Provisional dark-first palette. Finalized against frontend.md design tokens
      // in the theme step (src/theme/tokens). Kept here so early UI compiles.
      colors: {
        bg: '#0B0F14',
        surface: '#141A21',
        surface2: '#1C242E',
        border: '#26303B',
        text: '#F2F5F8',
        muted: '#9AA7B4',
        subtle: '#64727F',
        primary: '#10B981',
        teal: '#14B8A6',
        violet: '#7C5CFF',
        income: '#34D399',
        expense: '#FB7185',
        warning: '#FBBF24',
      },
      borderRadius: {
        '2xl': '20px',
        '3xl': '28px',
      },
    },
  },
  plugins: [],
};
