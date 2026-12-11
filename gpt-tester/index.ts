import express from "express";
const { BASIC_AUTH_USERNAME, BASIC_AUTH_PASSWORD, PORT = 3000, NODE_ENV } = process.env;
const isProduction = NODE_ENV === "production";
import { Server } from "socket.io";
import { createServer } from "http";
import debug from "debug";
import { Joi, celebrate, isCelebrateError } from "celebrate";
import { AIHandler } from "./server/ai";
import helmet from "helmet";
const log = debug("app:general");
const logWS = debug("app:ws");
import auth from "http-auth";
import authConnect from "http-auth-connect";
import multer from "multer";
import * as validation from "./server/utils/validation";

const app = express();
const server = createServer(app);

const io = new Server(server);

const AIHandlerInstance = new AIHandler(io);

interface IUserStore {
    [key: string]: {
        id: string;
    };
}

const userStore: IUserStore = {};

const fileReq = multer({
    storage: multer.memoryStorage(),
});

app.use(
    helmet({
        contentSecurityPolicy: {
            directives: {
                "connect-src": [
                    "'self'",
                    !isProduction ? "http://localhost:3001 ws://localhost:3001" : "",
                ],
                upgradeInsecureRequests: null,
            },
        },
    })
);

app.set("trust proxy", 2);

const basic = auth.basic(
    {
        realm: "401.",
    },
    (username, password, callback) => {
        callback(username === BASIC_AUTH_USERNAME && password === BASIC_AUTH_PASSWORD);
    }
);

const digest = auth.digest(
    {
        realm: "401",
    },
    (username, callback) => {
        if (username === BASIC_AUTH_USERNAME) {
            callback(BASIC_AUTH_USERNAME + ":401:" + BASIC_AUTH_PASSWORD);
        } else {
            callback();
        }
    }
);

if (isProduction) {
    app.use(authConnect(basic));
}

app.use(express.json());

app.post(
    "/generate",
    celebrate({
        body: {
            subject: Joi.string().min(3).max(50).required(),
            ai_to_test: validation.aiArr,
            token: Joi.string().required(),
        },
    }),
    (req, res) => {
        const uid = req.body.token;
        AIHandlerInstance.generateQuestions(
            req.body.ai_to_test,
            req.body.subject,
            userStore[uid].id
        );
        res.send("Generating...");
    }
);

app.post(
    "/process",
    celebrate({
        body: {
            questions: Joi.string().min(10).max(1100).required(),
            ai_to_test: validation.aiArr,
            token: Joi.string().required(),
        },
    }),
    (req, res) => {
        const uid = req.body.token;
        log(uid);
        uid &&
            AIHandlerInstance.sendMessage(
                req.body.ai_to_test,
                req.body.questions,
                userStore[uid].id
            );
        res.send("Processing...");
    }
);

// Testing only
app.post(
    "/process2",
    celebrate({
        body: {
            ai_to_test: validation.aiArr,
            token: Joi.string().required(),
        },
    }),
    (req, res) => {
        const uid = req.body.token;
        log(uid);
        if (!userStore[uid]) {
            return res.status(400).send("Invalid token");
        }
        uid &&
            AIHandlerInstance.analyzeResponsesMultiCaller(
                req.body.ai_to_test,
                "questions/1.csv",
                userStore[uid].id
            );
        res.send("Processing...");
    }
);

app.post(
    "/processUpload",
    fileReq.single("file"),
    celebrate({
        body: {
            ai_to_test: validation.aiArr,
            token: Joi.string().required(),
        },
    }),
    (req, res) => {
        const uid = req.body.token;
        log(uid);
        if (!userStore[uid]) {
            return res.status(400).send("Invalid token");
        }
        if (!req.file) {
            return res.status(400).send("Invalid request");
        }
        uid &&
            AIHandlerInstance.analyzeResponsesMultiCaller(
                req.body.ai_to_test,
                req.file?.buffer,
                userStore[uid].id
            );
        res.send("Processing...");
    }
);

app.post(
    "/processManual",
    celebrate({
        body: {
            ai_to_test: validation.aiArr,
            token: Joi.string().required(),
            qData: Joi.array().items(Joi.array().items(Joi.string())).required(),
        },
    }),
    (req, res) => {
        const uid = req.body.token;
        log(uid);
        log(req.body);
        if (!userStore[uid]) {
            return res.status(400).send("Invalid token");
        }
        uid &&
            AIHandlerInstance.analyzeResponsesMultiCaller(
                req.body.ai_to_test,
                req.body.qData,
                userStore[uid].id
            );
        res.send("Processing...");
    }
);

if (isProduction) {
    app.use(express.static("dist"));
} else {
    const vite = await (
        await import("vite")
    ).createServer({
        server: {
            middlewareMode: { server },
            hmr: {
                protocol: "ws",
                host: "localhost",
                port: 3001,
            },
        },
        root: "frontend2",
    });
    app.use(vite.middlewares);
}

app.use((err: Error, req: express.Request, res: express.Response, next: express.NextFunction) => {
    // If this isn't a Celebrate error, send it to the next error handler
    if (!isCelebrateError(err)) {
        return next(err);
    }

    const validation: { [key: string]: any } = {};

    for (const [segment, joiError] of err.details.entries()) {
        validation[segment] = {
            source: segment,
            // keys: joiError.details.map((detail) => escapeHTML(detail.path.join('.'))),
            message: joiError.message,
        };
    }

    const v2 = [...err.details.entries()].map(([segment, joiError]) => ({
        source: segment,
        // keys: joiError.details.map((detail) => escapeHTML(detail.path.join('.'))),
        message: joiError.message,
    }));

    return res.status(400).send(err.message + " " + v2[0].message);
});

// app.use((err: Error, req: express.Request, res: express.Response, next: express.NextFunction) => {
//     log(err);
//     res.status(500).send(err.message);
// });

io.on("connection", (socket) => {
    userStore[socket.handshake.auth.token] = {
        id: socket.id,
    };

    logWS(
        "a user connected with ip" +
            socket.handshake.address +
            " and token " +
            socket.handshake.auth.token
    );
    socket.on("chat message", (msg) => {
        logWS("message: " + msg);
        io.emit("chat message", msg);
    });

    socket.on("disconnect", () => {
        logWS("user disconnected");
    });
});

server.listen(PORT, () => {
    log(`Server is running on http://localhost:${PORT}`);
});
