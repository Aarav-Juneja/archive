import express, { type Application } from 'express';

export default class BodyParsing {
    init(app: Application) {
        app.use(express.json());
        app.use(express.urlencoded({ extended: true }));
    }
}