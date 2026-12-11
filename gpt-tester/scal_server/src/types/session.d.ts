import type session from "express-session";

// declare namespace session {
//     interface SessionData {
//         nonce: string;
//     }
// }

declare module "express-session" {
    interface SessionData {
        nonce: string;
        user: any;
        loggedIn: boolean;
    }
}
