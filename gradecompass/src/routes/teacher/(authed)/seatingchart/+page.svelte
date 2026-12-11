<script lang="ts">
	import { brand } from '$lib/brand';
	import { Alert } from '$lib/components/ui/alert';
	import { Badge } from '$lib/components/ui/badge';
	import { Button } from '$lib/components/ui/button';
	import { Input } from '$lib/components/ui/input';
	import { Label } from '$lib/components/ui/label';
	import * as Select from '$lib/components/ui/select';
	import LoadingBanner from '$lib/components/LoadingBanner.svelte';
	import { teacherAcc } from '$lib/teacherAccount.svelte';
	import { toArray } from '$lib/teacher/synergy';
	import { teacherSelectedClass } from '$lib/teacher/selectedClass.svelte';
	import type { TeacherStudent } from '$lib/types/TeacherGradebook';
	import {
		studentNotifications,
		type TeacherSeatingStudentXml
	} from '$lib/types/TeacherSeatingChart';
	import { toast } from 'svelte-sonner';
	import { loadTeacherGradebook, teacherGradebookState } from '../gradebook/gradebook.svelte';
	import SeatSelect from './SeatSelect.svelte';

	/** Server-supplied badges display at most four icons per student in the decompiled app. */
	const MAX_NOTIFICATION_BADGES = 4;

	loadTeacherGradebook();

	const classes = $derived(
		toArray(teacherGradebookState.data?.GradeBookInitialData?.ClassLists?.ClassList)
	);

	const cls = $derived(
		classes.find((candidate) => candidate._SectionGU === teacherSelectedClass.sectionGU)
	);
	const roster = $derived(toArray(cls?.StudentList?.Student));

	function studentName(student: TeacherStudent) {
		return [student._FirstName, student._LastName].filter(Boolean).join(' ') || 'Unnamed student';
	}

	let rows = $state(4);
	let cols = $state(5);
	let seats = $state<Record<string, string>>({});
	let studentsByGU = $state<Record<string, TeacherSeatingStudentXml>>({});
	let loading = $state(false);
	let saving = $state(false);
	let loadNotice = $state('');

	function badgesFor(studentGU: string | undefined) {
		if (!studentGU) return [];
		return studentNotifications(studentsByGU[studentGU], toArray).slice(0, MAX_NOTIFICATION_BADGES);
	}

	function seatKey(row: number, col: number) {
		return `${row}:${col}`;
	}

	const duplicateStudentGUs = $derived.by(() => {
		const counts: Record<string, number> = {};
		for (const studentGU of Object.values(seats)) {
			counts[studentGU] = (counts[studentGU] ?? 0) + 1;
		}
		return new Set(Object.keys(counts).filter((studentGU) => (counts[studentGU] ?? 0) > 1));
	});

	const duplicateStudentNames = $derived(
		roster
			.filter((student) => student._StudentGU && duplicateStudentGUs.has(student._StudentGU))
			.map(studentName)
	);

	async function loadChart() {
		if (!teacherSelectedClass.sectionGU || !teacherAcc.teacherAccount) return;
		loading = true;
		loadNotice = '';
		seats = {};
		studentsByGU = {};
		try {
			const result = await teacherAcc.teacherAccount.seatingChart(teacherSelectedClass.sectionGU);

			const nextStudents: typeof studentsByGU = {};
			for (const student of toArray(result?.ClassData?.Students?.Student)) {
				if (student._StudentGU) nextStudents[student._StudentGU] = student;
			}
			studentsByGU = nextStudents;

			const definition = result?.ClassData?.SeatingCharts?.SeatingChartDefinition;
			if (!definition) {
				loadNotice = 'No saved seating chart was found for this class yet — build one below.';
				return;
			}
			rows = Number(definition._Rows) || rows;
			cols = Number(definition._Cols) || cols;
			const nextSeats: typeof seats = {};
			for (const seat of toArray(definition.Seats?.Seat)) {
				if (seat._Row === undefined || seat._Col === undefined || !seat._StudentGU) continue;
				nextSeats[seatKey(Number(seat._Row), Number(seat._Col))] = seat._StudentGU;
			}
			seats = nextSeats;
		} catch (error) {
			loadNotice = error instanceof Error ? error.message : 'Unable to load the seating chart.';
		} finally {
			loading = false;
		}
	}

	async function save() {
		if (!teacherSelectedClass.sectionGU || !teacherAcc.teacherAccount) return;
		saving = true;
		try {
			await teacherAcc.teacherAccount.saveSeatingChart(
				teacherSelectedClass.sectionGU,
				rows,
				cols,
				Object.entries(seats).map(([key, studentGU]) => {
					const [rowPart, colPart] = key.split(':');
					return { row: Number(rowPart), col: Number(colPart), studentGU };
				})
			);
			toast.success('Seating chart saved.');
		} catch (error) {
			toast.error(error instanceof Error ? error.message : 'Unable to save the seating chart.');
		} finally {
			saving = false;
		}
	}
</script>

<svelte:head>
	<title>Seating Chart - {brand} for Teachers</title>
</svelte:head>

{#if !teacherGradebookState.loaded}
	<LoadingBanner>Loading your classes...</LoadingBanner>
{/if}

<div class="m-4 max-w-4xl space-y-4 sm:mx-auto">
	<div class="flex flex-wrap items-end gap-3">
		<div class="flex flex-col gap-1.5">
			<Label for="section">Class</Label>
			<Select.Root
				type="single"
				value={teacherSelectedClass.sectionGU}
				onValueChange={(value) => {
					teacherSelectedClass.sectionGU = value;
					loadChart();
				}}
			>
				<Select.Trigger id="section" class="w-64">
					{cls?._CourseTitle ?? 'Select a class'}
				</Select.Trigger>
				<Select.Content>
					{#each classes as candidate, index (candidate._SectionGU ?? index)}
						<Select.Item value={candidate._SectionGU ?? String(index)}
							>{candidate._CourseTitle ?? 'Untitled class'}</Select.Item
						>
					{/each}
				</Select.Content>
			</Select.Root>
		</div>

		<div class="flex flex-col gap-1.5">
			<Label for="rows">Rows</Label>
			<Input id="rows" type="number" min="1" max="12" class="w-20" bind:value={rows} />
		</div>

		<div class="flex flex-col gap-1.5">
			<Label for="cols">Columns</Label>
			<Input id="cols" type="number" min="1" max="12" class="w-20" bind:value={cols} />
		</div>
	</div>

	{#if loading}
		<Alert class="w-full">Loading the current seating chart...</Alert>
	{:else if loadNotice}
		<Alert class="w-full">{loadNotice}</Alert>
	{/if}

	{#if duplicateStudentNames.length > 0}
		<Alert variant="destructive" class="w-full">
			{duplicateStudentNames.length === 1
				? `${duplicateStudentNames[0]} is assigned to more than one seat.`
				: `These students are assigned to more than one seat: ${duplicateStudentNames.join(', ')}.`}
		</Alert>
	{/if}

	{#if teacherSelectedClass.sectionGU}
		<div class="overflow-x-auto">
			<div class="grid gap-2" style="grid-template-columns: repeat({cols}, minmax(9rem, 1fr));">
				{#each Array(rows) as _, row (row)}
					{#each Array(cols) as _, col (col)}
						{@const key = seatKey(row, col)}
						{@const badges = badgesFor(seats[key])}
						<div class="flex flex-col gap-1">
							<SeatSelect
								{roster}
								bind:value={seats[key]}
								{studentName}
								duplicate={seats[key] !== undefined && duplicateStudentGUs.has(seats[key])}
							/>
							{#if badges.length > 0}
								<div class="flex flex-wrap gap-1">
									{#each badges as badge (badge.icon)}
										<Badge variant="secondary" title={badge.message}>{badge.message}</Badge>
									{/each}
								</div>
							{/if}
						</div>
					{/each}
				{/each}
			</div>
		</div>

		<Button onclick={save} disabled={saving}>{saving ? 'Saving...' : 'Save seating chart'}</Button>
	{/if}
</div>
