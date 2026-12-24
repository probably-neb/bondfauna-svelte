import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { loadDictionary } from '../public/js/words.js';
import { Game } from '../public/js/game.js';

const assets = new URL('../public/', import.meta.url);
const saved = new Map();
Object.defineProperty(globalThis, 'localStorage', {
	value: {
		getItem: key => saved.get(key) ?? null,
		setItem: (key, value) => saved.set(key, value)
	}
});

async function readAsset(path) {
	return JSON.parse(await readFile(new URL(path, assets), 'utf8'));
}

for (let length = 4; length <= 9; length++) {
	test(`every ${length}-letter answer is playable`, async () => {
		const allowed = await readAsset(`words/allowed/${length}.json`);
		const answers = await readAsset(`words/answers/${length}.json`);
		const words = new Set(allowed);
		assert.ok(answers.length > 0);
		assert.equal(words.size, allowed.length);
		assert.equal(new Set(answers).size, answers.length);
		for (const word of allowed) {
			assert.match(word, /^[a-z]+$/);
			assert.equal(word.length, length);
		}
		for (const answer of answers) {
			assert.ok(words.has(answer), answer);
			const game = new Game(answer);
			for (const letter of answer) game.play(letter, words);
			game.play('enter', words);
			assert.equal(game.won, true);
		}
	});
}

test('only fetch the selected length, reuse it on reset, and keep additions out of answers', async t => {
	const fetch = t.mock.method(globalThis, 'fetch', async path => Response.json(await readAsset(path)));
	saved.set('jordle:words:5', JSON.stringify(['zzzzx', 'x', '<div>']));
	const [first, second] = await Promise.all([loadDictionary(5), loadDictionary(5)]);
	assert.ok(first.allowed.has('zzzzx'));
	first.add('zzzzz');
	assert.equal(first, second);
	assert.equal((await loadDictionary(5)).allowed.has('zzzzz'), true);
	assert.equal(first.answers.includes('zzzzz'), false);
	assert.deepEqual(JSON.parse(saved.get('jordle:words:5')), ['zzzzx', 'zzzzz']);
	assert.deepEqual(fetch.mock.calls.map(call => call.arguments[0]), [
		'./words/allowed/5.json', './words/answers/5.json'
	]);
});

test('a failed download can be retried', async t => {
	const fetch = t.mock.method(globalThis, 'fetch', async () => new Response('', { status: 503 }));
	await assert.rejects(loadDictionary(6), /503/);
	fetch.mock.mockImplementation(async path => Response.json(await readAsset(path)));
	const { allowed } = await loadDictionary(6);
	assert.ok(allowed.has('author'));
});
