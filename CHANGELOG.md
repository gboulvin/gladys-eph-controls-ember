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

## [1.1.0] - 2026-12-14

### Added

- EPH Controls Ember integration: one thermostat per Ember zone (temperature, adjustable setpoint, mode, boiler state), read from the Ember cloud (HTTPS) and controlled over MQTT, after `pyephember`. Cloud only: EPH has no local API.
- Scene triggers `target_reached` and `mode_changed`; scene actions `set_boost`, `cancel_boost` and `refresh_zones`; dashboard widget `zones_status`.
- Manifest, widget and messages in English, French, German and Spanish; documentation in the four languages; new cover.
- Runtime dependency `mqtt`, for the commands.

### Removed

- The template demo devices, the Open-Meteo weather example and their tests.

[Unreleased]: https://github.com/gboulvin/gladys-eph-controls-ember/compare/v1.1.1...HEAD
[1.1.1]: https://github.com/gboulvin/gladys-eph-controls-ember/compare/v1.1.0...v1.1.1
[1.1.0]: https://github.com/gboulvin/gladys-eph-controls-ember/releases/tag/v1.1.0
