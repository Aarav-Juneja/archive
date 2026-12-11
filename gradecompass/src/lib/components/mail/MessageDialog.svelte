<script lang="ts">
	import { Button } from '$lib/components/ui/button';
	import * as Dialog from '$lib/components/ui/dialog';
	import type { PortalMessage } from '$lib/types/PortalMail';
	import LinkIcon from '@lucide/svelte/icons/link';
	import { srcdoc } from './message';

	interface Props {
		open: boolean;
		touchscreen?: boolean;
		message: PortalMessage;
		content?: string;
		links?: Set<string>;
	}

	let {
		open = $bindable(),
		touchscreen = false,
		message,
		content = '',
		links = new Set()
	}: Props = $props();

	const openNewTabInstruction = $derived(
		touchscreen
			? 'Tap and hold the link to open it in a new tab'
			: 'Ctrl+click or right-click the link to open it in a new tab'
	);
</script>

<Dialog.Root bind:open>
	<Dialog.Content class="flex h-[calc(100%-2rem)] w-[calc(100%-2rem)] flex-col sm:max-w-3xl">
		<Dialog.Header class="text-start">
			<Dialog.Title>{message.subject}</Dialog.Title>

			<Dialog.Description>
				<p>{message.sentAtLong}</p>

				<p>From: {message.from.name} ({message.from.type})</p>

				{#if message.to.length > 0}
					{#if message.to.length > 1}
						<p>To:</p>

						<ul class="list-inside list-disc">
							{#each message.to as recipient (recipient.name)}
								<li>{recipient.name} ({recipient.type})</li>
							{/each}
						</ul>
					{:else if message.to[0]}
						<p>To: {message.to[0].name} ({message.to[0].type})</p>
					{/if}
				{/if}
			</Dialog.Description>
		</Dialog.Header>

		<iframe
			srcdoc={srcdoc(content, openNewTabInstruction)}
			sandbox=""
			class="h-full rounded-md border-0 bg-white shadow-inner"
			title="Message Content"
		></iframe>

		{#if links.size > 0}
			<Dialog.Footer class="flex-wrap sm:justify-start">
				{#each links as link (link)}
					<Button href={link} target="_blank" variant="outline" title="Link">
						<LinkIcon class="h-5 w-5 shrink-0" />
						<span class="truncate">{new URL(link).hostname}</span>
					</Button>
				{/each}
			</Dialog.Footer>
		{/if}
	</Dialog.Content>
</Dialog.Root>
