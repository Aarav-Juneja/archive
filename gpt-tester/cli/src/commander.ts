import { Command } from "commander";
import { command as run } from "./run/run";
import { command as save } from "./save";

const program = new Command();

program.name("aiBench");

program.addCommand(run);
program.addCommand(save);

export default program;
