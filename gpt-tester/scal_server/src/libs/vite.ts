import { isProduction } from "@/constants";
import debug from "debug";
import express, { type Application } from "express";
import type { ViteDevServer } from "vite";

let vite: ViteDevServer | null = null;

if (!isProduction) {
    vite = (await import("@/utils/vite")).vite;
}

export class ViteMiddleWare {
    init(app: Application) {
        if (isProduction) {
            app.use(express.static("dist"));
        } else {
            app.use(vite!.middlewares);
        }
    }
}
