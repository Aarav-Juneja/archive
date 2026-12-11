<script lang="ts">
	import { acc } from '$lib/account.svelte';
	import { brand } from '$lib/brand';
	import { removeCourseType } from '$lib';
	import LoadingBanner from '$lib/components/LoadingBanner.svelte';
	import * as Alert from '$lib/components/ui/alert';
	import { Button } from '$lib/components/ui/button';
	import * as Table from '$lib/components/ui/table';
	import { initializeGradebookCatalog } from '$lib/grades/catalog.svelte';
	import { getActiveGradebook } from '$lib/grades/gradebook';
	import { textItemsToLines } from '$lib/transcriptPdf';
	import {
		calculateTranscriptGpas,
		calculateUcGpa,
		normalizeTranscriptGrade,
		parseTranscriptLines,
		parseReportedTranscriptGpa,
		PLEASANTON_STUDENTVUE_DOMAIN,
		transcriptGradeOptions,
		type TranscriptCourse,
		type TranscriptGrade
	} from '$lib/transcript';
	import type { StudentDocumentData } from '$lib/types/Documents';
	import pdfWorker from 'pdfjs-dist/legacy/build/pdf.worker.mjs?url';
	import { onMount } from 'svelte';
	import { documentsState, loadDocuments } from '../documents/documents.svelte';

	const supportedDomain = $derived(acc.studentAccount?.domain === PLEASANTON_STUDENTVUE_DOMAIN);
	const allDocuments = $derived(
		documentsState.data?.StudentDocumentDatas.StudentDocumentData ?? []
	);
	const scantronDocuments = $derived(
		allDocuments.filter((document) =>
			`${document._DocumentType} ${document._DocumentComment} ${document._DocumentFileName}`
				.toLowerCase()
				.includes('scantron')
		)
	);
	const transcriptDocuments = $derived(
		(scantronDocuments.length > 0
			? scantronDocuments
			: allDocuments.filter(
					(document) =>
						document._DocumentType.toLowerCase() === 'transcript' ||
						document._DocumentComment.toLowerCase().includes('transcript')
				)
		).toSorted((a, b) => new Date(b._DocumentDate).getTime() - new Date(a._DocumentDate).getTime())
	);

	let courses: TranscriptCourse[] = $state([]);
	let reportedTranscriptGpa: { unweighted?: number; weighted?: number } | undefined = $state();
	let selectedDocument: StudentDocumentData | undefined = $state();
	let error: string | undefined = $state();
	let parsing = $state(false);
	let automaticallyParsedDocumentGU: string | undefined = $state();

	const gpas = $derived(calculateTranscriptGpas(courses));
	const cumulativeGpa = $derived(gpas.find((gpa) => gpa.label === 'Cumulative high school'));
	const annualGpas = $derived(gpas.filter((gpa) => gpa.label !== 'Cumulative high school'));
	const middleSchoolCourses = $derived(
		courses.filter((course) => course.gradeLevel !== undefined && course.gradeLevel < 9)
	);
	const unknownLevelCourses = $derived(courses.filter((course) => course.gradeLevel === undefined));
	const courseGroups = $derived(groupCoursesByYearAndSemester(courses));
	const activeGradebook = $derived(getActiveGradebook());
	const currentCourseSeeds = $derived(
		(activeGradebook?.Courses.Course ?? []).map((course, index) => ({
			id: `current:${course._CourseID || index}`,
			name: removeCourseType(course._CourseName),
			grade: normalizeTranscriptGrade(course.Marks?.Mark[0]?._CalculatedScoreString) ?? ''
		}))
	);
	const projectedGradeLevel = $derived(
		Math.max(
			8,
			...courses.flatMap((course) => (course.gradeLevel !== undefined ? [course.gradeLevel] : []))
		) + 1
	);
	const projectedSchoolYear = $derived(getNextSchoolYear(courses));
	const highestTranscriptGradeLevel = $derived(
		Math.max(0, ...courses.map((course) => course.gradeLevel ?? 0))
	);

	type ProjectedCourse = {
		id: string;
		name: string;
		grade: '' | TranscriptGrade;
		credits: number;
	};
	let projectedCourses: ProjectedCourse[] = $state([]);
	let projectionSeed: string | undefined = $state();
	const projectedTranscriptCourses = $derived(
		projectedCourses.flatMap((course) =>
			course.grade === '' || projectedGradeLevel > 12
				? []
				: [
						{
							id: course.id,
							name: course.name,
							grade: course.grade,
							credits: course.credits,
							schoolYear: projectedSchoolYear,
							gradeLevel: projectedGradeLevel,
							raw: course.name
						} satisfies TranscriptCourse
					]
		)
	);
	const scenarioGpas = $derived(
		calculateTranscriptGpas([...courses, ...projectedTranscriptCourses])
	);
	const scenarioCumulativeGpa = $derived(
		scenarioGpas.find((gpa) => gpa.label === 'Cumulative high school')
	);
	const projectedAnnualGpa = $derived(
		scenarioGpas.find((gpa) => gpa.label === projectedSchoolYear)
	);

	type UcScenarioCourse = TranscriptCourse & { aG: boolean; ucHonors: boolean };
	const ucEligibleCourseSeeds = $derived(
		courses.filter((course) => course.gradeLevel === 10 || course.gradeLevel === 11)
	);
	let ucCourses: UcScenarioCourse[] = $state([]);
	let ucCourseSeed: string | undefined = $state();
	const ucGpa = $derived(calculateUcGpa(ucCourses));
	const projectedUcGpa = $derived(
		highestTranscriptGradeLevel >= 10 && highestTranscriptGradeLevel <= 11
			? calculateUcGpa([
					...ucCourses,
					...projectedTranscriptCourses
						.filter((course) => course.gradeLevel === 10 || course.gradeLevel === 11)
						.map((course) => ({
							...course,
							aG: isLikelyAgCourse(course.name),
							ucHonors: /\b(?:AP|IB|HON(?:ORS)?)\b/i.test(course.name)
						}))
				])
			: undefined
	);

	onMount(() => {
		if (supportedDomain) {
			void loadDocuments();
			void initializeGradebookCatalog();
		}
	});

	$effect(() => {
		const seed = `${projectedSchoolYear}:${projectedGradeLevel}:${currentCourseSeeds.map((course) => `${course.id}:${course.grade}`).join('|')}`;
		if (currentCourseSeeds.length === 0 || projectionSeed === seed) return;
		projectionSeed = seed;
		projectedCourses = currentCourseSeeds.map((course) => ({ ...course, credits: 10 }));
	});

	$effect(() => {
		const seed = ucEligibleCourseSeeds.map((course) => course.id).join('|');
		if (seed === '' || ucCourseSeed === seed) return;
		ucCourseSeed = seed;
		ucCourses = ucEligibleCourseSeeds.map((course) => ({
			...course,
			aG: isLikelyAgCourse(course.name),
			ucHonors: /\b(?:AP|IB|HON(?:ORS)?)\b/i.test(course.name)
		}));
	});

	$effect(() => {
		const newestScantron = transcriptDocuments[0];
		if (
			supportedDomain &&
			newestScantron &&
			automaticallyParsedDocumentGU !== newestScantron._DocumentGU
		) {
			automaticallyParsedDocumentGU = newestScantron._DocumentGU;
			void parseTranscript(newestScantron);
		}
	});

	async function parseTranscript(documentData: StudentDocumentData) {
		if (!supportedDomain || !acc.studentAccount) return;
		selectedDocument = documentData;
		courses = [];
		reportedTranscriptGpa = undefined;
		error = undefined;
		parsing = true;

		try {
			const document = await acc.studentAccount.document(documentData._DocumentGU);
			if (document.contentType !== 'application/pdf') {
				throw new Error('This document is not a PDF and cannot be parsed yet.');
			}

			const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
			pdfjs.GlobalWorkerOptions.workerSrc = pdfWorker;
			const pdf = await pdfjs.getDocument({ data: new Uint8Array(document.bytes) }).promise;
			const lines: string[] = [];
			for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber += 1) {
				const page = await pdf.getPage(pageNumber);
				const content = await page.getTextContent();
				lines.push(...textItemsToLines(content.items));
			}
			courses = parseTranscriptLines(lines);
			reportedTranscriptGpa = parseReportedTranscriptGpa(lines);
			if (courses.length === 0) {
				throw new Error('No graded course rows were recognized in this transcript.');
			}
		} catch (cause) {
			error = cause instanceof Error ? cause.message : String(cause);
		} finally {
			parsing = false;
		}
	}

	function resetProjection() {
		projectedCourses = currentCourseSeeds.map((course) => ({ ...course, credits: 10 }));
	}

	function getNextSchoolYear(transcriptCourses: TranscriptCourse[]) {
		const latestEndYear = Math.max(
			...transcriptCourses.flatMap((course) => {
				const match = course.schoolYear?.match(/20\d{2}[-–/](20\d{2})/);
				return match ? [Number(match[1])] : [];
			})
		);
		if (!Number.isFinite(latestEndYear)) return 'Projected next year';
		return `${latestEndYear}-${latestEndYear + 1}`;
	}

	function isLikelyAgCourse(name: string) {
		return !/\b(?:physical education|\bpe\b|health|teacher assistant)\b/i.test(name);
	}

	function groupCoursesByYearAndSemester(transcriptCourses: TranscriptCourse[]) {
		const years = new Map<string, Map<string, TranscriptCourse[]>>();
		for (const course of transcriptCourses) {
			const year = course.schoolYear ?? 'Unknown school year';
			const semester = course.semester ?? 'Unspecified term';
			const terms = years.get(year) ?? new Map<string, TranscriptCourse[]>();
			terms.set(semester, [...(terms.get(semester) ?? []), course]);
			years.set(year, terms);
		}

		return [...years.entries()]
			.toSorted(([a], [b]) => b.localeCompare(a))
			.map(([schoolYear, terms]) => ({
				schoolYear,
				terms: [...terms.entries()]
					.toSorted(([a], [b]) => b.localeCompare(a, undefined, { numeric: true }))
					.map(([semester, entries]) => ({ semester, courses: entries }))
			}));
	}
</script>

<svelte:head>
	<title>Transcript GPA - {brand}</title>
</svelte:head>

{#if !supportedDomain}
	<Alert.Root class="mx-auto mt-8 w-fit max-w-xl">
		<Alert.Title>Transcript GPA is unavailable</Alert.Title>
		<Alert.Description
			>This feature is currently available only for Pleasanton USD StudentVUE accounts.</Alert.Description
		>
	</Alert.Root>
{:else}
	<div class="m-4 mx-auto max-w-4xl space-y-6">
		<div>
			<h1 class="text-2xl font-semibold">Transcript GPA</h1>
			<p class="text-muted-foreground mt-1 text-sm">
				Shows credit-weighted unweighted and weighted GPAs. Only grades 9–12 count toward
				high-school GPA; only transcript rows marked with <code>+</code> receive one additional point
				for passing grades in the weighted calculation.
			</p>
		</div>

		{#if !documentsState.loaded && !documentsState.error}
			<LoadingBanner>Loading transcript documents...</LoadingBanner>
		{:else if documentsState.error}
			<Alert.Root variant="destructive">
				<Alert.Title>Could not load transcript documents</Alert.Title>
				<Alert.Description>
					{documentsState.error instanceof Error
						? documentsState.error.message
						: 'StudentVUE did not return the document list. Try signing in again.'}
				</Alert.Description>
			</Alert.Root>
		{:else if transcriptDocuments.length === 0}
			<Alert.Root>
				<Alert.Title>No transcript found</Alert.Title>
				<Alert.Description
					>StudentVUE did not return a document marked as a transcript.</Alert.Description
				>
			</Alert.Root>
		{:else}
			<div class="flex flex-wrap gap-2">
				{#each transcriptDocuments as documentData (documentData._DocumentGU)}
					<Button
						variant={selectedDocument?._DocumentGU === documentData._DocumentGU
							? 'default'
							: 'outline'}
						disabled={parsing}
						onclick={() => parseTranscript(documentData)}
					>
						{documentData._DocumentComment}
					</Button>
				{/each}
			</div>
		{/if}

		{#if parsing}
			<LoadingBanner>Parsing transcript...</LoadingBanner>
		{/if}

		{#if error}
			<Alert.Root variant="destructive">
				<Alert.Title>Could not calculate GPA</Alert.Title>
				<Alert.Description>{error}</Alert.Description>
			</Alert.Root>
		{/if}

		{#if courses.length > 0}
			{#if reportedTranscriptGpa}
				<Alert.Root>
					<Alert.Title>GPA reported by this transcript</Alert.Title>
					<Alert.Description>
						Regular: {reportedTranscriptGpa.unweighted?.toFixed(2) ?? '—'} · Weighted:
						{reportedTranscriptGpa.weighted?.toFixed(2) ?? '—'}. This may include middle-school
						coursework; the high-school cards below exclude it.
					</Alert.Description>
				</Alert.Root>
			{/if}
			{#if cumulativeGpa}
				<div class="max-w-md rounded-lg border p-4">
					<div class="text-muted-foreground text-sm">{cumulativeGpa.label}</div>
					<div class="mt-2 grid grid-cols-2 gap-4">
						<div>
							<div class="text-muted-foreground text-xs">Unweighted</div>
							<div class="text-2xl font-semibold">{cumulativeGpa.unweightedGpa.toFixed(3)}</div>
						</div>
						<div>
							<div class="text-muted-foreground text-xs">Weighted</div>
							<div class="text-2xl font-semibold">{cumulativeGpa.weightedGpa.toFixed(3)}</div>
						</div>
					</div>
					<div class="text-muted-foreground mt-2 text-sm">
						{cumulativeGpa.credits} credits · {cumulativeGpa.courses.length} courses
					</div>
				</div>
			{/if}

			{#if annualGpas.length > 0}
				<div class="space-y-2">
					<h2 class="text-lg font-medium">Annual high-school GPAs</h2>
					<div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
						{#each annualGpas as gpa (gpa.label)}
							<div class="rounded-lg border p-4">
								<div class="text-muted-foreground text-sm">{gpa.label}</div>
								<div class="mt-2 grid grid-cols-2 gap-3">
									<div>
										<div class="text-muted-foreground text-xs">Unweighted</div>
										<div class="text-xl font-semibold">{gpa.unweightedGpa.toFixed(3)}</div>
									</div>
									<div>
										<div class="text-muted-foreground text-xs">Weighted</div>
										<div class="text-xl font-semibold">{gpa.weightedGpa.toFixed(3)}</div>
									</div>
								</div>
								<div class="text-muted-foreground text-sm">
									{gpa.credits} credits · {gpa.courses.length} courses
								</div>
							</div>
						{/each}
					</div>
				</div>
			{/if}

			{#if ucCourses.length > 0}
				<section class="space-y-4 rounded-lg border p-4">
					<div>
						<h2 class="text-lg font-medium">UC GPA estimator</h2>
						<p class="text-muted-foreground text-sm">
							Uses selected A–G courses from Grades 10–11 only. Confirm A–G and UC-approved honors
							status against PUSD’s UC course list before relying on this estimate.
						</p>
					</div>

					{#if ucGpa}
						<div class="grid gap-3 sm:grid-cols-3">
							<div class="rounded-lg border p-4">
								<div class="text-muted-foreground text-sm">Unweighted</div>
								<div class="text-2xl font-semibold">{ucGpa.unweighted.toFixed(3)}</div>
							</div>
							<div class="rounded-lg border p-4">
								<div class="text-muted-foreground text-sm">UC weighted & capped</div>
								<div class="text-2xl font-semibold">{ucGpa.cappedWeighted.toFixed(3)}</div>
							</div>
							<div class="rounded-lg border p-4">
								<div class="text-muted-foreground text-sm">Fully weighted</div>
								<div class="text-2xl font-semibold">{ucGpa.fullyWeighted.toFixed(3)}</div>
							</div>
						</div>
						<p class="text-muted-foreground text-sm">
							{ucGpa.semesters} A–G semesters selected · {ucGpa.honorsPoints} of 8 capped honors points
							used
						</p>
					{:else}
						<Alert.Root>
							<Alert.Title>No A–G courses selected</Alert.Title>
							<Alert.Description
								>Select the A–G checkbox for the courses that UC approves.</Alert.Description
							>
						</Alert.Root>
					{/if}

					<div class="rounded-lg border">
						<Table.Root>
							<Table.Header>
								<Table.Row>
									<Table.Head>Course</Table.Head>
									<Table.Head>Grade</Table.Head>
									<Table.Head>Grade level</Table.Head>
									<Table.Head>A–G</Table.Head>
									<Table.Head>UC honors</Table.Head>
								</Table.Row>
							</Table.Header>
							<Table.Body>
								{#each ucCourses as course (course.id)}
									<Table.Row>
										<Table.Cell>{course.name}</Table.Cell>
										<Table.Cell>{course.grade}</Table.Cell>
										<Table.Cell>{course.gradeLevel}</Table.Cell>
										<Table.Cell>
											<input
												bind:checked={course.aG}
												type="checkbox"
												aria-label={`Count ${course.name} as A-G`}
											/>
										</Table.Cell>
										<Table.Cell>
											<input
												bind:checked={course.ucHonors}
												type="checkbox"
												disabled={!course.aG}
												aria-label={`Count ${course.name} as UC-approved honors`}
											/>
										</Table.Cell>
									</Table.Row>
								{/each}
							</Table.Body>
						</Table.Root>
					</div>
				</section>
			{/if}

			{#if projectedCourses.length > 0 && projectedGradeLevel <= 12}
				<section class="space-y-4 rounded-lg border p-4">
					<div class="flex flex-wrap items-center justify-between gap-2">
						<div>
							<h2 class="text-lg font-medium">Projected {projectedSchoolYear} GPA</h2>
							<p class="text-muted-foreground text-sm">
								Current Gradebook classes projected as Grade {projectedGradeLevel}. Change grades or
								annual credits to compare scenarios.
							</p>
						</div>
						<Button variant="outline" size="sm" onclick={resetProjection}
							>Reset to current grades</Button
						>
					</div>

					<div class="grid gap-3 sm:grid-cols-2">
						{#if projectedAnnualGpa}
							<div class="rounded-lg border p-4">
								<div class="text-muted-foreground text-sm">Projected annual GPA</div>
								<div class="mt-2 grid grid-cols-2 gap-3">
									<div>
										<div class="text-muted-foreground text-xs">Unweighted</div>
										<div class="text-xl font-semibold">
											{projectedAnnualGpa.unweightedGpa.toFixed(3)}
										</div>
									</div>
									<div>
										<div class="text-muted-foreground text-xs">Weighted</div>
										<div class="text-xl font-semibold">
											{projectedAnnualGpa.weightedGpa.toFixed(3)}
										</div>
									</div>
								</div>
								<div class="text-muted-foreground text-sm">
									{projectedAnnualGpa.credits} selected credits
								</div>
							</div>
						{/if}
						{#if scenarioCumulativeGpa}
							<div class="rounded-lg border p-4">
								<div class="text-muted-foreground text-sm">Projected cumulative high school</div>
								<div class="mt-2 grid grid-cols-2 gap-3">
									<div>
										<div class="text-muted-foreground text-xs">Unweighted</div>
										<div class="text-xl font-semibold">
											{scenarioCumulativeGpa.unweightedGpa.toFixed(3)}
										</div>
									</div>
									<div>
										<div class="text-muted-foreground text-xs">Weighted</div>
										<div class="text-xl font-semibold">
											{scenarioCumulativeGpa.weightedGpa.toFixed(3)}
										</div>
									</div>
								</div>
								<div class="text-muted-foreground text-sm">
									{scenarioCumulativeGpa.credits} total credits
								</div>
							</div>
						{/if}
					</div>

					{#if projectedUcGpa}
						<div class="rounded-lg border p-4">
							<div class="text-muted-foreground text-sm">Projected UC GPA</div>
							<div class="mt-2 grid gap-3 sm:grid-cols-3">
								<div>
									<div class="text-muted-foreground text-xs">Unweighted</div>
									<div class="text-xl font-semibold">{projectedUcGpa.unweighted.toFixed(3)}</div>
								</div>
								<div>
									<div class="text-muted-foreground text-xs">UC weighted & capped</div>
									<div class="text-xl font-semibold">
										{projectedUcGpa.cappedWeighted.toFixed(3)}
									</div>
								</div>
								<div>
									<div class="text-muted-foreground text-xs">Fully weighted</div>
									<div class="text-xl font-semibold">{projectedUcGpa.fullyWeighted.toFixed(3)}</div>
								</div>
							</div>
							<div class="text-muted-foreground mt-2 text-sm">
								Includes projected Grade {projectedGradeLevel} A–G courses when that grade is within the
								UC 10–11 calculation window.
							</div>
						</div>
					{/if}

					<div class="rounded-lg border">
						<Table.Root>
							<Table.Header>
								<Table.Row>
									<Table.Head>Current class</Table.Head>
									<Table.Head>Scenario grade</Table.Head>
									<Table.Head>Annual credits</Table.Head>
								</Table.Row>
							</Table.Header>
							<Table.Body>
								{#each projectedCourses as course (course.id)}
									<Table.Row>
										<Table.Cell>{course.name}</Table.Cell>
										<Table.Cell>
											<select
												bind:value={course.grade}
												class="border-input bg-background h-8 rounded-md border px-2 text-sm"
											>
												<option value="">Not included</option>
												{#each transcriptGradeOptions as grade (grade)}
													<option value={grade}>{grade}</option>
												{/each}
											</select>
										</Table.Cell>
										<Table.Cell>
											<input
												type="number"
												min="0"
												step="0.5"
												bind:value={course.credits}
												class="border-input bg-background h-8 w-20 rounded-md border px-2 text-sm"
											/>
										</Table.Cell>
									</Table.Row>
								{/each}
							</Table.Body>
						</Table.Root>
					</div>
				</section>
			{:else if projectedGradeLevel > 12}
				<Alert.Root>
					<Alert.Title>Current classes are not added to the projection</Alert.Title>
					<Alert.Description>The parsed transcript already includes Grade 12.</Alert.Description>
				</Alert.Root>
			{/if}

			{#if middleSchoolCourses.length > 0}
				<Alert.Root>
					<Alert.Title>Middle-school coursework excluded</Alert.Title>
					<Alert.Description>
						{middleSchoolCourses.length} middle-school course{middleSchoolCourses.length === 1
							? ''
							: 's'}
						({middleSchoolCourses.reduce((total, course) => total + course.credits, 0)} credits) appear
						below but do not count toward high-school GPA.
					</Alert.Description>
				</Alert.Root>
			{/if}

			{#if unknownLevelCourses.length > 0}
				<Alert.Root variant="destructive">
					<Alert.Title>Courses with an unknown grade level are excluded</Alert.Title>
					<Alert.Description
						>Review the rows marked “Unknown” before relying on the GPA.</Alert.Description
					>
				</Alert.Root>
			{/if}

			<section class="space-y-4">
				<h2 class="text-lg font-medium">Courses by school year and semester</h2>
				{#each courseGroups as yearGroup (yearGroup.schoolYear)}
					<section class="space-y-3 rounded-lg border p-4">
						<h3 class="font-medium">{yearGroup.schoolYear}</h3>
						{#each yearGroup.terms as termGroup (`${yearGroup.schoolYear}:${termGroup.semester}`)}
							<div class="space-y-2">
								<h4 class="text-muted-foreground text-sm font-medium">{termGroup.semester}</h4>
								<div class="rounded-lg border">
									<Table.Root>
										<Table.Header>
											<Table.Row>
												<Table.Head>Course</Table.Head>
												<Table.Head>Level</Table.Head>
												<Table.Head>Grade</Table.Head>
												<Table.Head>Credits</Table.Head>
											</Table.Row>
										</Table.Header>
										<Table.Body>
											{#each termGroup.courses as course (course.id)}
												<Table.Row>
													<Table.Cell>{course.name}</Table.Cell>
													<Table.Cell>
														{course.gradeLevel === undefined
															? 'Unknown'
															: course.gradeLevel >= 9
																? `High school · Grade ${course.gradeLevel}`
																: `Middle school · Grade ${course.gradeLevel}`}
													</Table.Cell>
													<Table.Cell>{course.grade}</Table.Cell>
													<Table.Cell>{course.credits}</Table.Cell>
												</Table.Row>
											{/each}
										</Table.Body>
									</Table.Root>
								</div>
							</div>
						{/each}
					</section>
				{/each}
			</section>
		{/if}
	</div>
{/if}
