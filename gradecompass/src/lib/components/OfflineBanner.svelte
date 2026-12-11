<script lang="ts">
	import { onMount } from 'svelte';

	let offline = $state(false);

	onMount(() => {
		const updateStatus = () => (offline = !navigator.onLine);
		updateStatus();
		window.addEventListener('online', updateStatus);
		window.addEventListener('offline', updateStatus);

		return () => {
			window.removeEventListener('online', updateStatus);
			window.removeEventListener('offline', updateStatus);
		};
	});
</script>

{#if offline}
	<div
		class="bg-muted text-muted-foreground border-border px-4 py-2 text-center text-sm"
		role="status"
	>
		You’re offline. Showing saved data; refreshes will resume when you reconnect.
	</div>
{/if}
