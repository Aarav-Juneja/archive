interface IRunJob {
    AIs: FullAI[];
    jobType: string;
    // Both extraData and questions should be overrided
    extraData: unknown;
    questions: unknown;
}

type IJob = IRunJob;

type AIEndVersion = string;
type AIVersion = [AIName, AIEndVersion];
// Array.isArray(b) ? b[0] : b
type FullAI = {
    name: AIName;
    version?: AIEndVersion;
    prompt?: EInteractions;
};

type AIName = "ChatGPT" | "Gemini" | "Claude" | "Grok" | "Perplexity";
// enum AIName {
//     "ChatGPT" = "ChatGPT",
//     "Gemini" = "Gemini",
//     "Claude" = "Claude",
//     "Grok" = "Grok",
// }

/**
 * Format may be of type integer:
 *
 * 0: The format in the json file
 */
