<script lang="ts">
	import {
		getEffectiveAllowedRepresentations,
		type Representation,
		type RepresentationSpec
	} from '#lib/domain/index.ts';
	import { representationLabel } from '#lib/i18n/labels.ts';
	import { m } from '#lib/paraglide/messages.js';

	let {
		spec,
		value,
		requiresNotation = false,
		hideStaff = false,
		onchange,
		class: className = ''
	}: {
		spec: RepresentationSpec;
		value: Representation[];
		requiresNotation?: boolean;
		hideStaff?: boolean;
		onchange: (representations: Representation[]) => void;
		class?: string;
	} = $props();

	const allowed = $derived(
		getEffectiveAllowedRepresentations(spec, { hideStaff, requiresNotation })
	);

	function toggle(representation: Representation) {
		const active = value.includes(representation);
		onchange(active ? value.filter((item) => item !== representation) : [...value, representation]);
	}
</script>

{#if allowed.length > 1}
	<fieldset
		class={['flex flex-wrap items-center gap-2', className]}
		data-testid="representation-toggles"
	>
		<legend class="sr-only">{m.representation_switch_label()}</legend>
		<span class="text-sm font-medium text-muted-foreground" aria-hidden="true">
			{m.representation_switch_label()}
		</span>
		<div class="flex flex-wrap gap-1" role="group" aria-label={m.representation_switch_label()}>
			{#each allowed as representation (representation)}
				<button
					type="button"
					class={[
						'rounded-full border px-2.5 py-1 text-xs font-medium transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
						value.includes(representation)
							? 'border-primary bg-primary text-primary-foreground'
							: 'bg-card text-muted-foreground hover:bg-accent hover:text-accent-foreground'
					]}
					aria-pressed={value.includes(representation)}
					data-testid={`representation-toggle-${representation}`}
					onclick={() => toggle(representation)}
				>
					{representationLabel(representation)}
				</button>
			{/each}
		</div>
	</fieldset>
{/if}
