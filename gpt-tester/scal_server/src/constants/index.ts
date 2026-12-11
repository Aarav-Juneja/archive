const env = process.env;

export const constants = {
    PORT: env.PORT ?? 3002,
    // TODO: Update all of these env variables
    sessionCookie: env.SESSION_SECRET,
    mongoURL: env.MONGO_URL,
    isRemix: false,
    AIs: {
        ChatGPT: env.CHATGPT_KEY,
        Claude: env.CLAUDE_KEY,
        Gemini: env.GEMINI_KEY,
    },
};

export const isProduction = import.meta.env.NODE_ENV === "production";
