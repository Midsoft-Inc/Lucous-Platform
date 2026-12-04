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
        soft: "0 1px 2px rgb(28 25 23 / 0.04), 0 2px 8px -2px rgb(28 25 23 / 0.06)",
        card: "0 1px 2px rgb(28 25 23 / 0.04), 0 4px 16px -6px rgb(28 25 23 / 0.08)",
        lift: "0 2px 6px rgb(28 25 23 / 0.05), 0 16px 36px -12px rgb(28 25 23 / 0.16)",
        glow: "0 10px 30px -10px rgb(234 88 12 / 0.45)",
        pop: "0 24px 60px -20px rgb(28 25 23 / 0.28), 0 0 0 1px rgb(28 25 23 / 0.04)",
      },
      backgroundImage: {
        brand: "linear-gradient(135deg,#F97316 0%,#EA580C 60%,#DD4B0A 100%)",
        "brand-soft": "linear-gradient(135deg,#FFF7ED 0%,#FFEDD5 55%,#ECFDF5 100%)",
        "brand-duo": "linear-gradient(135deg,#EA580C 0%,#F59E0B 50%,#16A34A 100%)",
      },
      keyframes: {
        drift: {
          "0%,100%": { transform: "translate3d(0,0,0) scale(1)" },
          "33%": { transform: "translate3d(30px,-40px,0) scale(1.06)" },
          "66%": { transform: "translate3d(-24px,20px,0) scale(0.96)" },
        },
        shimmer: { "100%": { transform: "translateX(100%)" } },
        "pop-in": { from: { opacity: "0", transform: "translateY(8px) scale(0.98)" }, to: { opacity: "1", transform: "translateY(0) scale(1)" } },
        "fade-up": { from: { opacity: "0", transform: "translateY(10px)" }, to: { opacity: "1", transform: "translateY(0)" } },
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
        "pop-in": "pop-in 0.35s cubic-bezier(0.22,1,0.36,1) both",
        "fade-up": "fade-up 0.45s cubic-bezier(0.22,1,0.36,1) both",
        float: "float 6s ease-in-out infinite",
        flicker: "flicker 1.4s ease-in-out infinite",
        draw: "draw 0.5s ease-out 0.25s both",
      },
    },
  },
  plugins: [animate],
};

export default config;
