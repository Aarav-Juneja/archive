import type { IDatabase } from "@/types/db";

export default class SampleDatabase implements IDatabase {
    private static instance: SampleDatabase | null = null;

    private constructor() {
        // Initialize the database
    }

    public static getInstance() {
        if (!this.instance) {
            this.instance = new SampleDatabase();
        }
        return this.instance;
    }

    get(): string {
        return "Sample";
    }
}
