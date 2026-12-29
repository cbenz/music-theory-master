export function isTypingTarget(target: EventTarget | null): boolean {
	if (!(target instanceof HTMLElement)) return false;
	if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT') {
		return true;
	}
	return target.isContentEditable || target.closest('[contenteditable]') !== null;
}

/** Runs the shared J tapping shortcut unless the learner is typing. */
export function handleTapShortcut(event: KeyboardEvent, tap: () => void): void {
	if (event.repeat || event.metaKey || event.ctrlKey || event.altKey) return;
	if (isTypingTarget(event.target)) return;
	if (event.key.toLowerCase() === 'j') {
		event.preventDefault();
		tap();
	}
}
