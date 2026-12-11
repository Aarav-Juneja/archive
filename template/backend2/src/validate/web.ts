import { Joi, celebrate } from "celebrate";

export const sayHi = celebrate({
    query: {
        uncertain: Joi.boolean().default(false),
    },
});
