import debug from "debug";
import adminSockets from "./admin";
import { Server } from "socket.io";
import { type Server as HTTPServer } from "http";
import type { AdminNamespace, ClientNamespace } from "../types/sockets";
import clientSockets from "./client";
import { instrument } from "@socket.io/admin-ui";
import SessionManager from "@/libs/sessions";
import dynamicClient from "./dynamicClient";
import dynamicAdmin from "./dynamicAdmin";
import Visa from "@/libs/visa";

const log = debug("app:sockets");

export class Sockets {
    io: Server;
    dynamicClient: ClientNamespace;
    client: ClientNamespace;
    dynamicAdmin: AdminNamespace;
    admin: AdminNamespace;
    private static instance: Sockets | null = null;

    constructor(server: HTTPServer) {
        this.io = new Server(server, {
            serveClient: false,
        });
        this.client = this.io.of("/$");
        this.dynamicClient = this.io.of(/^\/rooms\/\d+/);
        this.admin = this.io.of("/admin");
        this.dynamicAdmin = this.io.of(/^\/admin\/\d+/);
    }

    public static getInstance(server?: HTTPServer) {
        if (!this.instance) {
            if (server) {
                this.instance = new Sockets(server);
            } else {
                throw new Error("Server not provided");
            }
        }
        return this.instance;
    }

    init() {
        this.initMiddlewares();

        this.dynamicClient.on("connection", (socket) => {
            log("Client(v2) connected");
            dynamicClient(socket);
            socket.on("disconnect", () => {
                log("Client(v2) disconnected");
            });
        });
        this.client.on("connection", (socket) => {
            log("Client connected");
            clientSockets(socket);
            socket.on("disconnect", () => {
                log("Client disconnected");
            });
        });
        this.dynamicAdmin.on("connection", (socket) => {
            log("Admin(v2) connected");
            dynamicAdmin(socket);
            socket.on("disconnect", () => {
                log("Admin(v2) disconnected");
            });
        });
        this.admin.on("connection", (socket) => {
            log("Admin connected");
            adminSockets(socket);
            socket.on("disconnect", () => {
                log("Admin disconnected");
            });
        });
    }

    initMiddlewares() {
        instrument(this.io, {
            auth: false,
            namespaceName: "/dev",
            // Store is litteraly just an array, I ain't setting up a database for that
            // store:
        });

        SessionManager.getInstance().socketInit(this.io);
        Visa.getInstance().socketInit(this.io);
    }
}

export const SocketInstance = () => Sockets.getInstance();
