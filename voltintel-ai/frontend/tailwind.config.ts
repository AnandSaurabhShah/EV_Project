import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./lib/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        midnight: "#0B1220",
        surface: "#131B2E",
        electric: "#3B82F6",
        emerald: "#10B981",
        amber: "#F59E0B",
        crimson: "#EF4444",
        azure: "#38BDF8"
      },
      boxShadow: {
        resting: "0 1px 2px rgba(0,0,0,.3)",
        raised: "0 8px 24px rgba(0,0,0,.35)"
      },
      fontFamily: {
        sans: ["Inter", "Arial", "sans-serif"]
      }
    }
  },
  plugins: []
};

export default config;

