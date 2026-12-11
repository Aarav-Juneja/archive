<script lang="ts">
	import { goto } from '$app/navigation';
	import { onMount } from 'svelte';
	import { brand } from '$lib/brand';
	import Disclaimer from '$lib/components/Disclaimer.svelte';
	import LoadingBanner from '$lib/components/LoadingBanner.svelte';
	import * as Alert from '$lib/components/ui/alert';
	import { Button } from '$lib/components/ui/button';
	import { Checkbox } from '$lib/components/ui/checkbox';
	import * as Dialog from '$lib/components/ui/dialog';
	import * as Field from '$lib/components/ui/field';
	import { Input } from '$lib/components/ui/input';
	import { Label } from '$lib/components/ui/label';
	import { TeacherLocalStorageKey } from '$lib/teacher';
	import { openTeacherDemo } from '$lib/teacher/demo.svelte';
	import { TeacherAccount } from '$lib/teacher/synergy';
	import { teacherAcc } from '$lib/teacherAccount.svelte';
	import AlertCircleIcon from '@lucide/svelte/icons/alert-circle';
	import InfoIcon from '@lucide/svelte/icons/info';
	import LogInIcon from '@lucide/svelte/icons/log-in';
	import PlayIcon from '@lucide/svelte/icons/play';
	import { fly } from 'svelte/transition';

	let username: string = $state('');
	let password: string = $state('');
	let domain: string = $state('');

	let loginError: string | undefined = $state();

	let loggingIn = $state(false);
	let sessionExpired = $state(false);
	onMount(() => {
		sessionExpired = new URL(window.location.href).searchParams.get('reason') === 'session-expired';
	});

	async function login(event: SubmitEvent) {
		event.preventDefault();

		if (loggingIn) return;
		loggingIn = true;

		const loginAccount = new TeacherAccount(domain, username, password);

		try {
			await loginAccount.checkLogin();
		} catch (error) {
			loggingIn = false;

			loginError = error instanceof Error ? error.message : String(error);
			return;
		}

		teacherAcc.teacherAccount = loginAccount;
		loginAccount.password = '';

		localStorage.setItem(TeacherLocalStorageKey.token, JSON.stringify({ username, domain }));
		sessionStorage.setItem(TeacherLocalStorageKey.password, password);

		loggingIn = false;

		void goto('/teacher/gradebook');
	}

	let pastedUrl = $state('');
	const convertedDomain = $derived.by(() => {
		try {
			const url = new URL(pastedUrl);
			return url.host;
		} catch {
			return undefined;
		}
	});

	function findDomain() {
		if (convertedDomain === undefined) return;
		domain = convertedDomain;
		domainDialogOpen = false;
	}
	let domainDialogOpen = $state(false);
	function openDomainDialog() {
		domainDialogOpen = true;
	}
</script>

<svelte:head>
	<title>Teacher Log In - {brand}</title>
</svelte:head>

{#if loggingIn}
	<LoadingBanner>Logging you in...</LoadingBanner>
{/if}

{#if sessionExpired}
	<Alert.Root class="mx-auto mb-4 w-full max-w-md">
		<Alert.Title>Session expired</Alert.Title>
		<Alert.Description>Please log in again to continue.</Alert.Description>
	</Alert.Root>
{/if}

{#if loginError}
	<div in:fly={{ y: -50, duration: 200 }} class="fixed top-0 left-0 flex w-full justify-center p-4">
		<Alert.Root variant="destructive" class="w-fit">
			<AlertCircleIcon />
			<Alert.Title>Couldn't log in</Alert.Title>
			<Alert.Description>{loginError}</Alert.Description>
		</Alert.Root>
	</div>
{/if}

<div class="theme-teacher flex min-h-screen flex-col">
	<main class="flex grow items-center justify-center">
		<form onsubmit={login} class="m-4 flex w-full max-w-sm flex-col gap-4">
			<div class="mb-8 flex flex-col items-center gap-2">
				<img src="/favicon.svg" class="h-8 w-8" alt={brand} />

				<h1 class="text-xl font-bold">Log in to {brand} for Teachers</h1>

				<Field.Description>
					Looking for the student portal? <a href="/login">Log in here</a>
				</Field.Description>
			</div>

			<Button type="button" variant="card" size="lg" onclick={openTeacherDemo}>
				<PlayIcon /> Try the demo
			</Button>

			<Field.Separator>or log in</Field.Separator>

			<Field.Group>
				<Field.Field>
					<Field.Label for="username">TeacherVUE Username</Field.Label>
					<Input
						id="username"
						type="text"
						bind:value={username}
						placeholder="teacher@school.net"
						autocomplete="username"
						required
					/>
				</Field.Field>

				<Field.Field>
					<Field.Label for="password">TeacherVUE Password</Field.Label>
					<Input
						type="password"
						id="password"
						bind:value={password}
						autocomplete="current-password"
						required
					/>
					<Field.Description>
						Your device connects directly to your district's Edupoint portal. We can't see your
						password or your students' data.
					</Field.Description>
				</Field.Field>

				<Field.Field>
					<Field.Label for="domain">Teacher Portal Domain</Field.Label>

					<Alert.Root>
						<InfoIcon />
						<Alert.Title class="line-clamp-none">
							{brand} can
							<button onclick={openDomainDialog} class="underline">
								find your domain for you
							</button>.
						</Alert.Title>
					</Alert.Root>

					<Input
						type="text"
						id="domain"
						placeholder="[your-district]-tvue.edupoint.com"
						autocomplete="on"
						autocorrect="off"
						bind:value={domain}
						required
					/>

					<Field.Description>
						This integration is new and hasn't been verified against a live district yet — if login
						fails, please <a href="/feedback" class="underline">let us know</a>.
					</Field.Description>
				</Field.Field>

				<Dialog.Root bind:open={domainDialogOpen}>
					<Dialog.Content>
						<form onsubmit={findDomain} class="space-y-4">
							<Label for="pastedUrl">Paste any link to your district's teacher portal website</Label
							>

							<div class="flex gap-2">
								<Input
									id="pastedUrl"
									type="url"
									placeholder="https://[your-district]-tvue.edupoint.com/Home_PXP2.aspx"
									bind:value={pastedUrl}
									required
								/>
								<Button type="submit" disabled={convertedDomain === undefined}>Submit</Button>
							</div>
						</form>
					</Dialog.Content>
				</Dialog.Root>

				<Field.Field orientation="horizontal" class="items-center">
					<Checkbox name="disclaimer" id="disclaimer" required />

					<Field.Label for="disclaimer" class="text-tertiary-foreground text-xs">
						I understand that {brand} is an independent, unofficial tool and is not affiliated with or
						endorsed by Edupoint Educational Systems LLC. Use of the teacher portal is subject to Edupoint
						Educational Systems LLC's terms of service, and I am responsible for ensuring my use complies
						with those terms.
					</Field.Label>
				</Field.Field>

				<Field.Field>
					<Button type="submit" class="w-full">
						<LogInIcon class="h-4 w-4" /> Log in
					</Button>
				</Field.Field>
			</Field.Group>
		</form>
	</main>

	<Disclaimer trademark={false} />
</div>
