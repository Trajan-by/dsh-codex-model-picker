# Contributing

Thanks for your interest in contributing to dsh-codex-model-picker!

## How to contribute

1. Open an issue first for anything that is not a trivial fix (typos, docs,
   formatting). Describe the problem and, ideally, your proposed solution.
2. Fork the repository and create a branch from `main`.
3. Make your change. Keep commits small and descriptive.
4. Run the checks locally before pushing:

   ```console
   npm test
   npm run check
   ```

5. Push your branch and open a pull request against `main`. Link the related
   issue in the description.

## Development

- Node.js 20 or newer is required. No third-party dependencies are used:
  tests run on the built-in `node:test` runner.
- `npm test` runs the full test suite (logic, plugin wiring, package metadata).
- `npm run check` runs the syntax checks used by CI.

## Code style

- Two-space indentation, LF line endings, UTF-8 (see `.editorconfig`).
- Prefer plain JavaScript with `react` injected by the host; do not add a
  build step or runtime dependencies unless absolutely necessary.
- Keep the locale dictionaries (`DICT_ZH` / `DICT_EN`) in sync — a test
  enforces key parity.

## Release process

1. Update `CHANGELOG.md` under an `[Unreleased]` section following
   [Keep a Changelog](https://keepachangelog.com/).
2. Bump `version` in `package.json` according to SemVer.
3. Tag and publish the release; copy the changelog entry into the release
   notes.
