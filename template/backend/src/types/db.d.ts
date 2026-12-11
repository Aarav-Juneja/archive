export interface IDatabase {
    list(collection: string): Promise<any[]>;
    findOne(collection: string, query: any): Promise<any | undefined>;
    get(collection: string, document: string): Promise<any | undefined>;
    set(collection: string, document: string, data: any): Promise<any>;
    update(collection: string, document: string, data: any): Promise<void>;
    delete(collection: string, document: string): Promise<void>;
}
