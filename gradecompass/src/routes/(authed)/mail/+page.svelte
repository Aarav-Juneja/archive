<script lang="ts">
	import { browser } from '$app/environment';
	import { brand } from '$lib/brand';
	import LoadingBanner from '$lib/components/LoadingBanner.svelte';
	import RefreshIndicator from '$lib/components/RefreshIndicator.svelte';
	import { Alert } from '$lib/components/ui/alert';
	import { acc } from '$lib/account.svelte';
	import MessageButton from '$lib/components/mail/MessageButton.svelte';
	import MessageDialog from '$lib/components/mail/MessageDialog.svelte';
	import type { PortalMessage } from '$lib/types/PortalMail';
	import { SvelteSet } from 'svelte/reactivity';
	import { loadMailData, mailDataState } from './mailData.svelte';

	loadMailData();

	let domParser: DOMParser;
	if (browser) domParser = new DOMParser();

	let messageOpen = $state(false);
	let openedMessage: PortalMessage | undefined = $state(undefined);
	let openedMessageContent = $state('');
	let messageError = $state('');
	const openedMessageLinks: SvelteSet<string> = new SvelteSet();

	let touchscreen = $state(false);

	async function openMessage(message: PortalMessage) {
		openedMessage = message;
		messageError = '';
		messageOpen = true;
		try {
			const detail = await acc.studentAccount?.mailMessage(message.id);
			const body = typeof detail?.body === 'string' ? detail.body : '';
			const doc = domParser.parseFromString(body, 'text/html');

			const links = doc.querySelectorAll('a');

			openedMessageLinks.clear();

			links.forEach((link) => {
				link.setAttribute('target', '_blank');

				try {
					if (new URL(link.href).hostname) openedMessageLinks.add(link.href);
				} catch {
					// Ignore malformed links in message content.
				}
			});

			openedMessageContent = doc.body.innerHTML;
		} catch (error) {
			messageError = error instanceof Error ? error.message : 'Unable to load this message.';
		}
	}
</script>

<svelte:head>
	<title>Mail - {brand}</title>
</svelte:head>

{#if !mailDataState.loaded}
	<LoadingBanner>Loading mail...</LoadingBanner>
{/if}

{#if mailDataState.lastRefresh !== undefined}
	<RefreshIndicator
		canRefresh={mailDataState.loaded}
		lastRefresh={mailDataState.lastRefresh}
		error={mailDataState.error}
		refreshing={mailDataState.loading}
		refresh={() => loadMailData(true)}
	/>
{/if}

{#if mailDataState.data}
	<ol class="m-4 flex flex-col items-center gap-4">
		{#each mailDataState.data.messages as message (message.id)}
			<li
				class="w-full max-w-3xl"
				ontouchend={() => {
					touchscreen = true;
				}}
			>
				<MessageButton {message} onclick={() => openMessage(message)} />
			</li>
		{/each}
	</ol>
	{#if messageError}
		<Alert class="mx-auto mt-4 w-fit">{messageError}</Alert>
	{/if}

	{#if openedMessage}
		<MessageDialog
			bind:open={messageOpen}
			message={openedMessage}
			content={openedMessageContent}
			links={openedMessageLinks}
			{touchscreen}
		/>
	{/if}
{:else if mailDataState.loaded}
	<Alert class="mx-auto mt-8 w-fit"
		>Mail is not available through the current read-only portal connection yet.</Alert
	>
{/if}
