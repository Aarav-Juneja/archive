<script lang="ts">
	import * as Combobox from '$lib/components/ui/combobox';
	import { cn } from '$lib/utils.js';
	import type { TeacherStudent } from '$lib/types/TeacherGradebook';

	let {
		roster,
		value = $bindable(),
		studentName,
		duplicate = false
	}: {
		roster: TeacherStudent[];
		value: string | undefined;
		studentName: (student: TeacherStudent) => string;
		duplicate?: boolean;
	} = $props();

	let open = $state(false);
	let search = $state('');

	$effect(() => {
		if (open) search = '';
	});

	const filteredRoster = $derived(
		roster.filter((student) =>
			studentName(student).toLowerCase().includes(search.trim().toLowerCase())
		)
	);
</script>

<Combobox.Root type="single" bind:open bind:value>
	<Combobox.Input
		placeholder="Empty seat"
		class={cn(
			'h-16 w-full text-left',
			duplicate && 'border-destructive text-destructive focus-visible:ring-destructive/50'
		)}
		title={duplicate ? 'This student is assigned to more than one seat.' : undefined}
		oninput={(event) => (search = event.currentTarget.value)}
	/>
	<Combobox.Content>
		<Combobox.Item value="" label="Empty seat">Empty seat</Combobox.Item>
		{#each filteredRoster as student (student._StudentGU)}
			<Combobox.Item value={student._StudentGU ?? ''} label={studentName(student)}
				>{studentName(student)}</Combobox.Item
			>
		{/each}
		{#if filteredRoster.length === 0}
			<div class="text-muted-foreground px-2 py-1.5 text-sm">No students match.</div>
		{/if}
	</Combobox.Content>
</Combobox.Root>
