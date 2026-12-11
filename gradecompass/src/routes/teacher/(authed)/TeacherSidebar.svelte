<script lang="ts">
	import { brand } from '$lib/brand';
	import { buttonVariants } from '$lib/components/ui/button';
	import Button from '$lib/components/ui/button/button.svelte';
	import * as DropdownMenu from '$lib/components/ui/dropdown-menu';
	import * as Sidebar from '$lib/components/ui/sidebar/index.js';
	import { TeacherLocalStorageKey } from '$lib/teacher';
	import { closeTeacherDemo, teacherDemoState } from '$lib/teacher/demo.svelte';
	import AppWindowMacIcon from '@lucide/svelte/icons/app-window-mac';
	import BellIcon from '@lucide/svelte/icons/bell';
	import BookOpenIcon from '@lucide/svelte/icons/book-open';
	import CalendarDaysIcon from '@lucide/svelte/icons/calendar-days';
	import EllipsisVerticalIcon from '@lucide/svelte/icons/ellipsis-vertical';
	import GridIcon from '@lucide/svelte/icons/grid-3x3';
	import InboxIcon from '@lucide/svelte/icons/inbox';
	import LogOutIcon from '@lucide/svelte/icons/log-out';
	import MessageSquareWarningIcon from '@lucide/svelte/icons/message-square-warning';
	import MoonIcon from '@lucide/svelte/icons/moon';
	import SunIcon from '@lucide/svelte/icons/sun';
	import UsersIcon from '@lucide/svelte/icons/users';
	import { mode, toggleMode } from 'mode-watcher';
	import type { Component } from 'svelte';
	import { installPrompt } from '../../../hooks.client';

	async function logOut() {
		localStorage.removeItem(TeacherLocalStorageKey.token);
		sessionStorage.removeItem(TeacherLocalStorageKey.password);
		location.assign('/teacher/login');
	}

	function installWebApp() {
		$installPrompt.prompt?.();
	}

	const data = {
		header: [
			{
				title: 'Gradebook',
				url: '/teacher/gradebook',
				icon: BookOpenIcon
			},
			{
				title: 'Attendance',
				url: '/teacher/attendance',
				icon: BellIcon
			},
			{
				title: 'Seating Chart',
				url: '/teacher/seatingchart',
				icon: GridIcon
			},
			{
				title: 'Mail',
				url: '/teacher/mail',
				icon: InboxIcon
			},
			{
				title: 'Calendar',
				url: '/teacher/calendar',
				icon: CalendarDaysIcon
			},
			{
				title: 'Students',
				url: '/teacher/studentinfo',
				icon: UsersIcon
			}
		],
		feedback: {
			title: 'Feedback',
			url: '/feedback',
			icon: MessageSquareWarningIcon
		},
		logOut: {
			title: 'Log Out',
			onclick: logOut,
			icon: LogOutIcon
		},
		exitDemo: {
			title: 'Exit Demo',
			onclick: closeTeacherDemo,
			icon: LogOutIcon
		}
	};
</script>

{#snippet menuItem({
	title,
	url,
	onclick,
	icon: Icon
}: {
	title: string;
	url?: string;
	onclick?: () => void;
	icon: Component;
})}
	<Sidebar.MenuItem>
		<Sidebar.MenuButton class="h-10 text-base">
			{#snippet child({ props })}
				{#if url}
					<a href={url} {...props}>
						<Icon /> <span>{title}</span>
					</a>
				{:else}
					<button {onclick} {...props}>
						<Icon /> <span>{title}</span>
					</button>
				{/if}
			{/snippet}
		</Sidebar.MenuButton>
	</Sidebar.MenuItem>
{/snippet}

<Sidebar.Root>
	<Sidebar.Header>
		<Sidebar.MenuItem>
			<div class="m-2 flex flex-row items-center">
				<img src="/favicon.svg" class="size-6" alt={brand} />
				<span class="ml-2 text-lg font-bold tracking-tight">
					{brand} for Teachers
					{#if teacherDemoState.enabled}
						<span class="text-muted-foreground">Demo</span>
					{/if}
				</span>
			</div>
		</Sidebar.MenuItem>
	</Sidebar.Header>

	<Sidebar.Content>
		<Sidebar.Menu>
			{#each data.header as item (item.title)}
				{@render menuItem(item)}
			{/each}
		</Sidebar.Menu>

		<Sidebar.MenuItem class="mx-2 mt-auto">
			<Button
				href="/login"
				variant="ghost"
				class="text-muted-foreground h-auto border py-3 text-xs whitespace-normal"
			>
				Looking for the student portal? Switch here.
			</Button>
		</Sidebar.MenuItem>
	</Sidebar.Content>

	<Sidebar.Footer>
		<Sidebar.Menu class="gap-2">
			{#if $installPrompt.prompt}
				<div>
					{@render menuItem({
						title: 'Install Web App',
						icon: AppWindowMacIcon,
						onclick: installWebApp
					})}
				</div>
			{/if}

			{@render menuItem(data.feedback)}

			<Sidebar.MenuItem>
				<DropdownMenu.Root>
					<DropdownMenu.Trigger
						class={buttonVariants({
							variant: 'ghost',
							class: 'h-10 w-full justify-start gap-2 px-2 text-base'
						})}
					>
						<EllipsisVerticalIcon /> Settings
					</DropdownMenu.Trigger>

					<DropdownMenu.Content>
						<DropdownMenu.Item onclick={toggleMode} class="h-9">
							<MoonIcon
								class="h-[1.2rem] w-[1.2rem] scale-100 rotate-0 transition-all dark:scale-0 dark:-rotate-90"
							/>
							<SunIcon
								class="absolute h-[1.2rem] w-[1.2rem] scale-0 rotate-90 transition-all dark:scale-100 dark:rotate-0"
							/>
							{mode.current === 'light' ? 'Dark Mode' : 'Light Mode'}
						</DropdownMenu.Item>

						{#if !teacherDemoState.enabled}
							<DropdownMenu.Item onclick={data.logOut.onclick} class="h-9">
								<data.logOut.icon />
								{data.logOut.title}
							</DropdownMenu.Item>
						{/if}
					</DropdownMenu.Content>
				</DropdownMenu.Root>
			</Sidebar.MenuItem>

			{#if teacherDemoState.enabled}
				{@render menuItem(data.exitDemo)}
			{/if}
		</Sidebar.Menu>
	</Sidebar.Footer>
</Sidebar.Root>
