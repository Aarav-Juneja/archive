import { celebrate, Joi } from "celebrate";

export const get = celebrate({
    query: {
        id: Joi.number().required(),
    },
});

export const create = celebrate({
    body: {
        setData: Joi.array()
            .items(
                Joi.object().keys({
                    question: Joi.string().required(),
                    options: Joi.array().items(Joi.string()).required(),
                    correct: Joi.number().required(),
                })
            )
            .required(),
        setName: Joi.string().required(),
    },
});
