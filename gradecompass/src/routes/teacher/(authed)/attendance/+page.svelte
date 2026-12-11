<script lang="ts">
	import { onDestroy } from 'svelte';
	import { brand } from '$lib/brand';
	import { Alert } from '$lib/components/ui/alert';
	import { Input } from '$lib/components/ui/input';
	import { Label } from '$lib/components/ui/label';
	import * as Select from '$lib/components/ui/select';
	import LoadingBanner from '$lib/components/LoadingBanner.svelte';
	import { teacherAcc } from '$lib/teacherAccount.svelte';
	import { toArray } from '$lib/teacher/synergy';
	import { teacherSelectedClass } from '$lib/teacher/selectedClass.svelte';
	import type { TeacherAttendanceStudent } from '$lib/types/TeacherAttendance';
	import { toast } from 'svelte-sonner';
	import { loadTeacherGradebook, teacherGradebookState } from '../gradebook/gradebook.svelte';

	loadTeacherGradebook();

	const classes = $derived(
		toArray(teacherGradebookState.data?.GradeBookInitialData?.ClassLists?.ClassList)
	);

	let date = $state(new Date().toISOString().slice(0, 10));

	let loading = $state(false);
	let loadError = $state('');
	let saving = $state(false);

	let codes = $state<{ id: string; description: string }[]>([]);
	let entries = $state<Record<string, { name: string; code: string }>>({});

	function studentName(student: TeacherAttendanceStudent) {
		return [student._FirstName, student._LastName].filter(Boolean).join(' ') || 'Unnamed student';
	}

	async function load() {
		if (!teacherSelectedClass.sectionGU || !teacherAcc.teacherAccount) {
			entries = {};
			return;
		}
		loading = true;
		loadError = '';
		try {
			const result = await teacherAcc.teacherAccount.attendance(
				teacherSelectedClass.sectionGU,
				date
			);
			codes = toArray(result.AttendanceData?.AttendanceCodes?.AttendanceCode).map((code) => ({
				id: code._AttendanceCodeID ?? '',
				description: code._Description ?? code._AttendanceCodeID ?? 'Code'
			}));
			const nextEntries: typeof entries = {};
			for (const student of toArray(result.AttendanceData?.Students?.Student)) {
				if (!student._StudentGU) continue;
				nextEntries[student._StudentGU] = {
					name: studentName(student),
					code: student._AttendanceCodeID ?? ''
				};
			}
			entries = nextEntries;
		} catch (error) {
			loadError = error instanceof Error ? error.message : 'Unable to load attendance.';
			entries = {};
		} finally {
			loading = false;
		}
	}

	$effect(() => {
		teacherSelectedClass.sectionGU;
		date;
		load();
	});

	async function save() {
		if (!teacherSelectedClass.sectionGU || !teacherAcc.teacherAccount) return;
		saving = true;
		try {
			await teacherAcc.teacherAccount.submitAttendance(
				teacherSelectedClass.sectionGU,
				date,
				Object.entries(entries).map(([studentGU, entry]) => ({ studentGU, code: entry.code }))
			);
			toast.success('Attendance saved.');
		} catch (error) {
			toast.error(error instanceof Error ? error.message : 'Unable to save attendance.');
		} finally {
			saving = false;
		}
	}

	const AUTO_SAVE_DELAY_MS = 800;
	let saveTimeout: ReturnType<typeof setTimeout> | undefined;

	function scheduleSave() {
		if (saveTimeout) clearTimeout(saveTimeout);
		saveTimeout = setTimeout(() => {
			saveTimeout = undefined;
			void save();
		}, AUTO_SAVE_DELAY_MS);
	}

	onDestroy(() => {
		if (!saveTimeout) return;
		clearTimeout(saveTimeout);
		void save();
	});
</script>

<svelte:head>
	<title>Attendance - {brand} for Teachers</title>
</svelte:head>

{#if !teacherGradebookState.loaded}
	<LoadingBanner>Loading your classes...</LoadingBanner>
{/if}

<div class="m-4 max-w-3xl space-y-4 sm:mx-auto">
	<div class="flex flex-wrap items-end gap-3">
		<div class="flex flex-col gap-1.5">
			<Label for="section">Class</Label>
			<Select.Root type="single" bind:value={teacherSelectedClass.sectionGU}>
				<Select.Trigger id="section" class="w-64">
					{classes.find((cls) => cls._SectionGU === teacherSelectedClass.sectionGU)?._CourseTitle ??
						'Select a class'}
				</Select.Trigger>
				<Select.Content>
					{#each classes as cls, index (cls._SectionGU ?? index)}
						<Select.Item value={cls._SectionGU ?? String(index)}
							>{cls._CourseTitle ?? 'Untitled class'}</Select.Item
						>
					{/each}
				</Select.Content>
			</Select.Root>
		</div>

		<div class="flex flex-col gap-1.5">
			<Label for="date">Date</Label>
			<Input id="date" type="date" bind:value={date} class="w-40" />
		</div>
	</div>

	{#if loading}
		<Alert class="w-fit">Loading attendance...</Alert>
	{:else if loadError}
		<Alert class="w-fit">{loadError}</Alert>
	{/if}

	{#if Object.keys(entries).length > 0}
		<div class="flex items-center justify-between">
			<span class="text-muted-foreground text-xs">Changes save automatically.</span>
			{#if saving}
				<span class="text-muted-foreground text-xs">Saving...</span>
			{/if}
		</div>

		<div class="divide-border divide-y rounded-md border">
			{#each Object.entries(entries) as [studentGU, entry] (studentGU)}
				<div class="flex items-center justify-between gap-3 p-3">
					<span class="font-medium">{entry.name}</span>
					{#if codes.length > 0}
						<Select.Root
							type="single"
							value={entry.code}
							onValueChange={(value) => {
								entry.code = value;
								scheduleSave();
							}}
						>
							<Select.Trigger class="w-48">
								{codes.find((code) => code.id === entry.code)?.description ?? 'Present'}
							</Select.Trigger>
							<Select.Content>
								<Select.Item value="">Present</Select.Item>
								{#each codes as code (code.id)}
									<Select.Item value={code.id}>{code.description}</Select.Item>
								{/each}
							</Select.Content>
						</Select.Root>
					{:else}
						<Input
							class="w-48"
							placeholder="Attendance code"
							value={entry.code}
							oninput={(event) => {
								entry.code = event.currentTarget.value;
								scheduleSave();
							}}
						/>
					{/if}
				</div>
			{/each}
		</div>
	{/if}
</div>
