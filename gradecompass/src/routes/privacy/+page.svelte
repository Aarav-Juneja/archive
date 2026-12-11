<script lang="ts">
	import { browser } from '$app/environment';
	import { brand, contactEmail } from '$lib/brand';
	import Disclaimer from '$lib/components/Disclaimer.svelte';
	import * as Card from '$lib/components/ui/card';

	let email = $state('[email protected]');
	if (browser) email = contactEmail;
</script>

<svelte:head>
	<title>Privacy - {brand}</title>
</svelte:head>

<div class="flex min-h-screen flex-col items-center">
	<main class="flex grow items-center">
		<Card.Root class="m-4 max-w-xl">
			<Card.Header>
				<Card.Title>About the privacy of {brand}</Card.Title>
			</Card.Header>

			<Card.Content class="text-tertiary-foreground space-y-4">
				<p>
					{brand} is designed to keep students' information as private as possible.
				</p>

				<p>
					{brand} does not send your username, password, or portal data to its own server. When you log
					in, your browser talks to StudentVUE itself, and {brand}'s server is never in that
					conversation.
				</p>

				<p>
					<strong class="text-foreground"
						>What is CORS, and why does {brand} need a workaround at all?</strong
					>
					Web browsers enforce a security rule called CORS (Cross-Origin Resource Sharing). It stops a
					page loaded from one website - like {brand} - from directly requesting data from a different
					website - like StudentVUE - unless that second website explicitly allows it. This rule exists
					to protect you: without it, any website you visited could quietly use your browser to make requests
					to other sites you're logged into, like your school portal or your bank. StudentVUE's servers
					were never built to allow other websites to talk to them this way, so they don't allow it -
					which means a browser blocks {brand} from simply asking StudentVUE for your grades directly.
					This isn't a flaw in {brand}, and it isn't really a flaw in StudentVUE either - StudentVUE
					just never opted in to being used this way, so the browser's default protection kicks in.
				</p>

				<p>
					<strong class="text-foreground">What is a WISP server, and what can it see?</strong> To
					get around that browser restriction, {brand} connects through a WISP server, which acts as a
					simple tunnel. Your browser opens a connection to the WISP server, and the WISP server's only
					job is to forward the raw, still-encrypted data back and forth between your browser and StudentVUE
					- it doesn't open or read it. Your login and grades stay protected by StudentVUE's own encryption
					(the same
					<code>https://</code> encryption your bank uses) for the entire trip, and the WISP relay never
					unlocks that encrypted traffic - it just passes the locked box along. That means a WISP server
					can see that a connection happened, roughly when, and how much data went through - similar to
					how your home internet provider can tell you visited a website without being able to read what's
					on the page - but it cannot see your password, your grades, or anything else inside the encrypted
					connection.
				</p>

				<p>
					The optional device-remember feature keeps your password encrypted with a non-extractable
					Web Crypto key stored in your browser's IndexedDB storage - even {brand} can't extract that
					key to read your password back out.
				</p>

				<p>
					The credential export/import feature on the login page is separate and stays entirely on
					your device: your password is encrypted in your browser with a passphrase you choose, and
					the resulting file never touches {brand}'s server unless you send it somewhere yourself.
				</p>

				<p>
					If you have questions or concerns about {brand}, you can contact us at
					<a href="mailto:{email}" class="underline">{email}</a>.
				</p>
			</Card.Content>
		</Card.Root>
	</main>

	<Disclaimer trademark={false} />
</div>
