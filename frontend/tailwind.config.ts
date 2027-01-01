import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        // Backwards-compatible aliases
        background: "var(--canvas)",
        foreground: "var(--text-primary)",

        // Core surfaces & borders
        canvas: "var(--canvas)",
        surface: "var(--surface)",
        "muted-surface": "var(--muted-surface)",
        border: {
          DEFAULT: "var(--border)",
          strong: "var(--border-strong)",
        },

        // Clinical deep teal brand
        brand: {
          DEFAULT: "rgb(15 76 92 / <alpha-value>)",
          hover: "var(--brand-hover)",
          soft: "var(--brand-soft)",
        },

        // Text hierarchy
        ink: {
          primary: "var(--text-primary)",
          secondary: "var(--text-secondary)",
          muted: "var(--text-muted)",
        },

        // Clinical status palettes (always pair with text code)
        clinical: {
          car: {
            text: "var(--car-text)",
            bg: "var(--car-bg)",
            border: "var(--car-border)",
          },
          rct: {
            text: "var(--rct-text)",
            bg: "var(--rct-bg)",
            border: "var(--rct-border)",
          },
          scl: {
            text: "var(--scl-text)",
            bg: "var(--scl-bg)",
            border: "var(--scl-border)",
          },
          neutral: {
            text: "var(--neutral-text)",
            bg: "var(--neutral-bg)",
            border: "var(--neutral-border)",
          },
        },
      },
      fontFamily: {
        sans: [
          "var(--font-inter)",
          "var(--font-sinhala)",
          "var(--font-tamil)",
          "system-ui",
          "-apple-system",
          "sans-serif",
        ],
        sinhala: ["var(--font-sinhala)", "var(--font-inter)", "sans-serif"],
        tamil: ["var(--font-tamil)", "var(--font-inter)", "sans-serif"],
      },
      minHeight: {
        touch: "44px",
      },
      minWidth: {
        touch: "44px",
      },
    },
  },
  plugins: [],
};

export default config;