import type { Namespace, Socket } from "socket.io";

interface ClientListenEvents {
    buzz: (cb: () => void) => void;
    user: (username: string) => void;
    // Send a blob becomes a buffer
    audioData: (data: Blob | Buffer) => void;
}

interface ClientEmitEvents {
    lock: () => void;
    unlock: () => void;
    record: () => void;
    stopRecording: () => void;
    next: (data: { qNum: number }) => void;
    questionData: (data: Uint8Array) => void;
    // score: (score: [number, number]) => void;
    startTimer: (time?: number) => void;
    error: (message: string) => void;
}

interface UserData {
    username: string;
}

export type ClientNamespace = Namespace<ClientListenEvents, ClientEmitEvents, any, UserData>;
export type ClientSocket = Socket<ClientListenEvents, ClientEmitEvents, any, UserData>;

interface AdminListenEvents {
    reset: () => void;
    setSet: (set: string, cb: () => void) => void;
    next: (cb: (qNumber: number) => void) => void;
    reread: () => void;
}

interface AdminEmitEvents {
    unlock: () => void;
    error: (message: string) => void;
}

export type AdminNamespace = Namespace<AdminListenEvents, AdminEmitEvents, any, any>;
export type AdminSocket = Socket<AdminListenEvents, AdminEmitEvents, any, any>;
