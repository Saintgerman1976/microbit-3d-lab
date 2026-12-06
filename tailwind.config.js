/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: [
          '"BIZ UDPGothic"',
          '"Hiragino Maru Gothic ProN"',
          '"Hiragino Kaku Gothic ProN"',
          '"Yu Gothic UI"',
          '"Noto Sans JP"',
          'system-ui',
          'sans-serif',
        ],
        mono: [
          '"JetBrains Mono"',
          'ui-monospace',
          'SFMono-Regular',
          'Menlo',
          'monospace',
        ],
      },
      colors: {
        lab: {
          bg: '#0B1117',
          panel: '#111822',
          surface: '#182230',
          border: '#273549',
          accent: '#00D084',
          coral: '#FF4D4F',
          gold: '#F5B700',
          sky: '#38BDF8',
        },
      },
    },
  },
  plugins: [],
};
