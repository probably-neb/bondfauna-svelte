import { Game, resume } from './game.js';
import { allow, draw, setupKeyboard } from './board.js';
import { load, save } from './storage.js';
import { loadDictionary } from './words.js';

const difficulty = /** @type {HTMLSelectElement} */ (document.querySelector('#difficulty'));
const theme = /** @type {HTMLSelectElement} */ (document.querySelector('#theme'));
const reset = /** @type {HTMLButtonElement} */ (document.querySelector('#reset'));
const surface = /** @type {HTMLElement} */ (document.querySelector('.game'));
const notice = /** @type {HTMLElement} */ (document.querySelector('.notification'));
const message = /** @type {HTMLElement} */ (document.querySelector('#message'));
const copy = /** @type {HTMLButtonElement} */ (document.querySelector('#copy'));
const dismiss = /** @type {HTMLButtonElement} */ (document.querySelector('#dismiss'));

/** @type {{game: Game, dictionary: Awaited<ReturnType<typeof loadDictionary>>} | null} */
let round = null;
let request = 0;
let timeout = 0;

function hideNotice() {
	clearTimeout(timeout);
	notice.hidden = true;
}

/**
 * @param {string} text
 * @param {'error' | 'warning' | 'success'} type
 * @param {boolean} [result]
 */
function notify(text, type, result = false) {
	hideNotice();
	notice.dataset.type = type;
	message.hidden = result;
	copy.hidden = !result;
	if (result) {
		copy.textContent = text;
		copy.setAttribute('aria-label', `${text} Copy result`);
	} else {
		message.textContent = text;
	}
	notice.hidden = false;
	if (type === 'warning' || result) {
		timeout = window.setTimeout(hideNotice, result ? 100000 : 3000);
	}
}

/** @param {Game} game */
function render(game) {
	draw(game);
	reset.disabled = !game.guesses.length && !game.draft;
	save('progress', game.done ? null : game.progress());
	if (game.invalid) {
		notify('Invalid Guess. Click the yellow warning icon to allow this word on this device!', 'warning');
	} else if (game.done) {
		if (game.won) notify('You Win!', 'success', true);
		else notify(`Game Over!\nThe answer was: ${game.answer}`, 'error', true);
	} else {
		hideNotice();
	}
}

async function start(restore = false) {
	const length = Number(difficulty.value);
	const id = ++request;
	round = null;
	reset.disabled = true;
	// Don't present a playable-looking grid until it can actually accept input.
	surface.inert = true;
	hideNotice();
	let dictionary;
	try {
		dictionary = await loadDictionary(length);
	} catch (error) {
		if (id !== request) return;
		console.error(error);
		reset.disabled = false;
		notify('Could not load words. Press reset to retry.', 'error');
		return;
	}
	// A newer length selection wins even if its download finished first.
	if (id !== request) return;
	const { answers, allowed } = dictionary;
	const saved = restore ? resume(load('progress'), answers, allowed) : null;
	const game = saved ?? new Game(answers[Math.floor(Math.random() * answers.length)]);
	round = { game, dictionary };
	save('length', difficulty.value);
	render(game);
	surface.inert = false;
}

/** @param {string} key */
function play(key) {
	if (round?.game.play(key, round.dictionary.allowed)) render(round.game);
}

setupKeyboard(play);
window.addEventListener('keydown', event => {
	if (event.ctrlKey || event.metaKey || event.altKey || event.isComposing) return;
	if (event.target instanceof HTMLSelectElement) return;
	if (event.key === 'Enter' && event.target instanceof HTMLButtonElement) return;
	const key = event.key.toLowerCase();
	if (/^[a-z]$/.test(key) || key === 'enter' || key === 'backspace') {
		event.preventDefault();
		play(key);
	}
});

allow.addEventListener('click', () => {
	if (!round?.game.invalid) return;
	round.dictionary.add(round.game.draft);
	play('enter');
});

reset.addEventListener('click', () => start());
dismiss.addEventListener('click', hideNotice);
copy.addEventListener('click', async () => {
	if (!round?.game.done) return;
	const text = round.game.shareText();
	try {
		await navigator.clipboard.writeText(text);
		copy.textContent = 'Copied!';
	} catch {
		window.prompt('Copy your result:', text);
	}
});

/** @param {HTMLSelectElement} select @param {string} key */
function restorePreference(select, key) {
	const stored = load(key);
	if ([...select.options].some(option => option.value === stored)) select.value = stored;
	select.addEventListener('change', () => {
		if (!select.matches(':focus-visible')) select.blur();
	});
}

restorePreference(difficulty, 'length');
restorePreference(theme, 'theme');
document.documentElement.dataset.theme = theme.value;
theme.addEventListener('change', () => {
	document.documentElement.dataset.theme = theme.value;
	save('theme', theme.value);
});
difficulty.addEventListener('change', () => start());
start(true);
