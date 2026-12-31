import type { AcousticWaveform, EnvelopePresetId, LabPresetId, LabWaveformView } from './acoustics';
import type { Question } from './catalog';
import type { QuizSession } from './quiz';
import type { StarredCustomQuiz } from './custom-quiz';

export type Layer = 'physical' | 'psychoacoustic' | 'cultural';

export type CanonicalRepresentation =
	| 'staff'
	| 'keyboard'
	| 'piano-roll'
	| 'fretboard'
	| 'waveform'
	| 'spectrum'
	| 'chromatic-circle'
	| 'degrees'
	| 'solfege'
	| 'audio';

/** Legacy representation ids still accepted when migrating old user data. */
export type LegacyRepresentation = 'grid';

export type Representation = CanonicalRepresentation | LegacyRepresentation;

export type Locale = 'fr' | 'en';

export type RepresentationSpec = {
	default: Representation;
	allowed: Representation[];
};

export type ChoiceOption = {
	id: string;
	text?: string;
	messageKey?: string;
};

export type Answer = {
	type: string;
	value: unknown;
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
			mode?: 'timbre' | 'harmonics' | 'interference' | 'lab' | 'waveform' | 'noise';
			frequencyA?: number;
			frequencyB?: number;
			preset?: LabPresetId;
			views?: LabWaveformView[];
			oscillators?: Array<{
				id: string;
				frequency: number;
				amplitude: number;
				waveform: AcousticWaveform;
				phase: number;
			}>;
	  }
	| {
			kind: 'sound-properties';
			frequency?: number;
			amplitude?: number;
			waveform?: AcousticWaveform;
			showControls?: boolean;
	  }
	| {
			kind: 'hearing-range';
			frequency?: number;
	  }
	| {
			kind: 'string-experiment';
			fundamental?: number;
			stoppedFraction?: number;
	  }
	| {
			kind: 'envelope';
			attack?: number;
			decay?: number;
			sustain?: number;
			release?: number;
			frequency?: number;
			preset?: EnvelopePresetId;
			showControls?: boolean;
			loop?: boolean;
	  }
	| {
			kind: 'interval';
			mode?: 'identify' | 'construct';
			natureId?: string;
			rootNoteId?: string;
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

export type AwardTier = 'bronze' | 'silver' | 'gold' | 'platinum';

export type TopicAwardState = {
	/** Current streak of first-try correct answers in the fixed Topic Quiz. */
	streak: number;
	/** Highest Award tier earned on the Topic; kept after a streak reset. */
	tier?: AwardTier;
};

export type TutorialStepProgress = {
	reached: boolean;
	passed?: boolean;
	skipped?: boolean;
};

export type ReviewItem = {
	id: string;
	question: Question;
	intervalIndex: number;
	dueAt: string;
	lastResult?: 'pass' | 'fail';
};

export type NoteNaming = 'letters' | 'solfege';

export type MetronomeSoundId = 'click' | 'wood';

export type UserSettings = {
	hideStaff: boolean;
	noteNaming: NoteNaming;
	keyboardNoteNames: boolean;
	metronomeSound?: MetronomeSoundId;
	/** Metronome volume percentage, 0–100. Defaults to 80 when absent. */
	metronomeVolume?: number;
};

export type TutorialProgressState = {
	status: ProgressStatus;
	currentStepId?: string;
	steps: Record<string, TutorialStepProgress>;
	completedAtLeastOnce: boolean;
	completedAt?: string;
	lastPracticedAt?: string;
};

export type QuizStatsState = {
	status: ProgressStatus;
	attempts: number;
	successes: number;
	lastPracticedAt?: string;
	recentSessions: PracticeSession[];
	/** Best percentage score (0-100) across recorded sessions. */
	bestScore?: number;
	completedAtLeastOnce: boolean;
};

export type TopicProgressState = {
	topicId: string;
	/** Current status, possibly set manually; completion history stays separate. */
	status?: ProgressStatus;
	tutorial: TutorialProgressState;
	quiz: QuizStatsState;
};

export type QuestionSrsState = {
	questionId: string;
	intervalIndex: number;
	dueAt: string;
	lastResult?: 'pass' | 'fail';
	lastReviewedAt?: string;
};

export type ExploreVisit = {
	visited: true;
};

export type Favorites = {
	/** Starred Topic ids in the order they were starred. */
	topicIds: string[];
	/** Starred Custom quiz configurations with lightweight stats. */
	customQuizzes: StarredCustomQuiz[];
};

export type UserData = {
	version: number;
	locale: Locale;
	settings: UserSettings;
	/** Per-Topic progress: separate Tutorial state and Quiz stats. */
	topicProgress: Record<string, TopicProgressState>;
	/** Per-Section-quiz stats, keyed by Section quiz id. */
	sectionQuizProgress: Record<string, QuizStatsState>;
	/** Per-Topic Award streak and earned tier, keyed by Topic id. */
	topicAwards: Record<string, TopicAwardState>;
	/** One shared spaced-repetition state per Question id. */
	questionSrs: Record<string, QuestionSrsState>;
	/** Recorded visits of Explore activities. */
	exploreVisits: Record<string, ExploreVisit>;
	reviewItems: ReviewItem[];
	/** Tutorial mini-quiz answers kept for review, keyed by tutorial scope and step. */
	miniQuizAnswers: Record<string, Record<string, Record<string, unknown>>>;
	/** Starred Topics and future Custom quiz favorites. */
	favorites: Favorites;
	/** Active Quiz session persisted for reload. */
	activeQuizSession?: QuizSession | null;
};
