import { Joi, celebrate } from "celebrate";

export const getSets = celebrate({
    query: {
    }
})

export const getSet = celebrate({
    params: {
        set: Joi.string().required()
    }
})

export const createSet = celebrate({
    body: {
        title: Joi.string().required(),
        description: Joi.string().required(),
        questions: Joi.array().items({
            question: Joi.string().required(),
            answer: Joi.string().required(),
            description: Joi.string().required()
        }).required()
    },
    params: {
        set: Joi.string().required()
    }
})

export const deleteSet = getSet;