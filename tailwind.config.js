/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        pharm: {
          sky: "#59B5F3",
          blue: "#0755C9",
          navy: "#071F68",
          pale: "#EAF6FF"
        }
      },
      fontFamily: {
        sans: ["Inter", "ui-sans-serif", "system-ui", "sans-serif"]
      },
      boxShadow: {
        button: "0 8px 0 rgba(5, 43, 130, .18), 0 14px 24px rgba(3, 53, 143, .20)",
        card: "0 24px 60px rgba(5, 51, 130, .18)"
      }
    }
  },
  plugins: []
};