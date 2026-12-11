import { Joi, celebrate } from "celebrate";

export const sayHi = celebrate({
    query: {
        uncertain: Joi.boolean().default(false),
    },
});

export const login = celebrate({
    body: {
        email: Joi.string().email().required(),
        password: Joi.string().min(6).required(),
    },
});

export const register = celebrate({
    body: {
        email: Joi.string().email().required(),
        password: Joi.string().min(6).required(),
        name: Joi.string().required(),
        password2: Joi.string().valid(Joi.ref("password")),
    },
});
