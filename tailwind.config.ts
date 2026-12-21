import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // ─── Surfaces ───────────────────────────────────────────
        canvas:  "#F4F7FB",   // --paper  (page)
        surface: "#FFFFFF",
        bone:    "#E7EEF7",   // --bone

        // ─── Ink / text ─────────────────────────────────────────
        ink: {
          DEFAULT: "#112339", // primary text
          soft:    "#40546C", // secondary
          muted:   "#596D83", // muted
          faint:   "#778AA1", // placeholder / hairline
        },

        // ─── Borders ────────────────────────────────────────────
        line: {
          DEFAULT: "#D7E0EB",
          soft:    "#E5EBF3",
        },

        // ─── Accent — primary blue ────────────────────────────
        accent: {
          DEFAULT: "#245ADE",
          hover:   "#1945AF",
          soft:    "#EAF1FF",   // very light, clean neutral
          border:  "#C2D4FF",   // softer border
        },

        // ─── Functional palette ──────────────────────────────────
        ochre: {
          DEFAULT: "#AA6519",
          soft:    "#FFF7E6",   // very light, clean neutral
          border:  "#F0DCB6",   // softer border
          ink:     "#814B0D",   // amber
        },
        moss: {
          DEFAULT: "#087966",
          soft:    "#E8F8F3",   // very light, barely tinted
          border:  "#AFE3D2",   // softer border
          ink:     "#056655",
        },
        rust: {
          DEFAULT: "#B94334",
          soft:    "#FFF1EF",   // very light, clean neutral
          border:  "#F4C8C2",   // softer border
          ink:     "#993127",   // alert text
        },
      },

      fontFamily: {
        serif: ["var(--font-serif)", "Instrument Serif", "Georgia", "serif"],
        sans:  ["var(--font-sans)",  "Inter",            "system-ui",   "sans-serif"],
        mono:  ["var(--font-mono)",  "JetBrains Mono",   "ui-monospace", "monospace"],
      },

      fontSize: {
        "2xs": ["0.6875rem", { lineHeight: "1.4", letterSpacing: "0.08em" }],
      },

      boxShadow: {
        card:      "0 1px 2px rgba(24,47,78,.04), 0 6px 20px -8px rgba(24,47,78,.08)",
        "card-lg": "0 1px 2px rgba(24,47,78,.04), 0 12px 32px -10px rgba(24,47,78,.14)",
        btn:       "0 1px 2px rgba(24,47,78,.12)",
      },

      borderRadius: {
        card:   "16px",
        metric: "10px",
      },

      maxWidth: {
        page:  "1024px",
        shell: "1280px",
      },

      keyframes: {
        "fade-in": {
          "0%":   { opacity: "0", transform: "translateY(2px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        "fade-in-up": {
          from: { opacity: "0", transform: "translateY(8px)" },
          to:   { opacity: "1", transform: "translateY(0)" },
        },
        "slide-in-right": {
          "0%":   { opacity: "0", transform: "translateX(12px)" },
          "100%": { opacity: "1", transform: "translateX(0)" },
        },
        "pulse-soft": {
          "0%, 100%": { opacity: "0.7" },
          "50%":       { opacity: "1" },
        },
        "draw-bar": {
          from: { transform: "scaleX(0)" },
          to:   { transform: "scaleX(1)" },
        },
      },

      animation: {
        "fade-in":        "fade-in 250ms ease-out",
        "fade-in-up":     "fade-in-up 500ms cubic-bezier(.2,.8,.2,1) both",
        "slide-in-right": "slide-in-right 300ms ease-out",
        "pulse-soft":     "pulse-soft 2s cubic-bezier(0.4, 0, 0.6, 1) infinite",
        "draw-bar":       "draw-bar 700ms cubic-bezier(.2,.8,.2,1) both",
      },
    },
  },
  plugins: [],
  safelist: [
    "bg-accent", "bg-accent/70", "bg-accent/10",
    "bg-rust",   "bg-moss",      "bg-ochre",
    "bg-rust-soft", "bg-moss-soft", "bg-ochre-soft",
    "bg-red-400", "bg-orange-400",
    "text-rust", "text-moss",   "text-accent",
    "text-rust-ink", "text-moss-ink", "text-ochre-ink",
    "border-rust", "border-moss",
    "border-rust-border", "border-moss-border", "border-ochre-border",
  ],
};

export default config;
