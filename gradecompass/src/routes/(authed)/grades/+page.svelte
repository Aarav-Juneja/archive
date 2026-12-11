<script lang="ts">
	import { removeCourseType } from '$lib';
	import { brand } from '$lib/brand';
	import * as Alert from '$lib/components/ui/alert';
	import * as Table from '$lib/components/ui/table';
	import { Button } from '$lib/components/ui/button';
	import {
		getReportPeriodName,
		gradebookState,
		switchReportPeriod
	} from '$lib/grades/catalog.svelte';
	import { clearCourseUnseenAssignments, getCourseGrade, getCourseUnseenAssignmentsCount } from '$lib/grades/course';
	import { getActiveGradebook } from '$lib/grades/gradebook';
	import type { Course } from '$lib/types/Gradebook';
	import CircleXIcon from '@lucide/svelte/icons/circle-x';
	import CourseButton from './CourseButton.svelte';
	import ReportPeriodSwitcher from './ReportPeriodSwitcher.svelte';

	const gradebookCatalog = $derived(gradebookState.gradebookCatalog);
	const emptyPage = $derived(gradebookState.emptyPage);

	const gradebook = $derived(getActiveGradebook());

	const activeReportPeriod = $derived(gradebook?.ReportingPeriod);

	const activeReportPeriodIndex = $derived(
		gradebookCatalog ? (gradebookCatalog.overrideIndex ?? gradebookCatalog.defaultIndex) : undefined
	);

	function isFiniteGrade(course: Course) {
		const mark = course.Marks?.Mark[0];
		return (
			(mark?.Assignments?.Assignment.length ?? 0) > 0 ||
			(mark?._CalculatedScoreString ?? 'N/A') !== 'N/A' ||
			(mark?._CalculatedScoreRaw?.trim() ?? '') !== '' &&
			Number.isFinite(Number(mark?._CalculatedScoreRaw))
		);
	}

	function semesterPairKey(course: Course) {
		const match = course._CourseName.match(/^(.*?):\s*(mech(?:anics)?|electricity\s*\+\s*magnetism|e\s*&\s*m)\s*$/i);
		const baseName = match?.[1];
		return baseName ? `${baseName.trim().toLowerCase()}\u0000${course._Period}` : undefined;
	}

	const courses = $derived.by(() => {
		const allCourses = gradebook?.Courses.Course ?? [];
		const paired = new Map<string, number[]>();

		allCourses.forEach((course, index) => {
			const key = semesterPairKey(course);
			if (key) paired.set(key, [...(paired.get(key) ?? []), index]);
		});

		const hidden = new Set<number>();
		for (const indexes of paired.values()) {
			if (indexes.length < 2) continue;
			const populated = indexes.filter((index) => {
				const course = allCourses[index];
				return course !== undefined && isFiniteGrade(course);
			});
			// Only collapse a pair when exactly one section has data for this
			// reporting period. If both have data, retain both rather than hiding
			// a legitimate section.
			if (populated.length === 1) {
				indexes.filter((index) => index !== populated[0]).forEach((index) => hidden.add(index));
			}
		}

		return allCourses.flatMap((course, index) => (hidden.has(index) ? [] : [{ course, index }]));
	});

	const hasNoGrades = $derived(
		courses
			?.map(({ course }) => course.Marks?.Mark[0]?._CalculatedScoreString ?? 'N/A')
			.every((score) => score === 'N/A') ?? false
	);

	const totalUnseenAssignments = $derived(
		courses?.reduce((total, { course }) => total + getCourseUnseenAssignmentsCount(course), 0) ?? 0
	);
</script>

<svelte:head>
	<title>Grades - {brand}</title>
</svelte:head>

{#if emptyPage}
	<div class="m-4 space-y-4">
		<div class="mx-auto w-full max-w-3xl overflow-hidden rounded-lg border">
			<Table.Root>
				<Table.Header>
					<Table.Row>
						<Table.Head>Course</Table.Head>
						<Table.Head>Mark</Table.Head>
						<Table.Head>Assignments</Table.Head>
					</Table.Row>
				</Table.Header>
				<Table.Body></Table.Body>
			</Table.Root>
		</div>
		<p class="text-muted-foreground text-center text-sm">
			No grades are currently available from StudentVUE.
		</p>
	</div>
{:else if activeReportPeriod && activeReportPeriodIndex !== undefined && gradebook}
	<div class="m-4 space-y-4">
		<ReportPeriodSwitcher
			activeName={activeReportPeriod._GradePeriod}
			activeIndex={activeReportPeriodIndex}
			reportPeriods={gradebookCatalog?.canonicalReportPeriodEntries ??
				gradebook.ReportingPeriods.ReportPeriod}
			switchReportPeriod={(index) => switchReportPeriod({ overrideIndex: index })}
			hasReportPeriodCached={(index) => gradebookCatalog?.recordCache[index] !== undefined}
			disabled={gradebookCatalog?.loadingIndex !== undefined}
			defaultIndex={gradebookCatalog?.defaultIndex}
		/>

		{#if hasNoGrades}
			<Alert.Root class="mx-auto flex w-fit items-center">
				<CircleXIcon class="shrink-0" />
				It looks like you don't have any grades yet in {activeReportPeriod._GradePeriod}.

				{#if activeReportPeriodIndex > 0}
					<Button
						onclick={() => switchReportPeriod({ overrideIndex: activeReportPeriodIndex - 1 })}
						variant="outline"
					>
						View {getReportPeriodName(activeReportPeriodIndex - 1)}
					</Button>
				{/if}
			</Alert.Root>
		{/if}

		<ol class="flex flex-col items-center gap-4">
			{#each courses as entry (entry.course._CourseID)}
				{@const course = entry.course}
				<li class="w-full max-w-3xl">
					<CourseButton
						index={entry.index}
						name={removeCourseType(course._CourseName)}
						period={course._Period}
						room={course._Room}
						teacher={course._Staff}
						teacherEmail={course._StaffEMail}
						unseenAssignmentsCount={getCourseUnseenAssignmentsCount(course)}
						grade={getCourseGrade(course)}
					/>
				</li>
			{/each}
		</ol>

		{#if courses && totalUnseenAssignments > 0}
			<Alert.Root class="mx-auto flex w-fit items-center gap-4 shadow-lg/30">
				<Alert.Title class="tracking-normal">
					{totalUnseenAssignments} new assignment{totalUnseenAssignments === 1 ? '' : 's'}
				</Alert.Title>
					<Button variant="outline" onclick={() => courses.forEach(({ course }) => clearCourseUnseenAssignments(course))}>
					Mark as seen
				</Button>
			</Alert.Root>
		{/if}
	</div>
{/if}
