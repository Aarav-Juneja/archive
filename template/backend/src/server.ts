import { ViteMiddleware } from "./libs/vite";
import express from "express";
import http from "http";
import { Sockets } from "./sockets";
import debug from "debug";
import Database from "./db";
import { constants, isProduction } from "./constants";
let vite: ViteDevServer | null = null;
if (!isProduction) {
    vite = (await import("./utils/vite")).vite;
}
import { APIs } from "./apis";
import type { ViteDevServer } from "vite";
import SessionManager from "./libs/sessions";
import BodyParsing from "./libs/bodyParsing";
import ErrorHandler from "./libs/errors";
import morgan from "morgan";
import Visa from "./libs/visa";
const log = debug("app:server");

export class ExpressServer {
    private app: any;
    private server: any;
    private sockets;
    private static instance: ExpressServer | null = null;
    public currentSet: string = "Test1";
    public qNumber: number = 0;
    public db;
    public router;
    private middlewares: any[] = [];

    private constructor() {
        log("Creating server");
        this.app = express();
        this.server = http.createServer(this.app);
        this.sockets = Sockets.getInstance(this.server);
        this.db = Database.getInstance();
        this.router = APIs.getInstance();
        this.sockets.init();
        const morganMiddle = {
            init: (app: express.Application) =>
                app.use(morgan("common", { stream: { write: (msg: string) => debug("app:morgan")(msg) } })),
        };
        this.middlewares = [new BodyParsing(), SessionManager.getInstance(), morganMiddle, Visa.getInstance()];
        this.postRouteMiddlewares = [new ViteMiddleware(), new ErrorHandler()];
    }

    public init() {
        this.router.init();
        this.initMiddlewares();
        this.app.use("/", this.router.router);
        this.initPostRouteMiddlewares();
    }

    private initMiddlewares() {
        this.middlewares.forEach((item) => item.init(this.app));
    }

    private postRouteMiddlewares: any[] = [];

    private initPostRouteMiddlewares() {
        this.postRouteMiddlewares.forEach((item) => item.init(this.app));
    }

    public static getInstance() {
        if (!this.instance) {
            this.instance = new ExpressServer();
        }
        return this.instance;
    }

    public start() {
        this.server.listen(constants.PORT, () => {
            log("Server started on port " + constants.PORT);
        });
    }
}

export const serverInstance = () => ExpressServer.getInstance();
