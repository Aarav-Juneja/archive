# ai-benchmark

Requirements

-   Save files to db
-   Run files and store output
-   Save&Run

Currently most relevant files are in `run`.

### Potential Architectures

1. Class based
    - Each useful program will be in a class with defined methods(init, run, save)
    - On init, each `module` will initialize the environment
    - The main file may or may not be a module
2. Functional
    - Each file has a group of functions to support a purpose

Currently, we have a hybrid leaning towards functional. AI handler is class based by design to support any AI. The rest of the files follow the same patterns like a class, but are implemented as functions.
Really, I use functions where it's simple, and classes where I want to scale. Notice `worker.ts` vs. `indivWorker.ts`

## Setup

### Setting up github

Some options:

-   Download gh: https://cli.github.com - `brew install gh` and run `gh auth login`
-   Download github desktop: `https://desktop.github.com/download/` and log in. You can use this to clone your repository instead of using CLI.

Clone this repository using `git clone https://github.com/Aarav-Juneja/GPT-Tester` and `cd GPT-Tester/cli`

Firstly, get bun if you haven't already by running `curl -fsSL https://bun.sh/install | bash` or going to https://bun.sh/

### Install

Install packages by using `bun install`.

Setup your database:

`bunx prisma generate` - creates the client side library with typing

`bunx prisma db push` - updates db schema; will also create the db if it doesn't exist

Run `bun index.ts` to execute the CLI tool. `bun run build` will return an at `aiBenchmark`

IMPORTANT: Setup a redis server. The work queue relies on this manage jobs. This depends on the computer. https://redis.io/docs/latest/operate/oss_and_stack/install/archive/install-redis/

For Mac: `brew install redis`. Then do `redis-server` to start the server. You can test it with `redis-cli ping`

The CLI tool should be self-documenting for usage and the code shouldn't be too complex.

Commands to test your environment `bun index.ts save ../questions/database_1.json` and `bun index.ts run 1`

## Adding your own job system

Open `src/runTypes/base.ts`. Here I defined the base specifications.

Using `question.ts` as an example, you can create a class and object to fit your use cases. Some functions are optional, use `base.ts` as a guide.

Additionaly, you should go to `src/types` to create some type definitions. In terms of updating the code to use your system, update jobType in `src/run/run.ts` and `src/run/worker.ts`.

This code is confusing, but it's constantly being to create a simple experience.

You have a lot of freedom over what you do, but I'm working on simplifying the process.

Look through these files for any mention of question queue and **add** your job as another job type:

-   `indivWorker.ts` - has seperate queue implementation
-   `worker.ts` - has unified queue implementation
-   `run.ts` - uses your Static function
-   `base.ts` - in `RunTypes` there are plans for a future unified system; currently under dev
