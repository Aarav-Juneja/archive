import { dbInstance } from "@/db";

export class DAO {
    private db;
    constructor() {
        this.db = dbInstance();
    }

    create(name: string, description: string) {
        return this.db.corpus.create({
            data: {
                name,
                description,
            },
        });
    }

    addTest(corpusId: number, testId: number) {
        return this.db.test.update({
            where: { id: testId },
            data: {
                Corpus: { connect: { id: corpusId } },
            },
        });
    }

    view(id: number) {
        return this.db.corpus.findUnique({
            where: { id },
            include: { tests: true },
        });
    }
}
