import type { TopicContentModule } from '#lib/domain/content-module.ts';
import topicPitch from './topics/note-pitch.ts';
import topic0 from './topics/frequency-to-note.ts';
import topic1 from './topics/note-to-frequency.ts';
import topic2 from './topics/note-representations.ts';
import topic3 from './topics/note-length.ts';
import topic4 from './topics/volume-nuances.ts';
import topic5 from './topics/note-names.ts';
import topic6 from './topics/note-names-world.ts';
import topic7 from './topics/staff-reading.ts';
import topic8 from './topics/frequency.ts';
import topic9 from './topics/sound-colour.ts';
import topic10 from './topics/sound-properties.ts';
import topic11 from './topics/volume.ts';
import topic12 from './topics/waveform.ts';
import topic13 from './topics/hearing-range.ts';
import topic14 from './topics/frequency-perception.ts';
import topic15 from './topics/simultaneous-frequencies.ts';
import topic16 from './topics/harmonics.ts';
import topic17 from './topics/strings.ts';
import topic18 from './topics/interference-beating.ts';
import topic19 from './topics/adsr-envelope.ts';
import topic20 from './topics/intervals.ts';
import topic21 from './topics/intervals-ratios.ts';
import topic22 from './topics/intervals-consonance.ts';
import topic23 from './topics/chords.ts';
import topic24 from './topics/chords-ratios.ts';
import topic25 from './topics/chords-consonance.ts';
import topic26 from './topics/note-duration.ts';
import topic27 from './topics/tempo-metronome.ts';
import topic28 from './topics/measures.ts';
import topic29 from './topics/rhythmic-values.ts';
import topic30 from './topics/rhythmic-notation.ts';
import topic31 from './topics/dotted-triplets.ts';
import topic32 from './topics/tapping-accuracy.ts';
import topic33 from './topics/major-scale.ts';
import topic34 from './topics/key-signatures.ts';
import topic35 from './topics/chords-in-a-key.ts';
import topic36 from './topics/cadences.ts';

export { contentSections } from './sections.ts';

export const topicContentModules: TopicContentModule[] = [
	topicPitch,
	topic0,
	topic1,
	topic2,
	topic3,
	topic4,
	topic5,
	topic6,
	topic7,
	topic8,
	topic9,
	topic10,
	topic11,
	topic12,
	topic13,
	topic14,
	topic15,
	topic16,
	topic17,
	topic18,
	topic19,
	topic20,
	topic21,
	topic22,
	topic23,
	topic24,
	topic25,
	topic26,
	topic27,
	topic28,
	topic29,
	topic30,
	topic31,
	topic32,
	topic33,
	topic34,
	topic35,
	topic36
];

export function getTopicContentModule(topicId: string): TopicContentModule | undefined {
	return topicContentModules.find((module) => module.id === topicId);
}
