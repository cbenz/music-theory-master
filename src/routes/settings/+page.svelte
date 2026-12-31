<script lang="ts">
	import { onDestroy, onMount } from 'svelte';
	import { Play } from '@lucide/svelte';
	import { getLocale } from '#lib/paraglide/runtime.js';
	import { m } from '#lib/paraglide/messages.js';
	import HelpPopover from '#lib/components/HelpPopover.svelte';
	import LanguageDropdown from '#lib/components/LanguageDropdown.svelte';
	import NoteRepresentation from '#lib/components/NoteRepresentation.svelte';
	import { Button } from '#lib/components/ui/button/index.ts';
	import { buttonVariants } from '#lib/components/button-variants.ts';
	import * as ButtonGroup from '#lib/components/ui/button-group/index.ts';
	import * as Card from '#lib/components/ui/card/index.ts';
	import { Separator } from '#lib/components/ui/separator/index.ts';
	import { Switch } from '#lib/components/ui/switch/index.ts';
	import {
		METRONOME_SOUND_IDS,
		resolveMetronomeSound,
		resolveMetronomeVolumePercent,
		resolveNoteNaming,
		exportUserData,
		notesInOctave,
		UserDataImportError,
		type MetronomeSoundId,
		type NoteNaming
	} from '#lib/domain/index.ts';
	import { getAudioPort, getClockPort } from '#lib/audio/ports.ts';
	import Slider from '#lib/components/NativeRangeSlider.svelte';
	import { userDataStore } from '#lib/state/user-data.svelte.ts';

	type Feedback = { kind: 'success' | 'error'; message: string };

	const audio = getAudioPort();
	const clock = getClockPort();
	let feedback = $state<Feedback | null>(null);
	let importing = $state(false);
	let previewTimers: number[] = [];

	const loading = $derived(!userDataStore.ready || !userDataStore.data);
	const settings = $derived(
		userDataStore.data?.settings ?? {
			hideStaff: false,
			noteNaming: resolveNoteNaming(userDataStore.data, getLocale()),
			keyboardNoteNames: true
		}
	);
	const namingLabel = $derived(
		settings.noteNaming === 'solfege'
			? m.settings_note_naming_solfege()
			: m.settings_note_naming_letters()
	);
	const metronomeSound = $derived(resolveMetronomeSound(settings));
	const metronomeVolume = $derived(resolveMetronomeVolumePercent(settings));

	onMount(() => {
		void userDataStore.init();
	});

	onDestroy(() => {
		clearPreviewTimers();
	});

	function clearPreviewTimers() {
		for (const timer of previewTimers) clock.clearTimeout(timer);
		previewTimers = [];
	}

	function chooseNoteNaming(noteNaming: NoteNaming) {
		void userDataStore.setNoteNaming(noteNaming);
	}

	function toggleHideStaff(checked: boolean) {
		void userDataStore.setHideStaff(checked);
	}

	function toggleKeyboardNoteNames(checked: boolean) {
		void userDataStore.setKeyboardNoteNames(checked);
	}

	function chooseMetronomeSound(sound: MetronomeSoundId) {
		void userDataStore.setMetronomeSound(sound);
	}

	function chooseMetronomeVolume(volume: number) {
		void userDataStore.setMetronomeVolume(volume);
	}

	function previewMetronome() {
		clearPreviewTimers();
		const options = { sound: metronomeSound, volume: metronomeVolume / 100 };
		const playBeat = (beat: number) => {
			audio.playMetronomeClick(beat === 0, options);
			if (beat < 3) {
				previewTimers.push(clock.setTimeout(() => playBeat(beat + 1), 400));
			}
		};
		playBeat(0);
	}

	function exportData() {
		const data = userDataStore.data;
		if (!data) return;
		const json = exportUserData(data);
		const blob = new Blob([json], { type: 'application/json' });
		const url = URL.createObjectURL(blob);
		const anchor = document.createElement('a');
		anchor.href = url;
		anchor.download = `music-theory-master-${new Date().toISOString().slice(0, 10)}.json`;
		document.body.append(anchor);
		anchor.click();
		anchor.remove();
		clock.setTimeout(() => URL.revokeObjectURL(url), 1000);
		feedback = { kind: 'success', message: m.data_export_success() };
	}

	function importErrorMessage(error: unknown): string {
		if (error instanceof UserDataImportError) {
			if (error.code === 'invalid-json') return m.data_import_error_invalid_json();
			if (error.code === 'unsupported-version') {
				return m.data_import_error_unsupported_version();
			}
		}
		return m.data_import_error_invalid_data();
	}

	async function handleImport(event: Event) {
		const input = event.currentTarget as HTMLInputElement;
		const file = input.files?.[0];
		if (!file) return;
		importing = true;
		feedback = null;
		try {
			const text = await file.text();
			await userDataStore.importData(text);
			feedback = { kind: 'success', message: m.data_import_success() };
		} catch (error) {
			feedback = { kind: 'error', message: importErrorMessage(error) };
		} finally {
			importing = false;
			input.value = '';
		}
	}
</script>

<svelte:head>
	<title>{m.settings_title()} · {m.app_title()}</title>
</svelte:head>

<div class="flex max-w-3xl flex-col gap-6" data-testid="settings-page">
	<header class="flex flex-col gap-2">
		<h1 class="text-3xl font-semibold tracking-tight">{m.settings_title()}</h1>
		<p class="text-base leading-relaxed text-muted-foreground">{m.settings_description()}</p>
	</header>

	<Card.Root id="display" data-testid="settings-display-section">
		<Card.Header>
			<Card.Title>{m.settings_display_title()}</Card.Title>
			<Card.Description>{m.settings_display_description()}</Card.Description>
		</Card.Header>
		<Card.Content class="flex flex-col gap-5">
			<div class="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
				<div class="flex flex-col gap-0.5">
					<span class="text-sm font-medium">{m.language_label()}</span>
					<span class="text-xs text-muted-foreground">{m.settings_language_description()}</span>
				</div>
				<LanguageDropdown alwaysShowLabel class="w-fit" />
			</div>

			<Separator />

			<div class="flex flex-col gap-2">
				<div class="flex items-center gap-2">
					<span class="text-sm font-medium">{m.settings_note_naming_label()}</span>
					<HelpPopover
						label={m.help_label()}
						title={m.settings_note_naming_help_title()}
						testId="note-naming-help"
					>
						{m.settings_note_naming_help()}
					</HelpPopover>
				</div>
				<p class="text-xs text-muted-foreground">{m.settings_note_naming_description()}</p>
				<ButtonGroup.Root
					orientation="vertical"
					class="w-full sm:w-fit"
					aria-label={m.settings_note_naming_label()}
					data-testid="note-naming-group"
				>
					<Button
						variant={settings.noteNaming === 'letters' ? 'default' : 'outline'}
						size="sm"
						class="justify-start sm:w-64"
						aria-pressed={settings.noteNaming === 'letters'}
						onclick={() => chooseNoteNaming('letters')}
						data-testid="note-naming-letters"
					>
						{m.settings_note_naming_letters()}
					</Button>
					<Button
						variant={settings.noteNaming === 'solfege' ? 'default' : 'outline'}
						size="sm"
						class="justify-start sm:w-64"
						aria-pressed={settings.noteNaming === 'solfege'}
						onclick={() => chooseNoteNaming('solfege')}
						data-testid="note-naming-solfege"
					>
						{m.settings_note_naming_solfege()}
					</Button>
				</ButtonGroup.Root>
			</div>

			<Separator />

			<div class="flex items-center justify-between gap-3">
				<div class="flex flex-col gap-0.5">
					<label for="hide-staff-switch" class="text-sm font-medium">
						{m.settings_hide_staff()}
					</label>
					<span class="text-xs text-muted-foreground">
						{m.settings_hide_staff_description()}
					</span>
				</div>
				<Switch
					id="hide-staff-switch"
					checked={settings.hideStaff}
					onCheckedChange={toggleHideStaff}
					data-testid="hide-staff-toggle"
				/>
			</div>
		</Card.Content>
	</Card.Root>

	<Card.Root id="metronome" data-testid="settings-metronome-section">
		<Card.Header>
			<Card.Title>{m.settings_metronome_title()}</Card.Title>
			<Card.Description>{m.settings_metronome_description()}</Card.Description>
		</Card.Header>
		<Card.Content class="flex flex-col gap-5">
			<div class="flex flex-col gap-2">
				<span class="text-sm font-medium">{m.settings_metronome_sound_label()}</span>
				<ButtonGroup.Root
					orientation="vertical"
					class="w-full sm:w-fit"
					aria-label={m.settings_metronome_sound_label()}
					data-testid="metronome-sound-group"
				>
					{#each METRONOME_SOUND_IDS as sound (sound)}
						<Button
							variant={metronomeSound === sound ? 'default' : 'outline'}
							size="sm"
							class="justify-start sm:w-64"
							aria-pressed={metronomeSound === sound}
							onclick={() => chooseMetronomeSound(sound)}
							data-testid={`metronome-sound-${sound}`}
						>
							{sound === 'click'
								? m.settings_metronome_sound_click()
								: m.settings_metronome_sound_wood()}
						</Button>
					{/each}
				</ButtonGroup.Root>
			</div>
			<div class="flex flex-col gap-2">
				<div class="flex items-center justify-between gap-3">
					<label for="metronome-volume" class="text-sm font-medium">
						{m.settings_metronome_volume_label()}
					</label>
					<output
						class="text-sm text-muted-foreground tabular-nums"
						data-testid="metronome-volume-value"
					>
						{m.settings_metronome_volume_value({ volume: metronomeVolume })}
					</output>
				</div>
				<Slider
					id="metronome-volume"
					min={0}
					max={100}
					step={5}
					value={metronomeVolume}
					oninput={(event: Event & { currentTarget: HTMLInputElement }) =>
						chooseMetronomeVolume(Number(event.currentTarget.value))}
					aria-label={m.settings_metronome_volume_label()}
					data-testid="metronome-volume"
				/>
			</div>
			<div>
				<Button
					variant="outline"
					size="sm"
					onclick={previewMetronome}
					data-testid="metronome-preview"
				>
					<Play class="h-4 w-4" aria-hidden="true" />
					{m.settings_metronome_preview()}
				</Button>
			</div>
		</Card.Content>
	</Card.Root>

	<Card.Root id="representations" data-testid="settings-representations-section">
		<Card.Header>
			<Card.Title>{m.settings_representations_title()}</Card.Title>
			<Card.Description>{m.settings_representations_description()}</Card.Description>
		</Card.Header>
		<Card.Content class="flex flex-col gap-6">
			<section class="flex flex-col gap-3" data-testid="settings-keyboard-section">
				<div class="flex items-center gap-2">
					<h3 class="text-sm font-semibold">{m.settings_keyboard_note_names_label()}</h3>
					<HelpPopover
						label={m.help_label()}
						title={m.settings_keyboard_note_names_help_title()}
						testId="keyboard-names-help"
					>
						{m.settings_keyboard_note_names_help()}
					</HelpPopover>
				</div>
				<div class="flex items-center justify-between gap-3">
					<div class="flex flex-col gap-0.5">
						<label for="keyboard-note-names-switch" class="text-sm font-medium">
							{m.settings_keyboard_note_names_label()}
						</label>
						<span class="text-xs text-muted-foreground">
							{m.settings_keyboard_note_names_description()}
						</span>
					</div>
					<Switch
						id="keyboard-note-names-switch"
						checked={settings.keyboardNoteNames}
						onCheckedChange={toggleKeyboardNoteNames}
						data-testid="keyboard-note-names-switch"
					/>
				</div>
				<p class="text-xs text-muted-foreground" data-testid="keyboard-names-inheritance">
					{m.settings_keyboard_inheritance({ naming: namingLabel })}
				</p>
				<div class="flex flex-col gap-2" data-testid="settings-keyboard-preview">
					<span class="text-xs font-medium text-muted-foreground">
						{m.settings_keyboard_preview_label()}
					</span>
					<NoteRepresentation
						representation="keyboard"
						notes={notesInOctave(4)}
						highlightId="C4"
						showNoteNames
						noteNaming={settings.noteNaming}
						globalKeyboardNoteNames={settings.keyboardNoteNames}
						allowKeyboardNoteNamesToggle={false}
						showPlayButton={false}
						playable={false}
					/>
				</div>
			</section>

			<Separator />

			<section class="flex flex-col gap-3" data-testid="settings-piano-roll-section">
				<h3 class="text-sm font-semibold">{m.representation_piano_roll()}</h3>
				<p class="text-xs text-muted-foreground">{m.settings_piano_roll_description()}</p>
				<div class="rounded-lg border bg-card/60 p-3" data-testid="settings-piano-roll-preview">
					<NoteRepresentation
						representation="piano-roll"
						notes={notesInOctave(4)}
						highlightId="C4"
						showNoteNames
						noteNaming={settings.noteNaming}
						showPlayButton={false}
						playable={false}
					/>
				</div>
			</section>

			<Separator />

			<section class="flex flex-col gap-2" data-testid="settings-staff-section">
				<h3 class="text-sm font-semibold">{m.representation_staff()}</h3>
				<p class="text-xs text-muted-foreground">{m.settings_staff_description()}</p>
			</section>
		</Card.Content>
	</Card.Root>

	<Card.Root id="data" data-testid="settings-data-section">
		<Card.Header>
			<Card.Title>{m.settings_data_title()}</Card.Title>
			<Card.Description>{m.data_import_hint()}</Card.Description>
		</Card.Header>
		<Card.Content class="flex flex-col gap-4">
			<div class="flex flex-wrap items-center gap-3">
				<Button onclick={exportData} disabled={loading} data-testid="export-data">
					{m.data_export()}
				</Button>

				<label
					for="import-data-input"
					class={buttonVariants({ variant: 'outline' }) +
						(loading || importing ? ' pointer-events-none opacity-50' : '')}
				>
					{importing ? m.data_importing() : m.data_import()}
				</label>
				<input
					id="import-data-input"
					type="file"
					accept="application/json,.json"
					class="sr-only"
					onchange={handleImport}
					disabled={loading || importing}
					data-testid="import-data-input"
				/>
			</div>

			{#if feedback}
				<p
					role={feedback.kind === 'error' ? 'alert' : 'status'}
					class={[
						'rounded-md border px-3 py-2 text-sm',
						feedback.kind === 'error'
							? 'border-destructive/30 bg-destructive/10 text-destructive'
							: 'border-primary/20 bg-primary/5 text-foreground'
					]}
					data-testid="data-feedback"
					data-feedback-kind={feedback.kind}
				>
					{feedback.message}
				</p>
			{/if}
		</Card.Content>
	</Card.Root>
</div>
