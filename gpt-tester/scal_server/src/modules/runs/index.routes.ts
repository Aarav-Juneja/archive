import { isAuthenticated } from "@/libs/visa";
import { Router } from "express";
import * as validate from "./validate";
import Controller from "./controller";

export default class Routes {
    public path = "/runs";

    public router = Router();

    constructor() {
        this.initializeRoutes();
    }

    private initializeRoutes() {
        const controller = new Controller();
        this.router.post("/create", isAuthenticated, validate.create, controller.multiCreate.bind(controller));
        this.router.get("/view", validate.view, controller.view.bind(controller));
    }
}
