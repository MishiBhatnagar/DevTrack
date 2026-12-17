/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
      },
      colors: {
        ink: {
          950: '#0a0b0e',
          900: '#0f1014',
          850: '#14151b',
          800: '#191a21',
          700: '#23252e',
          600: '#2e313c',
          500: '#4a4e5c',
          400: '#7c8191',
          300: '#a3a8b6',
          200: '#c9ccd5',
          100: '#e8e9ee',
        },
        accent: {
          DEFAULT: '#7c6cf2',
          hover: '#8f81f5',
          muted: 'rgba(124,108,242,0.14)',
        },
      },
      boxShadow: {
        card: '0 1px 0 0 rgba(255,255,255,0.03) inset, 0 1px 2px rgba(0,0,0,0.4)',
        pop: '0 10px 40px -10px rgba(0,0,0,0.7), 0 0 0 1px rgba(255,255,255,0.06)',
      },
    },
  },
  plugins: [],
};
