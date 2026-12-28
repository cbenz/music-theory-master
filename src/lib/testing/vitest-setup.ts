// jsdom has no canvas implementation and logs a "Not implemented" error on
// every getContext call. Tests that need a 2D context install their own mock;
// the default stub keeps VexFlow and other renderers quiet.
HTMLCanvasElement.prototype.getContext = function getContext() {
	return null;
} as HTMLCanvasElement['getContext'];
