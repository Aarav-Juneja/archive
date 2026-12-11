import SetDao from "@/dao/sets";

export class SetController {
    private db;

    constructor() {
        this.db = SetDao.getInstance();
    }
}