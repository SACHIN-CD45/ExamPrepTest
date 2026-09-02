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
          50: '#EEF2FF',
          100: '#E0E7FF',
          200: '#C7D2FE',
          300: '#A5B4FC',
          400: '#818CF8',
          500: '#6366F1', // Primary Indigo
          600: '#4F46E5',
          700: '#4338CA',
          800: '#3730A3',
          900: '#312E81',
          950: '#1E1B4B',
        },
        exam: {
          correct: '#10B981', // Emerald
          wrong: '#EF4444',   // Rose
          marked: '#8B5CF6',  // Violet
          unvisited: '#94A3B8', // Slate
          unanswered: '#F59E0B', // Amber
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
        'floating': '0 20px 40px -10px rgba(99, 102, 241, 0.25)',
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
