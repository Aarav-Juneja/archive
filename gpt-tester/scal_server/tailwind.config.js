import daisyui from "daisyui"
import typography from "@tailwindcss/typography"

export default {
    content: [
        "../frontend2/index.html",
        "../frontend2/src/**/*.{js,ts,jsx,tsx}",
    ],
    plugins: [
        daisyui,
        typography
    ],
}