import type { RootSocket } from "@/types/sockets";
import debug from "debug";
import { SocketInstance } from ".";
import UserError, { socketWrapper as errorWrapper } from "@/utils/error";

const log = debug("app:sockets:root");
const error = debug("app:error:sockets:root");

export default function rootSockets(socket: RootSocket) {
    const root = socket.nsp;

    // You can add event listeners here. `root` is like `io.of()`.
    // SocketInstance can be used for accessing other namespaces.

    // I also provide an `errorWrapper` for async error handling
    // By default it emits an error event, but you can configure as you like

    socket.on(
        "hi",
        errorWrapper(async (text) => {
            if (text == "throw") {
                throw new UserError("uh oh");
            }
        })
    );
}
