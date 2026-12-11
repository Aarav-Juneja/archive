import { prisma } from "./prisma";
import SampleDatabase from "./sample";

export default SampleDatabase;

// TODO: Add your own Database System;
// export const dbInstance = () => SampleDatabase.getInstance();

export const dbInstance = () => prisma;
export { prisma };
