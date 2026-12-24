import { deriveV2TopicCompletion } from './completion-v2';
import { getV2Topic, type V2ContentCatalog, type V2Topic } from './v2';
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

export type V2GuidedPathState = 'start' | 'continue' | 'complete';

export type V2GuidedPathDerivation = {
	state: V2GuidedPathState;
	target?: V2Topic;
	targetId?: string;
	doneCount: number;
	totalCount: number;
};

/** Topics of the guided path in curated order, resolved against the catalogue. */
export function getV2GuidedPathTopics(catalog: V2ContentCatalog): V2Topic[] {
	const topics: V2Topic[] = [];
	for (const topicId of GUIDED_PATH_TOPIC_IDS) {
		const topic = getV2Topic(catalog, topicId);
		if (topic) topics.push(topic);
	}
	return topics;
}

function isGuidedPathTutorialDone(data: UserData, topicId: string): boolean {
	return deriveV2TopicCompletion(data, topicId).tutorialDone;
}

/**
 * First Tutorial in curated order that has not been completed at least once.
 * Completed Tutorials in between are skipped.
 */
export function getV2GuidedPathTarget(
	catalog: V2ContentCatalog,
	data: UserData
): V2Topic | undefined {
	return getV2GuidedPathTopics(catalog).find((topic) => !isGuidedPathTutorialDone(data, topic.id));
}

/**
 * Derives the home path CTA state:
 * - `start` (`Commencer`) until any guided path Tutorial is done,
 * - `continue` (`Continuer`) while a target remains after progress,
 * - `complete` (`Parcours terminé`) once every path Tutorial is done.
 */
export function deriveV2GuidedPath(
	catalog: V2ContentCatalog,
	data: UserData
): V2GuidedPathDerivation {
	const topics = getV2GuidedPathTopics(catalog);
	const doneCount = topics.filter((topic) => isGuidedPathTutorialDone(data, topic.id)).length;
	const target = topics.find((topic) => !isGuidedPathTutorialDone(data, topic.id));
	const state: V2GuidedPathState = !target ? 'complete' : doneCount === 0 ? 'start' : 'continue';
	return {
		state,
		...(target ? { target, targetId: target.id } : {}),
		doneCount,
		totalCount: topics.length
	};
}
