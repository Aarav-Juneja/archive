import debug from "debug";
import { Router } from "express";

const log = debug("app:api:api");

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
        return this.router;
    }
}
