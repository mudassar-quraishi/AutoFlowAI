/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        background: '#060e20',
        surface: '#192540',
        primary: {
          DEFAULT: '#cc97ff',
          dim: '#9c48ea',
          container: '#c284ff'
        },
        secondary: {
          DEFAULT: '#3adffa',
          dim: '#1ad0eb',
          container: '#006877'
        },
        tertiary: {
          DEFAULT: '#9bffce',
          dim: '#58e7ab',
          container: '#69f6b8'
        },
        error: '#ff6e84'
      },
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
        display: ['Manrope', 'sans-serif']
      }
    },
  },
  plugins: [],
}
