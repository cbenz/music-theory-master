export type Layer = 'physical' | 'psychoacoustic' | 'cultural';

export type LayerName = Layer;

export type LayerFilter = Layer | 'all';

export type Skill =
	| 'identify'
	| 'construct'
	| 'compare'
	| 'dictate'
	| 'sing'
	| 'fix'
	| (string & Record<never, never>);

export type CanonicalRepresentation =
	| 'staff'
	| 'keyboard'
	| 'grid'
	| 'fretboard'
	| 'waveform'
	| 'spectrum'
	| 'chromatic-circle'
	| 'degrees'
	| 'solfege'
	| 'audio';

/** Legacy representation ids still accepted in existing v1 content and data. */
export type LegacyRepresentation = 'piano-roll';

export type Representation = CanonicalRepresentation | LegacyRepresentation;

export type Locale = 'fr' | 'en';

export type RepresentationSpec = {
	default: Representation;
	allowed: Representation[];
};

export type Topic = {
	id: string;
	parentId?: string;
	title: string;
	titleKey?: string;
	layers: Layer[];
	tradition?: string;
};

export type ChoiceOption = {
	id: string;
	text: string;
	messageKey?: string;
};

export type ChoiceQuestionPayload = {
	options: ChoiceOption[];
};

export type Statement = {
	text?: string;
	messageKey?: string;
	representation?: Representation;
	payload?: unknown;
};

export type Answer = {
	type: string;
	value: unknown;
};

export type Question = {
	id: string;
	topicId: string;
	layer: Layer;
	tradition?: string;
	skill?: Skill;
	statement: Statement;
	expectedAnswer: Answer;
	representations: RepresentationSpec;
	parameters?: Record<string, unknown>;
};

export type QuestionGeneratorContext = {
	topicId: string;
	skill?: Skill;
	level?: number;
	seed?: number;
	count?: number;
};

export type QuestionGenerator = (context: QuestionGeneratorContext) => Question[];

export type MiniQuiz = {
	questions: Question[];
	allowSkip: true;
};

export type Block =
	| { kind: 'text'; content: string; messageKey?: string }
	| { kind: 'oscillator'; frequency?: number; minFrequency?: number; maxFrequency?: number }
	| { kind: 'audio'; frequency?: number; note?: string }
	| { kind: 'keyboard'; highlightedNotes?: string[] }
	| { kind: 'staff'; notes?: string[] }
	| { kind: 'note'; noteId: string }
	| { kind: 'chord'; symbol?: string }
	| { kind: 'interactive'; componentId: string; props?: Record<string, unknown> }
	| {
			kind: 'sound-lab';
			mode?: 'timbre' | 'harmonics' | 'interference';
			frequencyA?: number;
			frequencyB?: number;
	  }
	| {
			kind: 'interval';
			mode?: 'identify' | 'construct';
			natureId?: string;
			rootNoteId?: string;
	  };

export type Step = {
	id: string;
	blocks: Block[];
	miniQuiz?: MiniQuiz;
};

export type TutorialActivity = {
	kind: 'tutorial';
	id: string;
	topicId: string;
	layer: Layer;
	tradition?: string;
	titleKey?: string;
	descriptionKey?: string;
	level: number;
	steps: Step[];
	representations: RepresentationSpec;
	requiresNotation: boolean;
};

export type QuizActivity = {
	kind: 'quiz';
	id: string;
	topicId: string;
	layer: Layer;
	tradition?: string;
	titleKey?: string;
	descriptionKey?: string;
	skill?: Skill;
	level?: number;
	recap?: boolean;
	generator: QuestionGenerator;
	representations: RepresentationSpec;
	requiresNotation: boolean;
};

export type ExploreActivity = {
	kind: 'explore';
	id: string;
	topicId: string;
	layer: Layer;
	tradition?: string;
	titleKey?: string;
	descriptionKey?: string;
	toolId: string;
	representations: RepresentationSpec;
	requiresNotation: false;
};

export type Activity = TutorialActivity | QuizActivity | ExploreActivity;

export type ActivityKind = Activity['kind'];

export type Series =
	{ topicId: string; kind: 'tutorial' } | { topicId: string; kind: 'quiz'; skill: Skill };

export type ContentCatalog = {
	topics: Topic[];
	activities: Activity[];
};

export type ValidationIssue = {
	code: string;
	message: string;
	path?: string;
};

export type PracticeSession = {
	at: string;
	score: number;
	total: number;
};

export type ProgressStatus = 'not-started' | 'in-progress' | 'done';

export type ActivityStatus = ProgressStatus | 'visited';

export type TopicProgress = {
	status: ProgressStatus;
	completed: number;
	total: number;
};

export type TutorialStepProgress = {
	reached: boolean;
	passed?: boolean;
	skipped?: boolean;
};

export type ProgressRecord = {
	activityId: string;
	status?: ProgressStatus;
	attempts?: number;
	successes?: number;
	lastPracticedAt?: string;
	recentSessions?: PracticeSession[];
	tutorialStepId?: string;
	tutorialSteps?: Record<string, TutorialStepProgress>;
	visited?: boolean;
};

export type ReviewItem = {
	id: string;
	question: Question;
	intervalIndex: number;
	dueAt: string;
	lastResult?: 'pass' | 'fail';
};

export type PinnedQuestion = {
	id: string;
	question: Question;
	pinnedAt: string;
};

export type UserSettings = {
	hideStaff: boolean;
};

export type UserData = {
	version: number;
	locale: Locale;
	settings: UserSettings;
	progress: Record<string, ProgressRecord>;
	reviewItems: ReviewItem[];
	pinnedQuestions: PinnedQuestion[];
};
