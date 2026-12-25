import { getLocale, setLocale } from '#lib/paraglide/runtime.js';
import { createIndexedDbAdapter } from '#lib/persistence/indexed-db.ts';
import {
	completeV2RepresentationCollectionStep as completeV2RepresentationCollectionStepInData,
	completeV2TutorialStep as completeV2TutorialStepInData,
	contentCatalogV2,
	createInMemoryAdapter,
	failReviewItem as failReviewItemInData,
	loadUserData,
	importUserData as parseImportedUserData,
	passReviewItem as passReviewItemInData,
	pinQuestion as pinQuestionInData,
	getV2MiniQuizAnswers,
	recordV2ExploreVisit as recordV2ExploreVisitInData,
	recordRhythmTappingSession as recordRhythmTappingSessionInData,
	recordV2RepresentationCollectionQuizSession as recordV2RepresentationCollectionQuizSessionInData,
	recordV2QuizSession as recordV2QuizSessionInData,
	recordV2MixedQuizSession as recordV2MixedQuizSessionInData,
	saveUserData,
	setHideStaff as setHideStaffInData,
	setKeyboardNoteNames as setKeyboardNoteNamesInData,
	setNoteNaming as setNoteNamingInData,
	setTopicStatus as setTopicStatusInData,
	setV2MiniQuizAnswer as setV2MiniQuizAnswerInData,
	setUserDataLocale,
	skipV2RepresentationCollectionStep as skipV2RepresentationCollectionStepInData,
	skipV2TutorialStep as skipV2TutorialStepInData,
	visitV2RepresentationCollectionStep as visitV2RepresentationCollectionStepInData,
	visitV2TutorialStep as visitV2TutorialStepInData,
	unpinQuestion as unpinQuestionInData,
	type Locale,
	type NoteNaming,
	type PersistenceAdapter,
	type RhythmTappingSessionInput,
	type UserData,
	type V2CompleteStepOptions,
	type V2ContentCatalog,
	type V2Question,
	type V2QuizSession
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

	async recordV2ExploreVisit(exploreId: string): Promise<void> {
		await this.init();
		if (!this.data) return;
		this.data = recordV2ExploreVisitInData(this.data, exploreId);
		await this.#persist();
	}

	async visitV2TutorialStep(topicId: string, stepId: string): Promise<void> {
		await this.init();
		if (!this.data) return;
		this.data = visitV2TutorialStepInData(contentCatalogV2, this.data, topicId, stepId);
		await this.#persist();
	}

	async completeV2TutorialStep(
		topicId: string,
		stepId: string,
		options: V2CompleteStepOptions = {}
	): Promise<void> {
		await this.init();
		if (!this.data) return;
		this.data = completeV2TutorialStepInData(contentCatalogV2, this.data, topicId, stepId, options);
		await this.#persist();
	}

	async skipV2TutorialStep(topicId: string, stepId: string): Promise<void> {
		await this.init();
		if (!this.data) return;
		this.data = skipV2TutorialStepInData(contentCatalogV2, this.data, topicId, stepId);
		await this.#persist();
	}

	async visitV2RepresentationCollectionStep(collectionId: string, stepId: string): Promise<void> {
		await this.init();
		if (!this.data) return;
		this.data = visitV2RepresentationCollectionStepInData(
			contentCatalogV2,
			this.data,
			collectionId,
			stepId
		);
		await this.#persist();
	}

	async completeV2RepresentationCollectionStep(
		collectionId: string,
		stepId: string,
		options: V2CompleteStepOptions = {}
	): Promise<void> {
		await this.init();
		if (!this.data) return;
		this.data = completeV2RepresentationCollectionStepInData(
			contentCatalogV2,
			this.data,
			collectionId,
			stepId,
			options
		);
		await this.#persist();
	}

	async skipV2RepresentationCollectionStep(collectionId: string, stepId: string): Promise<void> {
		await this.init();
		if (!this.data) return;
		this.data = skipV2RepresentationCollectionStepInData(
			contentCatalogV2,
			this.data,
			collectionId,
			stepId
		);
		await this.#persist();
	}

	async recordV2RepresentationCollectionQuizSession(session: V2QuizSession): Promise<void> {
		await this.init();
		if (!this.data) return;
		this.data = recordV2RepresentationCollectionQuizSessionInData(this.data, session);
		await this.#persist();
	}

	async recordV2QuizSession(catalog: V2ContentCatalog, session: V2QuizSession): Promise<void> {
		await this.init();
		if (!this.data) return;
		this.data = recordV2QuizSessionInData(catalog, this.data, session);
		await this.#persist();
	}

	async recordV2MixedQuizSession(session: V2QuizSession): Promise<void> {
		await this.init();
		if (!this.data) return;
		this.data = recordV2MixedQuizSessionInData(this.data, session);
		await this.#persist();
	}

	getV2MiniQuizAnswers(scopeId: string, stepId: string): Record<string, unknown> {
		return this.data ? getV2MiniQuizAnswers(this.data, scopeId, stepId) : {};
	}

	async setV2MiniQuizAnswer(
		scopeId: string,
		stepId: string,
		questionId: string,
		answer: unknown
	): Promise<void> {
		await this.init();
		if (!this.data) return;
		this.data = setV2MiniQuizAnswerInData(this.data, scopeId, stepId, questionId, answer);
		await this.#persist();
	}

	async recordRhythmTappingSession(
		topicId: string,
		result: RhythmTappingSessionInput
	): Promise<void> {
		await this.init();
		if (!this.data) return;
		this.data = recordRhythmTappingSessionInData(contentCatalogV2, this.data, topicId, result);
		await this.#persist();
	}

	async pinQuestion(question: V2Question): Promise<void> {
		await this.init();
		if (!this.data) return;
		this.data = pinQuestionInData(this.data, question);
		await this.#persist();
	}

	async unpinQuestion(pinnedId: string): Promise<void> {
		await this.init();
		if (!this.data) return;
		this.data = unpinQuestionInData(this.data, pinnedId);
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

	async setTopicStatus(
		topicId: string,
		status: 'not-started' | 'in-progress' | 'done'
	): Promise<void> {
		await this.init();
		if (!this.data) return;
		this.data = setTopicStatusInData(this.data, topicId, status);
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
