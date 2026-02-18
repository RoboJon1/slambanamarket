import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#0B0F14",
        slate: "#111827",
        stone: "#1F2937",
        fog: "#9CA3AF",
        lime: "#7CFF6B",
        cyan: "#33D6FF",
        rose: "#FF4D67",
        sun: "#F7D24C",
        violet: "#8B5CF6"
      }
    }
  },
  plugins: []
};

export default config;
