import { sveltekit } from '@sveltejs/kit/vite';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';

export default defineConfig({
	plugins: [tailwindcss(), sveltekit()],
	build: {
		sourcemap: false,
		reportCompressedSize: false
	},
	server: {
		// These directories hold decompiled APK sources for API reverse-engineering
		// notes, not app code — watching them exhausts the OS's inotify watch limit.
		watch: { ignored: ['**/mobile_apk/**', '**/old_apk/**', '**/teacher_apk/**'] }
	}
});
