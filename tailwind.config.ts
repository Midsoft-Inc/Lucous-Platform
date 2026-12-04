import type { Config } from "tailwindcss";
import animate from "tailwindcss-animate";

/** Colors resolve to CSS variables (RGB channels) defined in app/globals.css. */
const token = (name: string) => `rgb(var(--${name}) / <alpha-value>)`;

const config: Config = {
  darkMode: "class",
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./lib/**/*.{ts,tsx}"],
  theme: {
    container: {
      center: true,
      padding: { DEFAULT: "1rem", sm: "1.5rem", lg: "2rem" },
      screens: { "2xl": "1200px" },
    },
    extend: {
      colors: {
        bg: token("bg"),
        surface: token("surface"),
        "surface-2": token("surface-2"),
        border: token("border"),
        text: token("text"),
        muted: token("muted"),
        primary: { DEFAULT: token("primary"), soft: token("primary-soft"), fg: token("primary-fg") },
        accent: { DEFAULT: token("accent"), soft: token("accent-soft") },
        success: { DEFAULT: token("success"), soft: token("success-soft") },
        warning: { DEFAULT: token("warning"), soft: token("warning-soft") },
        danger: { DEFAULT: token("danger"), soft: token("danger-soft") },
        ink: token("ink"),
        "ink-fg": token("ink-fg"),
        ring: token("primary"),
      },
      fontFamily: {
        // Poppins across the product. `font-serif` is kept as an alias so existing
        // display headings stay bold Poppins.
        serif: ["var(--font-sans)", "var(--font-devanagari)", "system-ui", "sans-serif"],
        sans: ["var(--font-sans)", "var(--font-devanagari)", "system-ui", "sans-serif"],
        devanagari: ["var(--font-devanagari)", "sans-serif"],
        hindi: ["var(--font-hindi)", "var(--font-devanagari)", "sans-serif"],
      },
      maxWidth: { content: "1200px" },
      borderRadius: { xl: "0.875rem", "2xl": "1.25rem", "3xl": "1.75rem" },
      letterSpacing: { tightest: "-0.035em" },
      boxShadow: {
        soft: "0 1px 2px rgb(76 29 149 / 0.04), 0 4px 16px -4px rgb(76 29 149 / 0.08)",
        lift: "0 2px 4px rgb(76 29 149 / 0.05), 0 18px 40px -12px rgb(76 29 149 / 0.22)",
        glow: "0 0 0 1px rgb(124 58 237 / 0.08), 0 24px 60px -16px rgb(109 40 217 / 0.35)",
        card: "0 1px 0 rgb(255 255 255 / 0.6) inset, 0 1px 2px rgb(76 29 149 / 0.05), 0 8px 24px -8px rgb(76 29 149 / 0.12)",
      },
      backgroundImage: {
        brand: "linear-gradient(135deg,#6D28D9 0%,#8B5CF6 50%,#C084FC 100%)",
      },
      keyframes: {
        drift: {
          "0%,100%": { transform: "translate3d(0,0,0) scale(1)" },
          "33%": { transform: "translate3d(30px,-40px,0) scale(1.06)" },
          "66%": { transform: "translate3d(-24px,20px,0) scale(0.96)" },
        },
        shimmer: { "100%": { transform: "translateX(100%)" } },
        marquee: { from: { transform: "translateX(0)" }, to: { transform: "translateX(-50%)" } },
        float: { "0%,100%": { transform: "translateY(0)" }, "50%": { transform: "translateY(-10px)" } },
        draw: { from: { strokeDashoffset: "24" }, to: { strokeDashoffset: "0" } },
        flicker: {
          "0%,100%": { transform: "scale(1) rotate(-2deg)" },
          "50%": { transform: "scale(1.08) rotate(2deg)" },
        },
      },
      animation: {
        drift: "drift 18s ease-in-out infinite",
        "drift-slow": "drift 26s ease-in-out infinite reverse",
        shimmer: "shimmer 1.6s infinite",
        marquee: "marquee 40s linear infinite",
        float: "float 6s ease-in-out infinite",
        flicker: "flicker 1.4s ease-in-out infinite",
        draw: "draw 0.5s ease-out 0.25s both",
      },
    },
  },
  plugins: [animate],
};

export default config;
