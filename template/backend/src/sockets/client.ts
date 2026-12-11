import { Readable } from "stream";
import type { ClientSocket } from "@/types/sockets";
import debug from "debug";
import { SocketInstance } from ".";
import { stt } from "@/openai";
import { toFile } from "openai";

const log = debug("app:sockets:client");
const error = debug("app:error:sockets:client");

export default function clientSockets(socket: ClientSocket) {
    const client = SocketInstance().client;

    socket.on("buzz", (cb) => {
        cb();
        socket.broadcast.emit("lock");
        socket.emit("record");
        client.emit("startTimer", 3 * 1000);
        setTimeout(() => {
            socket.emit("stopRecording");
        }, 3 * 1000);
    });
    socket.on("user", (username) => {
        socket.data.username = username;
    });

    // @ts-expect-error
    socket.on("audioData", async (data: Buffer) => {
        const readableData = Readable.from(data);
        const res = await stt(await toFile(readableData, "audio.mp3"));
        log(res, "audio text");
    });
}
