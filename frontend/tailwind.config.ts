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
        background: "#F8FAFC",
        foreground: "#0F172A",

        // Core surfaces & borders (hex values enable Tailwind v3 /opacity modifiers like ring-brand/40)
        canvas: "#F8FAFC",
        surface: "#FFFFFF",
        "muted-surface": "#F1F5F9",
        border: {
          DEFAULT: "#E2E8F0",
          strong: "#CBD5E1",
        },

        // Clinical deep teal brand
        brand: {
          DEFAULT: "#0F4C5C",
          hover: "#0B3A47",
          soft: "#E6F2F4",
        },

        // Text hierarchy
        ink: {
          primary: "#0F172A",
          secondary: "#475569",
          muted: "#64748B",
        },

        // Clinical status palettes (always pair with text code)
        clinical: {
          car: {
            text: "#B91C1C",
            bg: "#FEF2F2",
            border: "#FECACA",
          },
          rct: {
            text: "#B45309",
            bg: "#FFFBEB",
            border: "#FDE68A",
          },
          scl: {
            text: "#0F766E",
            bg: "#F0FDFA",
            border: "#99F6E4",
          },
          neutral: {
            text: "#334155",
            bg: "#F1F5F9",
            border: "#CBD5E1",
          },
        },

        // Screen 4 handout-only palette (hex values enable Tailwind v3 /opacity modifiers)
        handout: {
          teal: {
            DEFAULT: "#0F766E",
            hover: "#0D655E",
            dark: "#115E59",
            soft: "#F0FDFA",
          },
          whatsapp: {
            DEFAULT: "#059669",
            hover: "#047857",
            soft: "#ECFDF5",
            border: "#D1FAE5",
            ink: "#064E3B",
          },
          sky: {
            DEFAULT: "#0284C7",
            soft: "#F0F9FF",
            border: "#7DD3FC",
          },
          frame: "#C7D2FE",
          priority: "#EA580C",
          restorative: "#DC2626",
          preventive: "#0891B2",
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