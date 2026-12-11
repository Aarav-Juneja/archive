<script lang="ts">
	import { Textarea } from '$lib/components/ui/textarea';
	import { gradebookState, switchReportPeriod } from '$lib/grades/catalog.svelte';
	import { getActiveGradebook } from '$lib/grades/gradebook';
	import ReportPeriodSwitcher from '../ReportPeriodSwitcher.svelte';

	const gradebookCatalog = $derived(gradebookState.gradebookCatalog);

	const gradebook = $derived(getActiveGradebook());

	const gradebookRecord = $derived(
		gradebookCatalog
			? gradebookCatalog.recordCache[
					gradebookCatalog.overrideIndex ?? gradebookCatalog.defaultIndex
				]
			: undefined
	);

	const diagnostics = $derived.by(() => {
		const courses = gradebook?.Courses.Course ?? [];
		let assignments = 0;
		let categories = 0;
		let unavailableWeights = 0;

		for (const course of courses) {
			const mark = course.Marks?.Mark[0];
			assignments += mark?.Assignments?.Assignment.length ?? 0;
			const categoryList = mark?.GradeCalculationSummary?.AssignmentGradeCalc ?? [];
			categories += categoryList.length;
			unavailableWeights += categoryList.filter(
				(category) => category._Weight.trim() === '' || !Number.isFinite(Number(category._Weight))
			).length;
		}

		return {
			period: gradebook?.ReportingPeriod._GradePeriod ?? 'Unknown',
			courses: courses.length,
			assignments,
			categories,
			unavailableWeights
		};
	});
</script>

<div class="m-4 flex flex-col gap-4 h-full items-center">
	{#if gradebookCatalog && gradebook}
		<ReportPeriodSwitcher
			activeName={gradebook?.ReportingPeriod._GradePeriod}
			activeIndex={gradebookCatalog.overrideIndex ?? gradebookCatalog.defaultIndex}
			reportPeriods={gradebookCatalog?.canonicalReportPeriodEntries ??
				gradebook.ReportingPeriods.ReportPeriod}
			switchReportPeriod={(index) => switchReportPeriod({ overrideIndex: index })}
			hasReportPeriodCached={(index) => gradebookCatalog?.recordCache[index] !== undefined}
			disabled={gradebookCatalog?.loadingIndex !== undefined}
			defaultIndex={gradebookCatalog?.defaultIndex}
		/>
	{/if}

	{#if gradebookRecord}
		<div class="w-full max-w-4xl rounded-md border p-4 text-sm">
			<h1 class="font-semibold">Gradebook diagnostics</h1>
			<dl class="mt-2 grid grid-cols-2 gap-x-6 gap-y-1 sm:grid-cols-5">
				<div><dt class="text-muted-foreground">Period</dt><dd>{diagnostics.period}</dd></div>
				<div><dt class="text-muted-foreground">Courses</dt><dd>{diagnostics.courses}</dd></div>
				<div><dt class="text-muted-foreground">Assignments</dt><dd>{diagnostics.assignments}</dd></div>
				<div><dt class="text-muted-foreground">Categories</dt><dd>{diagnostics.categories}</dd></div>
				<div><dt class="text-muted-foreground">Missing weights</dt><dd>{diagnostics.unavailableWeights}</dd></div>
			</dl>
		</div>
		<h2 class="w-full max-w-4xl text-sm font-semibold">Raw gradebook XML</h2>
		<Textarea value={gradebookRecord.xml} class="h-full" />
	{/if}
</div>
