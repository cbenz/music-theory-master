import { getLocale, setLocale } from '#lib/paraglide/runtime.js';
import { createIndexedDbAdapter } from '#lib/persistence/indexed-db.ts';
import {
	completeRepresentationCollectionStep as completeRepresentationCollectionStepInData,
	completeTutorialStep as completeTutorialStepInData,
	contentCatalog,
	createInMemoryAdapter,
	failReviewItem as failReviewItemInData,
	loadUserData,
	importUserData as parseImportedUserData,
	passReviewItem as passReviewItemInData,
	getMiniQuizAnswers,
	recordExploreVisit as recordExploreVisitInData,
	recordRhythmTappingSession as recordRhythmTappingSessionInData,
	recordRepresentationCollectionQuizSession as recordRepresentationCollectionQuizSessionInData,
	recordQuizSession as recordQuizSessionInData,
	recordMixedQuizSession as recordMixedQuizSessionInData,
	recordCustomQuizSession as recordCustomQuizSessionInData,
	starCustomQuiz as starCustomQuizInData,
	unstarCustomQuiz as unstarCustomQuizInData,
	modifyStarredCustomQuiz as modifyStarredCustomQuizInData,
	setActiveQuizSession as setActiveQuizSessionInData,
	clearActiveQuizSession as clearActiveQuizSessionInData,
	saveUserData,
	setHideStaff as setHideStaffInData,
	setKeyboardNoteNames as setKeyboardNoteNamesInData,
	setMetronomeSound as setMetronomeSoundInData,
	setMetronomeVolume as setMetronomeVolumeInData,
	setNoteNaming as setNoteNamingInData,
	setTopicStatus as setTopicStatusInData,
	setMiniQuizAnswer as setMiniQuizAnswerInData,
	setUserDataLocale,
	toggleFavoriteTopic as toggleFavoriteTopicInData,
	skipRepresentationCollectionStep as skipRepresentationCollectionStepInData,
	skipTutorialStep as skipTutorialStepInData,
	visitRepresentationCollectionStep as visitRepresentationCollectionStepInData,
	visitTutorialStep as visitTutorialStepInData,
	type Locale,
	type MetronomeSoundId,
	type NoteNaming,
	type PersistenceAdapter,
	type RhythmTappingSessionInput,
	type UserData,
	type CompleteStepOptions,
	type ContentCatalog,
	type CustomQuizConfig,
	type QuizSession
} from '#lib/domain/index.ts';

class UserDataStore {
	data = $state<UserData | null>(null);
	ready = $state(false);
	storageUnavailable = $state(false);

	#adapter: PersistenceAdapter | null = null;
	#initPromise: Promise<void> | null = null;

	async init(): Promise<void> {
		if (this.ready) return;
		if (!this.#initPromise) {
			this.#initPromise = this.#load();
		}
		await this.#initPromise;
	}

	async #load(): Promise<void> {
		const locale = getLocale();
		try {
			const adapter = createIndexedDbAdapter();
			let loaded = await loadUserData(adapter, { locale });
			if (loaded.locale !== locale) {
				loaded = setUserDataLocale(loaded, locale);
				await saveUserData(adapter, loaded);
			}
			this.#adapter = adapter;
			this.data = loaded;
			this.ready = true;
		} catch {
			const adapter = createInMemoryAdapter();
			this.#adapter = adapter;
			this.data = await loadUserData(adapter, { locale });
			this.storageUnavailable = true;
			this.ready = true;
		}
	}

	async recordExploreVisit(exploreId: string): Promise<void> {
		await this.init();
		if (!this.data) return;
		this.data = recordExploreVisitInData(this.data, exploreId);
		await this.#persist();
	}

	async visitTutorialStep(topicId: string, stepId: string): Promise<void> {
		await this.init();
		if (!this.data) return;
		this.data = visitTutorialStepInData(contentCatalog, this.data, topicId, stepId);
		await this.#persist();
	}

	async completeTutorialStep(
		topicId: string,
		stepId: string,
		options: CompleteStepOptions = {}
	): Promise<void> {
		await this.init();
		if (!this.data) return;
		this.data = completeTutorialStepInData(contentCatalog, this.data, topicId, stepId, options);
		await this.#persist();
	}

	async skipTutorialStep(topicId: string, stepId: string): Promise<void> {
		await this.init();
		if (!this.data) return;
		this.data = skipTutorialStepInData(contentCatalog, this.data, topicId, stepId);
		await this.#persist();
	}

	async visitRepresentationCollectionStep(collectionId: string, stepId: string): Promise<void> {
		await this.init();
		if (!this.data) return;
		this.data = visitRepresentationCollectionStepInData(
			contentCatalog,
			this.data,
			collectionId,
			stepId
		);
		await this.#persist();
	}

	async completeRepresentationCollectionStep(
		collectionId: string,
		stepId: string,
		options: CompleteStepOptions = {}
	): Promise<void> {
		await this.init();
		if (!this.data) return;
		this.data = completeRepresentationCollectionStepInData(
			contentCatalog,
			this.data,
			collectionId,
			stepId,
			options
		);
		await this.#persist();
	}

	async skipRepresentationCollectionStep(collectionId: string, stepId: string): Promise<void> {
		await this.init();
		if (!this.data) return;
		this.data = skipRepresentationCollectionStepInData(
			contentCatalog,
			this.data,
			collectionId,
			stepId
		);
		await this.#persist();
	}

	async recordRepresentationCollectionQuizSession(session: QuizSession): Promise<void> {
		await this.init();
		if (!this.data) return;
		this.data = recordRepresentationCollectionQuizSessionInData(this.data, session);
		await this.#persist();
	}

	async recordQuizSession(catalog: ContentCatalog, session: QuizSession): Promise<void> {
		await this.init();
		if (!this.data) return;
		this.data = recordQuizSessionInData(catalog, this.data, session);
		await this.#persist();
	}

	async recordMixedQuizSession(session: QuizSession): Promise<void> {
		await this.init();
		if (!this.data) return;
		this.data = recordMixedQuizSessionInData(this.data, session);
		await this.#persist();
	}

	async recordCustomQuizSession(session: QuizSession): Promise<void> {
		await this.init();
		if (!this.data) return;
		this.data = recordCustomQuizSessionInData(this.data, session);
		await this.#persist();
	}

	async starCustomQuiz(config: CustomQuizConfig): Promise<void> {
		await this.init();
		if (!this.data) return;
		this.data = starCustomQuizInData(this.data, config);
		await this.#persist();
	}

	async unstarCustomQuiz(id: string): Promise<void> {
		await this.init();
		if (!this.data) return;
		this.data = unstarCustomQuizInData(this.data, id);
		await this.#persist();
	}

	async modifyStarredCustomQuiz(id: string, config: CustomQuizConfig): Promise<void> {
		await this.init();
		if (!this.data) return;
		this.data = modifyStarredCustomQuizInData(this.data, id, config);
		await this.#persist();
	}

	async setActiveQuizSession(session: QuizSession): Promise<void> {
		await this.init();
		if (!this.data) return;
		this.data = setActiveQuizSessionInData(this.data, session);
		await this.#persist();
	}

	async clearActiveQuizSession(): Promise<void> {
		await this.init();
		if (!this.data) return;
		this.data = clearActiveQuizSessionInData(this.data);
		await this.#persist();
	}

	getMiniQuizAnswers(scopeId: string, stepId: string): Record<string, unknown> {
		return this.data ? getMiniQuizAnswers(this.data, scopeId, stepId) : {};
	}

	async setMiniQuizAnswer(
		scopeId: string,
		stepId: string,
		questionId: string,
		answer: unknown
	): Promise<void> {
		await this.init();
		if (!this.data) return;
		this.data = setMiniQuizAnswerInData(this.data, scopeId, stepId, questionId, answer);
		await this.#persist();
	}

	async recordRhythmTappingSession(
		topicId: string,
		result: RhythmTappingSessionInput
	): Promise<void> {
		await this.init();
		if (!this.data) return;
		this.data = recordRhythmTappingSessionInData(contentCatalog, this.data, topicId, result);
		await this.#persist();
	}

	async passReviewItem(reviewItemId: string): Promise<void> {
		await this.init();
		if (!this.data) return;
		this.data = passReviewItemInData(this.data, reviewItemId, new Date().toISOString());
		await this.#persist();
	}

	async failReviewItem(reviewItemId: string): Promise<void> {
		await this.init();
		if (!this.data) return;
		this.data = failReviewItemInData(this.data, reviewItemId, new Date().toISOString());
		await this.#persist();
	}

	async setHideStaff(hideStaff: boolean): Promise<void> {
		await this.init();
		if (!this.data) return;
		this.data = setHideStaffInData(this.data, hideStaff);
		await this.#persist();
	}

	async setNoteNaming(noteNaming: NoteNaming): Promise<void> {
		await this.init();
		if (!this.data) return;
		this.data = setNoteNamingInData(this.data, noteNaming);
		await this.#persist();
	}

	async setKeyboardNoteNames(keyboardNoteNames: boolean): Promise<void> {
		await this.init();
		if (!this.data) return;
		this.data = setKeyboardNoteNamesInData(this.data, keyboardNoteNames);
		await this.#persist();
	}

	async setMetronomeSound(metronomeSound: MetronomeSoundId): Promise<void> {
		await this.init();
		if (!this.data) return;
		this.data = setMetronomeSoundInData(this.data, metronomeSound);
		await this.#persist();
	}

	async setMetronomeVolume(metronomeVolume: number): Promise<void> {
		await this.init();
		if (!this.data) return;
		this.data = setMetronomeVolumeInData(this.data, metronomeVolume);
		await this.#persist();
	}

	async setTopicStatus(
		topicId: string,
		status: 'not-started' | 'in-progress' | 'done'
	): Promise<void> {
		await this.init();
		if (!this.data) return;
		this.data = setTopicStatusInData(this.data, topicId, status);
		await this.#persist();
	}

	async toggleFavoriteTopic(topicId: string): Promise<void> {
		await this.init();
		if (!this.data) return;
		this.data = toggleFavoriteTopicInData(this.data, topicId);
		await this.#persist();
	}

	async switchLocale(locale: Locale): Promise<void> {
		await this.init();
		if (this.data) {
			this.data = setUserDataLocale(this.data, locale);
			await this.#persist();
		}
		await setLocale(locale);
	}

	async importData(raw: string): Promise<UserData> {
		await this.init();
		const imported = parseImportedUserData(raw);
		this.data = imported;
		await this.#persist();
		if (imported.locale !== getLocale()) {
			await setLocale(imported.locale);
		}
		return imported;
	}

	async #persist(): Promise<void> {
		if (!this.data || !this.#adapter) return;
		try {
			await saveUserData(this.#adapter, this.data);
		} catch {
			this.storageUnavailable = true;
		}
	}
}

export const userDataStore = new UserDataStore();
