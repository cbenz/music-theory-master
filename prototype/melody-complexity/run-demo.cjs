#!/usr/bin/env node
/*
 * Throwaway prototype runner: extracts the pure terrain module embedded in
 * index.html, prints a readable difficulty curve and melody examples, and
 * checks the realism and enharmony invariants. Exits non-zero on failure.
 *
 * Run from the repository root:
 *   node prototype/melody-complexity/run-demo.cjs
 */
'use strict';

const fs = require('node:fs');
const path = require('node:path');

const htmlPath = path.join(__dirname, 'index.html');
const html = fs.readFileSync(htmlPath, 'utf8');
const match = html.match(/<script id="terrain-module">([\s\S]*?)<\/script>/);
if (!match) {
	console.error('terrain-module script not found in index.html');
	process.exit(1);
}
const moduleShim = { exports: {} };
// Execute the exact UMD module the browser page loads.
new Function('module', 'exports', match[1])(moduleShim, moduleShim.exports);
const T = moduleShim.exports;

const failures = [];
function check(condition, message) {
	if (!condition) failures.push(message);
}

const base = { seed: 7, scaleSeed: 3, policy: 'key', octaves: 1 };
const levels = [0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100];

function row(values, widths) {
	return values
		.map((value, index) => String(value).padEnd(widths[index] ?? 0))
		.join(' ');
}

console.log('Melody difficulty terrain — prototype runner\n');

// 1. Determinism and realism across a broad sample.
let generated = 0;
for (const mode of ['natural', 'scale']) {
	for (const octaves of [1, 2]) {
		for (const beats of [undefined, 4, 8, 16]) {
			for (let target = 0; target <= 100; target += 10) {
				for (let seed = 1; seed <= 6; seed += 1) {
					const options = { ...base, mode, octaves, beats, seed, target };
					const first = T.generateMelody(options);
					const second = T.generateMelody(options);
					generated += 1;
					check(
						JSON.stringify(first.difficulty) === JSON.stringify(second.difficulty),
						`non-deterministic difficulty for ${JSON.stringify(options)}`
					);
					const issues = T.validateRealism(first);
					check(
						issues.length === 0,
						`realism violation for ${JSON.stringify(options)}: ${issues.join('; ')}`
					);
					check(
						first.notes.length === first.beats,
						`note count mismatch for ${JSON.stringify(options)}`
					);
					check(
						first.notes.every(
							(note) => note.midi >= first.scale.lowMidi && note.midi <= first.scale.highMidi
						),
						`note outside register for ${JSON.stringify(options)}`
					);
					if (mode === 'scale') {
						check(
							first.notes.every((note) => first.scale.scalePcs.includes(note.pc)),
							`scale note outside drawn scale for ${JSON.stringify(options)}`
						);
					}
				}
			}
		}
	}
}
console.log(`Checked ${generated} generated melodies against the realism rules.`);

// 2. Difficulty curve in scale mode (and natural mode ceiling).
console.log('\n=== Difficulty curve: auto length (walking the terrain) ===');
const widths = [8, 10, 10, 7, 14, 22];
console.log(row(['target', 'measured', 'diff', 'beats', 'scale', 'mean interval'], widths));
console.log(row(['------', '--------', '----', '-----', '-----', '-------------'], widths));
const curvature = [];
for (const target of levels) {
	const melody = T.generateMelody({ ...base, mode: 'scale', target });
	curvature.push(melody.difficulty.score);
	console.log(
		row(
			[
				target,
				melody.difficulty.score.toFixed(1),
				(melody.difficulty.score - target).toFixed(1),
				melody.beats,
				T.describeScale(melody.scale).label,
				melody.difficulty.features.meanInterval.toFixed(1) + ' st'
			],
			widths
		)
	);
}
check(
	curvature[curvature.length - 1] - curvature[0] > 60,
	`difficulty curve span too narrow: ${curvature[0]} -> ${curvature[curvature.length - 1]}`
);

console.log('\n=== Same-length check: fixed 8 beats, natural vs random scale ===');
console.log(row(['target', 'natural', 'scale'], [8, 10, 10]));
for (const target of [10, 30, 50, 70, 90]) {
	const natural = T.generateMelody({ ...base, mode: 'natural', beats: 8, target });
	const scale = T.generateMelody({ ...base, mode: 'scale', beats: 8, target });
	console.log(
		row(
			[target, natural.difficulty.score.toFixed(1), scale.difficulty.score.toFixed(1)],
			[8, 10, 10]
		)
	);
}
const fixedLow = T.generateMelody({ ...base, mode: 'scale', beats: 8, target: 10 });
const fixedHigh = T.generateMelody({ ...base, mode: 'scale', beats: 8, target: 90 });
check(
	fixedHigh.difficulty.score - fixedLow.difficulty.score > 25,
	'fixed-length melodies do not vary enough in difficulty'
);

// 3. Readable examples with terrain shapes.
console.log('\n=== Example melodies (scale mode, seed 7, scale seed 3) ===');
for (const target of [10, 30, 50, 70, 90]) {
	const melody = T.generateMelody({ ...base, mode: 'scale', target });
	const notes = melody.notes.map((note) => note.id).join(' ');
	const shapes = melody.shapes.join(' | ');
	console.log(
		`Target ${String(target).padStart(3)} -> measured ${melody.difficulty.score.toFixed(1)} (${melody.beats} beats, ${T.describeScale(melody.scale).label})`
	);
	console.log(`  notes:  ${notes}`);
	console.log(`  shapes: ${shapes}`);
}

// 4. Piano roll rows: 12 chromatic rows in scale mode, 7 natural rows in natural mode.
const scaleMelody = T.generateMelody({ ...base, mode: 'scale', target: 50 });
const naturalMelody = T.generateMelody({ ...base, mode: 'natural', target: 50 });
const chromaticRows = T.buildPianoRollRows({
	scale: scaleMelody.scale,
	mode: 'scale',
	policy: 'key'
});
const naturalRows = T.buildPianoRollRows({
	scale: naturalMelody.scale,
	mode: 'natural',
	policy: 'key'
});
check(chromaticRows.length === 12, `expected 12 chromatic rows, got ${chromaticRows.length}`);
check(naturalRows.length === 7, `expected 7 natural rows, got ${naturalRows.length}`);
check(
	new Set(chromaticRows.map((r) => r.midi)).size === 12 &&
		new Set(chromaticRows.map((r) => r.id)).size === 12,
	'chromatic rows do not cover 12 unique pitches and ids'
);
console.log('\n=== Piano roll rows, octave 4, key-aware spelling ===');
console.log(`scale mode (${T.describeScale(scaleMelody.scale).label}):`);
console.log(
	chromaticRows
		.slice()
		.sort((a, b) => a.midi - b.midi)
		.map((r) => `${r.id}${r.inScale ? '*' : ''}`)
		.join(' ')
);
console.log('natural mode (C major):');
console.log(
	naturalRows
		.slice()
		.sort((a, b) => a.midi - b.midi)
		.map((r) => r.id)
		.join(' ')
);
console.log('(* marks a note inside the drawn scale)');

// 5. Enharmonic spelling options and evaluation trade-offs.
const enharmonicMelody = T.generateMelody({
	...base,
	mode: 'scale',
	scaleSeed: 6,
	target: 50
});
console.log(
	`\n=== Enharmony on ${T.describeScale(enharmonicMelody.scale).label} (key ${enharmonicMelody.scale.keyName} major) ===`
);
console.log(row(['pc', 'sharp', 'flat', 'key-aware', 'in scale'], [4, 8, 8, 10, 8]));
for (let pc = 0; pc < 12; pc += 1) {
	const sharp = T.midiInfo(60 + pc, 'sharp', enharmonicMelody.scale).name;
	const flat = T.midiInfo(60 + pc, 'flat', enharmonicMelody.scale).name;
	const key = T.midiInfo(60 + pc, 'key', enharmonicMelody.scale).name;
	console.log(
		row(
			[pc, sharp, flat, key, enharmonicMelody.scale.scalePcs.includes(pc) ? 'yes' : 'no'],
			[4, 8, 8, 10, 8]
		)
	);
}
const keyAwareIds = T.answerFromMelody(enharmonicMelody, 'key').map((n) => n.id);
const sharpIds = T.respellAnswer(enharmonicMelody, 'sharp').map((n) => n.id);
const flatIds = T.respellAnswer(enharmonicMelody, 'flat').map((n) => n.id);
check(
	keyAwareIds.join(' ') !== sharpIds.join(' ') || keyAwareIds.join(' ') !== flatIds.join(' '),
	'key-aware spelling never differs from sharp/flat on an accidental-heavy scale'
);
const expected = T.answerFromMelody(enharmonicMelody, 'key');
const altAnswer = T.respellAnswer(enharmonicMelody, 'flat');
const strictSame = T.evaluateAnswer(expected, T.respellAnswer(enharmonicMelody, 'key'), {
	strategy: 'spelling'
});
const strictAlt = T.evaluateAnswer(expected, altAnswer, { strategy: 'spelling' });
const pitchSame = T.evaluateAnswer(expected, altAnswer, { strategy: 'pitch' });
const wrongOctave = expected.map((note, index) =>
	index === 0 ? { ...note, id: `${note.name}${note.octave + 1}`, midi: note.midi + 12 } : note
);
const pitchWrongOctave = T.evaluateAnswer(expected, wrongOctave, { strategy: 'pitch' });
const classWrongOctave = T.evaluateAnswer(expected, wrongOctave, { strategy: 'pitch-class' });

check(strictSame.correct === true, 'strict spelling should accept identical spelling');
check(strictAlt.correct === false, 'strict spelling should reject enharmonic respelling');
check(pitchSame.correct === true, 'pitch evaluation should accept enharmonic respelling');
check(pitchWrongOctave.correct === false, 'pitch evaluation should reject a wrong octave');
check(classWrongOctave.correct === true, 'pitch-class evaluation should ignore the octave');

console.log('\nEvaluation matrix on the same melody:');
console.log(`  expected ids (key-aware): ${expected.map((n) => n.id).join(' ')}`);
console.log(`  respelled ids (flat):     ${altAnswer.map((n) => n.id).join(' ')}`);
console.log(
	`  spelling + respelled:  ${strictAlt.correct ? 'accept' : 'reject'}  (strict rejects a correct sounding pitch)`
);
console.log(
	`  pitch + respelled:     ${pitchSame.correct ? 'accept' : 'reject'}  (recommended)`
);
console.log(
	`  pitch + wrong octave:  ${pitchWrongOctave.correct ? 'accept' : 'reject'}`
);
console.log(
	`  pitch-class + wrong octave: ${classWrongOctave.correct ? 'accept' : 'reject'}  (too permissive for piano roll)`
);

console.log('\n=== Summary ===');
if (failures.length > 0) {
	for (const failure of failures) console.error(`FAIL: ${failure}`);
	console.error(`\n${failures.length} check(s) failed.`);
	process.exit(1);
}
console.log(`All checks passed (${generated} melodies, realism, fixed-length span, rows, enharmony).`);
