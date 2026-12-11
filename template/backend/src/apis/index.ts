
import debug from 'debug';
import { Router } from 'express';
import { WebAPIs } from './web';
import { APIs as ScriptAPI } from './apis';

const log = debug("app:api");

export class APIs {
    private static instance: APIs | null = null;
    public router;

    private constructor() {
        this.router = Router();
    }

    public static getInstance() {
        if (!this.instance) {
            this.instance = new APIs();
        }
        return this.instance;
    }

    init() {
        this.router.use("/api", ScriptAPI.getInstance().init());
        this.router.use("/", WebAPIs.init());
    }
}