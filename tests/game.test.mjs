import test from 'node:test';
import assert from 'node:assert/strict';
import { Game, ROWS, resume, scoreGuess } from '../public/js/game.js';

const allowed = new Set(['apple', 'allee', 'hello', 'ample', 'apply', 'cello']);

function type(game, word, words = allowed) {
	for (const letter of word) game.play(letter, words);
	game.play('enter', words);
}

test('exact letters take priority over earlier misplaced copies', () => {
	assert.deepEqual(scoreGuess('apple', 'allee'), [
		'correct', 'misplaced', 'wrong', 'wrong', 'correct'
	]);
	assert.deepEqual(scoreGuess('hello', 'cello'), [
		'wrong', 'correct', 'correct', 'correct', 'correct'
	]);
	assert.deepEqual(scoreGuess('apple', 'pppaa'), [
		'wrong', 'correct', 'correct', 'misplaced', 'wrong'
	]);
});

test('keyboard keeps the best mark across a row and across guesses', () => {
	const game = new Game('apple');
	type(game, 'allee');
	assert.equal(game.keys.l, 'misplaced');
	type(game, 'hello');
	assert.equal(game.keys.l, 'correct');
	assert.equal(game.keys.e, 'correct');
	type(game, 'allee');
	assert.equal(game.keys.l, 'correct');
});

test('incomplete rows and editing do not cost a guess', () => {
	const game = new Game('apple');
	assert.equal(game.play('backspace', allowed), false);
	type(game, 'app');
	assert.equal(game.draft, 'app');
	assert.equal(game.invalid, false);
	assert.equal(game.play('!', allowed), false);
	game.play('backspace', allowed);
	type(game, 'ple');
	assert.equal(game.guesses.length, 1);
	assert.equal(game.won, true);
});

test('a rejected word can be corrected or accepted exactly once', () => {
	const words = new Set(allowed);
	const game = new Game('apple');
	type(game, 'xxxxx', words);
	assert.equal(game.invalid, true);
	assert.equal(game.play('a', words), false);
	game.play('backspace', words);
	assert.equal(game.invalid, false);
	type(game, 'y', words);
	assert.equal(game.guesses.length, 0);
	words.add(game.draft);
	game.play('enter', words);
	assert.equal(game.play('enter', words), false);
	assert.equal(game.invalid, false);
	assert.equal(game.guesses[0].word, 'xxxxy');
	assert.equal(game.guesses.length, 1);
});

test('win or lose on row six, then ignore all input', () => {
	for (const win of [true, false]) {
		const game = new Game('apple');
		for (let i = 1; i < ROWS; i++) type(game, 'hello');
		assert.equal(game.done, false);
		type(game, win ? 'apple' : 'hello');
		assert.equal(game.done, true);
		assert.equal(game.won, win);
		type(game, 'apple');
		assert.equal(game.guesses.length, ROWS);
		assert.equal(game.draft, '');
	}
});

test('winning early ends play and sharing does not reveal the words', () => {
	const game = new Game('apple');
	type(game, 'allee');
	type(game, 'apple');
	assert.equal(game.done, true);
	assert.equal(game.play('h', allowed), false);
	assert.equal(game.shareText(), 'Used 2 of 6 guesses\n\n🟩🟨⬛⬛🟩\n🟩🟩🟩🟩🟩');
});

test('restore unfinished rows and draft without trusting saved colors', () => {
	const game = new Game('apple');
	type(game, 'allee');
	type(game, 'ap');
	const saved = game.progress();
	assert.deepEqual(resume(saved, ['apple'], allowed), game);
	assert.equal(resume(saved, ['hello'], allowed), null);
	assert.equal(resume(saved, ['apple'], new Set(['apple'])), null);
	for (const data of [null, {}, { ...saved, draft: 4 }, { ...saved, draft: 'toolong' },
		{ ...saved, guesses: ['apple'] }]) {
		assert.equal(resume(data, ['apple'], allowed), null);
	}
});
