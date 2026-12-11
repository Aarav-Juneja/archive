<script lang="ts">
	import { brand } from '$lib/brand';
	import { Alert } from '$lib/components/ui/alert';
	import { Button } from '$lib/components/ui/button';
	import * as Dialog from '$lib/components/ui/dialog';
	import { Label } from '$lib/components/ui/label';
	import * as Select from '$lib/components/ui/select';
	import LoadingBanner from '$lib/components/LoadingBanner.svelte';
	import { teacherAcc } from '$lib/teacherAccount.svelte';
	import { toArray } from '$lib/teacher/synergy';
	import { teacherSelectedClass } from '$lib/teacher/selectedClass.svelte';
	import type { StudentInfo } from '$lib/types/StudentInfo';
	import type { TeacherStudent } from '$lib/types/TeacherGradebook';
	import { loadTeacherGradebook, teacherGradebookState } from '../gradebook/gradebook.svelte';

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

	let detailOpen = $state(false);
	let detailLoading = $state(false);
	let detailError = $state('');
	let detail: StudentInfo | undefined = $state();
	let detailName = $state('');

	async function openStudent(student: TeacherStudent) {
		if (!student._StudentGU || !teacherAcc.teacherAccount) return;
		detailOpen = true;
		detailLoading = true;
		detailError = '';
		detail = undefined;
		detailName = studentName(student);
		try {
			const result = await teacherAcc.teacherAccount.studentInfo(student._StudentGU);
			detail = result.StudentInfo;
		} catch (error) {
			detailError = error instanceof Error ? error.message : 'Unable to load student info.';
		} finally {
			detailLoading = false;
		}
	}
</script>

<svelte:head>
	<title>Students - {brand} for Teachers</title>
</svelte:head>

{#if !teacherGradebookState.loaded}
	<LoadingBanner>Loading your classes...</LoadingBanner>
{/if}

<div class="m-4 max-w-2xl space-y-4 sm:mx-auto">
	<div class="flex flex-col gap-1.5">
		<Label for="section">Class</Label>
		<Select.Root type="single" bind:value={teacherSelectedClass.sectionGU}>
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

	{#if teacherSelectedClass.sectionGU}
		{#if roster.length > 0}
			<ol class="divide-border divide-y rounded-md border">
				{#each roster as student (student._StudentGU)}
					<li>
						<button
							class="hover:bg-accent w-full p-3 text-left"
							onclick={() => openStudent(student)}
						>
							{studentName(student)}
						</button>
					</li>
				{/each}
			</ol>
		{:else}
			<Alert class="w-fit"
				>No roster was returned for this class through the current portal connection.</Alert
			>
		{/if}
	{/if}
</div>

<Dialog.Root bind:open={detailOpen}>
	<Dialog.Content>
		<Dialog.Header>
			<Dialog.Title>{detailName}</Dialog.Title>
		</Dialog.Header>

		{#if detailLoading}
			<LoadingBanner>Loading student info...</LoadingBanner>
		{:else if detailError}
			<Alert>{detailError}</Alert>
		{:else if detail}
			<dl class="grid grid-cols-2 gap-2 text-sm">
				<dt class="text-muted-foreground">Grade</dt>
				<dd>{detail.Grade}</dd>
				<dt class="text-muted-foreground">Gender</dt>
				<dd>{detail.Gender}</dd>
				<dt class="text-muted-foreground">Permanent ID</dt>
				<dd>{detail.PermID}</dd>
			</dl>
		{/if}
	</Dialog.Content>
</Dialog.Root>
