// The interface and class serve different purposes
// Interface is a good universal schema
// Class provides default methods
// Avoid a class if you can, it creates extra complexity

export interface StaticIRun<T> {
    fetchDBData(testID: number): Promise<T[]>;
    initRun(AIs: FullAI[], testId: number): Promise<any>;
    divideData(data: T[], size: number): T[][];
}

/**
 * Interface for a run
 * Constructor gets IJob
 * initRun() - Async called before the run starts
 * stringifyData() - Turns the data into a string
 * parseJobResults() - Parses the results of the job
 */
export interface IRun<T, AIOut> {
    stringifyData(): string;
    parseJobResults(output: AIOut): void;
}

export interface IRunConstructor<IRun> {
    new (jobData: IJob): IRun;
}

/*
: {
    [key: string]: {
        util: StaticIRun;
        job: IRunConstructor<IRun<unknown, unknown>>;
    };
}
*/

interface ISingleRun {
    util: StaticIRun<any>;
    job: IRunConstructor<IRun<any, any>>;
}

export const RunTypes: {
    [key: string]: ISingleRun;
} = {
    question: (await import("./question")).RunType as ISingleRun,
};
