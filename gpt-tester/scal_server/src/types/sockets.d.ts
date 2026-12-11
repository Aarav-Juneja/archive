import type { Namespace, Socket } from "socket.io";

interface RootListenEvents {
    hi: (text: string) => void;
}

interface RootEmitEvents {}

interface UserData {
    username: string;
}

export type RootNamespace = Namespace<RootListenEvents, RootEmitEvents, any, UserData>;
export type RootSocket = Socket<RootListenEvents, RootEmitEvents, any, UserData>;
