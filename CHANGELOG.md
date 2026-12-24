# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.4.0] - 2026-12-24

### Added

- Codex-style model picker for the DSH composer: search, per-provider model groups, check-marked active model and a rainbow-dot slider for reasoning effort.
- Provider groups can be collapsed; the "All" (auto) reasoning option stays one click away.
- Keyboard support for the slider: arrow keys, Home/End, Enter/Space with auto-commit after a short delay.
- Pending-state feedback (animated dots) while a selection is being applied.
- Test suite (`node --test`) covering core logic, plugin wiring, package metadata and a full harness around `client.js`.
- GitHub Actions CI on Node 20 and 22 (syntax check + tests).
- Project engineering files: LICENSE, CHANGELOG, CONTRIBUTING, CODE_OF_CONDUCT, SECURITY, issue templates and dependabot config.

### Changed

- Reasoning-effort picker redesigned around a drag slider with detent snapping and a live tier badge.
- Trigger button shows model name plus the current tier badge.

### Removed

- Live description text under the slider.
- The earlier three-column and first slider variants.

## [0.3.0] - 2026-12-24

### Changed

- Redesigned the picker as a compact three-column Codex-style panel (provider rail, searchable model list, reasoning-effort list).

## [0.2.0] - 2026-12-24

### Added

- Codex-style popup: searchable, grouped model list with check marks and a reasoning-effort slider.

## [0.1.0] - 2026-12-24

### Added

- Initial plugin skeleton: overrides the composer model seat with a checkbox model list and an effort range slider.

[0.4.0]: https://github.com/Trajan-by/dsh-codex-model-picker/releases/tag/v0.4.0
[0.3.0]: https://github.com/Trajan-by/dsh-codex-model-picker/releases/tag/v0.3.0
[0.2.0]: https://github.com/Trajan-by/dsh-codex-model-picker/releases/tag/v0.2.0
[0.1.0]: https://github.com/Trajan-by/dsh-codex-model-picker/releases/tag/v0.1.0
