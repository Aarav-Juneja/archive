import IORedis from "ioredis";
import runQuestions from "./controller";
import { Job, Worker } from "bullmq";
import { logD, logE, logV } from "@/utils/log";
import { RunTypes } from "@/runTypes/base";

const connection = new IORedis({ maxRetriesPerRequest: null });

// Create some jobs
export const worker = new Worker(
    "test-queue",
    async (job: Job<IJob>) => {
        const [error, verbose, debug] = [logE, logV, logD].map(fn => fn("run:worker:" + job.name));

        const RunInstance = new RunTypes[job.data.jobType].job(job.data);

        const inptStr = RunInstance.stringifyData();
        const output = await runQuestions(inptStr, job.data.AIs, job.name);

        verbose("Job data:");
        verbose(job.data);
        verbose("Run output:");
        verbose(output);
        const correctAnswers = await RunInstance.parseJobResults(output);
        verbose(correctAnswers);
        job.log(JSON.stringify(correctAnswers));

        // I hate Claude!
        Bun.sleepSync(500);
    },
    { connection }
);

const [error, verbose, debug] = [logE, logV, logD].map(fn => fn("run:worker"));

worker.on("error", err => {
    // log the error
    error(err);
    error("Uh oh");
    error(err.message);
});

worker.on("completed", async job => {
    debug(`Job completed`);
    // debug(job.data);
    debug(job.name);

    debug(job.returnvalue);
});
