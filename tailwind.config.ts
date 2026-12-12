import type { Config } from "tailwindcss";

// Scola design system: calm, soft light-blue.
const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        scola: {
          bg: "#F4F8FB",        // page background
          soft: "#F8FAFC",      // inset surfaces
          card: "#FFFFFF",
          line: "#E0EDF5",      // card borders
          primary: "#0EA5E9",   // sky-blue accent
          dark: "#0284C7",      // hover
          accent: "#38BDF8",
          ink: "#0F172A",       // deep slate-navy text
        },
      },
      borderRadius: { xl: "0.875rem", "2xl": "1.125rem" },
    },
  },
  plugins: [],
};

export default config;
