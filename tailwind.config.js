/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        background:       '#0A0A0F',
        surface:          '#13131A',
        'surface-elevated': '#1C1C26',
        accent:           '#7B6EF6',
        teal:             '#4ECDC4',
        danger:           '#FF6B6B',
        'text-primary':   '#F0F0FF',
        'text-secondary': '#8888AA',
      },
      borderRadius: {
        card:   '20px',
        button: '14px',
        input:  '12px',
        sheet:  '24px',
      },
    },
  },
  plugins: [],
};
