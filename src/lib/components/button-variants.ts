// Project wrapper: upstream keeps `buttonVariants` in button.svelte's module script,
// which ESLint's TypeScript project service cannot resolve as a value export.
import type { ButtonSize, ButtonVariant } from '#lib/components/ui/button/index.ts';
import { buttonVariants as upstreamButtonVariants } from '#lib/components/ui/button/index.ts';

export const buttonVariants = upstreamButtonVariants as unknown as (options?: {
	variant?: ButtonVariant;
	size?: ButtonSize;
}) => string;

export type { ButtonSize, ButtonVariant };
