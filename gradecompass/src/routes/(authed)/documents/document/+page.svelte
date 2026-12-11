<script lang="ts">
	import { page } from '$app/state';
	import { brand } from '$lib/brand';
	import { acc } from '$lib/account.svelte';
	import LoadingBanner from '$lib/components/LoadingBanner.svelte';
	import { Alert } from '$lib/components/ui/alert';
	import { Button } from '$lib/components/ui/button';
	import { onMount } from 'svelte';

	let documentURLPromise: Promise<string> | undefined = $state();

	const getDocumentURL = async (token: string | null) => {
		if (token === null) throw new Error('Document token not provided');
		if (!acc.studentAccount) throw new Error('Student session is not available.');
		const document = await acc.studentAccount.document(token);
		return URL.createObjectURL(new Blob([document.bytes], { type: document.contentType }));
	};

	onMount(async () => {
		documentURLPromise = getDocumentURL(page.url.searchParams.get('documentGU'));

		location.assign(await documentURLPromise);
	});
</script>

<svelte:head>
	<title>Document - {brand}</title>
</svelte:head>

{#if documentURLPromise}
	{#await documentURLPromise}
		<LoadingBanner>Loading document...</LoadingBanner>
	{:then}
		<LoadingBanner>Redirecting...</LoadingBanner>
	{:catch error}
		<div class="flex min-h-screen items-center justify-center">
			<Alert class="block w-fit space-y-2">
				<h1 class="text-lg">{error}</h1>
				<Button href="/documents" variant="outline">Return to Documents</Button>
			</Alert>
		</div>
	{/await}
{/if}
