/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./lib/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        // DBC brand palette — futuristic navy / cyan / orange
        navy: {
          950: "#050B1F",
          900: "#0A1230",
          800: "#101B45",
          700: "#18265C",
        },
        cyan: {
          brand: "#22B8F0",
          bright: "#4FD8FF",
        },
        brand: {
          orange: "#FF7A1A",
          orangeLight: "#FF9A3D",
          teal: "#1FD6C1",
        },
      },
      fontFamily: {
        sans: ["Inter", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};
