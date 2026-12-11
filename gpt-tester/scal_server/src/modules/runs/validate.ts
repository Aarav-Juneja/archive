import { celebrate, Joi } from "celebrate";

export const create = celebrate({
    body: {
        id: Joi.number().min(1).required(),
        gpts: Joi.array().items(Joi.number().min(1)).required(),
    },
});

export const view = celebrate({
    query: {
        id: Joi.number().min(1).required(),
    },
});