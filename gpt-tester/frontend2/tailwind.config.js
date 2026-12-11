import daisyui from "daisyui"
import typography from "@tailwindcss/typography"

export default {
    content: [
        "./index.html",
        "./**/*.{js,ts,jsx,tsx}",
    ],
    plugins: [
        daisyui,
        typography
    ],
}