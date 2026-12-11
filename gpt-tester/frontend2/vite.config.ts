export default {
    build: {
        outDir: "../dist",
        assetsDir: ".",
    },
    root: "frontend2",
    resolve: {
        alias: {
            "@": "/src",
            "@css": "/src/css",
        },
    },
    plugins: [],
};