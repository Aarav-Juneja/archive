import { initializeApp, cert, getApps } from 'firebase-admin/app';
import { getFirestore, Firestore } from 'firebase-admin/firestore';
import { getSecret } from '../secrets';
import type { IDatabase } from '../types/db';
import debug from 'debug';

const log = debug('app:db');

const firebase_key = JSON.parse(await getSecret('FIREBASE_API_KEY'))

interface SetInfo {
    id: string; // id is name
    description: string;
}

export default class FirestoreDatabase implements IDatabase {
    private static instance: FirestoreDatabase;
    private db: Firestore;

    private constructor() {
        log('Creating FirestoreDatabase instance')
        // Initialize Firebase if not already initialized
        if (getApps().length === 0) {
            // serviceaccount is json object
            initializeApp({
                credential: cert(firebase_key)
            });
        }
        this.db = getFirestore();
    }

    public static getInstance(): FirestoreDatabase {
        if (!FirestoreDatabase.instance) {
            FirestoreDatabase.instance = new FirestoreDatabase();
        }
        return FirestoreDatabase.instance;
    }

    private getCollection(collection: string): FirebaseFirestore.CollectionReference {
        return this.db.collection(collection);
    }

    private getDocument(collection: FirebaseFirestore.CollectionReference, document: string): FirebaseFirestore.DocumentReference {
        return collection.doc(document);
    }

    private listDocs(collection: FirebaseFirestore.CollectionReference): Promise<FirebaseFirestore.QuerySnapshot> {
        return collection.get();
    }

    /**
     * Returns the id and description of all documents in a collection
     * 
     * @param collection 
     * @returns 
     */
    public async listInfo(collection: string): Promise<SetInfo[]> {
        const collectionRef = this.getCollection(collection);
        const snapshot = await this.listDocs(collectionRef);
        const info: SetInfo[] = [];
        snapshot.forEach(doc => {
            const docData = doc.data();
            info.push({ description: docData.description || "No description", id: doc.id });
        });

        return info;
    }

    /**
     * Returns the contents of all documents in a collection along with the id
     * 
     * @param collection The collection
     * @returns 
     */
    public async list(collection: string): Promise<any[]> {
        const collectionRef = this.getCollection(collection);
        const snapshot = await this.listDocs(collectionRef);
        const documents: FirebaseFirestore.DocumentData[] = [];
        snapshot.forEach(doc => {
            documents.push({ ...doc.data(), id: doc.id });
        });

        return documents;
    }

    public async findOne(collection: string, query: any): Promise<FirebaseFirestore.DocumentData | undefined> {
        throw Error("Not implemented");
        const collectionRef = this.getCollection(collection);
        const snapshot = await collectionRef.where(query.field, query.op, query.value).get();
        if (snapshot.empty) {
            return undefined;
        }
        const doc = snapshot.docs[0];
        return doc.data();
    }

    public async get(collection: string, document: string): Promise<FirebaseFirestore.DocumentData | undefined> {
        try {
            const collectionRef = this.getCollection(collection);
            const documentRef = this.getDocument(collectionRef, document);
            const snapshot = await documentRef.get();
            if (snapshot.exists) {
                const data = snapshot.data();
                return data;
            } else {
                return undefined;
            }
        } catch (error) {
            console.error(`Error fetching document: ${error}`, error);
            return undefined;
        }
    }



    public async set(collection: string, document: string, data: FirebaseFirestore.DocumentData): Promise<FirebaseFirestore.DocumentData> {
        const collectionRef = this.getCollection(collection);
        const documentRef = this.getDocument(collectionRef, document);
        await documentRef.set(data);
        return data;
    }

    public async update(collection: string, document: string, data: any): Promise<void> {
        const collectionRef = this.getCollection(collection);
        const documentRef = this.getDocument(collectionRef, document);
        await documentRef.update(data);
    }

    public async delete(collection: string, document: string): Promise<void> {
        const collectionRef = this.getCollection(collection);
        const documentRef = this.getDocument(collectionRef, document);
        await documentRef.delete();
    }
}

export const dbInstance = FirestoreDatabase.getInstance;