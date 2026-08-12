/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // Example of overriding a color
        blue: {
          '700': '#2b6cb0',
        },
      }
    },
  },
  plugins: [],
}