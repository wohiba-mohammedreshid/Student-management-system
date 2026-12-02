/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: { 50: '#eff6ff', 100: '#dbeafe', 500: '#2563EB', 600: '#1D4ED8', 700: '#7C3AED', 900: '#172554', 950: '#0F172A' },
        status: { success: '#16A34A', warning: '#F59E0B', danger: '#DC2626', info: '#0EA5E9' },
        canvas: '#f5f7fb',
      },
      fontFamily: { sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'] },
      boxShadow: { panel: '0 8px 28px rgba(25, 36, 58, .045)' },
    },
  },
  plugins: [],
};
