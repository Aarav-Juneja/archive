const CACHE_NAME = 'gradecompass-shell-v2';
const APP_SHELL = ['/'];

self.addEventListener('install', (event) => {
	self.skipWaiting();
	event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL)));
});

self.addEventListener('activate', (event) => {
	event.waitUntil(
		caches
			.keys()
			.then((keys) =>
				Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key)))
			)
			.then(() => self.clients.claim())
	);
});

self.addEventListener('fetch', (event) => {
	const request = event.request;
	const url = new URL(request.url);

	if (request.method !== 'GET' || url.origin !== self.location.origin) return;

	// SvelteKit's immutable assets are already content-hashed and managed by
	// the runtime. In particular, pdf.worker.*.mjs is loaded as a module worker;
	// intercepting it here can turn a normal network failure/cache failure into
	// an unhandled ServiceWorker response error.
	if (url.pathname.startsWith('/_app/immutable/')) return;

	if (request.mode === 'navigate') {
		event.respondWith(
			fetch(request)
				.then((response) => {
					const copy = response.clone();
					void caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
					return response;
				})
				.catch(() => caches.match(request).then((cached) => cached ?? caches.match('/')))
		);
		return;
	}

	if (
		request.destination === 'script' ||
		request.destination === 'style' ||
		request.destination === 'font'
	) {
		event.respondWith(
			caches.match(request).then((cached) => {
				const network = fetch(request).then((response) => {
					const copy = response.clone();
					void caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
					return response;
				});
				return cached ?? network;
			})
		);
	}
});
