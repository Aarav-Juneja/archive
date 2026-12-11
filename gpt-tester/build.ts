console.log(await Bun.build({
    entrypoints: ["index.ts"],
    outdir: ".",
    target: "node",
    minify: true,
    // Basically add any module which errors
    // Vite is expected at this point
    external: ["vite", "debug"]
}))