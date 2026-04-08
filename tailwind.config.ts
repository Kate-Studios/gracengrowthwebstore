import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-plus-jakarta)", "sans-serif"],
      },
      colors: {
        cream: {
          50: "#FAF8F4",
          100: "#F7F4EF",
          200: "#F0EEEA",
          300: "#E7E1D8",
        },
        blue: {
          100: "#E8F1F5",
          200: "#D7E7EE",
          300: "#B8D4E0",
          500: "#7BA7BC",
          600: "#6A96AB",
        },
        green: {
          100: "#EBF3EE",
          200: "#DCEAE1",
          300: "#C2D9CB",
          500: "#8FAF9A",
          600: "#4A7A5C",
        },
        stone: {
          100: "#F3F1EC",
          200: "#EDE9E1",
          300: "#D8D6D0",
          500: "#B0AEA8",
          700: "#8C8A84",
          800: "#5A5955",
          900: "#2C2B28",
        },
      },
      boxShadow: {
        card: "0 2px 16px rgba(44,43,40,0.07), 0 1px 4px rgba(44,43,40,0.04)",
        "card-hover": "0 8px 32px rgba(44,43,40,0.11), 0 2px 8px rgba(44,43,40,0.06)",
        soft: "0 2px 10px rgba(44,43,40,0.05)",
        "button-backlit":
          "0 0 0 1px rgba(123,167,188,0.30), 0 0 16px rgba(123,167,188,0.20)",
        "button-backlit-hover":
          "0 0 0 1px rgba(123,167,188,0.40), 0 0 24px rgba(123,167,188,0.30), 0 4px 16px rgba(123,167,188,0.20)",
      },
      letterSpacing: {
        tightest: "-0.03em",
      },
      backgroundImage: {
        "hero-glow":
          "radial-gradient(circle, rgba(123,167,188,0.12) 0%, transparent 70%)",
        "footer-blue-glow":
          "radial-gradient(circle, rgba(123,167,188,0.10) 0%, transparent 70%)",
        "footer-green-glow":
          "radial-gradient(circle, rgba(143,175,154,0.07) 0%, transparent 70%)",
      },
    },
  },
  plugins: [],
};

export default config;