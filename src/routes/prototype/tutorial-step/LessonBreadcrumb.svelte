<script lang="ts">
	import { resolve } from '$app/paths';

	let { class: className = '' }: { class?: string } = $props();
</script>

<nav
	aria-label="Fil d’Ariane"
	class={['flex flex-wrap items-center gap-1 text-xs text-muted-foreground', className]}
	data-testid="lesson-breadcrumb"
>
	<a
		href={resolve('/')}
		class="rounded px-1 py-0.5 no-underline hover:bg-accent hover:text-accent-foreground"
	>
		Sujets
	</a>
	<span aria-hidden="true">›</span>
	<a
		href={resolve('/topics/[topicId]', { topicId: 'notes-notation' })}
		class="rounded px-1 py-0.5 no-underline hover:bg-accent hover:text-accent-foreground"
	>
		Notes et notation
	</a>
	<span aria-hidden="true">›</span>
	<a
		href={resolve('/topics/[topicId]', { topicId: 'note-names' })}
		class="rounded px-1 py-0.5 no-underline hover:bg-accent hover:text-accent-foreground"
	>
		Nom des notes
	</a>
</nav>
