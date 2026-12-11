<script lang="ts">
	import { brand } from '$lib/brand';
	import LoadingBanner from '$lib/components/LoadingBanner.svelte';
	import RefreshIndicator from '$lib/components/RefreshIndicator.svelte';
	import { Alert } from '$lib/components/ui/alert';
	import ChevronLeftIcon from '@lucide/svelte/icons/chevron-left';
	import ChevronRightIcon from '@lucide/svelte/icons/chevron-right';
	import CircleCheckIcon from '@lucide/svelte/icons/circle-check';
	import type {
		PortalAttendanceCalendarDay,
		PortalAttendanceCourse
	} from '$lib/types/PortalAttendance';
	import {
		attendanceState,
		loadAttendance,
		loadMissedPeriods,
		loadPeriodsScheduled,
		missedPeriodsByDate,
		periodsScheduledByDate
	} from './attendance.svelte';

	loadAttendance();

	let selectedTermIndex = $state(0);
	let calendarMonthIndex = $state(0);
	let calendarInitialized = false;

	const terms = $derived(attendanceState.data?.terms ?? []);
	const selectedTerm = $derived(terms[selectedTermIndex]);
	const months = $derived([
		...new Set((attendanceState.data?.calendar ?? []).map((day) => day.date.slice(0, 7)))
	]);
	const currentMonth = $derived(months[calendarMonthIndex]);
	const calendarCells = $derived.by(() => {
		if (!currentMonth) return [];
		const [year = 0, month = 0] = currentMonth.split('-').map(Number);
		const firstDay = new Date(year, month - 1, 1).getDay();
		const daysInMonth = new Date(year, month, 0).getDate();
		const cells: Array<string | undefined> = Array(firstDay).fill(undefined);
		for (let day = 1; day <= daysInMonth; day++) {
			cells.push(`${currentMonth}-${String(day).padStart(2, '0')}`);
		}
		return cells;
	});

	$effect(() => {
		if (selectedTermIndex >= terms.length) selectedTermIndex = 0;
		if (calendarMonthIndex >= months.length) calendarMonthIndex = Math.max(0, months.length - 1);
		if (!calendarInitialized && months.length) {
			calendarMonthIndex = Math.max(0, months.indexOf(localDateKey().slice(0, 7)));
			calendarInitialized = true;
		}
	});

	function calendarDay(date: string | undefined): PortalAttendanceCalendarDay | undefined {
		return attendanceState.data?.calendar.find((day) => day.date === date);
	}

	// Not every period meets every day (e.g. an A/B block rotation), so the actual count
	// has to be fetched per day rather than assumed from the term's total course list.
	$effect(() => {
		const schoolDayDates = calendarCells.filter((date): date is string => {
			if (!date) return false;
			const day = calendarDay(date);
			return !!day && !day.holiday && day.type !== 4 && date <= localDateKey();
		});
		if (schoolDayDates.length > 0) void loadPeriodsScheduled(schoolDayDates);
		const exceptionDates = schoolDayDates.filter((date) => calendarDay(date)?.type !== 11);
		if (exceptionDates.length > 0) void loadMissedPeriods(exceptionDates);
	});

	function courseTotal(course: PortalAttendanceCourse) {
		return course.present + course.tardy + course.absent;
	}

	function percentage(value: number, course: PortalAttendanceCourse) {
		const total = courseTotal(course);
		return total === 0 ? 0 : Math.round((value / total) * 100);
	}

	function monthLabel(month: string | undefined) {
		if (!month) return '';
		const [year = 0, value = 0] = month.split('-').map(Number);
		return new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric' }).format(
			new Date(year, value - 1, 1)
		);
	}

	function localDateKey(date = new Date()) {
		const offset = date.getTimezoneOffset() * 60_000;
		return new Date(date.getTime() - offset).toISOString().slice(0, 10);
	}

	function dayState(day: PortalAttendanceCalendarDay | undefined, date: string | undefined) {
		if (!day || !date) return 'outside';
		if (day.holiday) return 'holiday';
		if (day.type === 4) return 'non-school';
		if (date > localDateKey()) return 'future';
		if (day.type !== 11) return 'attendance-event';
		return date === localDateKey() ? 'today' : 'past';
	}

	function dayClass(state: string) {
		return {
			outside: 'border-transparent bg-transparent text-transparent',
			'non-school': 'bg-muted/50 text-muted-foreground',
			holiday: 'border-violet-200 bg-violet-50 dark:border-violet-900 dark:bg-violet-950',
			future:
				'border-sky-200 bg-sky-50 text-sky-950 dark:border-sky-900 dark:bg-sky-950 dark:text-sky-100',
			'attendance-event': 'border-rose-200 bg-rose-50 dark:border-rose-900 dark:bg-rose-950',
			today:
				'border-blue-400 bg-blue-50 ring-1 ring-blue-400 dark:border-blue-700 dark:bg-blue-950',
			past: 'border-emerald-200 bg-emerald-50 dark:border-emerald-900 dark:bg-emerald-950'
		}[state];
	}

	function missedLabel(
		date: string,
		day: PortalAttendanceCalendarDay,
		periods: number | undefined
	) {
		const missed = day.type === 11 ? 0 : missedPeriodsByDate[date];
		if (periods === undefined || missed === undefined) return 'Missed —';
		return `Missed ${missed}/${periods} · ${periods ? Math.round((missed / periods) * 100) : 0}%`;
	}
</script>

<svelte:head>
	<title>Attendance - {brand}</title>
</svelte:head>

{#if !attendanceState.loaded}
	<LoadingBanner>Loading attendance...</LoadingBanner>
{/if}

{#if attendanceState.lastRefresh !== undefined}
	<RefreshIndicator
		canRefresh={attendanceState.loaded}
		lastRefresh={attendanceState.lastRefresh}
		error={attendanceState.error}
		refreshing={attendanceState.loading}
		refresh={() => loadAttendance(true)}
	/>
{/if}

{#if attendanceState.error}
	<Alert variant="destructive" class="mx-auto mt-8 w-fit">
		Unable to load current attendance: {attendanceState.error instanceof Error
			? attendanceState.error.message
			: String(attendanceState.error)}
	</Alert>
{:else if attendanceState.data}
	<div class="mx-2 mt-8 space-y-8 md:mx-4">
		{#if terms.length === 0}
			<Alert class="mx-auto w-fit">
				<CircleCheckIcon /> No attendance records were returned.
			</Alert>
		{:else}
			<section class="mx-auto w-full max-w-5xl space-y-4">
				<div class="flex flex-wrap items-center justify-between gap-3">
					<div>
						<h1 class="text-xl font-semibold">Attendance</h1>
						<p class="text-muted-foreground text-sm">
							Schedule periods appear when the portal provides a class schedule.
						</p>
					</div>
					<label class="flex items-center gap-2 text-sm font-medium" for="attendance-term">
						Term
						<select
							id="attendance-term"
							bind:value={selectedTermIndex}
							class="bg-background h-9 rounded-md border px-3"
						>
							{#each terms as term, index (term.name + index)}
								<option value={index}>{term.name}</option>
							{/each}
						</select>
					</label>
				</div>

				{#if selectedTerm}
					<div class="grid gap-3 md:grid-cols-2">
						{#each selectedTerm.courses as course (course.courseId)}
							<article class="bg-card rounded-lg border p-4 shadow-sm">
								<div class="flex items-start justify-between gap-3">
									<div>
										{#if course.period !== undefined}<p
												class="text-muted-foreground text-xs font-semibold uppercase"
											>
												Period {course.period}
											</p>{/if}
										<h2 class="font-semibold">{course.course}</h2>
									</div>
									<p class="text-muted-foreground text-sm">{courseTotal(course)} counted</p>
								</div>

								<div
									class="bg-muted mt-4 flex h-3 w-full overflow-hidden rounded-full"
									aria-label={`${course.course}: ${percentage(course.present, course)}% present, ${percentage(course.tardy, course)}% tardy, ${percentage(course.absent, course)}% absent`}
								>
									<span
										class="bg-emerald-500"
										style={`width: ${percentage(course.present, course)}%`}
									></span>
									<span class="bg-amber-400" style={`width: ${percentage(course.tardy, course)}%`}
									></span>
									<span class="bg-rose-500" style={`width: ${percentage(course.absent, course)}%`}
									></span>
								</div>

								<div class="mt-3 grid grid-cols-3 gap-2 text-xs">
									<div>
										<span class="text-emerald-600">Present</span><strong class="ml-1"
											>{course.present} ({percentage(course.present, course)}%)</strong
										>
									</div>
									<div>
										<span class="text-amber-600">Tardy</span><strong class="ml-1"
											>{course.tardy} ({percentage(course.tardy, course)}%)</strong
										>
									</div>
									<div>
										<span class="text-rose-600">Absent</span><strong class="ml-1"
											>{course.absent} ({percentage(course.absent, course)}%)</strong
										>
									</div>
								</div>
								<p class="text-muted-foreground mt-2 text-xs">
									Excused {course.excused} · Unexcused {course.unexcused}
								</p>
							</article>
						{/each}
					</div>
				{/if}
			</section>

			{#if months.length > 0}
				<section class="bg-card mx-auto w-full max-w-5xl rounded-lg border p-4 shadow-sm">
					<div class="mb-4 flex items-center justify-between">
						<h2 class="text-lg font-semibold">Attendance calendar</h2>
						<div class="flex items-center gap-1">
							<button
								type="button"
								class="hover:bg-muted rounded-md p-2 disabled:opacity-40"
								disabled={calendarMonthIndex === 0}
								onclick={() => (calendarMonthIndex -= 1)}
								title="Previous month"
							>
								<ChevronLeftIcon class="size-4" />
							</button>
							<span class="min-w-36 text-center text-sm font-medium"
								>{monthLabel(currentMonth)}</span
							>
							<button
								type="button"
								class="hover:bg-muted rounded-md p-2 disabled:opacity-40"
								disabled={calendarMonthIndex === months.length - 1}
								onclick={() => (calendarMonthIndex += 1)}
								title="Next month"
							>
								<ChevronRightIcon class="size-4" />
							</button>
						</div>
					</div>

					<div class="grid grid-cols-7 gap-1 text-center text-xs">
						{#each ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as day}
							<div class="text-muted-foreground p-2 font-medium">{day}</div>
						{/each}
						{#each calendarCells as date}
							{@const day = calendarDay(date)}
							{@const state = dayState(day, date)}
							<div class={`min-h-16 rounded-md border p-2 text-left ${dayClass(state)}`}>
								{#if date}<span class="font-medium">{Number(date.slice(-2))}</span>{/if}
								{#if day?.holiday}<span class="mt-1 block text-[10px]"
										>{day.reason || 'Holiday'}</span
									>{/if}
								{#if state === 'future'}
									<span class="mt-1 block text-[10px]">Upcoming</span>
								{:else if state === 'today' || state === 'past'}
									{@const periods = date ? periodsScheduledByDate[date] : undefined}
									<span class="mt-1 block text-[10px]">
										{#if periods === undefined}
											Loading periods…
										{:else}
											{periods} intended
										{/if}
									</span>
									<span class="text-muted-foreground block text-[10px]">
										{missedLabel(date!, day!, periods)}
									</span>
								{/if}
							</div>
						{/each}
					</div>
					<div class="text-muted-foreground mt-4 flex flex-wrap gap-4 text-xs">
						<span
							><i class="mr-1 inline-block size-2 rounded-full bg-emerald-500"></i>Past school day</span
						>
						<span><i class="mr-1 inline-block size-2 rounded-full bg-blue-500"></i>Today</span>
						<span
							><i class="mr-1 inline-block size-2 rounded-full bg-sky-400"></i>Upcoming school day</span
						>
						<span
							><i class="mr-1 inline-block size-2 rounded-full bg-rose-500"></i>Attendance event</span
						>
						<span><i class="bg-muted mr-1 inline-block size-2 rounded-full"></i>Weekend</span>
						<span><i class="mr-1 inline-block size-2 rounded-full bg-violet-500"></i>Holiday</span>
						<span
							><i class="mr-1 inline-block size-2 rounded-full border bg-transparent"></i>Outside
							portal data</span
						>
					</div>
				</section>
			{/if}
		{/if}
	</div>
{/if}
