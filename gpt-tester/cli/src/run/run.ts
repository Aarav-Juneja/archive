import { Command } from "commander";
import { Queue } from "bullmq";
import IORedis from "ioredis";
import { logD, logE, logV } from "@/utils/log";
import { worker } from "./worker";
import { DedicatedWorker } from "./indivWorker";
import { RunTypes } from "@/runTypes/base";

const connection = new IORedis({ maxRetriesPerRequest: null });

const workQueue = new Queue<IJob>("test-queue", { connection });

const JOB_SIZE = 20;
const SEPERATE_QUEUES = true;
const jobType = "question";

const AIs = [{ name: "ChatGPT" }, { name: "Claude" }, { name: "Gemini" }, { name: "Grok" }] as FullAI[];

export default async function run(testId: number) {
    const [error, verbose, debug] = [logE, logV, logD].map(fn => fn("run"));

    testId = Number(testId);
    if (isNaN(testId)) {
        error("Invalid test id");
        return;
    }
    const StaticRun = RunTypes[jobType].util;

    const dbData = await StaticRun.fetchDBData(testId);
    debug("fetched db data");
    if (SEPERATE_QUEUES) {
        verbose("using split queues");
        const workers: DedicatedWorker[] = [];
        for (const ai of AIs) {
            const localQueue = new Queue<IJob>(`test-queue-${ai}`, { connection });
            const extraData = await StaticRun.initRun([ai], testId);

            // Parse db data, split into jobs, and push to the worker queue
            await localQueue.addBulk(
                StaticRun.divideData(dbData, JOB_SIZE).map((q, i) => ({
                    data: { questions: q, AIs: [ai], extraData, jobType },
                    name: `test-${ai}-${testId}-${i}`,
                }))
            );
            workers.push(new DedicatedWorker("test-queue-" + ai));
        }
    } else {
        verbose("using unified queue");
        const extraData = await StaticRun.initRun(AIs, testId);

        debug("initialized run");

        debug("Worker running %i", worker.isRunning());

        // Parse db data, split into jobs, and push to the worker queue
        await workQueue.addBulk(
            StaticRun.divideData(dbData, JOB_SIZE).map((q, i) => ({
                data: { questions: q, AIs, extraData, jobType },
                name: `test-${testId}-${i}`,
            }))
        );
    }

    debug("added jobs to queue");
}

export const command = new Command("run")
    .description("Run large tests using work queues. Currently only supports database queries")
    .alias("r")
    .alias("q")
    .argument("<test>", "The id of the test to run")
    .action(run);

// command.addCommand(memRun);
