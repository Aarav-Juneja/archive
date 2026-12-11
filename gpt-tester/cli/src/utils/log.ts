import debug from "debug";

export function logE(level: string) {
    return debug(`app:error:${level}`);
}

export function logW(level: string) {
    return debug(`app:warn:${level}`);
}

export function logI(level: string) {
    return debug(`app:info:${level}`);
}

export function logV(level: string) {
    return debug(`app:verbose:${level}`);
}

export function logD(level: string) {
    return debug(`app:debug:${level}`);
}

export const logging = {
    logE,
    logW,
    logI,
    logV,
    logD,
};

export default logging;
