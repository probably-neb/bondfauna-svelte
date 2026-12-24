import { ROWS } from './game.js';

const board = /** @type {HTMLElement} */ (document.querySelector('.board'));
const keyboard = /** @type {HTMLElement} */ (document.querySelector('.keyboard'));
export const allow = /** @type {HTMLButtonElement} */ (document.querySelector('#allow'));

/** @type {HTMLElement[][]} */
const tiles = [];
/** @type {Map<string, HTMLButtonElement>} */
const keys = new Map();

/** @param {(key: string) => void} play */
export function setupKeyboard(play) {
	const rows = [
		[...'qwertyuiop'],
		['spacer', ...'asdfghjkl', 'spacer'],
		['enter', ...'zxcvbnm', 'backspace']
	];
	for (const layout of rows) {
		const row = document.createElement('div');
		row.className = 'keyboard-row';
		for (const code of layout) {
			if (code === 'spacer') {
				const spacer = document.createElement('div');
				spacer.className = 'key';
				spacer.dataset.kind = 'spacer';
				row.append(spacer);
				continue;
			}
			const key = document.createElement('button');
			key.className = 'key';
			key.dataset.key = code;
			key.dataset.kind = code.length > 1 ? 'wide' : 'normal';
			key.textContent = code === 'backspace' ? 'del' : code;
			key.addEventListener('click', event => {
				// A pointer tap shouldn't redirect the next physical Enter to this key.
				if (event.detail) key.blur();
				play(code);
			});
			keys.set(code, key);
			row.append(key);
		}
		keyboard.append(row);
	}
}

/**
 * Keep the original column layout and staggered fade, but address tiles by row.
 * @param {number} length
 */
function buildBoard(length) {
	const container = /** @type {HTMLElement} */ (board.parentElement);
	container.style.setProperty('--length', String(length));
	container.style.setProperty('--rows', String(ROWS));
	board.replaceChildren();
	for (let row = 0; row < ROWS; row++) tiles[row] = [];
	for (let col = 0; col < length; col++) {
		const column = document.createElement('div');
		column.className = 'column';
		column.style.setProperty('--duration', `${col * 100}ms`);
		for (const row of tiles) {
			const tile = document.createElement('div');
			tile.className = 'tile';
			row.push(tile);
			if (col === length - 1) {
				const end = document.createElement('div');
				end.className = 'last-tile';
				end.append(tile);
				column.append(end);
			} else {
				column.append(tile);
			}
		}
		board.append(column);
	}
}

/** @param {import('./game.js').Game} game */
export function draw(game) {
	if (tiles[0]?.length !== game.answer.length) buildBoard(game.answer.length);
	const current = game.guesses.length;
	tiles.forEach((row, i) => {
		const guess = game.guesses[i];
		const word = i === current ? game.draft : guess?.word;
		row.forEach((tile, j) => {
			tile.textContent = word?.[j] ?? ' ';
			tile.dataset.guess = guess?.marks[j] ?? 'empty';
		});
	});
	for (const [code, key] of keys) key.dataset.guess = game.keys[code] ?? 'empty';

	allow.hidden = !game.invalid;
	if (game.invalid) tiles[current][game.answer.length - 1].after(allow);
}
