# Bondfauna

Jordle is a six-guess word game for words four to nine letters long.
The repository name comes from the chess engine Stockfish.

## Run locally

The entire site is in `public/`. There is no dependency install, build step,
server code, or runtime configuration. Serve it over HTTP so the browser can
load the JavaScript modules and dictionaries:

```sh
python3 -m http.server --bind 127.0.0.1 -d public
```

Open [localhost:8000](http://127.0.0.1:8000). Use the on-screen or physical
keyboard. Click the warning icon to accept an unrecognized guess on this
device. Click the win or loss message to copy the result without the words.

The browser saves the theme, word length, unfinished game, and extra allowed
guesses in local storage. If storage is unavailable, the game still works
until the tab closes or reloads. Changing the length or resetting starts a
new game. Once a length has loaded, guesses and resets need no network.

## Tests

Run `node --test` with Node.js 22 or newer. The tests check scoring, repeated
letters, keyboard colors, saved games, dictionary loading, and that every
answer can be played. Editors can type-check the JavaScript using `jsconfig.json`.

## Dictionaries

For each length `N`, `public/words/allowed/N.json` contains valid guesses and
`public/words/answers/N.json` contains the subset eligible as answers. Edit
those files directly and run the tests. Use unique lowercase ASCII words.
Adding a word in the browser never makes it an answer.

The optional `python3 data/create_json_lists.py` script regenerates **all**
lists from the checked-in frequency data. It overwrites manual edits and
randomly samples new answers. The site doesn't need `data/` to run, test, or
deploy.

Only to rebuild the frequency data itself, put the compressed n-grams in
`data/ngrams/` and run `CORPUS_BIN=/path/to/corpus ./generate_wordbank.sh`
from `data/`. Build the `corpus` tool separately from
[roget-web-lib](https://github.com/probably-neb/roget-web-lib/tree/4361fa363dceac4344391d23aa4938dc099170bd/corpus).

## Deployment

The [deploy workflow](.github/workflows/deploy.yml) publishes **only `public/`**
to the `bondfauna` Cloudflare Pages project on pushes to `main`. You can
also run it manually from GitHub Actions. `mise run deploy` uses Node 22 and
Wrangler 4; no build is required.

Set `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_API_TOKEN` in the repository's
Actions secrets. Scope the token to **Cloudflare Pages: Edit** on the account
that owns `bondfauna`. These credentials are only for deployment, never
for running the game.

Before retiring the old Firestore project, compare the IDs and `answer` flags
in `wordbank/{length}/words` with the checked-in lists. Review any extra
words before publishing them. Do not copy the `updates` records: they contain
location data. The static site does not read or write Firestore.

## License (copied from roget)

Licensed under either of

- Apache License, Version 2.0
  ([LICENSE-APACHE](LICENSE-APACHE) or http://www.apache.org/licenses/LICENSE-2.0)
- MIT license
  ([LICENSE-MIT](LICENSE-MIT) or http://opensource.org/licenses/MIT)

at your option.

## Contribution (copied from roget)

Unless you explicitly state otherwise, any contribution intentionally submitted
for inclusion in the work by you, as defined in the Apache-2.0 license, shall be
dual licensed as above, without any additional terms or conditions.
