# Project archive

A collection of applications, experiments, and learning projects. Some were copied from the local Desktop; others were recovered from an older WSL disk image. Each directory is a snapshot, so completeness and age vary. Start with the links below for the purpose and main files of each project.

Dependencies, virtual environments, compiled builds, development databases, response logs, and local environment files have been removed. Some credentials were redacted. Reinstall dependencies and supply your own configuration to run a project.

## Applications and tools

### [GradeCompass](gradecompass/)

A grade calculator designed to work with StudentVUE. This copy includes minor revisions to use my own infrastructure after the original was disabled, as well as a new experimental teacher portal integration, with expanded GPA and attendance support.

- [Project README](gradecompass/README.md) — development, configuration, privacy, and licensing.
- [Routes](gradecompass/src/routes/) — application pages and UI.
- [Grade logic](gradecompass/src/lib/grades/) and [portal client](gradecompass/src/lib/clientPortal.ts) — calculations and portal access.
- [Documentation](gradecompass/docs/) and [mock-data generator](gradecompass/generate_mock_data.ts) — integration notes and development data.

### [GPT Tester](gpt-tester/)

An experiment for running and comparing language-model responses to question sets. The current folder contains a newer CLI alongside older server and frontend versions. Bun, Prisma, and Redis are used, with work queues under RabbitMQ.

- [CLI README](gpt-tester/cli/README.md) and [CLI entry point](gpt-tester/cli/index.ts) — setup and commands.
- [Model integrations](gpt-tester/cli/src/ai_handler/) and [run logic](gpt-tester/cli/src/run/) — providers and job execution.
- [Questions](gpt-tester/questions/) — input sets.
- [scal_server](gpt-tester/scal_server/), [server](gpt-tester/server/), and [frontend2](gpt-tester/frontend2/) — additional server and frontend implementations.

### [jail](jail/)

A Python experiment using an LLM agent and SSH. This is running on my server and was used to test out model containment.

### [Template](template/)

A recovered application template with two backend variants, a frontend, and a generator. The two backends share an Express, Socket.IO, and MongoDB-oriented foundation but have different features.

- [backend/src](template/backend/src/) — sets and admin/client sockets, Vite middleware, and AI, audio, PDF, and Google Cloud integrations.
- [backend2/src](template/backend2/src/) — a leaner modular backend with dynamic module discovery, a sample module, and a TypeScript check; see its [module guide](template/backend2/src/modules/README.md).

Both use Express, Socket.IO, sessions, and MongoDB-related components.

- [frontend/src](template/frontend/src/) — Vite frontend.
- [generator](template/generator/) — a separate Bun-based generator.

## Algorithms, languages, and systems

### [Chopsticks](Chopsticks/)

A school project that models the hand game Chopsticks as a graph. [x.py](Chopsticks/x.py) enumerates reachable states and moves, classifies positions as wins, losses, or draws, and exports Graphviz graphs. The DOT, SVG, and PNG files show the resulting graphs, including pruned and optimal variants.

### [bench](bench/)

A collection of small implementations for comparing basic script execution across languages, originally motivated by optimizing CyberPatriot code. See [main.py](bench/main.py), [main.sh](bench/main.sh), and the `analyze_passwd.*` files for the benchmark and language-specific implementations. The original short note is in [bench/README.md](bench/README.md).

### [OSDev](OSDev/)

Experiments in building a small operating system and kernel. [OSDev/README.md](OSDev/README.md) contains build and QEMU notes; [kernel](OSDev/kernel/) and [kernel.c](OSDev/kernel.c) contain kernel code. [meaty-skeleton](OSDev/meaty-skeleton/) contains another kernel/libc layout and its build scripts.

### [first_lang](first_lang/)

A collection of programming-language experiments: C and C++ source in the root, a grammar in [ebnf.ebnf](first_lang/ebnf.ebnf), and another language experiment in [self_lang](first_lang/self_lang/). Examples and test files sit alongside the implementations.

[bfcc](first_lang/bfcc/) is a separately authored Brainfuck compiler by Steve Kemp, included here as a reference. Its own [README](first_lang/bfcc/README.md) and [license](first_lang/bfcc/LICENSE) describe its C, assembly, and interpreter backends; its example `.out` files are expected text output, not compiled executables.

## Contracts and miscellaneous experiments

### [NFTs](nfts/)

Solidity NFT and token experiments using Hardhat, with [contracts](nfts/contracts/), [interfaces](nfts/interfaces/), [deployment and minting scripts](nfts/scripts/), and a [server](nfts/server/).

### [misc](misc/)

- [security](misc/security/) — AES implementations and experiments, plus RSA, Diffie–Hellman, and helper code. These are exploratory implementations, not verified cryptographic libraries.
- [other/kuwahara.c](misc/other/kuwahara.c) — an image-filter experiment, with a sample BMP and Makefile nearby.
- [other/filter-less](misc/other/filter-less/) — a C BMP-filter scaffold and four sample images. Its grayscale, sepia, reflection, and blur functions are stubs.
- [other/test_aes.py](misc/other/test_aes.py) and nearby AES and Argon2 files — additional cryptography experiments.

This archive retains third-party and project-specific license files where present; consult them before reuse or distribution.
