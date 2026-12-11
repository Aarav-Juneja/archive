const env = process.env

export const constants = {
    PORT: env.PORT ?? 3002,
    sessionCookie: env.SESSION_SECRET,
    mongoURL: env.MONGO_URL,
    isRemix: true
};

export const isProduction = import.meta.env.NODE_ENV === "production";