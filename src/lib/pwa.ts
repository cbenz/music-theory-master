export function registerServiceWorker(): void {
	// In dev, vite-plugin-pwa does not serve /sw.js unless devOptions.enabled is set.
	if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;

	navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch((error) => {
		console.warn('Service worker registration failed:', error);
	});
}
