import { getTopic, type ContentCatalog, type Topic } from './catalog';
import { deriveTopicCompletion } from './completion';
import { clone } from './shared';
import type { ProgressStatus, UserData } from './types';

export type FavoriteStatusFilter = 'all' | ProgressStatus;

export type TopicListFilter = {
	favoritesOnly: boolean;
	status: FavoriteStatusFilter;
};

export const DEFAULT_TOPIC_FILTER: TopicListFilter = {
	favoritesOnly: false,
	status: 'all'
};

export function getFavoriteTopicIds(data: UserData): string[] {
	return [...data.favorites.topicIds];
}

export function isFavoriteTopic(data: UserData, topicId: string): boolean {
	return data.favorites.topicIds.includes(topicId);
}

export function starFavoriteTopic(data: UserData, topicId: string): UserData {
	const id = topicId.trim();
	if (id.length === 0) throw new Error('Topic id is required');
	if (isFavoriteTopic(data, id)) return clone(data);
	return {
		...clone(data),
		favorites: {
			topicIds: [...data.favorites.topicIds, id],
			customQuizzes: data.favorites.customQuizzes.map((quiz) => clone(quiz))
		}
	};
}

export function unstarFavoriteTopic(data: UserData, topicId: string): UserData {
	const id = topicId.trim();
	if (id.length === 0) throw new Error('Topic id is required');
	return {
		...clone(data),
		favorites: {
			topicIds: data.favorites.topicIds.filter((item) => item !== id),
			customQuizzes: data.favorites.customQuizzes.map((quiz) => clone(quiz))
		}
	};
}

export function toggleFavoriteTopic(data: UserData, topicId: string): UserData {
	return isFavoriteTopic(data, topicId)
		? unstarFavoriteTopic(data, topicId)
		: starFavoriteTopic(data, topicId);
}

export function listFavoriteTopics(catalog: ContentCatalog, data: UserData): Topic[] {
	const topics: Topic[] = [];
	for (const topicId of data.favorites.topicIds) {
		const topic = getTopic(catalog, topicId);
		if (topic) topics.push(topic);
	}
	return topics;
}

export function matchesTopicFilter(
	data: UserData,
	topicId: string,
	filter: TopicListFilter,
	status: ProgressStatus = deriveTopicCompletion(data, topicId).status
): boolean {
	if (filter.favoritesOnly && !isFavoriteTopic(data, topicId)) return false;
	if (filter.status !== 'all' && status !== filter.status) return false;
	return true;
}

export function filterTopicsByFavoriteAndStatus<T extends { id: string }>(
	data: UserData,
	topics: T[],
	filter: TopicListFilter
): T[] {
	return topics.filter((topic) => matchesTopicFilter(data, topic.id, filter));
}
