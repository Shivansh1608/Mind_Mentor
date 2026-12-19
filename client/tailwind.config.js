/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/App.jsx', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          navy: '#1e1b6e',
          indigo: '#2a2682',
          primary: '#5b5ce2',
          violet: '#7c3aed',
        },
      },
      boxShadow: {
        soft: '0 8px 30px rgba(31, 41, 95, 0.06)',
      },
    },
  },
  plugins: [],
};
