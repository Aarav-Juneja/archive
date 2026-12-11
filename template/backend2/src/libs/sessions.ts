import session from "express-session";
import type { Application } from "express";
import { constants } from "@/constants";
// import MongoStore from "connect-mongo";
import type { Server } from "socket.io";

export default class SessionManager {
    private session;
    private static instance: SessionManager | null = null;

    private constructor() {
        this.session = session({
            secret: constants.sessionCookie ?? "",
            // TODO: Setup your own database to have session management
            // store: MongoStore.create({
            //     mongoUrl: constants.mongoURL,
            // }),
            resave: false,
            saveUninitialized: false,
        });
    }

    public static getInstance() {
        if (!this.instance) {
            this.instance = new SessionManager();
        }
        return this.instance;
    }

    init(app: Application) {
        app.use(this.session);
    }

    socketInit(io: Server) {
        io.engine.use(this.session);
    }
}
