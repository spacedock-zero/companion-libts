import { defineConfig } from 'vite';
import { resolve } from 'path';

export default defineConfig({
	build: {
		lib: {
			entry: resolve(__dirname, 'src/index.ts'),
			name: 'CompanionLib',
			fileName: (format) => (format === 'iife' ? 'companion-lib.js' : 'index.mjs'),
			formats: ['iife', 'es'],
		},
		outDir: 'dist',
		emptyOutDir: true,
		rollupOptions: {
			output: {
				extend: true,
			},
		},
	},
});
