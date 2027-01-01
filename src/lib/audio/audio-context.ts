let sharedContext: AudioContext | null = null;

export function getSharedAudioContext(): AudioContext | null {
	if (typeof window === 'undefined') return null;
	if (!sharedContext) {
		const AudioContextConstructor =
			window.AudioContext ??
			(window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
		if (!AudioContextConstructor) return null;
		sharedContext = new AudioContextConstructor();
	}
	if (sharedContext.state === 'suspended') void sharedContext.resume().catch(() => {});
	return sharedContext;
}

export async function prepareSharedAudioContext(): Promise<AudioContext | null> {
	const context = getSharedAudioContext();
	if (!context) return null;
	if (context.state === 'suspended') {
		try {
			await context.resume();
		} catch {
			// Audio can stay suspended until a later user gesture.
		}
	}
	return context;
}
