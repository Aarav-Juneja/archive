import MongoDBDatabase from './mongodb';
import FirestoreDatabase from './firestore';

export default MongoDBDatabase;

// export const dbInstance = FirestoreDatabase.getInstance;
export const dbInstance = () => MongoDBDatabase.getInstance();