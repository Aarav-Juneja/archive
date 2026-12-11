import debug from "debug";
import { Server } from "socket.io";
import { type Server as HTTPServer } from "http";
import type { RootNamespace } from "../types/sockets";
import { instrument } from "@socket.io/admin-ui";
import SessionManager from "@/libs/sessions";
import Visa from "@/libs/visa";
import rootSockets from "./root";

const log = debug("app:sockets");

export class Sockets {
    io: Server;
    root: RootNamespace;
    private static instance: Sockets | null = null;

    constructor(server: HTTPServer) {
        this.io = new Server(server, {
            serveClient: false,
        });
        this.root = this.io.sockets;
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

        this.root.on("connection", (socket) => {
            log("Connected to Root");
            rootSockets(socket);
            socket.on("disconnect", () => {
                log("Disconnected from Root");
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
