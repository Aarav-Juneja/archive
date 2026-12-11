# GradeCompass

An advanced grade calculator designed to interface with StudentVUE®.

<sub>StudentVUE is a registered trademark of Edupoint Educational Systems LLC. GradeCompass is not affiliated with or endorsed by Edupoint Educational Systems LLC.</sub>

## Developing

Make sure to have [Bun](https://bun.sh) installed, then run `bun install` to install dependencies.

### Mocking

StudentVUE API requests are mocked in development mode, returning a cached copy of your student portal data that can be easily inspected and modified. You will need to create this data by retrieving it from your student portal using the script or you will get import errors at runtime. You should re-run this command whenever you would like to update it to reflect StudentVUE's current data.

```bash
bun run generate-mocks
```

The script will prompt you for your login information. If you do not want to have to enter it every time, you can set the [environment variables used](./generate_mock_data.ts#L101) in a `.env` file.

You must also set the environment variable `PUBLIC_MOCK_STUDENTVUE_ORIGIN` to your StudentVUE domain origin (e.g. `https://[your-district]-psv.edupoint.com`) when mocking is enabled. This can be done in a `.env` file.

Alternatively, you can disable mocking by setting the environment variable `PUBLIC_DISABLE_MSW` to `true`, such as in a `.env` file or like so:

```bash
PUBLIC_DISABLE_MSW=true bun run dev
```

You may need to unregister the service worker.

To disable mocking in on a specific browser page, you can open the developer console and run `msw.stop()`, and all future requests on that page will go to the real API.

### Dev Server

```bash
bun run dev
```

### Building

```bash
bun run build
```

You can preview the production build with `bun run preview`.

## Privacy and credential handling

Student data requests run in the browser through `libcurl.js` over the configured WISP WebSocket. The WISP relay transports encrypted TLS bytes to the district portal; it does not terminate the district TLS connection, and the GradeCompass server does not receive the username, password, portal cookies, or student responses. The browser owns the libcurl cookie jar and parses the portal responses locally.

Set `PUBLIC_WISP_URL` to a WISP endpoint you control or trust when building the static site. For a static host that needs runtime configuration, set `PUBLIC_WISP_URL` in `build/config.js` instead. The browser client refuses to start without it. WISP is a transport relay, not an authentication service: use TLS (`wss://`) and apply destination allowlisting and connection limits on the WISP deployment. The server-side student API routes have been removed so a normal GradeCompass request cannot handle student data.

The credential export/import feature (`src/lib/credentialPackage.ts`) is unrelated and fully client-side: it encrypts a user's password in the browser with a passphrase they choose and never involves the server.

See the [Privacy page](src/routes/privacy/+page.svelte) for the user-facing explanation.

## Hosting

When hosting your own version of GradeCompass, please [change](src/lib/brand.ts) the name, contact email, and repository link to avoid confusion with our version.

The hosted GradeCompass site is available at <https://grades.aaravjuneja.com>.

The app is exported as static files by `adapter-static`. Serve `build/` with nginx, a CDN, or another static host. The WISP relay is a separate service and should not run inside the static host.

For self-hosting behind nginx, see [docs/systemd-nginx.md](docs/systemd-nginx.md).

## License

This repository contains code derived from GradeCompass, Copyright (c) 2026
The GradeCompass Authors, available under the [MIT License](./LICENSE.txt).
The MIT-covered portions retain that license and attribution requirement.

Original additions and modifications by the current project owner are
proprietary unless a file or directory states otherwise. See
[THIRD_PARTY_NOTICES.md](./THIRD_PARTY_NOTICES.md) for third-party attribution
and licensing information.

## Example .env file

`PUBLIC_WISP_URL` is required when live student data is enabled.

```dotenv
# dev server
PUBLIC_DISABLE_MSW=false
PUBLIC_MOCK_STUDENTVUE_ORIGIN=
PUBLIC_WISP_URL=wss://your-wisp-host.example/wisp/

# generating mocks
STUDENTVUE_DOMAIN=
STUDENTVUE_USERNAME=
STUDENTVUE_PASSWORD=
STUDENTVUE_MOCK_DOCUMENT_GU=
STUDENTVUE_MOCK_ATTACHMENT_GU=
```
