import { mp3Duration } from '@/utils/index';
import debug from "debug";
import { SocketInstance } from ".";
import type { AdminSocket } from "@/types/sockets";
import { serverInstance } from "@/server";
import synthesizeSpeech from "@/tts";

const log = debug("app:sockets:admin");


export default function adminSockets(socket: AdminSocket) {
    const server = serverInstance();
    const client = SocketInstance().client;

    socket.on("reset", () => {
        client.emit("unlock");
    })
    socket.on("setSet", (set: string, cb: () => void) => {
        server.currentSet = set;
        server.qNumber = 0;
        client.emit("unlock");
        cb();
    })
    socket.on("next", async (cb: (qNumber: number) => void) => {
        server.qNumber++;
        const doc = await server.db.get("sets", server.currentSet);
        if (!doc) {
            socket.emit("error", "Invalid Set");
            return;
        } else if (!doc.questions[server.qNumber - 1]) {
            cb(server.qNumber);
            return;
        }
        const u8Array = await synthesizeSpeech(doc.questions[server.qNumber - 1].question);
        if (!u8Array) {
            socket.emit("error", "Error synthesizing speech");
            return;
        }
        const duration = await mp3Duration(Buffer.from(u8Array));
        setTimeout(() => {
            client.emit("startTimer");
            setTimeout(() => {
                client.emit("lock");
            }, 5 * 1000);
        }, duration);
        client.emit("questionData", Buffer.from(u8Array));
        client.emit("next", { qNum: server.qNumber });
    })
    socket.on("reread", async () => {
        const doc = await server.db.get("sets", server.currentSet);
        if (!doc) {
            socket.emit("error", "Invalid Set");
            return;
        } else if (!doc.questions[server.qNumber - 1]) {
            return;
        }
        const u8Array = await synthesizeSpeech(doc.questions[server.qNumber - 1].question);
        if (!u8Array) {
            socket.emit("error", "Error synthesizing speech");
            return;
        }
        client.emit("questionData", Buffer.from(u8Array));
    })
}
