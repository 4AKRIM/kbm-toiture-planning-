import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        // Ardoise — matériau de couverture, base neutre. Recalibrée pour un blanc
        // plus "papier" en clair et un noir plus profond/riche en sombre.
        ardoise: {
          25: "#FAFBFC",
          50: "#F5F7F9",
          100: "#EAEEF2",
          200: "#D5DCE3",
          300: "#AFBAC7",
          400: "#8592A3",
          500: "#5C6B7D",
          600: "#425063",
          700: "#2E3947",
          800: "#1D2530",
          900: "#131920",
          950: "#0A0D12",
        },
        // Tuile — orange de marque KBM Toiture, calé sur le logo.
        tuile: {
          50: "#FFF4EC",
          100: "#FFE4CC",
          200: "#FFC79A",
          300: "#FFA35F",
          400: "#FA7E2E",
          500: "#F4600D",
          600: "#D14C06",
          700: "#A83B08",
          800: "#7E2E0A",
          900: "#5C2308",
        },
        success: { 50: "#EBFAF2", 100: "#D3F3E3", 500: "#26935B", 600: "#1F7A4C" },
        warning: { 50: "#FDF5E9", 100: "#FAE7C6", 500: "#D6912F", 600: "#B57620" },
        danger: { 50: "#FCECEC", 100: "#F8D4D4", 500: "#C63F3F", 600: "#A62F2F" },
        info: { 50: "#EBF4FA", 100: "#D2E7F4", 500: "#33699C", 600: "#28547E" },
      },
      fontFamily: {
        display: ["var(--font-display)", "sans-serif"],
        sans: ["var(--font-body)", "sans-serif"],
        mono: ["var(--font-mono)", "monospace"],
      },
      borderRadius: {
        xl: "0.875rem",
        "2xl": "1.25rem",
        "3xl": "1.75rem",
      },
      boxShadow: {
        xs: "0 1px 2px rgba(10,13,18,0.04)",
        card: "0 1px 1px rgba(10,13,18,0.03), 0 6px 20px -6px rgba(10,13,18,0.09)",
        "card-hover": "0 2px 4px rgba(10,13,18,0.05), 0 20px 36px -14px rgba(10,13,18,0.18)",
        premium: "0 1px 0 rgba(255,255,255,0.6) inset, 0 1px 2px rgba(10,13,18,0.05)",
        glow: "0 0 0 1px rgba(244,96,13,0.12), 0 8px 24px -8px rgba(244,96,13,0.35)",
      },
      keyframes: {
        "fade-in": { "0%": { opacity: "0" }, "100%": { opacity: "1" } },
        "slide-up": {
          "0%": { opacity: "0", transform: "translateY(8px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        "slide-in-right": {
          "0%": { opacity: "0", transform: "translateX(16px)" },
          "100%": { opacity: "1", transform: "translateX(0)" },
        },
        "slide-in-left": {
          "0%": { opacity: "0", transform: "translateX(-16px)" },
          "100%": { opacity: "1", transform: "translateX(0)" },
        },
        "scale-in": {
          "0%": { opacity: "0", transform: "scale(0.97)" },
          "100%": { opacity: "1", transform: "scale(1)" },
        },
        shimmer: {
          "0%": { backgroundPosition: "-200% 0" },
          "100%": { backgroundPosition: "200% 0" },
        },
      },
      animation: {
        "fade-in": "fade-in 0.25s ease-out",
        "slide-up": "slide-up 0.3s cubic-bezier(0.16,1,0.3,1)",
        "slide-in-right": "slide-in-right 0.3s cubic-bezier(0.16,1,0.3,1)",
        "slide-in-left": "slide-in-left 0.3s cubic-bezier(0.16,1,0.3,1)",
        "scale-in": "scale-in 0.18s cubic-bezier(0.16,1,0.3,1)",
        shimmer: "shimmer 1.6s linear infinite",
      },
    },
  },
  plugins: [],
};

export default config;
