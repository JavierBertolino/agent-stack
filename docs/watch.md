# Watch mode — Agent Studio

`astack watch` opens a read-only workspace for observing a delivery run:
which agent is working, what it reports doing, and how it hands work to
the rest of the team.

```sh
cd my-project
astack watch --open           # follow the latest run, even before one exists
astack watch --run <run-id>   # pin a particular run
astack watch --no-transcripts # telemetry only; never read harness sessions
```

## Workspace

**Ver Board** opens the run's shared Vercel Board thread, with the team on
the left and QA's latest Jev exchange on the right. Published messages keep
their Board authors. The server reads the linked thread through the existing
Board CLI and refreshes it every five seconds while this view is open.
Connection failures retain the last reading and show its status. Run
telemetry remains available throughout.

**Ensayar Board** opens a Spanish teaching sequence about a task filter.
Characters type and publish messages in one example thread. Designer's
focus criterion is referenced by Developer and QA. Web QA sends an
observation and question to Jev, waits for the next scene's evaluation, and
returns its report to Resolver for publication. A correction and second
checkpoint complete the sequence, followed by Design QA's review. Reviewers
and publishers are both named when Resolver relays a report. Select a quoted
reference to return to the earlier message.

Use **Siguiente escena**, **Reiniciar** and **Volver a la ejecución**. Pause
also holds pending drafts. Reduced motion publishes drafts immediately.
Opening the Watch URL with `?demo=board` enters this rehearsal directly.
The sequence is labeled **ENSAYO** and all its messages and Jev evaluations
are local examples. The live view shows published Board messages and recorded
Jev events. Draft animation belongs to the rehearsal.

The viewer is one screen with no page scroll on desktop: a one-line header
(run, phase progress, clock, connection, harness, **Models & tokens** menu,
run picker, pause, sound), the **office** on the left, fitted to its column
and refitted when the window resizes, with **Team interactions** in the
space below it, and the **agent terminal** on the right at full height. On
narrow screens the panels stack.

### Presenting at 1920 × 1080

Start `astack watch --open` in the project where the resolver will run.
Choose **Fullscreen** before assigning the task. With **Follow latest run**
selected, the open page picks up the new run automatically. **En vivo**
shows the current run phase. Agents' own events update the map, status
labels and team terminal on the next poll (once per second). A completed
run is labeled **Ejecución registrada**. **Repaso** indicates that the
presenter has stepped back. **Ir al último** resumes following the stream.

In the office view, desk plates put each
agent's name, status and action type on separate lines. Full text is kept
out of the small desk plates: select a teammate to read their latest action
in the inspector below the office, then use **Read terminal** for their
complete stream. **All agents** restores the combined terminal.

The terminal uses 18 px text at Full HD, full-width output cards and a
wide reading column. **Fullscreen** opens a Spanish presentation view with
the latest handoff, QA report or Jev exchange alongside a short feed of
agent notes and available harness messages and tool activity. Fullscreen opens on the office, with the team terminal on the right. **Ver mapa** opens the communication map, which names each role and its job. Incoming exchanges
add connections to the map. The highlighted arrow shows the current sender
and recipient. The presenter can step backward and forward through exchanges,
return to the latest one or choose **Ver oficina**. A document travels along
the arrow for Jev exchanges. The stage strip follows the
recorded run phase. Delegation and report counts come from recorded events.
At delivery, a Web QA report can show Jev's latest numeric confidence for
each named verdict alongside the report's own outcome.
Exit presentation to inspect the full transcript and raw evidence.

In the operator view, **A− / A+** adjust type from 12 to 26 px. Results preview eight
lines and expand individually; commands remain complete. Scrollbar tracks
are always reserved, so overflowing output cannot narrow and rewrap earlier
cards. **Details** shows
source labels and raw event details when needed. Agent counters reserve
their space, including before their first event, so incoming events do not
change the toolbar height. Hiding details does not
discard evidence or change the incoming telemetry.

Polling keeps unchanged terminal/interaction cards and their expanded state
in place. Phase indicators, source labels and counts update only when their
values change; active status dots remain steady. Jev answers show each
returned value and Choice confidence directly, with the full original
response in **Details**. A displayed `pass` is the model's returned choice;
the QA agent still applies its confidence gate before accepting the run.

**Rehearse calculator** opens a local, explicitly scripted teaching example.
Use **Next scene** to walk through scoping, design, implementation, Web QA's
Jev request, a blocking judgement, correction, recheck and delivery. Leave a
few seconds between scenes to let the office visits play. Pause holds both
the scene and movement; Restart clears the example. **Back to live** returns
to the selected real run. The rehearsal never starts agents, calls Jev,
builds a calculator, reads additional transcripts or writes run telemetry;
all displayed decisions, commands, measurements and results are examples.

For a real calculator demo, open `astack watch --open` in the consuming
project, then ask its resolver to build a four-operation calculator with
decimals, clear, keyboard support and an explicit division-by-zero state.
Ask for design review and browser QA with Jev checkpoints. Configure Jev
first with `astack auth jev`; the watch only observes those actual calls.
Thinking content remains limited to what the harness records.

Seven Kenney Mini Characters inhabit a real office floor plan: individual
desks, chairs, monitors, a shared meeting table and a coffee corner. The
roles are resolver, designer, design-qa, developer, web-qa, mobile-qa and
Jev (the robot).

Agents sit behind their desks facing you. Each desk has a monitor turned
three-quarters toward the room that glows by status, and a **desk plate**
with the agent's name, status and latest real action (`✻` thinking, `$`/`●`
command or tool, `›` message, `✓` result, `✗` error), shown as an action type.
The readable inspector and terminal carry the full text, taken from the
harness transcript when there is one and from reported notes otherwise. An agent
that is working types at the keyboard; others sit.

Original idle/walk clips are pre-rendered in **eight directions**, alongside
seated (`sit`) and typing (`drive`) clips, at **2× resolution** and cropped
per sequence, so sprites stay sharp on HiDPI screens and when zoomed.

Rendering uses two Canvas 2D layers sized to the device pixel ratio × zoom:

- the **scene** layer caches floor, walls and furniture and is recomposed
  only when a desk changes (status, latest action, selection), at most about
  eight times a second. A decoded PNG of each completed scene is swapped
  into view atomically, retaining the previous image until the new one is
  ready, so discarded canvas surfaces cannot flash the office black;
- the **actor** layer redraws only dirty rectangles around characters that
  moved or advanced an animation frame, re-drawing furniture in front of a
  character clipped to that character.

An idle office therefore costs almost no main-thread time. Pathfinding uses
A* with a binary heap over a cached static grid; characters follow corridors
rather than crossing desks. The walk cycle advances with distance traveled,
including when yielding to another character. There is no Three.js, WebGL,
CDN or asset request at runtime: the server embeds `office.js` and the atlas
into the page. Missing art falls back to labeled initials.
Returning to the tab or restoring a discarded canvas context rebuilds both
layers, so the cached office never requires a manual **Fit** to reappear.

### Interactive office controls

These controls affect presentation only. **They never launch agents, consume
tokens, modify source code or append simulated telemetry.**

1. Click a character (or its terminal tab) to select it; the terminal then
   shows only that agent, and **All agents** shows everyone again. Each tab's
   tooltip carries the agent's status, model and effort.
2. Click clear floor to walk there (the coffee corner too). Furniture blocks
   movement; the route around it is highlighted. The focused floor canvas
   also accepts arrow keys.
3. Click another desk to visit it. The character walks over, pauses for an
   explicitly labeled office interaction, then returns to its own desk.
   Clicking your own desk walks you home. Desks are keyboard-focusable.
4. **Everyone to desks** sends everybody home. **Tour** queues two labeled
   presentation visits.
5. **−**/**+** zoom by hand (which stops auto-fit); **Fit** fits the whole
   floor again and resumes following the window size.

Live handoffs and reports use the same movement engine. Their bubbles
contain reported notes, handoff goals, report summaries or explicitly
labeled status, never invented private reasoning. Historical events are
not reenacted as live walks on page load.

A **Jev request** sends a paper from the requesting agent's desk to Jev.
The paper waits there until a recorded response arrives, then returns as
a green **RESPONSE** sheet. Both agents stay at their desks. Pause holds
the document animation; reduced motion delivers without flight. No answer
is invented while waiting, and loading history never replays old requests
as live traffic. This visual exchange does not make an extra model call.

The header and the office stage show the **harness** running Agent Stack
(for example `OpenCode · astack 0.1.4`), taken from the project's installed
platform markers and configuration. It is reported as configuration, not as
observed telemetry, and tools that embed a different host can pass
`--harness` to override it.

Reduced motion shows conversations without animated travel; direct manual
navigation changes position instantly. Pause freezes positions and animation
clocks. Audio is optional and off by default on each page load.

- **Agent terminals**: each agent's session rendered the way its harness
  shows it — `●` tool calls with their full command or path, `⎿` output
  (eight lines, expandable; reads summarized as "Read N lines"), edit and
  write diffs, `✻` thinking, visible messages, the user prompt or the
  resolver's delegation prompt, and `─` lifecycle lines (started, handoff,
  report, finished). Tabs switch between agents (with a live dot and an
  entry count) or interleave everyone. A running tool shows `running…` until
  its result arrives, and the result is patched into the same entry. New
  entries are inserted in place, so scroll position, expanded output and
  open details survive polling. Filter by type (thinking, commands & tools,
  results & output, messages & prompts, errors, reported notes only) or
  search across commands and output. Agent-reported notes appear alongside,
  labeled as reported; commands/results recovered from `report.commands`
  are labeled as report evidence with report receipt timestamps.
- **Team interactions**: handoffs show sender, recipient and acceptance
  criteria; reports show actual results, verdict, blockers and next action.
  Phase changes and Jev questions/answers appear here too. There is no
  invented dialogue or RPG narration.
- **Reading behavior**: entries are ordered oldest-to-newest; Following
  keeps the newest entry in view. Scrolling up with the wheel, touch,
  keyboard or scrollbar holds your place. Layout and viewport changes
  do not pause following.
  “Jump to latest” resumes following. Expanded event details survive
  incoming entries and idle polling. Details can be copied.
- **Models & tokens** (header menu): complete model routing and
  self-reported token tables. Unknown usage is `n/a`, never zero. No fabricated XP or estimated
  “thinking” is shown as agent output.

The header shows phase and elapsed wall time from recorded events (which
can include overnight pauses). Finished runs stop the timer at their last
recorded event. Pause freezes this viewer, not the running agents.
Space toggles pause outside form controls; M toggles audio.

## Truthfulness and missing telemetry

Thinking is shown only when the harness itself stored it. OpenCode records
the model's reasoning text; Claude Code usually records thinking blocks with
their content withheld, which the terminal shows as “content not stored by
Claude Code” instead of guessing. Agent-reported `kind:"thought"` notes are
brief public decision summaries and are labeled as reported. The viewer
never invents reasoning or activity.

An entry event is direct evidence that an agent started. A handoff alone
means **delegated**, not that the specialist definitely ran. A report
updates the reported specialist's status even when start/end events are
missing. `BLOCKING` takes precedence over a report's `status:"done"`.
Roles with no events show **No telemetry**, not “idle”. Transcript activity
is direct evidence that an agent is working; a subagent session that ended
without an `agent-end` event shows **Session ended**, not Done. An
unfinished lifecycle in a terminal run shows **No end reported**.

Role identity is taken from the event. Legacy runs that filed
resolver-executed web QA as `role:"design-qa"` retain that attribution;
consult their event details for deviations. The viewer does not rewrite
historical evidence or guess the actual executor from prose.

## Harness transcripts

Self-reported notes are sparse (an agent can work for minutes without
emitting one), so the terminals read what the harness already records on
this machine, read-only:

| Harness | Source | Agent attribution |
| --- | --- | --- |
| Claude Code | `~/.claude/projects/<project-slug>*/<session>.jsonl` (or `$CLAUDE_CONFIG_DIR/projects`) and `<session>/subagents/agent-*.jsonl` | main session = resolver; subagent = its `agentType` from `agent-*.meta.json` |
| OpenCode | `$XDG_DATA_HOME/opencode/opencode.db` (default `~/.local/share/opencode/opencode.db`; override with `ASTACK_OPENCODE_DB`), tables `session_v2` / `session_message` | the session's `agent`; a root session = resolver |

If the resolver itself runs as a subagent, the main session is shown as
**Main session** instead. Scope rules:

- only sessions whose working directory is the project root or below it;
- only sessions that mention the run id, plus their subagent sessions;
- only entries inside the run's window: 15 minutes before its first event
  until 10 minutes after its last event (or now, while the run is open).

Values that look like credentials (API keys, tokens, bearer headers,
`password=`/`secret=`/`token=` assignments, private keys) are redacted on
the server before anything reaches the page. Tool output is clipped at 200
lines / 12 KB per call and labeled when clipped. The OpenCode database is
opened with `mode=ro` and `query_only`; Claude Code files are only read.
Older OpenCode versions that predate `session_v2` are not read; their runs
fall back to reported notes. Pass `--no-transcripts` to never read either
store.

## Telemetry

The server tails `.agent-stack/runs/<run-id>/state.json` and append-only
`events.jsonl`. Existing event types and schemas are unchanged.
`detail` is a string containing JSON for structured payloads:

| Type | Detail |
| --- | --- |
| `agent-start` | `{"agent":"developer","model":"provider/model","variant":"high"}` (omit unknown model/variant) |
| `agent-end` | `{"agent":"developer","status":"done\|partial\|blocked"}` |
| `note` | `{"agent":"developer","kind":"thought\|command\|result\|error\|activity","doing":"..."}` |
| `handoff` | full handoff contract; optional `targetAgent` disambiguates the recipient |
| `report` | full report contract, including observed `commands`/`results` |
| `jev-request` | full `{agent,model,state,questions}` body, no credentials |
| `jev-response` | full judgement body |
| `usage` | `{"agent":"...","input":N,"output":M,"total":T,"source":"self-reported"}` (omit unknown values) |

From a code worktree, address the **run-state project root** explicitly:

```sh
astack run-state --root <run-state-project-root> event --run <run-id> \
  --type note \
  --detail '{"agent":"developer","kind":"thought","doing":"Keeping click and keyboard inputs on the same state transition to avoid divergence."}'
```

Only the resolver uses `transition` and `record-*`. Telemetry never changes
the phase or corrective budget. A specialist without event-writing
permission returns public notes to the resolver rather than bypassing
its role restrictions. Resolver-executed work stays attributed to resolver.
Unattributed verification events appear as **Run**, not an invented agent.

## Models and usage

Reported entry models/effort take precedence over project configuration;
the model tooltip identifies the source. Otherwise `/api/meta` uses
`OPENCODE_*_MODEL` / `OPENCODE_*_VARIANT` from `.agent-stack/config.conf`.
First occurrence wins, matching the installer. `inherit` resolves to
the resolver model when known, marked inherited.

Usage is self-reported, not billing data. Missing fields stay unknown;
input + output produces a total only when both numbers were supplied.
Token tables do not read harness session stores.

## Read-only and offline

The server implements GET for `/`, `/api/runs`, `/api/state`, `/api/board`,
`/api/events?since=N`, `/api/transcript?since=N` and `/api/meta`.
POST/PUT/DELETE/PATCH return 405. There are no runtime requests beyond these
same-origin APIs. The Board endpoint uses the server's configured CLI session
to read the run's linked thread. The server binds to 127.0.0.1 by default; transcripts
contain your sessions' commands and output, so do not expose it on a shared
network address. Never emit API keys, session credentials or unrelated run
data. Redaction is pattern-based, not a guarantee: if a credential appears,
stop the run and rotate it.

## Artwork and verification

Original artwork: [Kenney Mini Characters 2.0](https://kenney.nl/assets/mini-characters),
CC0. License and provenance live beside the template in
`KENNEY-LICENSE.txt`; `characters.json` (atlas v3) records the source GLBs,
clips, directional sequences, per-sequence crops and ground anchors, and one
WebP sheet per character. The generator renders at 2× (`ATLAS_SCALE`) inside
a margin and fails if any frame still touches the render frame, so hands and
heads are never clipped.
To regenerate after downloading and unpacking the official pack:

```sh
npm install --prefix <temporary-directory> three@0.181.1 playwright@1.56.1
node scripts/render-watch-characters.mjs <unpacked-pack> \
  <temporary-directory>/node_modules \
  .agent-stack/templates/watch/characters.json
```

The generator uses Chromium (`CHROMIUM_PATH` can override its executable).
These are development-only dependencies, not installation prerequisites.

`sh tests/test-watch-office.sh` checks reachability and obstacle clearance
from every desk to coworkers, the walkway and coffee corner.
`sh tests/test-watch.sh` checks contracts, API read-only behavior,
embedded sprites, missing-art fallback, config precedence, and transcript
scoping (project boundary, run membership, subagents, OpenCode sessions),
redaction, clipping, diffs and incremental reads against fixture sessions.
The optional browser regression suite covers the transcript terminal
(running tools patched in place, untrusted text, thinking markers), real
attribution, filters,
untruncated commands, report evidence, verdict precedence, scroll/expansion
retention, desk selection, click-to-walk, per-frame collision checks,
conversations, return-to-desk, coffee, pause, reduced motion, zoom,
keyboard behavior, mobile layout, run switching, absence of fake telemetry
and absence of external requests:

```sh
node tests/watch-ui.mjs <temporary-directory>/node_modules
```

Port occupied? Pass `--port 0` to choose an available one.
Template and atlas changes require restarting the watch server; the page
is loaded once at startup.
