/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        canvas: {
          DEFAULT: '#FAF9F6',
          dark: '#141615',
        },
        surface: {
          DEFAULT: '#FFFFFF',
          muted: '#F3F1EC',
          dark: '#1C1F1D',
          darkMuted: '#242825',
        },
        ink: {
          DEFAULT: '#1E2421',
          muted: '#5C6660',
          dark: '#ECEFEA',
          darkMuted: '#9CA6A0',
        },
        sage: {
          50: '#F2F6F3',
          100: '#E1EBE3',
          200: '#C5D9CA',
          300: '#9EC0A7',
          400: '#74A181',
          500: '#538262',
          600: '#3F674C',
          700: '#33523E',
        },
        border: {
          DEFAULT: '#E5E2DC',
          dark: '#2D322F',
        },
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        soft: '0 2px 12px -2px rgba(30, 36, 33, 0.06)',
        card: '0 1px 3px 0 rgba(30, 36, 33, 0.05), 0 1px 2px -1px rgba(30, 36, 33, 0.03)',
      },
    },
  },
  plugins: [],
};
