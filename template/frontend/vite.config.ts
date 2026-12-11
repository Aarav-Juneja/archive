import { defineConfig } from "vite";

// https://vitejs.dev/config/
export default defineConfig({
    build: {
        rollupOptions: {
            input: {
                main: "index.html",
                contact: "/contact/index.html",
                about: "/about/index.html",
            },
        },
        outDir: "../backend/dist",
        // emptyOutDir: true,
    },
    resolve: {
        alias: {
            "@": "/src",
            "@css": "/src/css",
            "@components": "/src/components",
            "@pages": "/src/pages",
            "@hooks": "/src/hooks",
            "@utils": "/src/utils",
        },
    },
});
