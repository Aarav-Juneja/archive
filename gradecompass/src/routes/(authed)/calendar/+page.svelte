<script lang="ts">
	import { brand } from '$lib/brand';
	import LoadingBanner from '$lib/components/LoadingBanner.svelte';
	import RefreshIndicator from '$lib/components/RefreshIndicator.svelte';
	import { Alert } from '$lib/components/ui/alert';
	import type { PortalCalendarEvent } from '$lib/types/PortalCalendar';
	import ChevronLeftIcon from '@lucide/svelte/icons/chevron-left';
	import ChevronRightIcon from '@lucide/svelte/icons/chevron-right';
	import { calendarState, loadCalendar } from './calendar.svelte';

	loadCalendar();

	const weekdayLabels = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
	const today = new Date();

	let viewedYear = $state(today.getFullYear());
	let viewedMonth = $state(today.getMonth());
	let selectedDateKey: string | undefined = $state(dateKey(today));

	function pad(value: number) {
		return String(value).padStart(2, '0');
	}

	function dateKey(date: Date) {
		return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
	}

	// Date-only strings ("2026-08-22") parse as UTC midnight per the ISO 8601 spec, which
	// shifts to the previous day once read back in any timezone behind UTC. Parse those
	// manually as local dates so events land in the correct grid cell everywhere.
	function parseEventDate(value: string) {
		const dateOnly = value.match(/^(\d{4})-(\d{2})-(\d{2})$/);
		if (dateOnly) {
			const [, year, month, day] = dateOnly;
			return new Date(Number(year), Number(month) - 1, Number(day));
		}
		const parsed = new Date(value);
		return Number.isNaN(parsed.getTime()) ? undefined : parsed;
	}

	function formatDate(date: string) {
		const parsed = parseEventDate(date);
		return parsed ? parsed.toLocaleDateString() : date;
	}

	function eventKey(event: PortalCalendarEvent, index: number) {
		return `${event.id}-${index}`;
	}

	// Fixed, validated 8-slot categorical order (never cycled/reassigned) — a 9th+ class
	// or an event with no class attribution falls back to the shared "other" gray instead
	// of reusing a class's color.
	const CLASS_COLOR_SLOTS = [
		'bg-cal-1',
		'bg-cal-2',
		'bg-cal-3',
		'bg-cal-4',
		'bg-cal-5',
		'bg-cal-6',
		'bg-cal-7',
		'bg-cal-8'
	];
	const OTHER_COLOR = 'bg-cal-other';

	let classColorById = $derived.by(() => {
		const classes = [...(calendarState.data?.classes ?? [])].sort((a, b) =>
			a.name.localeCompare(b.name)
		);
		const map = new Map<string, string>();
		classes.forEach((klass, index) => {
			map.set(klass.id, CLASS_COLOR_SLOTS[index] ?? OTHER_COLOR);
		});
		return map;
	});

	let classNameById = $derived(
		new Map((calendarState.data?.classes ?? []).map((klass) => [klass.id, klass.name]))
	);

	function eventColor(event: PortalCalendarEvent) {
		if (!event.classId) return OTHER_COLOR;
		return classColorById.get(event.classId) ?? OTHER_COLOR;
	}

	let legendClasses = $derived.by(() => {
		const usedIds = new Set(
			(calendarState.data?.events ?? [])
				.map((event) => event.classId)
				.filter((id) => id !== undefined)
		);
		return [...(calendarState.data?.classes ?? [])]
			.filter((klass) => usedIds.has(klass.id))
			.sort((a, b) => a.name.localeCompare(b.name));
	});

	// Minutes-since-midnight so "10:00 AM" sorts after "9:00 AM" — comparing the raw
	// strings would put it before "8:00 AM" (lexicographic "1" < "8"). Events without
	// a time (all-day) sort first.
	function timeSortValue(time: string | undefined) {
		const match = time?.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)?/i);
		if (!match) return -1;
		let hours = Number(match[1]);
		const meridiem = match[3]?.toUpperCase();
		if (meridiem === 'PM' && hours !== 12) hours += 12;
		if (meridiem === 'AM' && hours === 12) hours = 0;
		return hours * 60 + Number(match[2]);
	}

	let eventsByDate = $derived.by(() => {
		const map = new Map<string, PortalCalendarEvent[]>();
		for (const event of calendarState.data?.events ?? []) {
			const parsed = parseEventDate(event.date);
			if (!parsed) continue;
			const key = dateKey(parsed);
			const list = map.get(key);
			if (list) list.push(event);
			else map.set(key, [event]);
		}
		for (const list of map.values()) {
			list.sort((a, b) => timeSortValue(a.time) - timeSortValue(b.time));
		}
		return map;
	});

	let monthLabel = $derived(
		new Date(viewedYear, viewedMonth, 1).toLocaleDateString(undefined, {
			month: 'long',
			year: 'numeric'
		})
	);

	// Always render 6 fixed weeks (42 cells) so the grid's height stays constant across
	// months — some months only need 5 rows, which would otherwise resize the page.
	const WEEKS_PER_VIEW = 6;

	let calendarCells = $derived.by(() => {
		const firstOfMonth = new Date(viewedYear, viewedMonth, 1);
		const startOffset = firstOfMonth.getDay();
		const totalCells = WEEKS_PER_VIEW * 7;

		return Array.from({ length: totalCells }, (_, index) => {
			const date = new Date(viewedYear, viewedMonth, index - startOffset + 1);
			return { date, key: dateKey(date), inMonth: date.getMonth() === viewedMonth };
		});
	});

	let selectedEvents = $derived(selectedDateKey ? (eventsByDate.get(selectedDateKey) ?? []) : []);

	function selectDay(cellDate: Date) {
		selectedDateKey = dateKey(cellDate);
		viewedYear = cellDate.getFullYear();
		viewedMonth = cellDate.getMonth();
	}

	function previousMonth() {
		if (viewedMonth === 0) {
			viewedMonth = 11;
			viewedYear -= 1;
		} else {
			viewedMonth -= 1;
		}
	}

	function nextMonth() {
		if (viewedMonth === 11) {
			viewedMonth = 0;
			viewedYear += 1;
		} else {
			viewedMonth += 1;
		}
	}

	function goToToday() {
		viewedYear = today.getFullYear();
		viewedMonth = today.getMonth();
		selectedDateKey = dateKey(today);
	}
</script>

<svelte:head>
	<title>Calendar - {brand}</title>
</svelte:head>

{#if !calendarState.loaded}
	<LoadingBanner>Loading calendar...</LoadingBanner>
{/if}

{#if calendarState.lastRefresh !== undefined}
	<RefreshIndicator
		canRefresh={calendarState.loaded}
		lastRefresh={calendarState.lastRefresh}
		error={calendarState.error}
		refreshing={calendarState.loading}
		refresh={() => loadCalendar(true)}
	/>
{/if}

{#if calendarState.data}
	<div class="mx-auto flex w-full max-w-5xl flex-col gap-4 p-4">
		<section class="bg-card rounded-lg border p-4 shadow-sm">
			<div class="mb-4 flex items-center justify-between gap-2">
				<h1 class="text-lg font-semibold">{monthLabel}</h1>
				<div class="flex items-center gap-1">
					<button
						type="button"
						class="hover:bg-muted rounded-md p-2"
						onclick={goToToday}
						title="Jump to today"
					>
						Today
					</button>
					<button
						type="button"
						class="hover:bg-muted rounded-md p-2"
						onclick={previousMonth}
						title="Previous month"
					>
						<ChevronLeftIcon class="size-4" />
					</button>
					<button
						type="button"
						class="hover:bg-muted rounded-md p-2"
						onclick={nextMonth}
						title="Next month"
					>
						<ChevronRightIcon class="size-4" />
					</button>
				</div>
			</div>

			<div class="grid grid-cols-7 gap-1 text-center text-xs">
				{#each weekdayLabels as day (day)}
					<div class="text-muted-foreground p-2 font-medium">{day}</div>
				{/each}
				{#each calendarCells as cell (cell.key)}
					{@const dayEvents = eventsByDate.get(cell.key) ?? []}
					{@const isToday = cell.key === dateKey(today)}
					{@const isSelected = cell.key === selectedDateKey}
					<button
						type="button"
						onclick={() => selectDay(cell.date)}
						class={`min-h-16 rounded-md border p-1.5 text-left transition-colors sm:min-h-20 ${
							isSelected
								? 'border-primary bg-primary/10'
								: isToday
									? 'border-primary/50'
									: 'border-border hover:bg-muted'
						} ${cell.inMonth ? '' : 'text-muted-foreground/50'}`}
					>
						<span class={`text-xs font-medium ${isToday ? 'text-primary' : ''}`}
							>{cell.date.getDate()}</span
						>
						{#if dayEvents.length > 0}
							<div class="mt-1 flex flex-col gap-0.5">
								{#each dayEvents.slice(0, 2) as event (event.id)}
									<span
										class="bg-muted/60 flex items-center gap-1 truncate rounded px-1 py-0.5 text-[10px] leading-tight"
									>
										<span class={`size-1.5 shrink-0 rounded-full ${eventColor(event)}`}></span>
										<span class="truncate">{event.title}</span>
									</span>
								{/each}
								{#if dayEvents.length > 2}
									<span class="text-muted-foreground text-[10px]">+{dayEvents.length - 2} more</span
									>
								{/if}
							</div>
						{/if}
					</button>
				{/each}
			</div>

			{#if legendClasses.length > 0}
				<div class="text-muted-foreground mt-4 flex flex-wrap gap-x-4 gap-y-1 text-xs">
					{#each legendClasses as klass (klass.id)}
						<span class="flex items-center gap-1.5">
							<span class={`size-2 shrink-0 rounded-full ${classColorById.get(klass.id)}`}></span>
							{klass.name}
						</span>
					{/each}
				</div>
			{/if}
		</section>

		<section class="flex flex-col gap-3">
			{#if selectedDateKey}
				<h2 class="text-muted-foreground text-sm font-medium">
					{new Date(`${selectedDateKey}T00:00:00`).toLocaleDateString(undefined, {
						weekday: 'long',
						month: 'long',
						day: 'numeric'
					})}
				</h2>
			{/if}

			{#if selectedEvents.length > 0}
				<ol class="flex flex-col gap-3">
					{#each selectedEvents as event, index (eventKey(event, index))}
						<li class="border-border bg-card rounded-lg border p-4">
							<div class="flex flex-wrap items-baseline justify-between gap-2">
								<h3 class="flex items-center gap-2 font-semibold">
									<span class={`size-2.5 shrink-0 rounded-full ${eventColor(event)}`}></span>
									{event.title}
								</h3>
								<time class="text-muted-foreground text-sm"
									>{formatDate(event.date)}{event.time ? ` · ${event.time}` : ''}</time
								>
							</div>
							{#if event.classId && classNameById.get(event.classId)}
								<p class="text-muted-foreground mt-1 text-xs">{classNameById.get(event.classId)}</p>
							{/if}
							{#if event.description}<p class="text-muted-foreground mt-2">
									{event.description}
								</p>{/if}
							{#if event.details}<p class="text-muted-foreground mt-2">{event.details}</p>{/if}
						</li>
					{/each}
				</ol>
			{:else}
				<Alert class="mx-auto w-fit">No events on this day.</Alert>
			{/if}
		</section>
	</div>
{:else if calendarState.loaded}
	<Alert class="mx-auto mt-8 w-fit"
		>Calendar is not available through the current portal connection.</Alert
	>
{/if}
