import { createHash } from 'node:crypto';
import { defineConfig, devices } from '@playwright/test';

// Give each worktree its own preview port so parallel e2e runs never reuse
// another worktree's server. Override with PLAYWRIGHT_PORT when needed.
const hash = createHash('sha256').update(process.cwd()).digest('hex').slice(0, 4);
const port = process.env.PLAYWRIGHT_PORT
	? Number(process.env.PLAYWRIGHT_PORT)
	: 41000 + (Number.parseInt(hash, 16) % 1000);
const baseURL = `http://127.0.0.1:${port}`;

export default defineConfig({
	testDir: './e2e',
	fullyParallel: true,
	forbidOnly: !!process.env.CI,
	retries: process.env.CI ? 2 : 0,
	reporter: 'list',
	use: {
		baseURL,
		trace: 'on-first-retry'
	},
	projects: [
		{
			name: 'chromium',
			use: { ...devices['Desktop Chrome'] }
		}
	],
	webServer: {
		command: `pnpm exec vite preview --host 127.0.0.1 --port ${port} --strictPort`,
		url: `${baseURL}/`,
		reuseExistingServer: !process.env.CI,
		timeout: 120_000
	}
});
