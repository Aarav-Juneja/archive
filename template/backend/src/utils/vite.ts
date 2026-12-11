import { createServer as createViteServer } from "vite";
import { constants } from "../constants";

export const vite = await createViteServer({
    server: {
        middlewareMode: true,
        hmr: {
            port: 7318
        }
    },
    root: (constants.isRemix ? "../remix" : "../frontend"),
});
