import { load, save } from './storage.js';

/**
 * @param {'allowed' | 'answers'} list
 * @param {number} length
 * @returns {Promise<string[]>}
 */
async function readList(list, length) {
	const response = await fetch(`./words/${list}/${length}.json`);
	if (!response.ok) throw new Error(`Could not load ${list} (${response.status})`);
	const words = await response.json();
	if (!Array.isArray(words) || !words.length || !words.every(word => isWord(word, length))) {
		throw new Error(`Invalid ${length}-letter ${list} list`);
	}
	return words;
}

/** @param {unknown} word @param {number} length */
function isWord(word, length) {
	return typeof word === 'string' && word.length === length && /^[a-z]+$/.test(word);
}

/** @param {number} length */
async function readDictionary(length) {
	const [words, answers] = await Promise.all([
		readList('allowed', length),
		readList('answers', length)
	]);
	const storageKey = `words:${length}`;
	const saved = load(storageKey);
	/** @type {Set<string>} */
	const additions = new Set(Array.isArray(saved) ? saved.filter(w => isWord(w, length)) : []);
	const allowed = new Set([...words, ...answers, ...additions]);

	return {
		answers,
		allowed,
		/** @param {string} word */
		add(word) {
			if (!isWord(word, length) || allowed.has(word)) return;
			allowed.add(word);
			additions.add(word);
			save(storageKey, [...additions]);
		}
	};
}

/** @type {Map<number, ReturnType<typeof readDictionary>>} */
const dictionaries = new Map();

/** @param {number} length */
export function loadDictionary(length) {
	const cached = dictionaries.get(length);
	if (cached) return cached;

	const request = readDictionary(length).catch(error => {
		dictionaries.delete(length);
		throw error;
	});
	dictionaries.set(length, request);
	return request;
}
