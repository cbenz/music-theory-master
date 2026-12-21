import { describe, expect, it } from 'vitest';
import {
	contentCatalog,
	deriveTopicLayers,
	filterActivitiesByLayer,
	filterTopicsByLayer,
	getActivity,
	getTopicActivities,
	validateCatalog,
	type Activity,
	type ContentCatalog,
	type Topic
} from './index';

const activity = (overrides: Partial<Activity> & Pick<Activity, 'id' | 'topicId' | 'layer'>) =>
	({
		kind: 'explore',
		toolId: 'tool',
		representations: { default: 'audio', allowed: ['audio'] },
		requiresNotation: false,
		...overrides
	}) as Activity;

describe('layers', () => {
	it('tags every shipped activity with an explicit primary layer', () => {
		expect(contentCatalog.activities.length).toBeGreaterThan(0);
		for (const item of contentCatalog.activities) {
			expect(['physical', 'psychoacoustic', 'cultural']).toContain(item.layer);
		}
		expect(getActivity(contentCatalog, 'explore-frequency')).toMatchObject({
			layer: 'physical'
		});
	});

	it('aggregates topic layers from its activities and descendants in canonical order', () => {
		const topics: Topic[] = [
			{ id: 'root', title: 'Root', layers: [] },
			{ id: 'child', parentId: 'root', title: 'Child', layers: [] },
			{ id: 'grandchild', parentId: 'child', title: 'Grandchild', layers: [] },
			{ id: 'empty', title: 'Empty', layers: [] }
		];
		const catalog: ContentCatalog = {
			topics,
			activities: [
				activity({ id: 'a1', topicId: 'root', layer: 'cultural' }),
				activity({ id: 'a2', topicId: 'grandchild', layer: 'physical' }),
				activity({ id: 'a3', topicId: 'child', layer: 'psychoacoustic' }),
				activity({ id: 'a4', topicId: 'child', layer: 'cultural' })
			]
		};

		expect(deriveTopicLayers(catalog, 'grandchild')).toEqual(['physical']);
		expect(deriveTopicLayers(catalog, 'child')).toEqual(['physical', 'psychoacoustic', 'cultural']);
		expect(deriveTopicLayers(catalog, 'root')).toEqual(['physical', 'psychoacoustic', 'cultural']);
		expect(deriveTopicLayers(catalog, 'empty')).toEqual([]);
		expect(deriveTopicLayers(catalog, 'missing')).toEqual([]);
	});

	it('filters activities and child topics by layer, keeping all when the filter is all', () => {
		const topics: Topic[] = [
			{ id: 'root', title: 'Root', layers: [] },
			{ id: 'physical-child', parentId: 'root', title: 'Physical', layers: [] },
			{ id: 'cultural-child', parentId: 'root', title: 'Cultural', layers: [] },
			{ id: 'mixed-child', parentId: 'root', title: 'Mixed', layers: [] }
		];
		const catalog: ContentCatalog = {
			topics,
			activities: [
				activity({ id: 'root-physical', topicId: 'root', layer: 'physical' }),
				activity({ id: 'root-cultural', topicId: 'root', layer: 'cultural' }),
				activity({ id: 'child-physical', topicId: 'physical-child', layer: 'physical' }),
				activity({ id: 'child-cultural', topicId: 'cultural-child', layer: 'cultural' }),
				activity({ id: 'child-mixed', topicId: 'mixed-child', layer: 'psychoacoustic' })
			]
		};

		expect(filterActivitiesByLayer(catalog, 'root', 'all').map((item) => item.id)).toEqual([
			'root-physical',
			'root-cultural'
		]);
		expect(filterActivitiesByLayer(catalog, 'root', 'physical').map((item) => item.id)).toEqual([
			'root-physical'
		]);
		expect(filterActivitiesByLayer(catalog, 'root', 'cultural').map((item) => item.id)).toEqual([
			'root-cultural'
		]);
		expect(filterActivitiesByLayer(catalog, 'root', 'psychoacoustic')).toEqual([]);

		expect(
			filterTopicsByLayer(
				catalog,
				catalog.topics.filter((t) => t.parentId === 'root'),
				'all'
			).map((topic) => topic.id)
		).toEqual(['physical-child', 'cultural-child', 'mixed-child']);
		expect(
			filterTopicsByLayer(
				catalog,
				catalog.topics.filter((t) => t.parentId === 'root'),
				'physical'
			).map((topic) => topic.id)
		).toEqual(['physical-child']);
		expect(
			filterTopicsByLayer(
				catalog,
				catalog.topics.filter((t) => t.parentId === 'root'),
				'cultural'
			).map((topic) => topic.id)
		).toEqual(['cultural-child']);
		expect(
			filterTopicsByLayer(
				catalog,
				catalog.topics.filter((t) => t.parentId === 'root'),
				'psychoacoustic'
			).map((topic) => topic.id)
		).toEqual(['mixed-child']);
	});

	it('ships cultural content labelled with the Western common-practice tradition', () => {
		const cultural = contentCatalog.activities.filter(
			(item) => item.layer === 'cultural' && item.tradition === 'western-common-practice'
		);
		expect(cultural.length).toBeGreaterThan(0);
		expect(getTopicActivities(contentCatalog, 'note-names').length).toBeGreaterThan(0);
		expect(deriveTopicLayers(contentCatalog, 'notes-notation')).toContain('cultural');
	});

	it('validates tradition labels: cultural only, non-empty, and extensible to any tradition', () => {
		const topics: Topic[] = [{ id: 't', title: 'Topic', layers: [] }];
		const valid = (tradition: string, layer: Activity['layer'] = 'cultural'): ContentCatalog => ({
			topics,
			activities: [activity({ id: 'a', topicId: 't', layer, tradition })]
		});

		expect(validateCatalog(valid('western-common-practice'))).toEqual([]);
		expect(validateCatalog(valid('maqam-arab'))).toEqual([]);
		expect(
			validateCatalog(valid('western-common-practice', 'physical')).map((i) => i.code)
		).toContain('tradition-requires-cultural-layer');
		expect(validateCatalog(valid('   ')).map((i) => i.code)).toContain('invalid-tradition');
	});
});
