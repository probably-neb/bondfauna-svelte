export const ROWS = 6;

/** @typedef {'wrong' | 'misplaced' | 'correct'} Mark */
/** @type {Mark[]} */
const priority = ['wrong', 'misplaced', 'correct'];

/**
 * Reserve exact matches first. Each remaining answer letter can give
 * at most one misplaced mark, from left to right.
 * @param {string} answer
 * @param {string} guess
 * @returns {Mark[]}
 */
export function scoreGuess(answer, guess) {
	const remaining = new Map();
	/** @type {Mark[]} */
	const marks = [];
	for (let i = 0; i < answer.length; i++) {
		if (guess[i] === answer[i]) {
			marks.push('correct');
		} else {
			marks.push('wrong');
			remaining.set(answer[i], (remaining.get(answer[i]) ?? 0) + 1);
		}
	}
	for (let i = 0; i < guess.length; i++) {
		const count = remaining.get(guess[i]);
		if (marks[i] === 'wrong' && count > 0) {
			marks[i] = 'misplaced';
			remaining.set(guess[i], count - 1);
		}
	}
	return marks;
}

export class Game {
	/** @type {{ word: string, marks: Mark[] }[]} */
	guesses = [];
	/** @type {Record<string, Mark>} */
	keys = {};
	draft = '';
	invalid = false;

	/** @param {string} answer */
	constructor(answer) {
		this.answer = answer;
	}

	get won() {
		return this.guesses.at(-1)?.word === this.answer;
	}

	get done() {
		return this.won || this.guesses.length === ROWS;
	}

	/**
	 * Both keyboards use the same lower-case keys. Ignore input that
	 * doesn't change the game, including Enter on an incomplete row.
	 * @param {string} key
	 * @param {Set<string>} allowed
	 */
	play(key, allowed) {
		if (this.done) return false;

		if (key === 'backspace' && this.draft) {
			this.draft = this.draft.slice(0, -1);
			this.invalid = false;
		} else if (/^[a-z]$/.test(key) && this.draft.length < this.answer.length) {
			this.draft += key;
		} else if (key === 'enter' && this.draft.length === this.answer.length) {
			this.invalid = !allowed.has(this.draft);
			if (!this.invalid) this.#submit();
		} else {
			return false;
		}
		return true;
	}

	#submit() {
		const word = this.draft;
		const marks = scoreGuess(this.answer, word);
		this.guesses.push({ word, marks });
		marks.forEach((mark, i) => {
			const letter = word[i];
			if (priority.indexOf(mark) > priority.indexOf(this.keys[letter])) {
				this.keys[letter] = mark;
			}
		});
		this.draft = '';
	}

	shareText() {
		const emoji = { correct: '🟩', misplaced: '🟨', wrong: '⬛' };
		const grid = this.guesses.map(({ marks }) => marks.map(mark => emoji[mark]).join(''));
		return `Used ${this.guesses.length} of ${ROWS} guesses\n\n${grid.join('\n')}`;
	}

	// Only persist the player's input, not derived tile or keyboard colors.
	progress() {
		return {
			answer: this.answer,
			guesses: this.guesses.map(({ word }) => word),
			draft: this.draft
		};
	}
}

/**
 * Replay unfinished games against the current dictionary. Ignore corrupt
 * saves or rounds whose words are no longer in the dictionary.
 * @param {ReturnType<Game['progress']> | null} saved
 * @param {string[]} answers
 * @param {Set<string>} allowed
 */
export function resume(saved, answers, allowed) {
	if (!saved || !answers.includes(saved.answer)) return null;
	const { answer, guesses, draft } = saved;
	if (!Array.isArray(guesses) || guesses.length >= ROWS) return null;
	if (typeof draft !== 'string' || draft.length > answer.length || /[^a-z]/.test(draft)) return null;

	const game = new Game(answer);
	for (const word of guesses) {
		if (!allowed.has(word) || word === answer) return null;
		game.draft = word;
		game.play('enter', allowed);
	}
	game.draft = draft;
	return game;
}
