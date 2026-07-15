import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        sky: {
          50: "#eaf6fd",
          100: "#d3ecfa",
          200: "#a9dbf5",
          300: "#7cc5ec",
          500: "#1f7fc4",
          600: "#1a6aa3",
          700: "#17527d",
        },
        ink: {
          900: "#101c28",
          700: "#33475a",
          500: "#5c7385",
          300: "#8ea0ae",
        },
        paper: "#dfeff9",
        surface: "#ffffff",
        "surface-2": "#d6e9f5",
        border: "#a9cfe6",
        sol: {
          400: "#e8b45c",
          500: "#dfa23a",
          600: "#b9812a",
          bg: "#faead1",
        },
        grass: {
          500: "#3f8a53",
          600: "#2f6d40",
          bg: "#e5f3e8",
        },
        brick: {
          500: "#b5523a",
          600: "#94402c",
          bg: "#f7e9e4",
        },
        stadium: {
          950: "#0a141d",
          900: "#0f1e2b",
          850: "#132738",
          800: "#16293a",
          700: "#1d3a50",
          ink: "#eef4f9",
          "ink-dim": "#9fb6c6",
        },
      },
      fontFamily: {
        display: ["var(--font-display)", "Arial Narrow", "sans-serif"],
        body: ["var(--font-body)", "system-ui", "-apple-system", "Segoe UI", "sans-serif"],
        script: ["var(--font-script)", "cursive"],
      },
      borderRadius: {
        sm: "7px",
        md: "11px",
        lg: "18px",
      },
    },
  },
  plugins: [],
};

export default config;
