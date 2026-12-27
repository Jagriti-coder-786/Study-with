/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        canvas: {
          DEFAULT: '#F7F1E8', // Cozy Aesthetic Warm Cream
          dark: '#101311', // Premium Dark Background
        },
        surface: {
          DEFAULT: '#FFFDF9',
          muted: '#EDE2D3', // Cozy Aesthetic Soft Beige
          dark: '#191E1B', // Premium Dark Surface
          darkMuted: '#222923', // Premium Dark Elevated Surface
        },
        ink: {
          DEFAULT: '#40382F', // Cozy Aesthetic Dark Warm Text
          muted: '#6B705C', // Cozy Aesthetic Muted Olive
          dark: '#F4F6F3', // Premium Dark Main Text
          darkMuted: '#A0AAA2', // Premium Dark Muted Text
        },
        sage: {
          50: '#F2F6F3',
          100: '#E1EBE3',
          200: '#C5D9CA',
          300: '#A3E4B8', // Premium Dark Primary Accent
          400: '#79B99A', // Premium Dark Secondary Accent
          500: '#A3B18A', // Cozy Aesthetic Sage Green
          600: '#538262',
          700: '#8B6F5C', // Cozy Aesthetic Mocha Brown accent
        },
        border: {
          DEFAULT: '#E2D6C5',
          dark: '#28302A',
        },
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        soft: '0 4px 16px -2px rgba(64, 56, 47, 0.08)',
        card: '0 1px 3px 0 rgba(64, 56, 47, 0.05), 0 1px 2px -1px rgba(64, 56, 47, 0.03)',
      },
    },
  },
  plugins: [],
};
