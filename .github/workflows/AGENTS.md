# Workflow guidance

- Bind shared test environment variables directly on the test step. New matrix examples should inherit them without a per-example condition.
- Run `openclaw-diagnostics` on `failure()` for every OpenClaw example, not just setup.
