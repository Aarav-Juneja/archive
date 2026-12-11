<script lang="ts">
	import { brand } from '$lib/brand';
	import { Alert } from '$lib/components/ui/alert';
	import { Badge } from '$lib/components/ui/badge';
	import { Button } from '$lib/components/ui/button';
	import LoadingBanner from '$lib/components/LoadingBanner.svelte';
	import RefreshIndicator from '$lib/components/RefreshIndicator.svelte';
	import { toArray } from '$lib/teacher/synergy';
	import MapPinHouseIcon from '@lucide/svelte/icons/map-pin-house';
	import BellElectricIcon from '@lucide/svelte/icons/bell-electric';
	import { loadTeacherGradebook, teacherGradebookState } from './gradebook.svelte';

	loadTeacherGradebook();

	const classes = $derived(
		toArray(teacherGradebookState.data?.GradeBookInitialData?.ClassLists?.ClassList)
	);
</script>

<svelte:head>
	<title>Gradebook - {brand} for Teachers</title>
</svelte:head>

{#if !teacherGradebookState.loaded}
	<LoadingBanner>Loading your classes...</LoadingBanner>
{/if}

{#if teacherGradebookState.lastRefresh !== undefined}
	<RefreshIndicator
		canRefresh={teacherGradebookState.loaded}
		lastRefresh={teacherGradebookState.lastRefresh}
		error={teacherGradebookState.error}
		refreshing={teacherGradebookState.loading}
		refresh={() => loadTeacherGradebook(true)}
	/>
{/if}

{#if teacherGradebookState.loaded}
	{#if classes.length > 0}
		<ol class="mx-auto flex max-w-5xl flex-col items-stretch gap-4 p-4">
			{#each classes as cls, index (cls._SectionGU ?? index)}
				<li>
					<Button
						href="/teacher/gradebook/{encodeURIComponent(cls._SectionGU ?? String(index))}"
						variant="card"
						size="lg"
						class="flex h-auto w-full flex-col items-start gap-2 rounded-xl p-4 text-xl whitespace-normal"
					>
						<span class="line-clamp-1">{cls._CourseTitle ?? 'Untitled class'}</span>
						<div class="flex flex-wrap gap-1">
							{#if cls._Period}
								<Badge variant="secondary"><BellElectricIcon />Period {cls._Period}</Badge>
							{/if}
							{#if cls._Room}
								<Badge variant="secondary" title="Room"><MapPinHouseIcon />{cls._Room}</Badge>
							{/if}
						</div>
					</Button>
				</li>
			{/each}
		</ol>
	{:else}
		<Alert class="mx-auto mt-8 w-full max-w-5xl">
			No classes were returned by the teacher portal connection. This integration is new and
			unverified against a live district — if you have classes and none show up here, please
			<a href="/feedback" class="underline">report it</a> so the gradebook response shape can be corrected.
		</Alert>
	{/if}
{/if}
