const CURSOR_CLASSES = [
	'cursor-not-allowed',
	'cursor-grabbing',
	'cursor-grab',
	'cursor-pointer',
	'cursor-default'
] as const;

export type PointerCursorOptions = {
	disabled?: boolean;
	draggable?: boolean;
	grabbing?: boolean;
	selectable?: boolean;
};

export function pointerCursorClass({
	disabled = false,
	draggable = false,
	grabbing = false,
	selectable = false
}: PointerCursorOptions = {}): string {
	if (disabled) return 'cursor-not-allowed';
	if (grabbing) return 'cursor-grabbing';
	if (draggable) return 'cursor-grab';
	if (selectable) return 'cursor-pointer';
	return 'cursor-default';
}

export function applyPointerCursor(element: Element, options: PointerCursorOptions = {}): void {
	for (const cursorClass of CURSOR_CLASSES) {
		element.classList.remove(cursorClass);
	}
	element.classList.add(pointerCursorClass(options));
}
