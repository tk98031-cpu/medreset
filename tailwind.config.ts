import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        med: {
          ink: "#17212b",
          muted: "#64748b",
          line: "#dbe4ea",
          surface: "#f7faf9",
          card: "#ffffff",
          teal: "#167f7b",
          blue: "#2d6cdf",
          amber: "#b7791f",
          rose: "#be4b4b"
        }
      },
      boxShadow: {
        soft: "0 10px 30px rgba(23, 33, 43, 0.08)"
      }
    }
  },
  plugins: []
};

export default config;
