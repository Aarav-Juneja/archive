import mp3DurationSync from "mp3-duration";

export const mp3Duration = (file: Buffer | string) => new Promise<number>((resolve, reject) => {
    mp3DurationSync(file, (err: Error, duration: number) => {
        if (err) {
            reject(err);
        }
        resolve(duration);
    });
})