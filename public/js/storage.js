// Playing must still work when storage is blocked, full, or contains bad JSON.
/** @param {string} key */
export function load(key) {
	try {
		return JSON.parse(localStorage.getItem(`jordle:${key}`) ?? 'null');
	} catch {
		return null;
	}
}

/**
 * @param {string} key
 * @param {unknown} value
 */
export function save(key, value) {
	try {
		if (value === null) localStorage.removeItem(`jordle:${key}`);
		else localStorage.setItem(`jordle:${key}`, JSON.stringify(value));
	} catch {
		// The in-memory game and dictionary are still usable.
	}
}
