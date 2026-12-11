

## Logging
All logs should be using the debug library and be prefixed with app:
Different functionalities, may use they're folder name or component

Server file: app:server
Morgan: app:morgan
AIs: app:ai:*
All errors should follow: app:error:*
Socket.io: app:sockets:*
Modules: app:MODULE:*
* (controller|routes|dao|...)
Split out files-web and api, are located in various places, but should follow the modules naming
