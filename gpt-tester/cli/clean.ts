import IORedis from "ioredis";
import { Queue } from "bullmq";

const connection = new IORedis();

const workQueue = new Queue("test-queue", { connection });

console.log("d");
await workQueue.drain();
console.log("a");
await workQueue.obliterate();
console.log("b");
await workQueue.close();
console.log("c");
await workQueue.disconnect();
