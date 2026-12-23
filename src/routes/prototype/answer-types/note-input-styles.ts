export type NoteInputTone = 'default' | 'selected' | 'correct' | 'incorrect';

// Shared button geometry/typography for note names and accidentals.
export function noteInputButtonClass(tone: NoteInputTone): string {
	const base =
		'inline-flex h-10 min-w-11 items-center justify-center rounded-lg border-2 px-3 text-base font-semibold leading-none transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-60';
	if (tone === 'correct') {
		return `${base} border-emerald-600 bg-emerald-50 text-emerald-900 shadow-sm`;
	}
	if (tone === 'incorrect') {
		return `${base} border-red-600 bg-red-50 text-red-900 shadow-sm`;
	}
	if (tone === 'selected') {
		return `${base} border-primary bg-primary text-primary-foreground shadow-sm`;
	}
	return `${base} border-border bg-card text-foreground hover:border-primary/50 hover:bg-accent/70`;
}
