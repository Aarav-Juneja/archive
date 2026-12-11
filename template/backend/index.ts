import { ExpressServer } from "@/server";

const server = ExpressServer.getInstance();
server.init()
server.start()