import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./features/**/*.{ts,tsx}", "./lib/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        background: "#0B1220",
        surface: "#131B2E",
        glass: "rgba(255,255,255,0.04)",
        accent: "#3B82F6",
        secondary: "#10B981",
        warning: "#F59E0B",
        critical: "#EF4444",
        info: "#38BDF8",
        success: "#22C55E"
      },
      borderRadius: {
        md: "8px",
        lg: "12px",
        xl: "16px"
      },
      boxShadow: {
        resting: "0 10px 30px rgba(0,0,0,0.18)",
        raised: "0 18px 60px rgba(0,0,0,0.28)"
      },
      fontFamily: {
        sans: ["Inter", "ui-sans-serif", "system-ui", "sans-serif"]
      }
    }
  },
  plugins: []
};

export default config;
