import debug from "debug";
import { Socket } from "socket.io";

const log = debug("app:error");

export class ManagedError extends Error {
    protected eType: string;
    constructor(message: string) {
        super(message);
        this.name = "Custom Error";
        this.eType = "ManagedError";
    }

    get type() {
        return this.eType;
    }
}

export default class UserError extends ManagedError {
    constructor(message: string) {
        super(message);
        this.name = "Custom Error";
        this.eType = "UserError";
    }
}

export function apiWrapper<TParams extends any[], TReturn>(
    logicFunction: (...args: TParams) => Promise<TReturn>
) {
    return async (...args: TParams) => {
        try {
            await logicFunction(...args);
        } catch (e) {
            args[2](e);
        }
    };
}

export function socketWrapper<TParams extends any[], TReturn, TSocket extends Socket>(
    logicFunction: (...args: TParams) => Promise<TReturn>,
    socket?: TSocket
) {
    return async (...args: TParams) => {
        try {
            // throw new UserError("This is a user error");
            await logicFunction(...args);
        } catch (e) {
            if (!(e instanceof ManagedError)) {
                throw e;
            }
            console.log(e.type);
            console.log(e.message);
            if (socket) {
                socket.emit("error", e.message);
            }
        }
    };
}
