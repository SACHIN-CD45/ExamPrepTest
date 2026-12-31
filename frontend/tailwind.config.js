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
        // Unified with official Examlyn Navy & Academic Trust Blue logo
        brand: {
          50: '#F0F6FC',
          100: '#DCEBFA',
          200: '#B9D6F4',
          300: '#8AB9EA',
          400: '#4F93DB',
          500: '#1F73C7',
          600: '#1162B5',
          700: '#0B5CAD', // Primary Academic Trust Blue (6.4:1 contrast with white)
          800: '#08478A',
          900: '#063366',
          950: '#041D3D',
        },
        accent: {
          50: '#FFFBEB',
          100: '#FEF3C7',
          200: '#FDE68A',
          300: '#FCD34D',
          400: '#FBBF24',
          500: '#F59E0B',
          600: '#D97706', // Restrained Amber highlight
          700: '#B45309',
          800: '#92400E',
          900: '#78350F',
        },
        exam: {
          correct: '#059669',
          wrong: '#DC2626',
          marked: '#0B5CAD',
          unvisited: '#94A3B8',
          unanswered: '#D97706',
        }
      },
      borderRadius: {
        'sm': '8px',
        'DEFAULT': '10px',
        'md': '12px',
        'lg': '14px',
        'xl': '16px',
        '2xl': '20px',
      },
      boxShadow: {
        'subtle': '0 1px 2px rgba(15, 23, 42, 0.04), 0 1px 3px rgba(15, 23, 42, 0.03)',
        'premium': '0 4px 16px -2px rgba(15, 23, 42, 0.06), 0 2px 4px -2px rgba(15, 23, 42, 0.04)',
        'floating': '0 10px 28px -8px rgba(11, 92, 173, 0.24)',
        'mobile-bar': '0 -1px 0 rgba(226, 232, 240, 0.9)',
        'bento': '0 1px 3px rgba(15, 23, 42, 0.04)',
      },
      keyframes: {
        'slide-up': {
          '0%': { transform: 'translateY(100%)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
        'fade-in': {
          '0%': { opacity: '0', transform: 'translateY(4px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        }
      },
      animation: {
        'slide-up': 'slide-up 0.28s cubic-bezier(0.16, 1, 0.3, 1)',
        'fade-in': 'fade-in 0.2s ease-out',
      }
    },
  },
  plugins: [],
}
