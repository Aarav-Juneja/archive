import { Readable } from "stream";
import type { ClientSocket } from "@/types/sockets";
import debug from "debug";
import { stt } from "@/openai";
import { toFile } from "openai";
import ClientSocketDao from "@/dao/client";
import type { IGame } from "@/db/mongo/games";
import { socketWrapper as errorWrapper } from "@/utils/error";

const log = debug("app:sockets:client");
const error = debug("app:error:sockets:client");

async function init(socket: ClientSocket, code: number) {
    const dao = ClientSocketDao.getInstance();

    const doc: IGame = await dao.getGame(code);
    if (!doc) {
        error("Invalid room code");
        socket.emit("error", "Invalid room code");
        return;
    }

    doc.buzzed && doc.settings.singleBuzz && socket.emit("lock");
}

export default function clientSockets(socket: ClientSocket) {
    const client = socket.nsp;
    const dao = ClientSocketDao.getInstance();
    const name = /\/rooms\/(\d+)/.exec(client.name)?.[1];
    const code = parseInt(name || "");
    if (!code) {
        error("Invalid room name");
        socket.emit("error", "Invalid room name");
        return;
    }

    init(socket, code);

    socket.on(
        "buzz",
        errorWrapper(async (cb) => {
            if (!socket.data.username) {
                error("Username not set");
                socket.emit("error", "Username not set");
                return;
            }
            const doc = (await dao.buzz(code, socket.data.username)) as IGame;
            doc.settings.singleBuzz && socket.broadcast.emit("lock");
            log(doc);

            // Leave some overread before locking buzzer and starting recording
            await Bun.sleep(doc.settings.overreadTime);
            cb();

            socket.emit("record");
            client.emit("startTimer", doc.settings.talkTime);

            await Bun.sleep(doc.settings.talkTime);
            socket.emit("stopRecording");
        }, socket)
    );

    socket.on("user", async (username) => {
        const doc = await dao.getGame(code);
        if (typeof username !== "string") {
            error("Invalid username");
            socket.emit("error", "Invalid username");
            return;
        }
        socket.data.username = username;
        doc.users.push(username);
        doc.save();
    });

    // @ts-expect-error
    socket.on("audioData", async (data: Buffer) => {
        log(data, "audio data");
        const readableData = Readable.from(data);
        const res = await stt(await toFile(readableData, "audio.mp3"));
        log(res, "audio text");
    });
}
