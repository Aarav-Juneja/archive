<script lang="ts">
	import { page } from '$app/state';
	import { brand } from '$lib/brand';
	import { Alert } from '$lib/components/ui/alert';
	import { Button } from '$lib/components/ui/button';
	import { Input } from '$lib/components/ui/input';
	import * as Table from '$lib/components/ui/table';
	import LoadingBanner from '$lib/components/LoadingBanner.svelte';
	import { teacherAcc } from '$lib/teacherAccount.svelte';
	import { toArray } from '$lib/teacher/synergy';
	import { teacherSelectedClass } from '$lib/teacher/selectedClass.svelte';
	import type { TeacherAssignment, TeacherStudent } from '$lib/types/TeacherGradebook';
	import { toast } from 'svelte-sonner';
	import { loadTeacherGradebook, teacherGradebookState } from '../gradebook.svelte';

	loadTeacherGradebook();

	const sectionGU = $derived(page.params.sectionId);

	$effect(() => {
		teacherSelectedClass.sectionGU = sectionGU;
	});

	const cls = $derived(
		toArray(teacherGradebookState.data?.GradeBookInitialData?.ClassLists?.ClassList).find(
			(candidate) => candidate._SectionGU === sectionGU
		)
	);

	const assignments = $derived(toArray(cls?.GradeBookMeasureDataList?.GradeBookAssignmentData));
	const students = $derived(toArray(cls?.StudentList?.Student));

	function studentName(student: TeacherStudent) {
		return [student._FirstName, student._LastName].filter(Boolean).join(' ') || 'Unnamed student';
	}

	function assignmentId(assignment: TeacherAssignment) {
		return assignment._AssignmentGU ?? assignment._GradeBookAssignmentID ?? '';
	}

	function scoreFor(student: TeacherStudent, assignment: TeacherAssignment) {
		const id = assignmentId(assignment);
		return toArray(student.Scores?.Score).find(
			(score) => (score._AssignmentGU ?? score._GradeBookAssignmentID) === id
		);
	}

	const saving: Record<string, boolean> = $state({});

	async function saveScore(student: TeacherStudent, assignment: TeacherAssignment, value: string) {
		const studentGU = student._StudentGU;
		const gradeBookID = cls?._GradeBookID;
		const id = assignmentId(assignment);
		if (!studentGU || !gradeBookID || !id || !teacherAcc.teacherAccount) return;

		const key = `${studentGU}:${id}`;
		saving[key] = true;
		try {
			await teacherAcc.teacherAccount.setScore({
				gradeBookID,
				studentGU,
				assignmentGU: id,
				score: value
			});
			toast.success(
				`Saved ${studentName(student)}'s score for ${assignment._Name ?? 'this assignment'}.`
			);
		} catch (error) {
			toast.error(error instanceof Error ? error.message : 'Unable to save the score.');
		} finally {
			saving[key] = false;
		}
	}
</script>

<svelte:head>
	<title>{cls?._CourseTitle ?? 'Gradebook'} - {brand} for Teachers</title>
</svelte:head>

{#if !teacherGradebookState.loaded}
	<LoadingBanner>Loading gradebook...</LoadingBanner>
{:else if !cls}
	<Alert class="mx-auto mt-8 w-fit"
		>This class couldn't be found in the current gradebook response.</Alert
	>
{:else}
	<div class="m-4 space-y-4">
		<div class="flex items-center justify-between gap-2">
			<h1 class="text-xl font-semibold">{cls._CourseTitle}</h1>
			<Button href="/teacher/gradebook" variant="outline" size="sm">Back to classes</Button>
		</div>

		{#if assignments.length === 0 || students.length === 0}
			<Alert class="w-fit">
				No assignments or students were returned for this class through the current portal
				connection. This integration is new and unverified against a live district — if you expected
				data here, please <a href="/feedback" class="underline">report it</a>.
			</Alert>
		{:else}
			<div class="overflow-x-auto rounded-md border">
				<Table.Root>
					<Table.Header>
						<Table.Row>
							<Table.Head class="bg-background sticky left-0">Student</Table.Head>
							{#each assignments as assignment (assignmentId(assignment))}
								<Table.Head>{assignment._Name ?? 'Assignment'}</Table.Head>
							{/each}
						</Table.Row>
					</Table.Header>
					<Table.Body>
						{#each students as student (student._StudentGU)}
							<Table.Row>
								<Table.Cell class="bg-background sticky left-0 font-medium"
									>{studentName(student)}</Table.Cell
								>
								{#each assignments as assignment (assignmentId(assignment))}
									{@const score = scoreFor(student, assignment)}
									{@const key = `${student._StudentGU}:${assignmentId(assignment)}`}
									<Table.Cell>
										<Input
											class="w-20"
											value={score?._Score ?? ''}
											disabled={saving[key]}
											onchange={(event) =>
												saveScore(student, assignment, event.currentTarget.value)}
										/>
									</Table.Cell>
								{/each}
							</Table.Row>
						{/each}
					</Table.Body>
				</Table.Root>
			</div>
		{/if}
	</div>
{/if}
