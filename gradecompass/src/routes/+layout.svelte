<script lang="ts">
	import { Toaster } from '$lib/components/ui/sonner';
	import OfflineBanner from '$lib/components/OfflineBanner.svelte';
	import { ModeWatcher } from 'mode-watcher';
	import '../app.css';

	let { children } = $props();
</script>

<ModeWatcher />

<Toaster />

<OfflineBanner />

{@render children()}
