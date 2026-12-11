import { Router } from "express";
import Controller from "./controller";
import * as validate from "./validate";

export default class Routes {
    public path = "/sample";

    public router = Router();

    constructor() {
        this.initializeRoutes();
    }

    private initializeRoutes() {
        const controller = new Controller();
        this.router.get(`/`, controller.sayHi.bind(controller));
    }
}
