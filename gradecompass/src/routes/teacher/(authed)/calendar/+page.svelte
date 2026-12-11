<script lang="ts">
	import { brand } from '$lib/brand';
	import { Alert } from '$lib/components/ui/alert';
	import LoadingBanner from '$lib/components/LoadingBanner.svelte';
	import RefreshIndicator from '$lib/components/RefreshIndicator.svelte';
	import type { PortalCalendarEvent } from '$lib/types/PortalCalendar';
	import { loadTeacherCalendar, teacherCalendarState } from './calendar.svelte';

	loadTeacherCalendar();

	let events = $derived(
		[...(teacherCalendarState.data?.events ?? [])].sort(
			(a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
		)
	);

	function formatDate(date: string) {
		const parsed = new Date(date);
		return Number.isNaN(parsed.getTime()) ? date : parsed.toLocaleDateString();
	}

	function eventKey(event: PortalCalendarEvent, index: number) {
		return `${event.id}-${index}`;
	}
</script>

<svelte:head>
	<title>Calendar - {brand} for Teachers</title>
</svelte:head>

{#if !teacherCalendarState.loaded}
	<LoadingBanner>Loading calendar...</LoadingBanner>
{/if}

{#if teacherCalendarState.lastRefresh !== undefined}
	<RefreshIndicator
		canRefresh={teacherCalendarState.loaded}
		lastRefresh={teacherCalendarState.lastRefresh}
		error={teacherCalendarState.error}
		refreshing={teacherCalendarState.loading}
		refresh={() => loadTeacherCalendar(true)}
	/>
{/if}

{#if teacherCalendarState.data}
	{#if events.length > 0}
		<ol class="mx-auto flex max-w-3xl flex-col gap-3 p-4">
			{#each events as event, index (eventKey(event, index))}
				<li class="border-border bg-card rounded-lg border p-4">
					<div class="flex flex-wrap items-baseline justify-between gap-2">
						<h2 class="font-semibold">{event.title}</h2>
						<time class="text-muted-foreground text-sm"
							>{formatDate(event.date)}{event.time ? ` · ${event.time}` : ''}</time
						>
					</div>
					{#if event.description}<p class="text-muted-foreground mt-2">{event.description}</p>{/if}
					{#if event.details}<p class="text-muted-foreground mt-2">{event.details}</p>{/if}
				</li>
			{/each}
		</ol>
	{:else}
		<Alert class="mx-auto mt-8 w-fit">No calendar events found.</Alert>
	{/if}
{:else if teacherCalendarState.loaded}
	<Alert class="mx-auto mt-8 w-fit"
		>Calendar is not available through the current portal connection.</Alert
	>
{/if}
