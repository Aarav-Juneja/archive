import { isProduction } from "./../constants/index";
import type { Application } from "express";
import helmet, { type HelmetOptions } from "helmet";
import passport from "passport";

export default class Visa {
    private static instance: Visa | null = null;
    private helmet;

    private constructor() {
        // I split this into multiple objects, to allow for more customization.
        // My most common CSP variable usage was prod vs dev envs.
        // Therefore I have the universarl `helmetConfig`, and seperate env specific configs
        const helmetConfig: Partial<HelmetOptions> = {};
        const devHelmetConfig: Partial<HelmetOptions> = {
            contentSecurityPolicy: {
                directives: {
                    "script-src-elem": ["'self'", "cdn.tailwindcss.com"],
                },
            },
        };
        const productionHelmetConfig: Partial<HelmetOptions> = {};
        this.helmet = helmet({
            ...helmetConfig,
            ...(isProduction ? productionHelmetConfig : devHelmetConfig),
        } as HelmetOptions);
    }

    public static getInstance() {
        if (!this.instance) {
            this.instance = new Visa();
        }
        return this.instance;
    }

    init(app: Application) {
        app.use(this.helmet);
        // app.use(passport.session())
    }

    socketInit(io: any) {
        io.engine.use(this.helmet);
        // io.use(passport.session())
    }
}

export const isAuthenticated = (req: Express.Request, res: any, next: Function) => {
    if (req.user) {
        return next();
    }
    res.status(401).send("Unauthorized");
};
