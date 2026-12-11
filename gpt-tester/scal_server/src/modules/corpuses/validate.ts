import { celebrate, Joi } from "celebrate";

export const create = celebrate({
    body: {
        name: Joi.string().required(),
        description: Joi.string(),
    },
});

export const addTest = celebrate({
    body: {
        corpusId: Joi.number().required(),
        testId: Joi.number().required(),
    },
});

export const view = celebrate({
    query: {
        id: Joi.number().required(),
    },
});
