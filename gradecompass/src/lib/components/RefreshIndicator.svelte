<script lang="ts">
	import { getRelativeTime } from '$lib';
	import ClockIcon from '@lucide/svelte/icons/clock';
	import { Badge } from '$lib/components/ui/badge';
	import { onMount } from 'svelte';

	interface Props {
		lastRefresh: number;
		canRefresh: boolean;
		refresh: () => unknown;
		error?: unknown;
		refreshing?: boolean;
	}
	let { lastRefresh, canRefresh, refresh, error, refreshing = false }: Props = $props();
	let now = $state(Date.now());

	onMount(() => {
		const interval = window.setInterval(() => {
			now = Date.now();
		}, 120_000);

		const refreshWhenVisible = () => {
			if (document.visibilityState === 'visible' && canRefresh && !refreshing) void refresh();
		};
		document.addEventListener('visibilitychange', refreshWhenVisible);

		return () => {
			window.clearInterval(interval);
			document.removeEventListener('visibilitychange', refreshWhenVisible);
		};
	});

	const lastRefreshDate = $derived(new Date(lastRefresh));
	const absoluteTimestamp = $derived(
		lastRefreshDate.toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })
	);
	const relativeTimestamp = $derived.by(() => {
		void now;
		return getRelativeTime(lastRefreshDate);
	});
</script>

<Badge
	variant="secondary"
	class="text-tertiary-foreground mx-auto my-2 p-1 px-3 text-sm"
	title={`Fetched ${absoluteTimestamp}`}
>
	<ClockIcon class="h-4 w-4" />
	{#if refreshing}
		Refreshing…
	{:else}
		Fetched {relativeTimestamp}
	{/if}
	<button
		class={canRefresh && !refreshing ? 'cursor-pointer underline' : 'cursor-not-allowed'}
		onclick={refresh}
		disabled={!canRefresh || refreshing}
	>
		Refresh
	</button>
</Badge>
{#if error}
	<p class="text-destructive mx-auto mb-2 w-fit text-xs" role="status">
		Refresh failed; showing data from {relativeTimestamp}.
	</p>
{/if}
