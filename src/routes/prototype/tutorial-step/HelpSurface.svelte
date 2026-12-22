<script lang="ts">
	let {
		open,
		mode = 'sheet',
		onClose
	}: {
		open: boolean;
		mode?: 'popover' | 'sheet';
		onClose: () => void;
	} = $props();
</script>

{#snippet helpContent()}
	<div class="flex items-start justify-between gap-3">
		<div>
			<p class="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">Aide</p>
			<h3 class="text-base font-semibold">Apprendre le clavier</h3>
		</div>
		<button
			type="button"
			class="rounded-md px-1.5 py-0.5 text-sm text-muted-foreground hover:bg-accent hover:text-foreground"
			aria-label="Fermer l'aide"
			onclick={onClose}
		>
			✕
		</button>
	</div>
	<div class="mt-3 space-y-2 text-sm leading-relaxed">
		<p>
			Les touches blanches se nomment, de gauche à droite : <strong>
				Do, Ré, Mi, Fa, Sol, La, Si
			</strong>. Après Si vient Do, une octave plus haut.
		</p>
		<p>
			Repérez les touches noires : elles vont par groupes de deux puis de trois. Le <strong>
				Do
			</strong> se trouve juste à gauche du groupe de deux touches noires.
		</p>
		<p class="text-xs text-muted-foreground">
			Chaque note a une fréquence : La (A4) vibre à 440 Hz. Utilisez ↑ / ↓ ou glissez le doigt sur
			les touches pour changer de note.
		</p>
	</div>
{/snippet}

{#if open}
	{#if mode === 'popover'}
		<div
			class="absolute top-full right-0 z-30 mt-2 w-72 max-w-[calc(100vw-2rem)] rounded-xl border bg-popover p-4 text-popover-foreground shadow-xl"
			role="dialog"
			aria-label="Apprendre le clavier"
			data-testid="help-surface"
		>
			{@render helpContent()}
		</div>
	{:else}
		<div class="fixed inset-0 z-40 flex items-end justify-center bg-black/35 p-3 sm:items-center">
			<button
				type="button"
				class="absolute inset-0 cursor-default"
				aria-label="Fermer l'aide"
				onclick={onClose}
			></button>
			<div
				class="relative z-10 max-h-[85vh] w-full max-w-md overflow-y-auto rounded-2xl border bg-card p-5 shadow-2xl"
				role="dialog"
				aria-modal="true"
				aria-label="Apprendre le clavier"
				data-testid="help-surface"
			>
				{@render helpContent()}
			</div>
		</div>
	{/if}
{/if}
