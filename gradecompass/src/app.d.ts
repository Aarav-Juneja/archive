// See https://kit.svelte.dev/docs/types#app
// for information about these interfaces
declare global {
	interface GradeCompassRuntimeConfig {
		PUBLIC_WISP_URL?: string;
	}

	var __GRADECOMPASS_CONFIG__: GradeCompassRuntimeConfig | undefined;

	namespace App {
		// interface Error {}
		// interface Locals {}
		// interface PageData {}
		// interface PageState {}
		// interface Platform {}
	}
}

export {};
