# Changelog

All notable changes to this integration are documented in this file. The format
follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project
uses [semantic versioning](https://semver.org/).

Describe each change under `## [Unreleased]` as you make it. The Release
workflow moves that section under the version it ships, and the section becomes
the notes of the version's GitHub Release.

## [Unreleased]

## [1.1.1] - 2026-12-24

### Security

- Runtime dependency `ws` updated to 8.23.4 (GHSA-37g9-w4hg-h9qr: memory exhaustion through unbounded automatic pong replies).

## [1.1.0] - 2026-12-09

### Added

- First version of the xTool integration, created from the Gladys JavaScript template.
- Local monitoring of an xTool laser engraver (no cloud): a device with the _Connected_, _Job in progress_ and _Status_ features, read at a configurable interval, for D series (D1, D1 Pro) and newer (M1, F1, P2, S1) models.
- Scene triggers _Job started_, _Job finished_, _Machine error_ and _Engraver offline_, the _Read the engraver status_ scene action, the _Laser engraver_ dashboard widget and a _Test the connection_ button.
- English, French, German and Spanish manifest texts and documentation, and a new cover.

### Changed

- The SDK `@gladysassistant/integration-sdk` was already at its latest version (0.16.1).

### Fixed

- The _Engraver address_ setting now uses the `string` field type, which the store accepts (`text` was rejected).

### Removed

- The template demo devices, scenes, widget and weather driver.

[Unreleased]: https://github.com/gboulvin/gladys-xtool/compare/v1.1.1...HEAD
[1.1.1]: https://github.com/gboulvin/gladys-xtool/compare/v1.1.0...v1.1.1
[1.1.0]: https://github.com/gboulvin/gladys-xtool/releases/tag/v1.1.0
