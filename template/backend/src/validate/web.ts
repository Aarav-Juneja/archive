import { Joi, celebrate } from "celebrate";

export const joinGame = celebrate({
    body: {
        room: Joi.number().required(),
        name: Joi.string().required(),
    },
});

export const createGame = celebrate({
    body: {
        title: Joi.string(),
        setName: Joi.string().required(),
        settings: Joi.object({
            singleBuzz: Joi.boolean().truthy("on").falsy("off").sensitive(),
            overreadTime: Joi.number(),
            talkTime: Joi.number(),
        }).default(),
    },
});

export const uploadFile = celebrate({
    body: {
        name: Joi.string().required(),
        description: Joi.string().default("None"),
    },
});

export const endGame = celebrate({
    params: {
        code: Joi.number().required(),
    },
});
