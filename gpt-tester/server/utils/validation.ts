import { Joi } from "celebrate";

export const aiArr = Joi.array()
    .items(Joi.string().valid("ChatGPT", "Claude", "Gemini"))
    .single()
    .required();
