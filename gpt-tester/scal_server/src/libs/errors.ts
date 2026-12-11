import { isCelebrateError } from "celebrate";
import type express from "express";

export default class ErrorHandler {
    init(app: express.Application) {
        app.use((req, res) => {
            res.status(404).send("Not found");
        });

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

        app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
            ErrorHandler.handleError(err, res);
        });
    }

    public static handleError(err: Error, res: any) {
        console.error(err);
        if (err.name == "Custom Error") {
            res.status(400).send(err.message);
            return;
        }
        res.status(500).send("Internal server error");
    }
}
