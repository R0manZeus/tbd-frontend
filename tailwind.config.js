/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{js,jsx,ts,tsx}"],
  theme: {
    extend: {
      colors: {
        primary: "var(--bg-primary)",
        secondary: "var(--bg-secondary)",
        elevated: "var(--bg-elevated)",
        accent: "var(--accent)",
        bullish: "var(--bullish)",
        bearish: "var(--bearish)",
        neutral: "#F59E0B",
        muted: "var(--text-muted)",
        border: "var(--border)",
        foreground: "var(--text)",
        "foreground-secondary": "var(--text-secondary)",
      },
      fontFamily: {
        sans: ["Inter", "sans-serif"],
        mono: ["JetBrains Mono", "monospace"],
      },
    },
  },
  plugins: [],
};