#!/usr/bin/env node
/*
 * Runner du prototype jetable : extrait le module de terrain pur intégré à
 * index.html, affiche la courbe de difficulté et des exemples de mélodies,
 * puis vérifie les invariants de réalisme et d'enharmonie. Sort en erreur si
 * un contrôle échoue.
 *
 * À lancer depuis la racine du dépôt :
 *   node prototype/melody-complexity/run-demo.cjs
 */
'use strict';

const fs = require('node:fs');
const path = require('node:path');

const htmlPath = path.join(__dirname, 'index.html');
const html = fs.readFileSync(htmlPath, 'utf8');
const match = html.match(/<script id="terrain-module">([\s\S]*?)<\/script>/);
if (!match) {
	console.error('script terrain-module introuvable dans index.html');
	process.exit(1);
}
const moduleShim = { exports: {} };
// Exécute exactement le module UMD chargé par la page du navigateur.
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

console.log('Terrain de difficulté des mélodies — runner du prototype\n');

// 1. Déterminisme et réalisme sur un large échantillon.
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
console.log(`${generated} mélodies générées vérifiées contre les règles de réalisme.`);

// 2. Courbe de difficulté en mode gamme (et plafond du mode notes naturelles).
console.log('\n=== Courbe de difficulté : longueur auto (parcours du terrain) ===');
const widths = [8, 10, 10, 7, 14, 22];
console.log(row(['cible', 'mesuré', 'écart', 'temps', 'gamme', 'intervalle moy.'], widths));
console.log(row(['-----', '------', '-----', '-----', '-----', '--------------'], widths));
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
				melody.difficulty.features.meanInterval.toFixed(1) + ' dt'
			],
			widths
		)
	);
}
check(
	curvature[curvature.length - 1] - curvature[0] > 60,
	`difficulty curve span too narrow: ${curvature[0]} -> ${curvature[curvature.length - 1]}`
);

console.log('\n=== Comparaison à longueur fixe : 8 temps, notes naturelles vs gamme aléatoire ===');
console.log(row(['cible', 'naturelles', 'gamme'], [8, 10, 10]));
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

// 3. Exemples lisibles avec les formes de terrain.
console.log('\n=== Exemples de mélodies (mode gamme, graine 7, graine de gamme 3) ===');
for (const target of [10, 30, 50, 70, 90]) {
	const melody = T.generateMelody({ ...base, mode: 'scale', target });
	const notes = melody.notes.map((note) => note.id).join(' ');
	const shapes = melody.shapes.join(' | ');
	console.log(
		`Cible ${String(target).padStart(3)} -> mesuré ${melody.difficulty.score.toFixed(1)} (${melody.beats} temps, ${T.describeScale(melody.scale).label})`
	);
	console.log(`  notes : ${notes}`);
	console.log(`  formes: ${shapes}`);
}

// 4. Lignes du piano roll : 12 lignes chromatiques en mode gamme, 7 lignes naturelles en mode notes naturelles.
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
check(chromaticRows.length === 12, `12 lignes chromatiques attendues, obtenu ${chromaticRows.length}`);
check(naturalRows.length === 7, `7 lignes naturelles attendues, obtenu ${naturalRows.length}`);
check(
	new Set(chromaticRows.map((r) => r.midi)).size === 12 &&
		new Set(chromaticRows.map((r) => r.id)).size === 12,
	'les lignes chromatiques ne couvrent pas 12 hauteurs et identifiants uniques'
);
console.log('\n=== Lignes du piano roll, octave 4, orthographe selon la tonalité ===');
console.log(`mode gamme (${T.describeScale(scaleMelody.scale).label}) :`);
console.log(
	chromaticRows
		.slice()
		.sort((a, b) => a.midi - b.midi)
		.map((r) => `${r.id}${r.inScale ? '*' : ''}`)
		.join(' ')
);
console.log('mode notes naturelles (C majeur) :');
console.log(
	naturalRows
		.slice()
		.sort((a, b) => a.midi - b.midi)
		.map((r) => r.id)
		.join(' ')
);
console.log('(* marque une note de la gamme tirée)');

// 5. Options d'orthographe enharmonique et compromis d'évaluation.
const enharmonicMelody = T.generateMelody({
	...base,
	mode: 'scale',
	scaleSeed: 6,
	target: 50
});
console.log(
	`\n=== Enharmonie sur ${T.describeScale(enharmonicMelody.scale).label} (armure ${enharmonicMelody.scale.keyName} majeur) ===`
);
console.log(row(['classe', 'dièse', 'bémol', 'selon tonalité', 'dans gamme'], [6, 8, 8, 14, 10]));
for (let pc = 0; pc < 12; pc += 1) {
	const sharp = T.midiInfo(60 + pc, 'sharp', enharmonicMelody.scale).name;
	const flat = T.midiInfo(60 + pc, 'flat', enharmonicMelody.scale).name;
	const key = T.midiInfo(60 + pc, 'key', enharmonicMelody.scale).name;
	console.log(
		row(
			[pc, sharp, flat, key, enharmonicMelody.scale.scalePcs.includes(pc) ? 'oui' : 'non'],
			[6, 8, 8, 14, 10]
		)
	);
}
const keyAwareIds = T.answerFromMelody(enharmonicMelody, 'key').map((n) => n.id);
const sharpIds = T.respellAnswer(enharmonicMelody, 'sharp').map((n) => n.id);
const flatIds = T.respellAnswer(enharmonicMelody, 'flat').map((n) => n.id);
check(
	keyAwareIds.join(' ') !== sharpIds.join(' ') || keyAwareIds.join(' ') !== flatIds.join(' '),
	"l’orthographe selon la tonalité ne diffère jamais de dièses/bémols sur une gamme chargée en altérations"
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

check(strictSame.correct === true, "l’orthographe stricte doit accepter une orthographe identique");
check(strictAlt.correct === false, "l’orthographe stricte doit refuser une réécriture enharmonique");
check(pitchSame.correct === true, "l’évaluation par hauteur doit accepter une réécriture enharmonique");
check(pitchWrongOctave.correct === false, "l’évaluation par hauteur doit refuser une mauvaise octave");
check(classWrongOctave.correct === true, "l’évaluation par classe de hauteur doit ignorer l’octave");

console.log('\nMatrice d’évaluation sur la même mélodie :');
console.log(`  ids attendus (selon tonalité) : ${expected.map((n) => n.id).join(' ')}`);
console.log(`  ids réécrits (bémols) :        ${altAnswer.map((n) => n.id).join(' ')}`);
console.log(
	`  orthographe + réécriture :  ${strictAlt.correct ? 'accepte' : 'refuse'}  (refuse une hauteur sonnante correcte)`
);
console.log(
	`  hauteur + réécriture :      ${pitchSame.correct ? 'accepte' : 'refuse'}  (recommandé)`
);
console.log(
	`  hauteur + mauvaise octave : ${pitchWrongOctave.correct ? 'accepte' : 'refuse'}`
);
console.log(
	`  classe + mauvaise octave :  ${classWrongOctave.correct ? 'accepte' : 'refuse'}  (trop permissif pour le piano roll)`
);

console.log('\n=== Résumé ===');
if (failures.length > 0) {
	for (const failure of failures) console.error(`ÉCHEC : ${failure}`);
	console.error(`\n${failures.length} contrôle(s) en échec.`);
	process.exit(1);
}
console.log(`Tous les contrôles passent (${generated} mélodies, réalisme, écart à longueur fixe, lignes, enharmonie).`);
