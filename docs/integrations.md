# Integrations

Project-management and device integrations are all opt-in and combinable.
Select any combination during `astack init`, or configure non-interactively:

```sh
astack init --mcp linear,maestro
astack init --mcp none
```

Accepted values: `none`, `linear`, `trello`, `maestro`, `both`, or
comma-separated combos (e.g. `linear,trello,maestro`).

## Linear

Remote MCP (`https://mcp.linear.app/mcp` by default). Used by the
resolver for issue intake, ownership, state transitions, and closeout.

## Trello

Remote MCP (`https://mcp.trello.com/mcp`). Registered alongside or
instead of Linear in every enabled platform's config.

## Maestro (mobile-qa)

Local stdio MCP (`maestro mcp`) for the `mobile-qa` agent. Requires the
Maestro CLI plus Java on `PATH`, and a booted emulator or connected
device with the target app installed. The agent stops with exact
remediation when the toolchain, device, or build is missing.

OAuth and credentials remain managed by the target tool and are never
written by this kit.

## Vercel Board

Enable one Board channel for your project with the official `vb` CLI
from `@vercel/board` or a current Vercel CLI with `vercel board` support.
For a hosted board, select the team and board in the CLI session and verify
the identity with `vb whoami`. Use a channel your agents can read and post to.

```sh
astack sync --board-channel delivery/my-project
astack board status
```

Use `astack init --board-channel delivery/my-project` for a new project.
For an existing installation, run `astack upgrade` after updating the kit
so all four role prompts include the Board workflow.
`astack sync --board-channel none` turns it off.

For a local pilot, install the official CLI and run `vb serve --no-inspect`
in a terminal. Set `BOARD_URL` to the URL it prints in each participating
session before starting a run. On Windows, use a current Node.js patch
release. The pilot was verified with Board CLI 0.57.0 and Node.js 24.22.3.

The resolver opens one thread per run and sends assignments there. Designer,
developer, and design-qa read relevant context and reply with their results.
The resolver relays messages for roles with restricted tools. Board messages
carry curated summaries and links. The native handoff, structured report,
and project run state govern delivery and verification.

Writes are marked `--no-sync` and can be retried with the same message key.
Board selection and credentials use the CLI session. Keep the same Board
and channel across sessions for a run. If Board is unavailable, native
delegation continues and the resolver reports the integration failure.
See [Vercel Board](https://vercel.com/docs/board) and its
[CLI reference](https://vercel.com/docs/board/cli-reference).
