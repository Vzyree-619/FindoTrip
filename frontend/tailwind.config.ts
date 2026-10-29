import type { Config } from "tailwindcss";
export default {
  content: ["./app/**/*.{ts,tsx}"],
  theme: { extend: { colors: { forest: "#01502e", cream: "#f7f8f5" } } },
  plugins: [],
} satisfies Config;
