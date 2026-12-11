import { dbInstance } from '@/db';
import type { ISet } from '@/db/mongo/sets';
import type MongoDBDatabase from '@/db/mongodb';
import debug from 'debug';
import express from 'express';
import * as validator from "@/validate/sets";
import { SetController } from '@/controllers/sets';
import SetDao from '@/dao/sets';

const router = express.Router()
const log = debug("app:api:sets");

export class SetRoutes {

    static init() {
        const db: MongoDBDatabase = dbInstance();
        const dao = SetDao.getInstance();
        const controller = new SetController();

        router.get('/', validator.getSets, async (_req, res) => {
            const sets = await dao.getSets();
            res.json(sets);
        })

        router.get('/:set', validator.getSet, async (req, res) => {
            const { set } = req.params;
            res.json(await dao.getSet(set));
        })

        router.put("/:set", validator.createSet, async (req, res) => {
            const { set } = req.params;
            const questions: ISet = req.body;
            log(questions);

            const doc = await dao.createSet(set, questions);
            res.json(doc);
        })

        router.post("/:set/questions", validator.createSet, async (req, res) => {
            const { set } = req.params;
            const questions = req.body;
            log(questions);

            const doc = await dao.createSet(set, questions);
            res.json(doc);
        })

        router.delete("/:set", validator.deleteSet, async (req, res) => {
            const { set } = req.params;
            const doc = await db.delete("sets", set);
            res.json(doc);
        })

        return router
    }
}