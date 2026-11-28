# Manin Studio Agent Office

Open-source interactive 3D office for Orca. Version 0.7.1.

## Open source & license

Agent Office is open-source software developed by Manin Studio and released under the [MIT License](LICENSE). You are free to use, study, modify, integrate and redistribute the software for personal, educational, research and commercial purposes, provided that the copyright and license notices are retained.

Contributions, forks and independent improvements are welcome. The software is provided as is, without warranty. Third-party dependencies retain their respective licenses. The MIT License grants rights to the published software, not access to private infrastructure, accounts, credentials, agent data or confidential configurations; it does not grant trademark rights or imply endorsement by Manin Studio.

## Preview
Node.js 22.12+.
```sh
npm install --ignore-scripts
npm test
npm run build
npm run dev -- --port 5173 --strictPort
```
Use http://localhost:5173 locally or forward the port through SSH. Do not expose the development server publicly.

## Features
- Seven independent procedural streetwear agent models, seated poses, articulated head and arms.
- Isometric cyber-loft with original procedural artwork, rounded furniture, glass partitions, meeting area, coffee bar, server racks and decorative animated core.
- Camera orbit, zoom, top view, lighting switch, pause and agent selection.
- Explicit demonstration mode, status labels and selection rings.

## Integration status
The scene currently uses demo data by default. Dashboard textures and the animated core are decorative, not real metrics. The Orca manifest and host bridge remain provisional; do not install into production until validated against the installed Orca SDK and real agent ID/status methods. No arbitrary shell commands, agent mutation or external network requests are implemented by the application. Dependency installation requires registry access; review and commit a lockfile before release.

## Development
The scene uses Three.js with local bundled dependencies. No Bot World code or assets are included. Project code is MIT-licensed; dependencies have their own licenses.

## Lounge / v0.3.0
A new room contains a gaming couch (two reserved seats), two coffee sofas (four seats), an espresso machine, console-inspired hardware and an occupancy-controlled TV with original GTA VI-inspired typography. Only idle agents enter the lounge; waiting/unknown/error statuses stay at or return to their workstations. Routes use fixed waypoints, not full collision avoidance. The TV switches on after an agent arrives at a gaming seat and off when the last leaves. In demo mode select an agent and use the demo button to simulate idle/working transitions. No actual Orca tasks are started. Use the Lounge camera shortcut to inspect the room. Browser rendering and installed-host integration still require verification.

## v0.4.0 — Navigation and visual activity
Grid-based A* routing with static obstacle footprints, smoothed paths, seat access portals and cached routes replaces fixed waypoints. All 42 desk/seat combinations were checked against the navigation algorithm. Agents turn smoothly and display their simulated activity separately from Orca status. Adjacent occupied seats show decorative social links; these are not real messages or tasks. No meetings or agent calls are triggered. Dynamic agent-to-agent avoidance, browser visual verification, full npm test/build execution and Orca integration remain pending.

## v0.5.0 — Orca live status (experimental)
The sandboxed UI uses the documented `workspace.readContext` and `agents.list` methods and subscribes to `agent.status.changed` and `workspace.changed`, with an 8-second polling fallback. It lists agents in the focused workspace only. Assign each role to its terminal in the role card. Terminal IDs and session IDs are matched explicitly; changing workspace clears assignments, changing session invalidates a binding, and missing/unknown statuses never become idle. Bindings are memory-only. Titles, prompts and task text are not retained. No worker, command execution, agent launches or network access.

Build a standalone plugin folder: `npm run build:orca`. Validate and inspect with `orca plugin validate ./plugin-dist` and `orca plugin inspect ./plugin-dist`. Do not use the source folder for installation (it contains node_modules). After reviewing permissions, use the documented local development load command on the host that actually owns the Orca plugin runtime. This package is not yet validated in a live Orca instance. The SDK's focused-workspace agents.list is not a global bot/worker registry.

## Git distribution
The main branch contains source code. GitHub Actions builds and tests the package on pushes to main (and manual runs). Only after successful checks does it create or advance the release branch, without force-pushing. Same-version builds do not replace a published release; bump package and manifest versions together for the next release.

After the first successful publish, install using `manin-git/agent-office@release` (Git source with ref `release`) in Orca. If the repository is private, the Orca host must have its own Git credentials. Public Git access does not require repository authentication. Use the manual Update action after reviewing the changes. The package has no worker and no extra privileges. Do not install from main or enable automatic updates until the live host has been tested. GitHub package checks are not a substitute for Orca's own validation. A dependency lockfile still needs to be generated and committed for fully repeatable dependency installation.

## v0.6.0 — Live office & autonomous leisure
Automatically binds unique named role titles, otherwise displays a stable generic terminal slot with the actual agent kind (not an asserted role). Manual overrides remain available for the current workspace. Real status updates use documented host events plus 1.5-second polling; a workspace terminal update no longer automatically discards bindings. Task and terminal titles are optional session-only display; no prompts are persisted or transmitted. The sidebar reports host availability and terminal count. Idle agents rotate among coffee, games, standing conversations and reachable roaming points; incoming work interrupts leisure and returns the avatar to its desk. Social gestures are purely visual, never real agent messages. Unknown/unbound agents remain at their desks. The documented sandboxed panel API still covers the focused workspace only, and the seven existing avatars represent at most seven terminal agents. No worker, shell access, write capability or external service added. Live host verification remains required.

## v0.7.0 — Select your own bots and characters
The live office starts empty. Select up to seven existing Orca bots in the catalog, assign one of eight original 3D appearance presets, change the look at any time, or remove a bot from the office without deleting it in Orca. Duplicate bot IDs and seat assignments are rejected. The plugin's private storage holds only host-qualified bot keys, seat numbers and appearance preset IDs, not task text. No automatic staffing or fixed job titles are used by the live panel. The original TEAM array is retained solely for geometry and legacy unit tests.

**Permission change:** the catalog is not exposed by the sandboxed panel Host API. This version adds an explicitly approved trusted worker, executing only fixed read-only Orca CLI commands (`bot list --json` and `worktree ps --since 24h --json`), without a shell, with bounded output, a timeout and restricted executable resolution. It refuses root on Unix. The panel requests the worker via plugin.request and stores its own settings via storage:own. A trusted worker is not an OS sandbox and runs with the plugin host account's privileges; review the new permission before enabling. No bot creation, task dispatch, messages, shell input, or third-party network integration is implemented. The worker must reach the intended Orca host's CLI. It does not install a CLI or alter server settings. Bot status is derived only from observed unambiguous local worktree agents; paired bots and absent/unconfirmed statuses remain unknown. Host-specific runtime and installation tests are still required.

## v0.7.1 — CLI connection diagnostics
Use the packaged launcher or platform-specific installed CLI; on Linux never invoke the GNOME `orca` binary. Keep the Orca profile/environment selector and XDG config context. The optional environment override in the connection section is session-only; no credentials are accepted. CLI failure codes and platform are shown without raw stderr, tokens, file paths or prompts. JSON errors returned with nonzero exit codes are decoded. The plugin still requires an accessible runtime and does not modify host configuration.

## v0.7.2 — Live bot state rollup
Reads the full workspace listing (up to 2,000 rows per host) instead of filtering out inactive bot homes by time. Uses the host's sidebar status for native chats and delegated workspaces, including idle homes with no terminal. Matches exactly one bot home by its unambiguous name on its own host; paired host reads also verify the stable bot ID against that host's roster. Unknown, truncated and unreachable observations are not silently treated as idle. The panel displays the number of recognized statuses and matched homes. Confirmed idle avatars use autonomous leisure; working and waiting statuses interrupt leisure. Regression tests cover idle homes, native chat work, delegated activity, stale rows and return to leisure. No additional permissions or task dispatch.

## v0.7.3 — Connection resilience
Status polling runs sequentially, 5 seconds after each successful response. Bot roster reads are cached separately per CLI/host for 60 seconds (manual refresh bypasses cache). CLI subprocess timeout is 15 seconds and the panel request budget is 60 seconds. Temporary failures or partial status reads retain each bot's last verified status in memory for at most 60 seconds, with a cached marker; confirmed new states override immediately. No data is invented on expiry. Retry delay grows from 2 to 30 seconds without overlapping polls. Connection diagnostics display last full sync, response latency, status age, successes, failures, recoveries and safe error codes. Environment changes clear the status cache; opt-out immediately drops cached task titles. No new permissions, no server configuration changes, and no real agent actions are added. Integration verification on a running Orca host remains necessary.

## v0.7.4 — Office life
The real Orca status is unchanged; only confirmed idle bots perform local visual self-development, reading, typing, mouse use, phone browsing, coffee, chatting, gaming and meal breaks. Topics are inferred from the bot's catalog name with a generic fallback, not from private prompts or a model call. The 3D director office replaces the meeting room, with an executive white single-monitor workstation; one uniquely named director is assigned that desk while saved roster slots and appearance IDs remain unchanged. The lounge extends by a dining annex, four seats and an animated refrigerator with food pickup; paths respect static furniture footprints. Real work overrides every simulated activity. The status cache still works but its label has been removed from the 3D tags. No new permissions, external requests, or infrastructure changes. Visual rendering and live integration need a host smoke test.

## v0.7.5 — Lively office
Expanded the main floor toward the rear, enclosing the executive desk on four glass sides with a walkable doorway. The fridge now sits next to the espresso bar; all navigation footprints share the scene coordinates. Idle-only study sessions are shorter (16–28 seconds), with longer phone, coffee, social, meal and game breaks. Five seeded 30-minute simulations with seven idle bots averaged approximately 34% study (32.7–34.8%); real tasks still preempt simulated activities. All 105 routes were reachable. No change to permissions, saved roster, or runtime connection settings.
