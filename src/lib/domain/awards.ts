import { clone } from './shared';
import type { AwardTier, TopicAwardState, UserData } from './types';

export type AwardThreshold = {
	tier: AwardTier;
	threshold: number;
};

/** First-try correct streaks required for each per-Topic Award tier. */
export const AWARD_THRESHOLDS: readonly AwardThreshold[] = [
	{ tier: 'bronze', threshold: 10 },
	{ tier: 'silver', threshold: 20 },
	{ tier: 'gold', threshold: 30 },
	{ tier: 'platinum', threshold: 50 }
];

export type TopicAward = {
	streak: number;
	tier?: AwardTier;
	nextThreshold?: number;
};

const TIER_ORDER: readonly AwardTier[] = ['bronze', 'silver', 'gold', 'platinum'];

export function isAwardTier(value: unknown): value is AwardTier {
	return typeof value === 'string' && (TIER_ORDER as readonly string[]).includes(value);
}

function tierRank(tier: AwardTier | undefined): number {
	return tier ? TIER_ORDER.indexOf(tier) : -1;
}

function higherTier(
	left: AwardTier | undefined,
	right: AwardTier | undefined
): AwardTier | undefined {
	return tierRank(right) > tierRank(left) ? right : left;
}

/** Highest Award tier reached by a first-try correct streak. */
export function awardTierForStreak(streak: number): AwardTier | undefined {
	let earned: AwardTier | undefined;
	for (const entry of AWARD_THRESHOLDS) {
		if (streak >= entry.threshold) earned = entry.tier;
	}
	return earned;
}

/** Next Award threshold strictly above the current streak, if any. */
export function nextAwardThreshold(streak: number): number | undefined {
	return AWARD_THRESHOLDS.find((entry) => entry.threshold > streak)?.threshold;
}

/** Stored Award state of a Topic, normalised to an empty streak when absent. */
export function getTopicAward(data: UserData, topicId: string): TopicAwardState {
	const stored = data.topicAwards[topicId];
	if (!stored) return { streak: 0 };
	return {
		streak: stored.streak,
		...(stored.tier ? { tier: stored.tier } : {})
	};
}

/**
 * Derived Award view of a Topic: current streak, highest earned tier (kept
 * after a streak reset) and the next threshold still to reach.
 */
export function deriveTopicAward(data: UserData, topicId: string): TopicAward {
	const stored = getTopicAward(data, topicId);
	const tier = higherTier(stored.tier, awardTierForStreak(stored.streak));
	const nextThreshold = nextAwardThreshold(stored.streak);
	return {
		streak: stored.streak,
		...(tier ? { tier } : {}),
		...(nextThreshold !== undefined ? { nextThreshold } : {})
	};
}

/**
 * Applies the first-try correctness of a fixed Topic Quiz session in order:
 * correct answers extend the Topic streak and may unlock a higher Award,
 * while a wrong first attempt resets the streak (the earned Award stays).
 * Mixed, Section, collection, Review and Custom quiz entry points never call
 * this recorder.
 */
export function recordTopicAwardResults(
	data: UserData,
	topicId: string,
	firstAttemptResults: readonly boolean[]
): UserData {
	const next = clone(data);
	const stored = getTopicAward(next, topicId);
	let streak = stored.streak;
	let tier = higherTier(stored.tier, awardTierForStreak(streak));
	for (const correct of firstAttemptResults) {
		if (correct) {
			streak += 1;
			tier = higherTier(tier, awardTierForStreak(streak));
		} else {
			streak = 0;
		}
	}
	next.topicAwards = {
		...next.topicAwards,
		[topicId]: { streak, ...(tier ? { tier } : {}) }
	};
	return next;
}
