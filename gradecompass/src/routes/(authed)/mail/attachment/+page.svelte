<script lang="ts">
	import { page } from '$app/state';
	import { brand } from '$lib/brand';
	import LoadingBanner from '$lib/components/LoadingBanner.svelte';
	import { Alert } from '$lib/components/ui/alert';
	import { Button } from '$lib/components/ui/button';
	import { onMount } from 'svelte';

	let attachmentURLPromise: Promise<string> | undefined = $state();

	const getAttachmentURL = async (attachmentGU: string | null) => {
		if (attachmentGU === null) throw new Error('AttachmentGU not provided');

		void attachmentGU;
		throw new Error('Mail attachments are not available through the current web portal adapter.');
	};

	onMount(async () => {
		attachmentURLPromise = getAttachmentURL(page.url.searchParams.get('attachmentGU'));

		location.assign(await attachmentURLPromise);
	});
</script>

<svelte:head>
	<title>Attachment - {brand}</title>
</svelte:head>

{#if attachmentURLPromise}
	{#await attachmentURLPromise}
		<LoadingBanner>Loading attachment...</LoadingBanner>
	{:then}
		<LoadingBanner>Redirecting...</LoadingBanner>
	{:catch error}
		<div class="flex min-h-screen items-center justify-center">
			<Alert class="block w-fit space-y-2">
				<h1 class="text-lg">{error}</h1>
				<Button href="/mail" variant="outline">Return to Mail</Button>
			</Alert>
		</div>
	{/await}
{/if}
