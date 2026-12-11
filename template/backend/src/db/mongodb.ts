// @ts-nocheck
import mongoose, { Model, type HydratedDocument } from "mongoose";
import type { IDatabase } from "../types/db";
import { constants } from "../constants";
import debug from "debug";
import { setModel, type ISet } from "./mongo/sets";
import { gameModel, type IGame } from "./mongo/games";

const log = debug("app:db");

type TModels = "sets" | "games";
type IModels = {
    sets: Model<ISet>;
    games: Model<IGame>;
};

type IDocTypes = {
    sets: ISet;
    games: IGame;
};

type DocType<K extends TModels> = HydratedDocument<IDocTypes[K]>;

export default class MongoDBDatabase implements IDatabase {
    private static instance: MongoDBDatabase;
    private connection: any;
    private models: IModels = {
        sets: setModel,
        games: gameModel,
    };

    private constructor() {
        if (!constants.mongoURL) {
            throw new Error("MongoDB URL is not provided");
        }
        this.connection = mongoose.connect(constants.mongoURL);
    }

    public static getInstance() {
        if (!this.instance) {
            this.instance = new MongoDBDatabase();
        }

        return this.instance;
    }

    public collection(collection: string): Model<any> {
        return this.models[collection];
    }

    list(collection: TModels): Promise<any[]> {
        return this.models[collection].find({});
    }

    findOneAndUpdate(collection: TModels, query: any, data: any): Promise<any> {
        return this.models[collection].findOneAndUpdate(query, data);
    }

    findOne<K extends TModels>(collection: K, query: any): Promise<DocType<K>> {
        return this.models[collection].findOne(query);
    }

    get(collection: TModels, document: string): Promise<any | undefined> {
        return this.models[collection].findById(document);
    }

    updateOne(collection: TModels, document: any, data: any): Promise<void> {
        return this.models[collection].updateOne(document, data);
    }

    create<K extends TModels>(collection: K, data: Partial<DocType<K>>): Promise<DocType<K>> {
        return this.models[collection].create(data);
    }

    set(collection: TModels, document: string, data: any): Promise<any> {
        return this.models[collection].create({ _id: document, ...data });
    }

    update(collection: TModels, document: string, data: any): Promise<void> {
        return this.models[collection].updateOne({ _id: document }, data);
    }

    deleteOne(collection: TModels, query: any): Promise<void> {
        return this.models[collection].deleteOne(query);
    }

    delete(collection: TModels, document: string): Promise<void> {
        return this.models[collection].deleteOne({ _id: document });
    }
}
