import { describe, expect, it } from 'vitest';
import {
	contentCatalogV2,
	createDefaultUserData,
	deriveV2GuidedPath,
	getV2GuidedPathTarget,
	getV2GuidedPathTopics,
	GUIDED_PATH_TOPIC_IDS,
	type UserData,
	type V2ContentCatalog,
	type V2Topic
} from './index';

function withCompletedTutorials(data: UserData, topicIds: string[]): UserData {
	const topicProgress = { ...data.topicProgress };
	for (const topicId of topicIds) {
		topicProgress[topicId] = {
			topicId,
			tutorial: {
				status: 'done',
				steps: {},
				completedAtLeastOnce: true
			},
			quiz: {
				status: 'not-started',
				attempts: 0,
				successes: 0,
				recentSessions: [],
				completedAtLeastOnce: false
			}
		};
	}
	return { ...data, topicProgress };
}

describe('guided path', () => {
	it('follows a curated cross-Section order independent from catalogue tree order', () => {
		const path = getV2GuidedPathTopics(contentCatalogV2);
		expect(path.map((topic) => topic.id)).toEqual(GUIDED_PATH_TOPIC_IDS);
		expect(path[0]?.id).toBe('frequency');
		expect(new Set(path.map((topic) => topic.id)).size).toBe(path.length);
		expect(path.length).toBe(contentCatalogV2.topics.length);

		const reordered: V2ContentCatalog = {
			sections: [...contentCatalogV2.sections].reverse(),
			topics: [...contentCatalogV2.topics].reverse()
		};
		expect(getV2GuidedPathTopics(reordered).map((topic) => topic.id)).toEqual(
			GUIDED_PATH_TOPIC_IDS
		);
	});

	it('excludes Explore activities and topics outside the curated tutorial path', () => {
		const extraTopic: V2Topic = {
			id: 'virtual-sheet-music',
			parentId: 'representations',
			title: 'Sheet music',
			activity: {
				id: 'activity-virtual-sheet-music',
				topicId: 'virtual-sheet-music',
				layer: 'cultural',
				requiresNotation: true,
				tutorial: { steps: [] },
				pool: { questions: [] }
			}
		};
		const catalog: V2ContentCatalog = {
			sections: [...contentCatalogV2.sections, { id: 'representations', title: 'Representations' }],
			topics: [...contentCatalogV2.topics, extraTopic]
		};
		const path = getV2GuidedPathTopics(catalog);
		expect(path.map((topic) => topic.id)).toEqual(GUIDED_PATH_TOPIC_IDS);
		const exploreIds = new Set([
			...catalog.sections.flatMap((section) =>
				(section.explore ?? []).map((explore) => explore.id)
			),
			...catalog.topics.flatMap((topic) => (topic.explore ?? []).map((explore) => explore.id))
		]);
		for (const topic of path) {
			expect(exploreIds.has(topic.id)).toBe(false);
			expect(topic.activity.tutorial.steps.length).toBeGreaterThan(0);
		}
	});

	it('targets the first not-done Tutorial and skips done Tutorials in between', () => {
		const initial = createDefaultUserData('en');
		expect(getV2GuidedPathTarget(contentCatalogV2, initial)?.id).toBe('frequency');

		const done = withCompletedTutorials(initial, ['frequency']);
		expect(getV2GuidedPathTarget(contentCatalogV2, done)?.id).toBe('note-names');

		// A done Tutorial later in the path is skipped when reaching it.
		const skipped = withCompletedTutorials(initial, ['note-names', 'intervals']);
		expect(getV2GuidedPathTarget(contentCatalogV2, skipped)?.id).toBe('frequency');
		const frequencyDone = withCompletedTutorials(skipped, ['frequency']);
		expect(getV2GuidedPathTarget(contentCatalogV2, frequencyDone)?.id).toBe('sound-colour');

		// Completeness history survives a current status reset to in progress.
		const reset: UserData = {
			...frequencyDone,
			topicProgress: {
				...frequencyDone.topicProgress,
				frequency: {
					...frequencyDone.topicProgress.frequency,
					status: 'in-progress'
				}
			}
		};
		expect(getV2GuidedPathTarget(contentCatalogV2, reset)?.id).toBe('sound-colour');
	});

	it('derives Commencer, Continuer and Parcours terminé CTA states', () => {
		const initial = createDefaultUserData('en');
		expect(deriveV2GuidedPath(contentCatalogV2, initial)).toMatchObject({
			state: 'start',
			targetId: 'frequency',
			doneCount: 0
		});

		const oneDone = withCompletedTutorials(initial, ['frequency']);
		expect(deriveV2GuidedPath(contentCatalogV2, oneDone)).toMatchObject({
			state: 'continue',
			targetId: 'note-names',
			doneCount: 1
		});

		const complete = withCompletedTutorials(initial, [...GUIDED_PATH_TOPIC_IDS]);
		const result = deriveV2GuidedPath(contentCatalogV2, complete);
		expect(result).toMatchObject({
			state: 'complete',
			doneCount: GUIDED_PATH_TOPIC_IDS.length
		});
		expect(result.targetId).toBeUndefined();
		expect(getV2GuidedPathTarget(contentCatalogV2, complete)).toBeUndefined();
	});
});
