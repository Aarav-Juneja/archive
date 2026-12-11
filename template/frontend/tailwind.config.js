import daisyui from 'daisyui'

export default {
    plugins: [
        daisyui,
    ],
    theme: {
        extend: {},
    },
    variants: {},
    content: [
        "./src/**/*.{js,jsx,ts,tsx}",
        "./questions/src/**/**/*.{js,jsx,ts,tsx}",
        "./admin/src/**/**/**/*.{js,jsx,ts,tsx}",
        "./index.html",
    ]
}
