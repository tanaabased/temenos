# Capability-scoping examples

These are decision examples, not default groups, paths, or thresholds.

## Keep a fast suite together

A library validates document parsing and formatting in cheap unit and
component tests. Its full suite finishes quickly on the same runner it
already needs for lint. Even though parse and format are distinct behaviors,
keep all tests always on. Adding two labels buys little and risks missing
interactions between the parser and formatter.

## Split an expensive CLI journey by behavior

An imaginary catalog CLI installs once and then tests import, export, and
export followed by import. The original scenario appends independent export
assertions to reuse setup. Propose independently runnable import and export
examples, but retain the round-trip assertion as its own integration contract.
A shared public-format change affects all three; an export-only flag can
usually select export and any round-trip coverage that actually exercises it.

| Code entry point or dependency | Runnable example                | Discovery label |
| ------------------------------ | ------------------------------- | --------------- |
| `src/commands/import.*`        | `examples/import/README.md`     | `ci:import`     |
| `src/commands/export.*`        | `examples/export/README.md`     | `ci:export`     |
| Shared public-format contract  | `examples/round-trip/README.md` | `ci:round-trip` |

The paths are illustrative; verify the target runner's actual entry points.
A path like `examples/import/happy-path/README.md` would yield
`ci:happy-path`, not `ci:import`. For multiple Leia READMEs with the same
immediate parent name in different locations, use unique basenames and
inspect the catalog before shipping the layout.

Discover the three groups together if they share runtime, setup, and trust.
Run the selected examples after one install if they can isolate their state.
If export instead needs a separately approved credentialed environment, put
it behind a distinct workflow and prefix, retain the existing required
coverage, and treat the label as a selector only. Do not move fast tests into
either selective workflow. Measure the resulting narrow selection and full
run against the old journey before recommending rollout.
