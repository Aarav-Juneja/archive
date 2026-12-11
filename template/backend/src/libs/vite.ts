import { constants, isProduction } from '@/constants';
import { createRequestHandler } from '@remix-run/express';
import express, { type Application } from 'express';
import type { ViteDevServer } from 'vite';

let vite: ViteDevServer | null = null;
let remixBuild: any = null;
if (!isProduction) {
    vite = (await import("@/utils/vite")).vite;
}
if (constants.isRemix) {
    if (!isProduction) {
        remixBuild = () => vite!.ssrLoadModule("virtual:remix/server-build");
    } else {
        remixBuild = (await import("../../../remix/build/server/index.js"));
    }
}

export class ViteMiddleware {
    init(app: Application) {
        if (isProduction) {
            app.use(express.static(constants.isRemix ? "../../../remix/build/client" : "../dist"));
        } else {
            app.use(vite!.middlewares);
        }
        if (constants.isRemix) {
            app.use(createRequestHandler({
                build: remixBuild!
            }))
        }
    }
}
