Modules are small snippets of code designed to be seperatable or only depend on utils.

Each module should contain the following:

-   `index.ts` - Simple file where all external imports should be directed. This simplifies module imports
-   `index.routes.ts` - API Route declarations for your code
-   `controller.ts` - Logic for your db routes
-   `validate.ts` - Validation functions for your routes
-   `model.ts` - DB Model schemas
-   `dao.ts` - Database Access Object(technically an ORM(Object Relational Mapper)) which allows you to execute commands on the database

Module resolution is dynamic and all of the modules will automatically be added.

The `index.ts` file should have a default export with the API routes and an exported member `model.ts` which can be used for db configurations.
