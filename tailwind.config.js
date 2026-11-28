/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: { sans: ['Nunito', 'system-ui', 'sans-serif'] },
      colors: {
        brand: { DEFAULT: '#2F9E44', dark: '#1F7A35', light: '#D3F9D8' },
        streak: { DEFAULT: '#F08C00', dark: '#C46F00' },
        audio: { DEFAULT: '#1C7ED6', dark: '#1561A8' },
        bg: '#F6F7F2',
        ink: '#1E2A22',
        muted: '#5B6B60',
        line: '#E3E7DF',
        wrong: { DEFAULT: '#E03131', dark: '#B02525', light: '#FFE3E3' },
      },
      borderRadius: { btn: '16px' },
    },
  },
  plugins: [],
};
