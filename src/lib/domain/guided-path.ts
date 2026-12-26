import { deriveTopicCompletion } from './completion';
import { getTopic, type ContentCatalog, type Topic } from './catalog';
import type { UserData } from './types';

/**
 * Curated Tutorial order of the Guided path. Sections are interleaved by
 * difficulty and the list is independent from the catalogue tree order.
 * Explore activities and virtual representation collections never appear here.
 */
export const GUIDED_PATH_TOPIC_IDS = [
	'frequency',
	'note-names',
	'intervals',
	'sound-colour',
	'sound-properties',
	'volume',
	'waveform',
	'hearing-range',
	'frequency-perception',
	'simultaneous-frequencies',
	'harmonics',
	'strings',
	'interference-beating',
	'adsr-envelope',
	'staff-reading',
	'chords',
	'intervals-ratios',
	'chords-ratios',
	'intervals-consonance',
	'chords-consonance',
	'major-scale',
	'key-signatures',
	'chords-in-a-key',
	'cadences',
	'frequency-to-note',
	'note-to-frequency',
	'note-representations',
	'note-length',
	'volume-nuances',
	'note-names-world',
	'note-duration',
	'tempo-metronome',
	'measures',
	'rhythmic-values',
	'rhythmic-notation',
	'dotted-triplets',
	'tapping-accuracy'
] as const;

export type GuidedPathState = 'start' | 'continue' | 'complete';

export type GuidedPathDerivation = {
	state: GuidedPathState;
	target?: Topic;
	targetId?: string;
	doneCount: number;
	totalCount: number;
};

/** Topics of the guided path in curated order, resolved against the catalogue. */
export function getGuidedPathTopics(catalog: ContentCatalog): Topic[] {
	const topics: Topic[] = [];
	for (const topicId of GUIDED_PATH_TOPIC_IDS) {
		const topic = getTopic(catalog, topicId);
		if (topic) topics.push(topic);
	}
	return topics;
}

function isGuidedPathTutorialDone(data: UserData, topicId: string): boolean {
	return deriveTopicCompletion(data, topicId).tutorialDone;
}

/**
 * First Tutorial in curated order that has not been completed at least once.
 * Completed Tutorials in between are skipped.
 */
export function getGuidedPathTarget(catalog: ContentCatalog, data: UserData): Topic | undefined {
	return getGuidedPathTopics(catalog).find((topic) => !isGuidedPathTutorialDone(data, topic.id));
}

/**
 * Derives the home path CTA state:
 * - `start` (`Commencer`) until any guided path Tutorial is done,
 * - `continue` (`Continuer`) while a target remains after progress,
 * - `complete` (`Parcours terminé`) once every path Tutorial is done.
 */
export function deriveGuidedPath(catalog: ContentCatalog, data: UserData): GuidedPathDerivation {
	const topics = getGuidedPathTopics(catalog);
	const doneCount = topics.filter((topic) => isGuidedPathTutorialDone(data, topic.id)).length;
	const target = topics.find((topic) => !isGuidedPathTutorialDone(data, topic.id));
	const state: GuidedPathState = !target ? 'complete' : doneCount === 0 ? 'start' : 'continue';
	return {
		state,
		...(target ? { target, targetId: target.id } : {}),
		doneCount,
		totalCount: topics.length
	};
}
