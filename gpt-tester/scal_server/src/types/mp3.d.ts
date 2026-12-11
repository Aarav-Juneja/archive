declare module 'mp3-duration' {
    function mp3Duration(file: Buffer | string, callback: (err: Error, duration: number) => void): void;
    export = mp3Duration;
}
