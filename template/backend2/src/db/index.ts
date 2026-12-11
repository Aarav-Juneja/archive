import SampleDatabase from "./sample";

export default SampleDatabase;

// TODO: Add your own Database System;
export const dbInstance = () => SampleDatabase.getInstance();
