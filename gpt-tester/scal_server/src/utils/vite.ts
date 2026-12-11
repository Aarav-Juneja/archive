import { createServer as createViteServer } from "vite";

export const vite = await createViteServer({
    server: {
        middlewareMode: true,
        hmr: {
            port: 7318,
        },
    },
    root: "../frontend2",
});
