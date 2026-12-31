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
          50: '#F0F6FC',
          100: '#DCEBFA',
          200: '#B9D6F4',
          300: '#8AB9EA',
          400: '#4F93DB',
          500: '#1F73C7',
          600: '#1162B5',
          700: '#0B5CAD',
          800: '#08478A',
          900: '#063366',
          950: '#041D3D',
        },
        accent: {
          50: '#FFFBEB',
          100: '#FEF3C7',
          500: '#F59E0B',
          600: '#D97706',
          700: '#B45309',
        },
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
        'subtle': '0 1px 3px rgba(15, 23, 42, 0.05)',
        'premium': '0 6px 20px -4px rgba(15, 23, 42, 0.14)',
        'bento': '0 1px 3px rgba(15, 23, 42, 0.08)',
      }
    },
  },
  plugins: [],
}
