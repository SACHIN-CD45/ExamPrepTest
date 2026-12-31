/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#F0FDFA',
          100: '#CCFBF1',
          200: '#99F6E4',
          300: '#5EEAD4',
          400: '#2DD4BF',
          500: '#14B8A6',
          600: '#0D9488',
          700: '#0F766E', // Primary Academic Teal (5.47:1 contrast with white)
          800: '#115E59',
          900: '#134E4A',
          950: '#042F2E',
        },
        accent: {
          50: '#FFFBEB',
          100: '#FEF3C7',
          200: '#FDE68A',
          300: '#FCD34D',
          400: '#FBBF24',
          500: '#F59E0B',
          600: '#D97706', // Academic Saffron-Amber
          700: '#B45309',
          800: '#92400E',
          900: '#78350F',
        },
        exam: {
          correct: '#059669',
          wrong: '#DC2626',
          marked: '#7C3AED',
          unvisited: '#94A3B8',
          unanswered: '#D97706',
        }
      },
      borderRadius: {
        'sm': '10px',
        'DEFAULT': '14px',
        'md': '14px',
        'lg': '18px',
        'xl': '24px',
        '2xl': '30px',
      },
      boxShadow: {
        'subtle': '0 2px 10px rgba(0, 0, 0, 0.04)',
        'premium': '0 10px 30px -5px rgba(0, 0, 0, 0.08), 0 4px 12px -2px rgba(0, 0, 0, 0.03)',
        'floating': '0 20px 40px -10px rgba(15, 118, 110, 0.25)',
        'mobile-bar': '0 -4px 20px rgba(0, 0, 0, 0.06)',
        'bento': '0 4px 20px -2px rgba(0, 0, 0, 0.05)',
      },
      keyframes: {
        'slide-up': {
          '0%': { transform: 'translateY(100%)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
        'fade-in': {
          '0%': { opacity: '0', transform: 'scale(0.98)' },
          '100%': { opacity: '1', transform: 'scale(1)' },
        }
      },
      animation: {
        'slide-up': 'slide-up 0.3s cubic-bezier(0.16, 1, 0.3, 1)',
        'fade-in': 'fade-in 0.2s ease-out',
      }
    },
  },
  plugins: [],
}
