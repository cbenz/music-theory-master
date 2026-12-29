import { m } from '#lib/paraglide/messages.js';
import {
	chordInversionLabel,
	chordTypeLabel,
	difficultyLabel,
	messageTextWith,
	musicalObjectKindLabel,
	perceptionLabel,
	productionLabel,
	questionFormatLabel,
	representationLabel,
	rhythmValueLabel,
	topicTitle
} from './labels.ts';
import {
	contentCatalog,
	getTopic,
	type CustomQuizConfig,
	type CustomQuizValidationError,
	type CustomQuizValidationIssue,
	type GeneratorSpec,
	type QuizDifficultyOption
} from '#lib/domain/index.ts';

export function customQuizAccidentalLabel(accidental: number): string {
	if (accidental === 0) return messageTextWith('accidental_natural') ?? '♮';
	if (accidental === 1) return messageTextWith('accidental_sharp') ?? '♯';
	if (accidental === -1) return messageTextWith('accidental_flat') ?? '♭';
	return accidental > 0 ? '♯'.repeat(accidental) : '♭'.repeat(-accidental);
}

export function customQuizQualityLabel(quality: string): string {
	return messageTextWith(`custom_quiz_quality_${quality}`) ?? quality;
}

export function customQuizModifierLabel(modifier: string): string {
	return messageTextWith(`custom_quiz_modifier_${modifier}`) ?? modifier;
}

function generatorConstraintDetails(generator: GeneratorSpec): string[] {
	switch (generator.kind) {
		case 'note': {
			const constraints = generator.constraints;
			if (!constraints) return [];
			const details: string[] = [];
			if (constraints.accidentals) {
				details.push(constraints.accidentals.map(customQuizAccidentalLabel).join(' '));
			}
			if (constraints.letters) details.push(constraints.letters.join(' '));
			if (constraints.octaves) details.push(constraints.octaves.join(', '));
			return details;
		}
		case 'interval': {
			const constraints = generator.constraints;
			if (!constraints) return [];
			const details: string[] = [];
			if (constraints.qualities) {
				details.push(constraints.qualities.map(customQuizQualityLabel).join(', '));
			}
			if (constraints.natures) details.push(constraints.natures.join(', '));
			if (constraints.numbers) details.push(constraints.numbers.join(', '));
			if (constraints.roots) details.push(constraints.roots.join(', '));
			return details;
		}
		case 'chord': {
			const constraints = generator.constraints;
			if (!constraints) return [];
			const details: string[] = [];
			if (constraints.roots && constraints.roots.length < 12) {
				details.push(constraints.roots.join(', '));
			}
			if (constraints.types) {
				details.push(constraints.types.map((type) => chordTypeLabel(type as never)).join(', '));
			}
			if (constraints.inversions) {
				details.push(
					constraints.inversions.map((inversion) => chordInversionLabel(inversion)).join(', ')
				);
			}
			if (constraints.octaves) details.push(constraints.octaves.join(', '));
			return details;
		}
		case 'duration': {
			const constraints = generator.constraints;
			if (!constraints) return [];
			const details: string[] = [];
			if (constraints.values) {
				details.push(constraints.values.map((value) => rhythmValueLabel({ value })).join(', '));
			}
			if (constraints.modifiers) {
				details.push(constraints.modifiers.map(customQuizModifierLabel).join(', '));
			}
			if (constraints.tempos) details.push(`${constraints.tempos.join(', ')} BPM`);
			return details;
		}
		case 'frequency': {
			const constraints = generator.constraints;
			if (!constraints) return [];
			const details: string[] = [];
			if (constraints.minHz !== undefined || constraints.maxHz !== undefined) {
				details.push(`${constraints.minHz ?? 220}–${constraints.maxHz ?? 880} Hz`);
			}
			if (constraints.stepHz !== undefined) details.push(`Step ${constraints.stepHz} Hz`);
			if (constraints.noteIds) details.push(constraints.noteIds.join(', '));
			return details;
		}
		case 'note-dictation':
		case 'written-rhythm-dictation':
		case 'tapped-rhythm-dictation':
		case 'long-rhythm-dictation':
			return [];
	}
}

export function generatorDescription(generator: GeneratorSpec): string {
	const details = generatorConstraintDetails(generator);
	const kind = musicalObjectKindLabel(generator.kind);
	return details.length > 0 ? `${kind} (${details.join(' · ')})` : kind;
}

export function customQuizGeneratorSummary(config: CustomQuizConfig): string {
	if (config.sourceTopicId) {
		const topic = getTopic(contentCatalog, config.sourceTopicId);
		return topic ? topicTitle(topic) : config.sourceTopicId;
	}
	return (config.generators ?? []).map(generatorDescription).join(', ');
}

export function customQuizClassificationSummary(config: CustomQuizConfig): string {
	const classification = config.classification;
	if (!classification) return m.custom_quiz_all_classification();
	const parts: string[] = [];
	if (classification.perception?.length) {
		parts.push(classification.perception.map(perceptionLabel).join(', '));
	}
	if (classification.production?.length) {
		parts.push(classification.production.map(productionLabel).join(', '));
	}
	if (classification.format?.length) {
		parts.push(classification.format.map(questionFormatLabel).join(', '));
	}
	return parts.length > 0 ? parts.join(' · ') : m.custom_quiz_all_classification();
}

export function customQuizRepresentationsSummary(config: CustomQuizConfig): string {
	return (config.representations ?? []).map(representationLabel).join(', ');
}

export function customQuizDifficultyLabel(difficulty: QuizDifficultyOption): string {
	if (difficulty === 'all') return m.difficulty_all();
	return difficultyLabel(difficulty);
}

export function customQuizTitle(config: CustomQuizConfig): string {
	const title = config.title?.trim();
	if (title) return title;
	const generators = customQuizGeneratorSummary(config);
	const difficulty = customQuizDifficultyLabel(config.difficulty);
	return m.custom_quiz_auto_title({
		generators,
		length: config.length,
		difficulty
	});
}

/** Localized message for one Custom quiz validation issue, shared by builder and star controls. */
export function customQuizIssueMessage(
	issue: CustomQuizValidationIssue,
	requestedLength = 1
): string {
	switch (issue.code) {
		case 'invalid-custom-length':
			return m.custom_quiz_error_length();
		case 'invalid-custom-representations':
			return m.custom_quiz_error_representation();
		case 'insufficient-custom-pool':
			return m.quiz_pool_insufficient({
				requested: issue.requested ?? requestedLength,
				available: issue.available ?? 0
			});
		case 'empty-constraint-list':
		case 'empty-generator-subset':
		case 'invalid-custom-generators':
		case 'invalid-generator-kind':
		case 'invalid-generator-constraints':
		case 'invalid-note-letter':
		case 'invalid-accidental':
		case 'invalid-octave':
		case 'invalid-interval-root':
		case 'invalid-interval-nature':
		case 'invalid-interval-quality':
		case 'invalid-interval-number':
		case 'invalid-chord-root':
		case 'invalid-chord-type':
		case 'invalid-chord-inversion':
		case 'invalid-rhythm-value':
		case 'invalid-duration-modifier':
		case 'invalid-tempo':
		case 'invalid-frequency-note':
		case 'invalid-frequency-range':
		case 'invalid-frequency-step':
		case 'invalid-dictation-count':
		case 'invalid-dictation-range':
		case 'invalid-dictation-octaves':
		case 'invalid-dictation-register':
		case 'invalid-dictation-jump':
		case 'invalid-dictation-beats':
		case 'invalid-dictation-values':
		case 'invalid-dictation-time-signature':
			return m.custom_quiz_error_generator();
		case 'invalid-custom-dictation-axis':
		case 'incompatible-custom-quiz':
		case 'incoherent-classification':
		case 'incompatible-answer-control-representation':
		case 'invalid-representation-combination':
		case 'invalid-custom-classification':
			return m.custom_quiz_error_incompatible();
		default:
			return m.custom_quiz_error_generic();
	}
}

export function customQuizErrorMessage(error: CustomQuizValidationError): string {
	const first = error.issues[0];
	return first ? customQuizIssueMessage(first) : m.custom_quiz_error_generic();
}
