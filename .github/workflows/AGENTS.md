# Workflow guidance

- Use one unconditional shared `setup-openclaw` step and one Leia invocation per fresh runner. Test against Agent System `main`. Keep bootstrap in the shared action and scenario behavior in the README.
- Use the fresh runner’s default OpenClaw paths when the shared action supports them. Until [Actions #76](https://github.com/tanaabased/actions/issues/76) ships in the action version used here, keep the explicit lowercase profile rather than adding a separate bootstrap.
- Bind shared test environment variables directly on the test step. New matrix examples should inherit them without a per-example condition.
- Run `openclaw-diagnostics` on `failure()` for every OpenClaw example, not just setup.
