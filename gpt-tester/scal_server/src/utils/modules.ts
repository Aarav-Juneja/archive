import { readdir } from "node:fs/promises";

export const moduleList = (await readdir("src/modules", { withFileTypes: true }))
    .filter((file) => file.isDirectory())
    .map((file) => file.name);
