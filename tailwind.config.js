/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: "class",
  content: ["./app/**/*.{js,jsx}", "./components/**/*.{js,jsx}"],
  theme: {
    extend: {
      fontFamily: {
        arabic: ["Tajawal", "IBM Plex Sans Arabic", "Cairo", "Tahoma", "sans-serif"],
      },
      colors: {
        mauri: {
          green: "#006B4F",
          gold: "#D6A62E",
          coral: "#DF3F2D",
          blue: "#236C71",
          teal: "#008C87",
          ink: "#17221E",
          bg: "#F7F9F8",
          card: "#FFFFFF",
          border: "#DCE5E0",
        },
      },
      boxShadow: {
        soft: "0 1px 3px rgba(23, 34, 30, .06)",
        premium: "0 2px 8px rgba(23, 34, 30, .06)",
        glow: "0 14px 34px rgba(0, 122, 61, .20)",
        gold: "0 12px 30px rgba(244, 180, 0, .22)",
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
};
