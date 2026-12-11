import { SecretManagerServiceClient } from "@google-cloud/secret-manager";

const client = new SecretManagerServiceClient();

// get from env
const PROJECT_ID = import.meta.env.PROJECT_ID;

if (!PROJECT_ID) {
    throw new Error("PROJECT_ID is not set in env");
}

export async function getSecret(name: string): Promise<string> {
    const [version] = await client.accessSecretVersion({
        name: `projects/${PROJECT_ID}/secrets/${name}/versions/latest`,
    });
    if (!version.payload || !version.payload.data) {
        console.error(`Secret ${name} not found`);
        return "";
    }
    return version.payload.data.toString();
}
