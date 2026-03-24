import type { Config } from "tailwindcss";

export default {
  content: ["./app/**/{**,.client,.server}/**/*.{js,jsx,ts,tsx}"],
  theme: {
    extend: {
      colors: {
        substack: {
          orange: "#ff6719",
          dark: "#1a1a2e",
          card: "#16213e",
          surface: "#0f3460",
        },
      },
    },
  },
  plugins: [],
} satisfies Config;
