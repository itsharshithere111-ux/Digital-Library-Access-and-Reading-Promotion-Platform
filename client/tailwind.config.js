/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#172b4d",
        navy: "#102a56",
        blue: "#2457c5",
        mist: "#f4f7fb",
      },
      fontFamily: {
        sans: ["Inter", "ui-sans-serif", "system-ui", "sans-serif"],
      },
      boxShadow: {
        card: "0 14px 40px rgba(27, 55, 100, .08)",
      },
    },
  },
  plugins: [],
};
