# Spec change requests

A record of every change to behavior, data formats or module boundaries, oldest first. Since spec
2.0 the spec documents are updated with the change itself; entries marked "implemented-pending-spec"
up to 2026-12-23 are folded into spec 2.1. See [the changelog](spec-changelog.md).

**Spec v1.2 (2026-12-15)** folds in SCR-001 to SCR-014 and SCR-016 to SCR-021. SCR-015 stays proposed (Phase 2, needs design). See `docs/SPEC-CHANGELOG.md`.

SCR-001 to SCR-012: **folded into spec v1.2**.

| ID | Date | Document | Proposal | Reason |
|---|---|---|---|---|
| SCR-001 | 2026-12-14 | doc 02 §8 (Security) | Replace "plus the configured LLM origin" with "plus `http:`/`https:` for the LLM endpoint configured at run time". | A meta CSP is fixed when the page loads, before Settings are read (D-004). |
| SCR-002 | 2026-12-14 | doc 10 §2 | End module `from` paths with `/` (`'^src/core/'`), and list the rules for `ui`, `render`, `sim`, `world` and `importer`. | `^src/sim` also matches `src/sim-utils.ts`. The doc 02 §3 table has more constraints than the sketch encodes (D-011). |
| SCR-003 | 2026-12-14 | doc 02 §2 | "TypeScript 6.0" (or "the newest version supported by typescript-eslint"). Add the dev-only tools `playwright-core` and `globals` (ADR-016). | D-002, ADR-016. |
| SCR-004 | 2026-12-14 | `fixtures/README.md` (Truth file contents) | State that `rooms[].labelAt` is the horizontal center of the label on its text baseline. | A crop centered on `labelAt` cuts the text in half (D-016). |
| SCR-005 | 2026-12-14 | ADR-009 (Consequences) | Add: "From `file://`, the OCR core and language data must be embedded in the single worker blob; a blob worker cannot load another blob URL." | SP-1 finding (D-005). |
| SCR-006 | 2026-12-14 | `prompts/implementation-kickoff.md` | Bring it in line with the variant sent in chat, or note which is authoritative (SP-5 placement, markers in M4, `content/` protection). | Two different versions exist (D-001). |
| SCR-007 | 2026-12-14 | doc 09 §18 | Replace the single `run` method with doc 02's `runFunction` and `runSnippet`. | Two definitions conflict; `predict` needs snippets (D-018). |
| SCR-008 | 2026-12-14 | doc 03 §7 invariant 1 | Say "positive signed area (shoelace) in image coordinates" instead of "counter-clockwise". | Image space is y-down, so "counter-clockwise" is ambiguous (D-019). |
| SCR-009 | 2026-12-14 | doc 02 §4 `StoragePort` | Add `deletePack`. Store packs as an opaque `StoredPack` record, since `core` cannot reference `ContentPack`. | D-020, D-021. |
| SCR-010 | 2026-12-14 | doc 13 §1, doc 09 | Define `GameBalance` (field names and defaults) or point to its definition. | Referenced but undefined (D-025). |
| SCR-011 | 2026-12-14 | doc 10 §3 (Performance row) | "Vitest timing tests (`npm run test:perf`)" instead of "Vitest bench". | Vitest 5 API change (D-030). |
| SCR-012 | 2026-12-14 | doc 08 §5 | Mention Jump Point Search as the expected way to meet the 10 ms budget on open office floors. | Plain A* misses the budget by 2–4× on 400 × 280 grids (D-028). |

From SCR-013 on, entries use the owner's template (2026-12-15).

**Contents:**

- [SCR-013: Remembered blueprint folder outside the app](#scr-013-remembered-blueprint-folder-outside-the-app)
- [SCR-014: Preset office maps, playable from the main menu](#scr-014-preset-office-maps-playable-from-the-main-menu)
- [SCR-015: Manager NPC and in-person meetings](#scr-015-manager-npc-and-in-person-meetings)
- [SCR-016: Collision and clearance against exact geometry, not grid cells](#scr-016-collision-and-clearance-against-exact-geometry-not-grid-cells)
- [SCR-017: CI runs on GitHub Actions, with a hosted preview of main](#scr-017-ci-runs-on-github-actions-with-a-hosted-preview-of-main)
- [SCR-018: Importer S1 defaults for dark strokes](#scr-018-importer-s1-defaults-for-dark-strokes)
- [SCR-019: Rotate the camera with the right mouse button](#scr-019-rotate-the-camera-with-the-right-mouse-button)
- [SCR-020: Click an object to open its info menu](#scr-020-click-an-object-to-open-its-info-menu)
- [SCR-021: World scale: enlarge each building evenly so corridors and doors are roomy](#scr-021-world-scale-enlarge-each-building-evenly-so-corridors-and-doors-are-roomy)
- [SCR-022: Full-floor map for finding rooms](#scr-022-full-floor-map-for-finding-rooms)
- [SCR-023: Door host-wall check allows the gap beside the door](#scr-023-door-host-wall-check-allows-the-gap-beside-the-door)
- [SCR-024: Notation from the floor-plan extraction suite](#scr-024-notation-from-the-floor-plan-extraction-suite)
- [SCR-025: A room with no door is solid](#scr-025-a-room-with-no-door-is-solid)
- [SCR-026: Phase 1 day clock and rollover](#scr-026-phase-1-day-clock-and-rollover)
- [SCR-027: Computer station with an AI Chat app](#scr-027-computer-station-with-an-ai-chat-app)
- [SCR-028: Structured floor-plan input (`9to5-floorplan` v1)](#scr-028-structured-floor-plan-input-9to5-floorplan-v1)
- [SCR-029: Remove the building editor and the image importer](#scr-029-remove-the-building-editor-and-the-image-importer)
- [SCR-030: Revised floorplan v1 contract, secure and elevator doors](#scr-030-revised-floorplan-v1-contract-secure-and-elevator-doors)
- [SCR-031: Usable doors, elevator assemblies, hidden room contents, see-through walls](#scr-031-usable-doors-elevator-assemblies-hidden-room-contents-see-through-walls)
- [SCR-032: Settings in the pause menu, settings trimmed, HUD layout and controls](#scr-032-settings-in-the-pause-menu-settings-trimmed-hud-layout-and-controls)
- [SCR-033: Work Week 1.1 content loading, `workweek` module, furnishing obstacles](#scr-033-work-week-11-content-loading-workweek-module-furnishing-obstacles)
- [SCR-034: Automatic doors, always-run, Q task list, minimap button, click-only interaction](#scr-034-automatic-doors-always-run-q-task-list-minimap-button-click-only-interaction)
- [SCR-035: Task list details, filters and sort](#scr-035-task-list-details-filters-and-sort)
- [SCR-036: `content/` layout, Scenario Editor and scenario table](#scr-036-content-layout-scenario-editor-and-scenario-table)
- [SCR-037: `elevator-door` connection kind, static elevator doors](#scr-037-elevator-door-connection-kind-static-elevator-doors)
- [SCR-038: Player chat with nearby coworkers](#scr-038-player-chat-with-nearby-coworkers)
- [SCR-039: End-of-day scorecard, EP/PP awards and in-memory run saves](#scr-039-end-of-day-scorecard-eppp-awards-and-in-memory-run-saves)
- [SCR-040: Floors load on first visit, loading screen between floors](#scr-040-floors-load-on-first-visit-loading-screen-between-floors)
- [SCR-041: Start menu, Settings dialog with tabs, Log window and camera buttons](#scr-041-start-menu-settings-dialog-with-tabs-log-window-and-camera-buttons)
- [SCR-042: Scenario folders (`content/preset/`, `content/user/`), `scenario.json`, Scenario Viewer](#scr-042-scenario-folders-contentpreset-contentuser-scenariojson-scenario-viewer)
- [SCR-043: Chat window with Events tab, task list layout, no version line](#scr-043-chat-window-with-events-tab-task-list-layout-no-version-line)
- [SCR-044: Stairs in floorplan specs draw treads and a badge; the schema example](#scr-044-stairs-in-floorplan-specs-draw-treads-and-a-badge-the-schema-example)
- [SCR-045: Scenario Editor: Setup / Floor Spec / Library tabs, Save and Discard, Create and Import, local write API](#scr-045-scenario-editor-setup--floor-spec--library-tabs-save-and-discard-create-and-import-local-write-api)
- [SCR-046: Hotkeys T and G, Esc toggles the Menu, seconds on the clock, answer letters, name and title label](#scr-046-hotkeys-t-and-g-esc-toggles-the-menu-seconds-on-the-clock-answer-letters-name-and-title-label)
- [SCR-048: Task list is a sortable, filterable table](#scr-048-task-list-is-a-sortable-filterable-table)
- [SCR-047: Remove the needs system; bundle only two presets](#scr-047-remove-the-needs-system-bundle-only-two-presets)
- [SCR-049: First-person view](#scr-049-first-person-view)
- [SCR-052: Person attributes on the player and coworkers](#scr-052-person-attributes-on-the-player-and-coworkers)
- [SCR-051: Chat reaches the nearest coworker in a frontal cone](#scr-051-chat-reaches-the-nearest-coworker-in-a-frontal-cone)
- [SCR-050: Scenario packages (`.scnr`) with variants, `lib/` and `cfg/`, the content/user folder grant](#scr-050-scenario-packages-scnr-with-variants-lib-and-cfg-the-contentuser-folder-grant)
- [SCR-054: Scenario Inspector and Editor tabs, Create from AI, version check](#scr-054-scenario-inspector-and-editor-tabs-create-from-ai-version-check)
- [SCR-056: `.scnr` JSON Schema and a Full Scenario Test that samples every schema feature](#scr-056-scnr-json-schema-and-a-full-scenario-test-that-samples-every-schema-feature)
- [SCR-053: Variant picker, best PP per variant, scenario EP bank, morning checkpoints that survive a reload](#scr-053-variant-picker-best-pp-per-variant-scenario-ep-bank-morning-checkpoints-that-survive-a-reload)
- [SCR-055: Avatar HUD, character sheet and NPC interaction log](#scr-055-avatar-hud-character-sheet-and-npc-interaction-log)
- [SCR-057: Lean in-world LLM prompts, AI Chat state and time stamps](#scr-057-lean-in-world-llm-prompts-ai-chat-state-and-time-stamps)
- [SCR-058: Help button with a shared cooldown replaces LLM help in tasks](#scr-058-help-button-with-a-shared-cooldown-replaces-llm-help-in-tasks)
- [SCR-061: Blueprint rename, `bp/` folder, variants file, one Furnishings layout, no Free Play](#scr-061-blueprint-rename-bp-folder-variants-file-one-furnishings-layout-no-free-play)
- [SCR-070: Sudoku becomes 4×4 (solvable in under 30 seconds)](#scr-070-sudoku-becomes-44-solvable-in-under-30-seconds)
- [SCR-060: Day-end auto-save, End run, quit confirmation, scenario settings and Data tab](#scr-060-day-end-auto-save-end-run-quit-confirmation-scenario-settings-and-data-tab)
- [SCR-059: Character sheet tabs, Task Help Request bar, first-person turns the body, HUD polish](#scr-059-character-sheet-tabs-task-help-request-bar-first-person-turns-the-body-hud-polish)
- [SCR-080: Risky reputation answers and gate hint](#scr-080-risky-reputation-answers-and-gate-hint)
- [SCR-100: Scenario map page, Blueprint Edit/View tabs and per-section AI packs](#scr-100-scenario-map-page-blueprint-editview-tabs-and-per-section-ai-packs)
- [SCR-101: Scenario Refresh with a conflict choice](#scr-101-scenario-refresh-with-a-conflict-choice)
- [SCR-102: Library Assets tab](#scr-102-library-assets-tab)
- [SCR-103: Saving checks every cross-reference](#scr-103-saving-checks-every-cross-reference)
- [SCR-090: Social capital (four axes, LLM scoring, preset test rolls, 3 awards per coworker per run)](#scr-090-social-capital-four-axes-llm-scoring-preset-test-rolls-3-awards-per-coworker-per-run)
- [SCR-120: Start-of-run intro popup and the Help! app](#scr-120-start-of-run-intro-popup-and-the-help-app)
- [SCR-130: Task Help Request cooldown per variant](#scr-130-task-help-request-cooldown-per-variant)
- [SCR-131: A JSON file with a syntax error loads into the editor as text](#scr-131-a-json-file-with-a-syntax-error-loads-into-the-editor-as-text)
- [SCR-150: Play filters, New and Updated marks, focused test presets](#scr-150-play-filters-new-and-updated-marks-focused-test-presets)
- [SCR-160: Offline social test asks questions; every LLM call counts as AI usage](#scr-160-offline-social-test-asks-questions-every-llm-call-counts-as-ai-usage)
- [SCR-110: Walking coworkers](#scr-110-walking-coworkers)
- [SCR-111: "Test: NPC behaviours" preset](#scr-111-test-npc-behaviours-preset)
- [SCR-180: Windows (procedural and manual)](#scr-180-windows-procedural-and-manual)
- [SCR-170: NPC greetings](#scr-170-npc-greetings)
- [SCR-190: Fetch tasks (pick up, carry, turn in)](#scr-190-fetch-tasks-pick-up-carry-turn-in)
- [SCR-191: "Updated" compares timestamps](#scr-191-updated-compares-timestamps)
- [SCR-140: Meetings resolved with the run seed, invitations, unannounced meetings and the Calendar](#scr-140-meetings-resolved-with-the-run-seed-invitations-unannounced-meetings-and-the-calendar)
- [SCR-210: Joining meetings and the meeting dialog](#scr-210-joining-meetings-and-the-meeting-dialog)
- [SCR-200: Remove secure doors and restricted areas (blueprint v2)](#scr-200-remove-secure-doors-and-restricted-areas-blueprint-v2)
- [SCR-201: Access config](#scr-201-access-config)
- [SCR-202: Task reward `unlock`](#scr-202-task-reward-unlock)
- [SCR-203: Softlock check](#scr-203-softlock-check)
- [SCR-204: Access state on the maps](#scr-204-access-state-on-the-maps)
- [SCR-230: Map info popups instead of tooltips](#scr-230-map-info-popups-instead-of-tooltips)
- [SCR-240: Task chains](#scr-240-task-chains)
- [SCR-241: Epics](#scr-241-epics)
- [SCR-242: Epics in the task list](#scr-242-epics-in-the-task-list)
- [SCR-280: Scenario Editor tab names and help diagrams](#scr-280-scenario-editor-tab-names-and-help-diagrams)
- [SCR-260: Settings confirmations, model list and graphics presets](#scr-260-settings-confirmations-model-list-and-graphics-presets)
- [SCR-250: UI scale setting](#scr-250-ui-scale-setting)
- [SCR-251: Phone layout of the Play screen](#scr-251-phone-layout-of-the-play-screen)
- [SCR-320: Play table counts config and library files; Play, Record and Settings columns](#scr-320-play-table-counts-config-and-library-files-play-record-and-settings-columns)
- [SCR-330: Unlocks need a fully right result](#scr-330-unlocks-need-a-fully-right-result)
- [SCR-331: Answers in talks and meetings can unlock](#scr-331-answers-in-talks-and-meetings-can-unlock)
- [SCR-332: Softlocks are warnings unless the player is stuck](#scr-332-softlocks-are-warnings-unless-the-player-is-stuck)
- [SCR-300: Thinking bubble while a coworker replies](#scr-300-thinking-bubble-while-a-coworker-replies)
- [SCR-301: White dialog bodies with a colored title bar](#scr-301-white-dialog-bodies-with-a-colored-title-bar)
- [SCR-302: Reputation requirement bar](#scr-302-reputation-requirement-bar)
- [SCR-303: Portrait header in the coworker dialog](#scr-303-portrait-header-in-the-coworker-dialog)
- [SCR-304: Every reward and finished activity is a notification](#scr-304-every-reward-and-finished-activity-is-a-notification)
- [SCR-305: Sudoku without live checking](#scr-305-sudoku-without-live-checking)
- [SCR-310: Runs are not saved](#scr-310-runs-are-not-saved)
- [SCR-360: Next-step hints for chained tasks](#scr-360-next-step-hints-for-chained-tasks)
- [SCR-390: Schema tab and schema validation in the Scenario Editor](#scr-390-schema-tab-and-schema-validation-in-the-scenario-editor)
- [SCR-270: Windows are see-through openings](#scr-270-windows-are-see-through-openings)
- [SCR-271: Floor labels at stair and elevator entry points](#scr-271-floor-labels-at-stair-and-elevator-entry-points)
- [SCR-380: Create from AI prompts rewritten](#scr-380-create-from-ai-prompts-rewritten)
- [SCR-290: Meetings reach the calendar only when accepted](#scr-290-meetings-reach-the-calendar-only-when-accepted)
- [SCR-291: Meetings may overlap](#scr-291-meetings-may-overlap)
- [SCR-420: Ceilings in first person](#scr-420-ceilings-in-first-person)
- [SCR-421: Floor labels and map symbols for usable items](#scr-421-floor-labels-and-map-symbols-for-usable-items)
- [SCR-430: People directory (P)](#scr-430-people-directory-p)
- [SCR-311: The EP bank counts each day once](#scr-311-the-ep-bank-counts-each-day-once)
- [SCR-272: Windows show from both sides of their wall](#scr-272-windows-show-from-both-sides-of-their-wall)
- [SCR-370: Close buttons at the top right of every popup](#scr-370-close-buttons-at-the-top-right-of-every-popup)
- [SCR-371: The log is a tab of the Settings dialog](#scr-371-the-log-is-a-tab-of-the-settings-dialog)
- [SCR-372: Readable, smaller notices on phones](#scr-372-readable-smaller-notices-on-phones)
- [SCR-400: The Config section is now the Manifest](#scr-400-the-config-section-is-now-the-manifest)
- [SCR-340: Inventory tab with a pick-up and delivery log](#scr-340-inventory-tab-with-a-pick-up-and-delivery-log)
- [SCR-341: Player block in one row of three columns](#scr-341-player-block-in-one-row-of-three-columns)
- [SCR-342: Character sheet in the Menu, key H](#scr-342-character-sheet-in-the-menu-key-h)
- [SCR-350: Floor maps are discovered by visiting](#scr-350-floor-maps-are-discovered-by-visiting)
- [SCR-351: Floor status on the map](#scr-351-floor-status-on-the-map)
- [SCR-352: A lock not yet met does not refuse from afar](#scr-352-a-lock-not-yet-met-does-not-refuse-from-afar)
- [SCR-410: Short Help! pages and Inspector source filters](#scr-410-short-help-pages-and-inspector-source-filters)
- [SCR-460: Exclamation mark over usable items](#scr-460-exclamation-mark-over-usable-items)
- [SCR-470: The Scenario Inspector table matches the Play table](#scr-470-the-scenario-inspector-table-matches-the-play-table)
- [SCR-471: Missing manifest and library elements have empty editor tabs](#scr-471-missing-manifest-and-library-elements-have-empty-editor-tabs)
- [SCR-440: Notifications and Updates tabs replace Events](#scr-440-notifications-and-updates-tabs-replace-events)
- [SCR-441: Identity tab and dialog separators](#scr-441-identity-tab-and-dialog-separators)
- [SCR-450: Walking coworkers change floors](#scr-450-walking-coworkers-change-floors)
- [SCR-490: User manual in the main menu](#scr-490-user-manual-in-the-main-menu)
- [SCR-510: Test, Premade and User scenario lists](#scr-510-test-premade-and-user-scenario-lists)
- [SCR-520: Build report for main](#scr-520-build-report-for-main)
- [SCR-540: Variant popup before a run](#scr-540-variant-popup-before-a-run)
- [SCR-530: Daily objectives and starting values per variant](#scr-530-daily-objectives-and-starting-values-per-variant)
- [SCR-531: A day's objectives gate the next day](#scr-531-a-days-objectives-gate-the-next-day)
- [SCR-560: Quest marks overhead](#scr-560-quest-marks-overhead)
- [SCR-550: Pictures on walls and floors](#scr-550-pictures-on-walls-and-floors)
- [SCR-532: Shorter start-of-run popup](#scr-532-shorter-start-of-run-popup)
- [SCR-533: Larger social capital awards](#scr-533-larger-social-capital-awards)
- [SCR-500: Nine more minigames](#scr-500-nine-more-minigames)
- [SCR-570: Tasks played at a place](#scr-570-tasks-played-at-a-place)
- [SCR-571: Going home early](#scr-571-going-home-early)
- [SCR-572: Endings](#scr-572-endings)
- [SCR-600: content/ folders match the list filters](#scr-600-content-folders-match-the-list-filters)
- [SCR-610: Design spec 2.0](#scr-610-design-spec-20)
- [SCR-620: Avatars are separate from variants](#scr-620-avatars-are-separate-from-variants)
- [SCR-630: First person hides the labels of coworkers out of sight](#scr-630-first-person-hides-the-labels-of-coworkers-out-of-sight)
- [SCR-640: Work talk odds are drawn as a bar](#scr-640-work-talk-odds-are-drawn-as-a-bar)
- [SCR-641: Start a task from the coworker's dialog](#scr-641-start-a-task-from-the-coworkers-dialog)
- [SCR-642: The chat triangle stays visible anywhere](#scr-642-the-chat-triangle-stays-visible-anywhere)
- [SCR-650: Repeatable minigame tasks](#scr-650-repeatable-minigame-tasks)
- [SCR-651: Preview tab for puzzle banks](#scr-651-preview-tab-for-puzzle-banks)
- [SCR-652: One Minigames element in the Library](#scr-652-one-minigames-element-in-the-library)
- [SCR-670: Personality types](#scr-670-personality-types)
- [SCR-671: One AI chat a day, beside the offline question](#scr-671-one-ai-chat-a-day-beside-the-offline-question)
- [SCR-672: A circle for today's AI chat](#scr-672-a-circle-for-todays-ai-chat)
- [SCR-690: Minigames show what happened; Submit in Cable Connect and Spot the Typo](#scr-690-minigames-show-what-happened-submit-in-cable-connect-and-spot-the-typo)
- [SCR-691: Test: Minigames has one coworker per game](#scr-691-test-minigames-has-one-coworker-per-game)
- [SCR-692: Coffee Run allows 5 to 20 obstacles](#scr-692-coffee-run-allows-5-to-20-obstacles)
- [SCR-693: One timer bar for timed minigames](#scr-693-one-timer-bar-for-timed-minigames)
- [SCR-700: Avatars in their own file](#scr-700-avatars-in-their-own-file)
- [SCR-701: Visual avatar editor](#scr-701-visual-avatar-editor)
- [SCR-710: A work talk can name its prompt](#scr-710-a-work-talk-can-name-its-prompt)
- [SCR-711: Meeting Memory with chosen faces](#scr-711-meeting-memory-with-chosen-faces)
- [SCR-730: Settings previews, order and the Data tab](#scr-730-settings-previews-order-and-the-data-tab)
- [SCR-740: Blueprint View and Test tabs rework](#scr-740-blueprint-view-and-test-tabs-rework)
- [SCR-750: Eleven personality types: pairs and a neutral one](#scr-750-eleven-personality-types-pairs-and-a-neutral-one)
- [SCR-800: Social answers that depend on what they say](#scr-800-social-answers-that-depend-on-what-they-say)
- [SCR-720: Section colors, Dependencies order and folder status](#scr-720-section-colors-dependencies-order-and-folder-status)
- [SCR-760: Built-in minigame levels, time limits and harder mechanics](#scr-760-built-in-minigame-levels-time-limits-and-harder-mechanics)
- [SCR-761: Create from AI writes no minigame levels](#scr-761-create-from-ai-writes-no-minigame-levels)
- [SCR-770: Every floor loads at the start](#scr-770-every-floor-loads-at-the-start)
- [SCR-771: Floor dropdown on the full map](#scr-771-floor-dropdown-on-the-full-map)
- [SCR-860: The start-of-day popup holds the game](#scr-860-the-start-of-day-popup-holds-the-game)
- [SCR-861: Phones show the UI at 80%](#scr-861-phones-show-the-ui-at-80)
- [SCR-862: A facing arrow under every figure](#scr-862-a-facing-arrow-under-every-figure)
- [SCR-863: Scenario name in Settings, building name on the Map](#scr-863-scenario-name-in-settings-building-name-on-the-map)
- [SCR-890: A work area behind a door hides like any other room](#scr-890-a-work-area-behind-a-door-hides-like-any-other-room)
- [SCR-820: Music and sound effects](#scr-820-music-and-sound-effects)
- [SCR-821: Built-in sounds, menu music player, music in the test scenarios](#scr-821-built-in-sounds-menu-music-player-music-in-the-test-scenarios)
- [SCR-864: A legend under the maps](#scr-864-a-legend-under-the-maps)
- [SCR-780: Inbox list, and nothing to start from the task list](#scr-780-inbox-list-and-nothing-to-start-from-the-task-list)
- [SCR-781: Reloading a day restores the chat window and AI Chat](#scr-781-reloading-a-day-restores-the-chat-window-and-ai-chat)
- [SCR-782: Events tab in the chat window](#scr-782-events-tab-in-the-chat-window)
- [SCR-830: Doors open only when someone heads through them](#scr-830-doors-open-only-when-someone-heads-through-them)
- [SCR-790: Start popup shows bars and a tab per day](#scr-790-start-popup-shows-bars-and-a-tab-per-day)
- [SCR-791: Social interaction results layout](#scr-791-social-interaction-results-layout)
- [SCR-792: Daily popup headed by the weekday](#scr-792-daily-popup-headed-by-the-weekday)
- [SCR-870: The social capitals are Skill, Vibe, Power and Rules](#scr-870-the-social-capitals-are-skill-vibe-power-and-rules)
- [SCR-871: Tester title and character sheet tab order](#scr-871-tester-title-and-character-sheet-tab-order)
- [SCR-872: People filters by social capital](#scr-872-people-filters-by-social-capital)
- [SCR-873: AI chat scores across the coworker's own range](#scr-873-ai-chat-scores-across-the-coworkers-own-range)
- [SCR-850: Clothes for avatars and coworkers](#scr-850-clothes-for-avatars-and-coworkers)
- [SCR-851: First and last name; avatars file version 2](#scr-851-first-and-last-name-avatars-file-version-2)
- [SCR-852: Greetings say the first name](#scr-852-greetings-say-the-first-name)
- [SCR-853: Portraits on white, adjustment sliders in bar colors](#scr-853-portraits-on-white-adjustment-sliders-in-bar-colors)
- [SCR-810: Every minigame scores time or accuracy](#scr-810-every-minigame-scores-time-or-accuracy)
- [SCR-880: Smaller game window and Resume](#scr-880-smaller-game-window-and-resume)
- [SCR-840: One kind of user scenario, Copy instead of Import](#scr-840-one-kind-of-user-scenario-copy-instead-of-import)
- [SCR-841: Which element uses which is written in the schemas](#scr-841-which-element-uses-which-is-written-in-the-schemas)
- [SCR-842: Moving scenarios from the browser to the folder](#scr-842-moving-scenarios-from-the-browser-to-the-folder)
- [SCR-854: Thought bubbles](#scr-854-thought-bubbles)
- [SCR-920: Launch Week uses the newer features](#scr-920-launch-week-uses-the-newer-features)
- [SCR-900: One small test scenario per feature](#scr-900-one-small-test-scenario-per-feature)
- [SCR-910: The music player on every menu screen](#scr-910-the-music-player-on-every-menu-screen)
- [SCR-930: Launch Week's own music, and who made a sound](#scr-930-launch-weeks-own-music-and-who-made-a-sound)
- [SCR-940: MIT license and acceptable-use rules](#scr-940-mit-license-and-acceptable-use-rules)
- [SCR-980: The clock stands at 9:00:00 behind the first popup](#scr-980-the-clock-stands-at-90000-behind-the-first-popup)
- [SCR-981: Objectives are bars](#scr-981-objectives-are-bars)
- [SCR-982: The day is a subtitle of the start popups](#scr-982-the-day-is-a-subtitle-of-the-start-popups)
- [SCR-983: Character sheet and picker](#scr-983-character-sheet-and-picker)
- [SCR-984: Settings tabs; no units setting](#scr-984-settings-tabs-no-units-setting)
- [SCR-985: The code sandbox check is removed](#scr-985-the-code-sandbox-check-is-removed)
- [SCR-1030: Objectives and tasks are tracked on screen](#scr-1030-objectives-and-tasks-are-tracked-on-screen)
- [SCR-1031: A new meeting invitation is marked](#scr-1031-a-new-meeting-invitation-is-marked)
- [SCR-970: Outlined facing arrows and clean wall joints](#scr-970-outlined-facing-arrows-and-clean-wall-joints)
- [SCR-971: Door borders show what the player knows of a lock](#scr-971-door-borders-show-what-the-player-knows-of-a-lock)
- [SCR-972: Stairs and elevator icons show access, and are the target](#scr-972-stairs-and-elevator-icons-show-access-and-are-the-target)
- [SCR-973: Target ring and dotted path for walks](#scr-973-target-ring-and-dotted-path-for-walks)
- [SCR-974: Window doors](#scr-974-window-doors)
- [SCR-975: Door colors](#scr-975-door-colors)
- [SCR-976: Wandering coworkers](#scr-976-wandering-coworkers)
- [SCR-990: Less text on Play and the Scenario Inspector](#scr-990-less-text-on-play-and-the-scenario-inspector)
- [SCR-991: Hold to delete or reset](#scr-991-hold-to-delete-or-reset)
- [SCR-992: Built-in levels in each game's tab](#scr-992-built-in-levels-in-each-games-tab)
- [SCR-993: Meeting Memory always starts with Start](#scr-993-meeting-memory-always-starts-with-start)
- [SCR-1020: Auto play planner](#scr-1020-auto-play-planner)
- [SCR-1021: Text bubbles fit their text](#scr-1021-text-bubbles-fit-their-text)
- [SCR-960: Popups keep between the player's stats and the clock](#scr-960-popups-keep-between-the-players-stats-and-the-clock)
- [SCR-961: Tighter phone layout, and 100 % is the default UI scale](#scr-961-tighter-phone-layout-and-100--is-the-default-ui-scale)
- [SCR-977: The player's color follows the leading social capital](#scr-977-the-players-color-follows-the-leading-social-capital)
- [SCR-1060: Every room of Launch Week has a purpose](#scr-1060-every-room-of-launch-week-has-a-purpose)
- [SCR-1050: Objects offer minigames](#scr-1050-objects-offer-minigames)
- [SCR-1051: Built-in models for the games](#scr-1051-built-in-models-for-the-games)
- [SCR-1052: Object dialog](#scr-1052-object-dialog)
- [SCR-1022: Auto play and hints](#scr-1022-auto-play-and-hints)
- [SCR-1061: Lines of one day](#scr-1061-lines-of-one-day)
- [SCR-1062: Pictures and decorations of one day](#scr-1062-pictures-and-decorations-of-one-day)
- [SCR-1063: Insights in work talks](#scr-1063-insights-in-work-talks)
- [SCR-1064: Objects with minigames in Launch Week](#scr-1064-objects-with-minigames-in-launch-week)
- [SCR-1065: Pocket toys in Launch Week](#scr-1065-pocket-toys-in-launch-week)
- [SCR-1066: Launch Week's own look in minigames](#scr-1066-launch-weeks-own-look-in-minigames)
- [SCR-1040: Task goals on the maps](#scr-1040-task-goals-on-the-maps)
- [SCR-1041: Silhouette for floors not yet visited](#scr-1041-silhouette-for-floors-not-yet-visited)
- [SCR-962: Minigames fit the smaller game window on phones](#scr-962-minigames-fit-the-smaller-game-window-on-phones)
- [SCR-1000: The Menu's windows are apps on the computer](#scr-1000-the-menus-windows-are-apps-on-the-computer)
- [SCR-1001: A company picture behind the desktop](#scr-1001-a-company-picture-behind-the-desktop)
- [SCR-1002: Sounds of the computer and the windows](#scr-1002-sounds-of-the-computer-and-the-windows)
- [SCR-1003: Trivia help grays answers out](#scr-1003-trivia-help-grays-answers-out)
- [SCR-1004: Song progress on the music player](#scr-1004-song-progress-on-the-music-player)
- [SCR-1010: A door that opens when a task is accepted](#scr-1010-a-door-that-opens-when-a-task-is-accepted)
- [SCR-1070: Collectibles hidden in the building](#scr-1070-collectibles-hidden-in-the-building)
- [SCR-1071: Collectibles are a record across runs](#scr-1071-collectibles-are-a-record-across-runs)
- [SCR-1072: Exploring rooms pays EP and fills a bar per floor](#scr-1072-exploring-rooms-pays-ep-and-fills-a-bar-per-floor)
- [SCR-1053: A scenario's own words in minigames](#scr-1053-a-scenarios-own-words-in-minigames)
- [SCR-1054: The company logo behind minigames](#scr-1054-the-company-logo-behind-minigames)
- [SCR-1090: Compact controls on phones](#scr-1090-compact-controls-on-phones)
- [SCR-1091: The map's floors are always a dropdown](#scr-1091-the-maps-floors-are-always-a-dropdown)
- [SCR-1092: Less text](#scr-1092-less-text)
- [SCR-1120: Collectible and minigame sounds](#scr-1120-collectible-and-minigame-sounds)
- [SCR-1121: Picking up a task item is heard and told](#scr-1121-picking-up-a-task-item-is-heard-and-told)
- [SCR-1100: Auto play works only for the objectives](#scr-1100-auto-play-works-only-for-the-objectives)
- [SCR-1110: A game speed setting replaces the day length](#scr-1110-a-game-speed-setting-replaces-the-day-length)
- [SCR-1111: Coworkers greet each other](#scr-1111-coworkers-greet-each-other)
- [SCR-1122: The audio preview lists music and sounds apart](#scr-1122-the-audio-preview-lists-music-and-sounds-apart)
- [SCR-1093: The game windows follow light or dark mode](#scr-1093-the-game-windows-follow-light-or-dark-mode)
- [SCR-1140: Big-headed, more detailed people](#scr-1140-big-headed-more-detailed-people)
- [SCR-1170: Two menu tracks by Claude](#scr-1170-two-menu-tracks-by-claude)
- [SCR-1130: Leaving a run asks first](#scr-1130-leaving-a-run-asks-first)
- [SCR-1131: A window door shows only a little of its room](#scr-1131-a-window-door-shows-only-a-little-of-its-room)
- [SCR-1132: An offer says it opens a door](#scr-1132-an-offer-says-it-opens-a-door)
- [SCR-1190: Mail icon instead of the mail line](#scr-1190-mail-icon-instead-of-the-mail-line)
- [SCR-1191: Collectibles have their own tab](#scr-1191-collectibles-have-their-own-tab)
- [SCR-1192: Phone notices at the bottom right; floor on the minimap; joystick bottom left](#scr-1192-phone-notices-at-the-bottom-right-floor-on-the-minimap-joystick-bottom-left)
- [SCR-1193: Social capital shows results only](#scr-1193-social-capital-shows-results-only)
- [SCR-1210: Gender and greeting voice for every person](#scr-1210-gender-and-greeting-voice-for-every-person)
- [SCR-1211: When voices are heard](#scr-1211-when-voices-are-heard)
- [SCR-1212: ElevenLabs voices kept apart from the MIT license](#scr-1212-elevenlabs-voices-kept-apart-from-the-mit-license)
- [SCR-1240: Voices easy to hear and set](#scr-1240-voices-easy-to-hear-and-set)
- [SCR-1241: Visualize view for People](#scr-1241-visualize-view-for-people)
- [SCR-1250: Four more menu tracks, menu music at 80 kbps](#scr-1250-four-more-menu-tracks-menu-music-at-80-kbps)
- [SCR-1220: Mail icon and tracker button left of the avatar](#scr-1220-mail-icon-and-tracker-button-left-of-the-avatar)
- [SCR-1221: Auto play banner over the clock; no click hint while auto play runs](#scr-1221-auto-play-banner-over-the-clock-no-click-hint-while-auto-play-runs)
- [SCR-1222: One-line status bar; N/A for no collectibles](#scr-1222-one-line-status-bar-na-for-no-collectibles)
- [SCR-1270: The built file may be up to 35 MB](#scr-1270-the-built-file-may-be-up-to-35-mb)
- [SCR-1280: The web version downloads its songs when they play](#scr-1280-the-web-version-downloads-its-songs-when-they-play)
- [SCR-1290: Perks bought with EP, set by a Perks element](#scr-1290-perks-bought-with-ep-set-by-a-perks-element)
- [SCR-1291: Perks column, tree popup and finish bonus; scenario settings dialog removed](#scr-1291-perks-column-tree-popup-and-finish-bonus-scenario-settings-dialog-removed)
- [SCR-1300: The other twelve perks](#scr-1300-the-other-twelve-perks)
- [SCR-1310: Coworkers edited visually, with ids that carry their references](#scr-1310-coworkers-edited-visually-with-ids-that-carry-their-references)
- [SCR-1311: An icon on tabs that have a previewer](#scr-1311-an-icon-on-tabs-that-have-a-previewer)
- [SCR-1312: The three wordless greeting voices are removed](#scr-1312-the-three-wordless-greeting-voices-are-removed)
- [SCR-1320: The menu player shows what is really playing](#scr-1320-the-menu-player-shows-what-is-really-playing)
- [SCR-1340: Unused importer and content-pack code removed](#scr-1340-unused-importer-and-content-pack-code-removed)
- [SCR-1350: The confirming hold takes 1 second](#scr-1350-the-confirming-hold-takes-1-second)
- [SCR-1341: Saved-game format and the wasm permission removed](#scr-1341-saved-game-format-and-the-wasm-permission-removed)
- [SCR-1360: Limits on scenario files](#scr-1360-limits-on-scenario-files)
- [SCR-1361: Remember key on this device](#scr-1361-remember-key-on-this-device)
- [SCR-1410: Social questions look like quiz questions](#scr-1410-social-questions-look-like-quiz-questions)
- [SCR-1411: Test scenarios ask for as little walking as possible](#scr-1411-test-scenarios-ask-for-as-little-walking-as-possible)
- [SCR-1412: View buttons at the very top, room name in the minimap frame](#scr-1412-view-buttons-at-the-very-top-room-name-in-the-minimap-frame)
- [SCR-1330: Auto play also works on a social goal beside a Reputation goal](#scr-1330-auto-play-also-works-on-a-social-goal-beside-a-reputation-goal)
- [SCR-1380: A welcome screen before the main menu](#scr-1380-a-welcome-screen-before-the-main-menu)
- [SCR-1420: PP Record with its details in a tooltip](#scr-1420-pp-record-with-its-details-in-a-tooltip)
- [SCR-1421: Leave Work, in every scenario](#scr-1421-leave-work-in-every-scenario)
- [SCR-1390: A reloaded morning puts back what the perks hold](#scr-1390-a-reloaded-morning-puts-back-what-the-perks-hold)
- [SCR-1400: Perk screen with icons, an EP cap and equipping on Customize only](#scr-1400-perk-screen-with-icons-an-ep-cap-and-equipping-on-customize-only)
- [SCR-1401: Remote Work perk](#scr-1401-remote-work-perk)
- [SCR-1430: Pictures that carry information can be zoomed](#scr-1430-pictures-that-carry-information-can-be-zoomed)
- [SCR-1431: Help screen page as a numbered list; no grayed buttons](#scr-1431-help-screen-page-as-a-numbered-list-no-grayed-buttons)
- [SCR-1450: A variant can set a minimum Reputation](#scr-1450-a-variant-can-set-a-minimum-reputation)
- [SCR-1451: Day results say Success or Failure, and fold away the details](#scr-1451-day-results-say-success-or-failure-and-fold-away-the-details)
- [SCR-1460: Notices start in the bottom right corner](#scr-1460-notices-start-in-the-bottom-right-corner)
- [SCR-1461: The prompt near a usable thing is a button](#scr-1461-the-prompt-near-a-usable-thing-is-a-button)
- [SCR-1462: A UI tab with a scale for each area of the screen](#scr-1462-a-ui-tab-with-a-scale-for-each-area-of-the-screen)
- [SCR-1470: The player's face follows Reputation](#scr-1470-the-players-face-follows-reputation)
- [SCR-1480: One logo for the game](#scr-1480-one-logo-for-the-game)
- [SCR-1490: Units are in the column heading](#scr-1490-units-are-in-the-column-heading)
- [SCR-1500: The start popup waits for the office](#scr-1500-the-start-popup-waits-for-the-office)
- [SCR-1510: Endings can multiply a week's EP and PP](#scr-1510-endings-can-multiply-a-weeks-ep-and-pp)
- [SCR-1511: A variant can require another to be beaten](#scr-1511-a-variant-can-require-another-to-be-beaten)
- [SCR-1520: episodes of a world](#scr-1520-episodes-of-a-world)
- [SCR-1521: scenarios of a world share config files](#scr-1521-scenarios-of-a-world-share-config-files)
- [SCR-1530: new names for the main elements](#scr-1530-new-names-for-the-main-elements)
- [SCR-1531: a Challenge class of worlds](#scr-1531-a-challenge-class-of-worlds)
- [SCR-1540: Questions are timed and asked in a window of their own](#scr-1540-questions-are-timed-and-asked-in-a-window-of-their-own)
- [SCR-1541: What runs on a clock can only be finished or abandoned](#scr-1541-what-runs-on-a-clock-can-only-be-finished-or-abandoned)
- [SCR-1542: One Help button per charge, off when it would do nothing](#scr-1542-one-help-button-per-charge-off-when-it-would-do-nothing)
- [SCR-1550: One button style, colored by what a press does](#scr-1550-one-button-style-colored-by-what-a-press-does)
- [SCR-1551: A minigame task can be offered again after Abandon](#scr-1551-a-minigame-task-can-be-offered-again-after-abandon)
- [SCR-1552: One Start, Submit, Abandon and Play again for every minigame](#scr-1552-one-start-submit-abandon-and-play-again-for-every-minigame)
- [SCR-1560: Social gains as bars, and a total per colleague](#scr-1560-social-gains-as-bars-and-a-total-per-colleague)
- [SCR-1561: The AI chat bonus is a secret](#scr-1561-the-ai-chat-bonus-is-a-secret)
- [SCR-1562: Talk dialogs are titled by the kind of talk](#scr-1562-talk-dialogs-are-titled-by-the-kind-of-talk)
- [SCR-1563: A hint keeps the task list open](#scr-1563-a-hint-keeps-the-task-list-open)
- [SCR-1564: Less help text in the game screens](#scr-1564-less-help-text-in-the-game-screens)
- [SCR-1585: a world can be 1 to 5 days long](#scr-1585-a-world-can-be-1-to-5-days-long)
- [SCR-1590: The full map zooms and drags, and opens close on phones](#scr-1590-the-full-map-zooms-and-drags-and-opens-close-on-phones)
- [SCR-1591: Bottom center, clock bar, camera buttons and tracker headings](#scr-1591-bottom-center-clock-bar-camera-buttons-and-tracker-headings)
- [SCR-1595: Auto play faces what it acts on](#scr-1595-auto-play-faces-what-it-acts-on)
- [SCR-1596: The upright phone's clock bar fills its row](#scr-1596-the-upright-phones-clock-bar-fills-its-row)
- [SCR-1610: Colleague is now NPC](#scr-1610-colleague-is-now-npc)
- [SCR-1611: Random shows only when there is a choice](#scr-1611-random-shows-only-when-there-is-a-choice)
- [SCR-1620: The user manual is a short player's guide](#scr-1620-the-user-manual-is-a-short-players-guide)
- [SCR-1630: Challenge scenarios](#scr-1630-challenge-scenarios)
- [SCR-1640: The upright phone's clock bar cannot stay short](#scr-1640-the-upright-phones-clock-bar-cannot-stay-short)
- [SCR-1641: Walking up to something ends in front of it, facing it](#scr-1641-walking-up-to-something-ends-in-front-of-it-facing-it)
- [SCR-1650: unread pictures get a blue "i" overhead](#scr-1650-unread-pictures-get-a-blue-i-overhead)
- [SCR-1660: Perk descriptions pop up beside the icon](#scr-1660-perk-descriptions-pop-up-beside-the-icon)
- [SCR-1670: Challenge paths, a trophy ending and PP per answer](#scr-1670-challenge-paths-a-trophy-ending-and-pp-per-answer)
- [SCR-1671: A Challenge may have no start computer](#scr-1671-a-challenge-may-have-no-start-computer)
- [SCR-1672: A collectible at the end of each Challenge path](#scr-1672-a-collectible-at-the-end-of-each-challenge-path)
- [SCR-1680: An open info button gets room below its table](#scr-1680-an-open-info-button-gets-room-below-its-table)
- [SCR-1681: Answers read from the left](#scr-1681-answers-read-from-the-left)
- [SCR-1682: The character sheet's perk tree matches Customize](#scr-1682-the-character-sheets-perk-tree-matches-customize)
- [SCR-1683: Small test worlds keep the player in the start room](#scr-1683-small-test-worlds-keep-the-player-in-the-start-room)
- [SCR-1684: A work talk warns that Reputation is at stake](#scr-1684-a-work-talk-warns-that-reputation-is-at-stake)
- [SCR-1685: A building with no scenario is known from the start](#scr-1685-a-building-with-no-scenario-is-known-from-the-start)
- [SCR-1690: Every hinged door has knobs](#scr-1690-every-hinged-door-has-knobs)
- [SCR-1691: Readable room signs, and signs in Topple & Co.](#scr-1691-readable-room-signs-and-signs-in-topple--co)
- [SCR-1730: every part of a door moves with it](#scr-1730-every-part-of-a-door-moves-with-it)
- [SCR-1731: a switched-off button says why when pressed](#scr-1731-a-switched-off-button-says-why-when-pressed)
- [SCR-1732: camera reset, calendar cleanup](#scr-1732-camera-reset-calendar-cleanup)
- [SCR-1733: phone layout and UI scale](#scr-1733-phone-layout-and-ui-scale)
- [SCR-1734: smaller batch 1 fixes](#scr-1734-smaller-batch-1-fixes)
- [SCR-1740: blueprint version 3, labels and descriptions](#scr-1740-blueprint-version-3-labels-and-descriptions)
- [SCR-1741: one question bank, shared Access, Schedule and Sounds, simple names](#scr-1741-one-question-bank-shared-access-schedule-and-sounds-simple-names)
- [SCR-1750: one hint button, 4 hour cooldowns and new perks](#scr-1750-one-hint-button-4-hour-cooldowns-and-new-perks)
- [SCR-1751: tester codes in chat](#scr-1751-tester-codes-in-chat)
- [SCR-1760: One minigame result screen and batch 4 minigame changes](#scr-1760-one-minigame-result-screen-and-batch-4-minigame-changes)
- [SCR-1770: map fog, the Directory, discovery EP and the Play table](#scr-1770-map-fog-the-directory-discovery-ep-and-the-play-table)
- [SCR-1780: Only trivia and minigames can be abandoned; four task statuses](#scr-1780-only-trivia-and-minigames-can-be-abandoned-four-task-statuses)
- [SCR-1781: Reputation is a bonus on the week's EP and PP](#scr-1781-reputation-is-a-bonus-on-the-weeks-ep-and-pp)
- [SCR-1782: Exit, mail popup, calendar by day, and other popups](#scr-1782-exit-mail-popup-calendar-by-day-and-other-popups)
- [SCR-1783: Auto play and hint buttons, and what auto play turns off](#scr-1783-auto-play-and-hint-buttons-and-what-auto-play-turns-off)
- [SCR-1790: World Editor feedback (batch 7)](#scr-1790-world-editor-feedback-batch-7)
- [SCR-1800: Video Game 1 has three rooms of three NPCs on each path](#scr-1800-video-game-1-has-three-rooms-of-three-npcs-on-each-path)
- [SCR-1801: Bigger Reputation swings for Winifred and Bea](#scr-1801-bigger-reputation-swings-for-winifred-and-bea)
- [SCR-1820: The built file may be up to 100 MB](#scr-1820-the-built-file-may-be-up-to-100-mb)
- [SCR-1830: The social test shows odds and rolls one color](#scr-1830-the-social-test-shows-odds-and-rolls-one-color)
- [SCR-1831: The World Editor upgrades worlds of the older format](#scr-1831-the-world-editor-upgrades-worlds-of-the-older-format)
- [SCR-1840: Frame rate limit and tiled props on big floors](#scr-1840-frame-rate-limit-and-tiled-props-on-big-floors)
- [SCR-1841: Rendering styles, and Lifelike as the default](#scr-1841-rendering-styles-and-lifelike-as-the-default)
- [SCR-1842: Comic and Pixel styles](#scr-1842-comic-and-pixel-styles)
- [SCR-1843: Storybook style](#scr-1843-storybook-style)
- [SCR-1844: Sketch, Noir, Papercraft and Cyber styles](#scr-1844-sketch-noir-papercraft-and-cyber-styles)
- [SCR-1870: Completion replaces the PP record](#scr-1870-completion-replaces-the-pp-record)
- [SCR-1880: a bottom-center panel for people and objects](#scr-1880-a-bottom-center-panel-for-people-and-objects)
- [SCR-1881: interaction text speed](#scr-1881-interaction-text-speed)
- [SCR-1882: the chat window fades unless pinned](#scr-1882-the-chat-window-fades-unless-pinned)
- [SCR-1890: Style feedback: Toybox removed, one typeface, light and dark](#scr-1890-style-feedback-toybox-removed-one-typeface-light-and-dark)
- [SCR-1891: A walk, particles and a portrait for every style](#scr-1891-a-walk-particles-and-a-portrait-for-every-style)
- [SCR-1900: pin, buttons and task facts after the first look](#scr-1900-pin-buttons-and-task-facts-after-the-first-look)
- [SCR-1901: a Done button on a minigame's result screen](#scr-1901-a-done-button-on-a-minigames-result-screen)
- [SCR-1902: a bare social strip that always bounces](#scr-1902-a-bare-social-strip-that-always-bounces)
- [SCR-1910: either teleport perk reaches the computer](#scr-1910-either-teleport-perk-reaches-the-computer)
- [SCR-1911: a perk's teleport asks first](#scr-1911-a-perks-teleport-asks-first)
- [SCR-1912: Display and Game settings in a run only; performance stats under the minimap](#scr-1912-display-and-game-settings-in-a-run-only-performance-stats-under-the-minimap)
- [SCR-1913: items to take and keep, with no task](#scr-1913-items-to-take-and-keep-with-no-task)
- [SCR-1920: Themed worlds are now Story worlds](#scr-1920-themed-worlds-are-now-story-worlds)
- [SCR-1930: Three more trivia worlds; two scenarios a world](#scr-1930-three-more-trivia-worlds-two-scenarios-a-world)
- [SCR-1940: A social answer can gain or lose](#scr-1940-a-social-answer-can-gain-or-lose)
- [SCR-1941: The sender briefs each meeting step](#scr-1941-the-sender-briefs-each-meeting-step)
- [SCR-1950: A world names its default rendering style](#scr-1950-a-world-names-its-default-rendering-style)
- [SCR-1951: The hint button asks in the same popup as auto play](#scr-1951-the-hint-button-asks-in-the-same-popup-as-auto-play)
- [SCR-1952: Buttons at the foot of a dialog stay in view](#scr-1952-buttons-at-the-foot-of-a-dialog-stay-in-view)
- [SCR-1953: Directory travel buttons, About in character select, small wording](#scr-1953-directory-travel-buttons-about-in-character-select-small-wording)
- [SCR-1954: Reputation at its minimum flashes](#scr-1954-reputation-at-its-minimum-flashes)
- [SCR-1956: Play's and the World Inspector's tables are level](#scr-1956-plays-and-the-world-inspectors-tables-are-level)
- [SCR-1957: Turning to someone happens once; strafing never turns](#scr-1957-turning-to-someone-happens-once-strafing-never-turns)
- [SCR-1959: An Interact button and the F key](#scr-1959-an-interact-button-and-the-f-key)
- [SCR-1960: Upgrade a copy wherever an old blueprint is](#scr-1960-upgrade-a-copy-wherever-an-old-blueprint-is)
- [SCR-1961: a perk needs the earlier tiers of its theme](#scr-1961-a-perk-needs-the-earlier-tiers-of-its-theme)
- [SCR-1962: EP only where perks are enabled with it](#scr-1962-ep-only-where-perks-are-enabled-with-it)
- [SCR-1963: quizzes end on a result screen; EP and PP reward lines](#scr-1963-quizzes-end-on-a-result-screen-ep-and-pp-reward-lines)
- [SCR-1964: people answer how their quiz went](#scr-1964-people-answer-how-their-quiz-went)
- [SCR-1970: Title-case task and epic names; no blueprint schema world](#scr-1970-title-case-task-and-epic-names-no-blueprint-schema-world)
- [SCR-1972: A day can end by itself; collectible and game goals](#scr-1972-a-day-can-end-by-itself-collectible-and-game-goals)
- [SCR-1973: The Test worlds are Tutorial worlds](#scr-1973-the-test-worlds-are-tutorial-worlds)
- [SCR-1974: Each tutorial world teaches one mechanic](#scr-1974-each-tutorial-world-teaches-one-mechanic)
- [SCR-1980: Welcome picture in Lifelike](#scr-1980-welcome-picture-in-lifelike)
- [SCR-1981: Lifelike portraits with a larger head](#scr-1981-lifelike-portraits-with-a-larger-head)
- [SCR-2000: A world's own starting point](#scr-2000-a-worlds-own-starting-point)
- [SCR-2001: The starting point may be any shape](#scr-2001-the-starting-point-may-be-any-shape)
- [SCR-1990: A fourth difficulty, extreme](#scr-1990-a-fourth-difficulty-extreme)
- [SCR-1991: The difficulty check plays with perks and reports Completion](#scr-1991-the-difficulty-check-plays-with-perks-and-reports-completion)
- [SCR-1992: Walls at a slant can be slid along, and pictures hang on curves](#scr-1992-walls-at-a-slant-can-be-slid-along-and-pictures-hang-on-curves)
- [SCR-2020: Topple & Co. is three easy scenarios](#scr-2020-topple--co-is-three-easy-scenarios)
- [SCR-2030: Two Names on the Door is built, from a world builder](#scr-2030-two-names-on-the-door-is-built-from-a-world-builder)
- [SCR-2040: The Little Museum is built](#scr-2040-the-little-museum-is-built)
- [SCR-2041: The Little Museum has more to do on easy](#scr-2041-the-little-museum-has-more-to-do-on-easy)
- [SCR-2050: Stair treads are drawn in stairwells only](#scr-2050-stair-treads-are-drawn-in-stairwells-only)
- [SCR-2051: The world builder takes several floors, odd shapes and a choice without a meeting](#scr-2051-the-world-builder-takes-several-floors-odd-shapes-and-a-choice-without-a-meeting)
- [SCR-2060: Capeside Support is built, with changes to its design](#scr-2060-capeside-support-is-built-with-changes-to-its-design)
- [SCR-2070: Bitmap Basement, the second story world](#scr-2070-bitmap-basement-the-second-story-world)
- [SCR-2080: The Harbor Gazette is built](#scr-2080-the-harbor-gazette-is-built)
- [SCR-2090: One hint cooldown in every scenario](#scr-2090-one-hint-cooldown-in-every-scenario)
- [SCR-2100: The story worlds differ in bonus goals, task paths, talk, walls and names](#scr-2100-the-story-worlds-differ-in-bonus-goals-task-paths-talk-walls-and-names)
- [SCR-2120: Skyport Nine built](#scr-2120-skyport-nine-built)
- [SCR-2140: Each story world ships its own song](#scr-2140-each-story-world-ships-its-own-song)
- [SCR-2150: The audio preview is a media player](#scr-2150-the-audio-preview-is-a-media-player)
- [SCR-2160: Credits that scroll, as a game's do](#scr-2160-credits-that-scroll-as-a-games-do)
- [SCR-2180: Story worlds in order of difficulty, each with its style's icon](#scr-2180-story-worlds-in-order-of-difficulty-each-with-its-styles-icon)
- [SCR-2181: Real time played, shown in Play](#scr-2181-real-time-played-shown-in-play)
- [SCR-2182: No Interact button; the joystick gives way to menus](#scr-2182-no-interact-button-the-joystick-gives-way-to-menus)
- [SCR-2190: High graphics by default, and a local frame record](#scr-2190-high-graphics-by-default-and-a-local-frame-record)
- [SCR-2191: Ceilings with color and decor](#scr-2191-ceilings-with-color-and-decor)
- [SCR-2192: Stair treads stay inside their stairwell; Capeside grows](#scr-2192-stair-treads-stay-inside-their-stairwell-capeside-grows)
- [SCR-2200: A base library of models that worlds reference](#scr-2200-a-base-library-of-models-that-worlds-reference)
- [SCR-2220: A goodbye chat before the week's results](#scr-2220-a-goodbye-chat-before-the-weeks-results)
- [SCR-2240: Reputation answers look and roll like social answers](#scr-2240-reputation-answers-look-and-roll-like-social-answers)
- [SCR-2250: Favors, a sure way to Reputation and social capital](#scr-2250-favors-a-sure-way-to-reputation-and-social-capital)
- [SCR-2260: Each rendering style has its own ceiling](#scr-2260-each-rendering-style-has-its-own-ceiling)
- [SCR-2270: Favors only after the day's other goals](#scr-2270-favors-only-after-the-days-other-goals)
- [SCR-2280: A bigger end of day](#scr-2280-a-bigger-end-of-day)
- [SCR-2290: Light follows the clock](#scr-2290-light-follows-the-clock)
- [SCR-2300: Rewards are felt](#scr-2300-rewards-are-felt)
- [SCR-2320: Lighter drawing, a slow-game notice and a load test](#scr-2320-lighter-drawing-a-slow-game-notice-and-a-load-test)
- [SCR-2330: X leaves from the Exit dialog](#scr-2330-x-leaves-from-the-exit-dialog)
- [SCR-2331: Challenge worlds start with their doors closed](#scr-2331-challenge-worlds-start-with-their-doors-closed)
- [SCR-2332: The time bar stays unfaded under the map](#scr-2332-the-time-bar-stays-unfaded-under-the-map)
- [SCR-2340: Goals for a low social result](#scr-2340-goals-for-a-low-social-result)
- [SCR-2360: The clock runs under the Menu's windows](#scr-2360-the-clock-runs-under-the-menus-windows)
- [SCR-2361: Style names and "Start here!" in the Play list](#scr-2361-style-names-and-start-here-in-the-play-list)
- [SCR-2362: A notice when the primary objectives are done](#scr-2362-a-notice-when-the-primary-objectives-are-done)
- [SCR-2363: Customize marks a perk that can be enabled](#scr-2363-customize-marks-a-perk-that-can-be-enabled)
- [SCR-2370: Hold the Door is removed, and saves drop removed perks](#scr-2370-hold-the-door-is-removed-and-saves-drop-removed-perks)
- [SCR-2380: A crash while the office loads](#scr-2380-a-crash-while-the-office-loads)
- [SCR-2390: A Challenge of minigames](#scr-2390-a-challenge-of-minigames)
- [SCR-2410: Basic controls at first play, and Help! for new players](#scr-2410-basic-controls-at-first-play-and-help-for-new-players)
- [SCR-2420: a scenario may start social interaction on a later day](#scr-2420-a-scenario-may-start-social-interaction-on-a-later-day)
- [SCR-2421: the whole answer is the button, and notices stay clear of it](#scr-2421-the-whole-answer-is-the-button-and-notices-stay-clear-of-it)
- [SCR-2422: "!" for tasks waiting in the Tasks window, in place of the count](#scr-2422--for-tasks-waiting-in-the-tasks-window-in-place-of-the-count)
- [SCR-2423: a flag marks a task objective, in place of "?"](#scr-2423-a-flag-marks-a-task-objective-in-place-of-)
- [SCR-2430: the page does not zoom on phones](#scr-2430-the-page-does-not-zoom-on-phones)
- [SCR-2431: Display and Game in the main menu's Settings again; a Default style](#scr-2431-display-and-game-in-the-main-menus-settings-again-a-default-style)
- [SCR-2432: the camera starts closer](#scr-2432-the-camera-starts-closer)
- [SCR-2440: Controls are written for the player's device](#scr-2440-controls-are-written-for-the-players-device)
- [SCR-2441: Reset everything gives a first run](#scr-2441-reset-everything-gives-a-first-run)
- [SCR-2442: Customize waits for EP; Play comes first in the list](#scr-2442-customize-waits-for-ep-play-comes-first-in-the-list)
- [SCR-2450: auto play runs the clock while it waits](#scr-2450-auto-play-runs-the-clock-while-it-waits)
- [SCR-2451: coworkers walk through skipped time](#scr-2451-coworkers-walk-through-skipped-time)
- [SCR-2460: People talk in a meeting before its tasks](#scr-2460-people-talk-in-a-meeting-before-its-tasks)
- [SCR-2470: A floating joystick in first person (human feedback, 12-29)](#scr-2470-a-floating-joystick-in-first-person-human-feedback-12-29)
- [SCR-2471: No shortcut keys on phones (human feedback, 12-29)](#scr-2471-no-shortcut-keys-on-phones-human-feedback-12-29)
- [SCR-2472: Sideways on the stick steps sideways](#scr-2472-sideways-on-the-stick-steps-sideways)
- [SCR-2480: In-game help, with a setting and a dialog for each first](#scr-2480-in-game-help-with-a-setting-and-a-dialog-for-each-first)
- [SCR-2490: Everything is used from its own room](#scr-2490-everything-is-used-from-its-own-room)
- [SCR-2491: Collectibles lie on the floor](#scr-2491-collectibles-lie-on-the-floor)
- [SCR-2492: The Directory lists kinds of offerings and their requirements](#scr-2492-the-directory-lists-kinds-of-offerings-and-their-requirements)
- [SCR-2493: Objective bars say the bound](#scr-2493-objective-bars-say-the-bound)
- [SCR-2494: Go here in the mail popup](#scr-2494-go-here-in-the-mail-popup)
- [SCR-2495: A favor is not offered beside its own reward](#scr-2495-a-favor-is-not-offered-beside-its-own-reward)
- [SCR-2500: Story worlds grow from Topple to Skyport Nine](#scr-2500-story-worlds-grow-from-topple-to-skyport-nine)
- [SCR-2501: Bonus goals pay more, and more scenarios ask a social color low](#scr-2501-bonus-goals-pay-more-and-more-scenarios-ask-a-social-color-low)
- [SCR-2510: A line can wait for finished tasks](#scr-2510-a-line-can-wait-for-finished-tasks)
- [SCR-2540: No abandoning or declining](#scr-2540-no-abandoning-or-declining)
- [SCR-2541: Expired tasks say so](#scr-2541-expired-tasks-say-so)
- [SCR-2542: One social question per person](#scr-2542-one-social-question-per-person)
- [SCR-2543: Click anywhere to say goodbye](#scr-2543-click-anywhere-to-say-goodbye)
- [SCR-2544: The same menu and app names in every world](#scr-2544-the-same-menu-and-app-names-in-every-world)
- [SCR-2550: The hosted version is separate files; the single file stays for local use](#scr-2550-the-hosted-version-is-separate-files-the-single-file-stays-for-local-use)
- [SCR-2560: The menu says Editor, and plainer screens](#scr-2560-the-menu-says-editor-and-plainer-screens)
- [SCR-2561: A blueprint test teleports to any room](#scr-2561-a-blueprint-test-teleports-to-any-room)
- [SCR-2570: Coffee Run has no gentle levels](#scr-2570-coffee-run-has-no-gentle-levels)
- [SCR-2571: Stapler Timing's hearts and triangles swap meanings](#scr-2571-stapler-timings-hearts-and-triangles-swap-meanings)
- [SCR-2572: Minigames show instructions, not flavor text](#scr-2572-minigames-show-instructions-not-flavor-text)
- [SCR-2574: Minigames are laid out in one centered column](#scr-2574-minigames-are-laid-out-in-one-centered-column)
- [SCR-2580: The bottom center is always in the middle](#scr-2580-the-bottom-center-is-always-in-the-middle)
- [SCR-2581: A day starts standing](#scr-2581-a-day-starts-standing)
- [SCR-2582: Rewards fly with reduced motion too](#scr-2582-rewards-fly-with-reduced-motion-too)
- [SCR-2590: A locked door names the room on the other side](#scr-2590-a-locked-door-names-the-room-on-the-other-side)
- [SCR-2591: Doors out of the building are for leaving work](#scr-2591-doors-out-of-the-building-are-for-leaving-work)
- [SCR-2592: Doors out of the building look like exterior doors](#scr-2592-doors-out-of-the-building-look-like-exterior-doors)
- [SCR-2593: Story world collectibles lie mostly by walls](#scr-2593-story-world-collectibles-lie-mostly-by-walls)
- [SCR-2600: Decor has a visual editor](#scr-2600-decor-has-a-visual-editor)
- [SCR-2601: Read-only visual editors show their controls, off](#scr-2601-read-only-visual-editors-show-their-controls-off)
- [SCR-2610: Perks have their own sounds](#scr-2610-perks-have-their-own-sounds)
- [SCR-2611: The Studio plays every world's sounds](#scr-2611-the-studio-plays-every-worlds-sounds)
- [SCR-2620: Line counts by language, folder and file](#scr-2620-line-counts-by-language-folder-and-file)
- [SCR-2621: CodeQL metrics and coverage in the build report](#scr-2621-codeql-metrics-and-coverage-in-the-build-report)
- [SCR-2630: A plainer task list](#scr-2630-a-plainer-task-list)
- [SCR-2631: Future Sight and Remote Work trade places](#scr-2631-future-sight-and-remote-work-trade-places)
- [SCR-2632: No × on result screens; marks for a starting meeting](#scr-2632-no--on-result-screens-marks-for-a-starting-meeting)
- [SCR-2633: The Exit dialog's two amounts; idle time](#scr-2633-the-exit-dialogs-two-amounts-idle-time)
- [SCR-2640: A Challenge's PP counts only by a trophy, which can be played past](#scr-2640-a-challenges-pp-counts-only-by-a-trophy-which-can-be-played-past)
- [SCR-2641: A Challenge shows the controls help only](#scr-2641-a-challenge-shows-the-controls-help-only)
- [SCR-2642: A Challenge's start popup states its rules](#scr-2642-a-challenges-start-popup-states-its-rules)
- [SCR-2650: Finishes, furnishings and pictures per scenario](#scr-2650-finishes-furnishings-and-pictures-per-scenario)
- [SCR-2660: emotes](#scr-2660-emotes)
- [SCR-2661: first person shows the own body](#scr-2661-first-person-shows-the-own-body)
- [SCR-2662: NPC emotes replace the hop and the slump in the office](#scr-2662-npc-emotes-replace-the-hop-and-the-slump-in-the-office)
- [SCR-2663: people in story worlds walk from object to object](#scr-2663-people-in-story-worlds-walk-from-object-to-object)
- [SCR-2670: Networking with coworkers](#scr-2670-networking-with-coworkers)
- [SCR-2671: Characters lean harder on social capital](#scr-2671-characters-lean-harder-on-social-capital)
- [SCR-2672: A scenario can set how much its networking needs move](#scr-2672-a-scenario-can-set-how-much-its-networking-needs-move)

## SCR-013: Remembered blueprint folder outside the app
- Date / milestone: 2026-12-15 / M2.1 (owner feedback on M2, item 4)
- Status: folded into spec v1.2 (was implemented-pending-spec)
- Spec sections affected: doc 01 §5.7 FR-PLT-01 (Settings) and §5.2 FR-IMP-01 (image sources); doc 02 §4 (ports); doc 06 step 1 "Floors"; doc 11 (Settings and editor chapters).
- Change: Add a requirement: "The user can choose a folder of floor plan screenshots once (Settings → Files). The app remembers it in the browser and the editor's Floors step lists PNG, WebP and JPEG files from it, in addition to paste, drag-and-drop and the file picker. The app reads the folder only; nothing is uploaded or written." Add `BlueprintFolderPort` (`supported`, `current`, `choose`, `listImages`, `forget`) to the ports in doc 02 §4. The folder handle is browser-local state: it is not part of `Settings`, `BuildingSpec` or any export, and it is not migrated.
- Reason: The owner rebuilds from each delivered zip in a fresh folder and does not want to copy screenshots into it every time. A browser cannot open a typed file path, so "configured path" is implemented as a remembered folder handle (File System Access API). Verified in Chrome: the picker is available from `file://`, and `file://` pages in different folders share the same IndexedDB, so the folder survives unzipping a new build elsewhere.
- Impact on other modules / phases: `core` (new port type), `platform` (adapter, separate `nine-to-five-handles` database, D-033), `app` (Settings → Files). M4 editor uses `listImages()` in the Floors step. Privacy rules of doc 12 are unchanged: screenshots stay on the laptop and in browser storage. Browsers without the API (Firefox, Safari) fall back to the file picker.

## SCR-014: Preset office maps, playable from the main menu
- Date / milestone: 2026-12-15 / proposed after M2 (owner feedback item 2); implemented in the presets-and-walking milestone (M5 brought forward)
- Status: folded into spec v1.2 (was implemented-pending-spec)
- Spec sections affected: doc 01 §5.1 FR-APP-01 and FR-APP-02 (menu, demo building), §5.6 acceptance criteria; doc 03 (where preset `BuildingSpec`s live and how they are versioned); doc 06 (M4 `demo:build`); doc 11 (Play chapter); `prompts/implementation-kickoff.md` milestone table (M4 demo building, M5 order); `fixtures/README.md`.
- Change: Preset buildings are ordinary `BuildingSpec`s in `presets/` (`preset-demo-office`: floors 1 and 2 linked by Stair A and Elevator 1, three start desks on floor 2; `preset-floor-1`; `preset-floor-2`), listed in `presets/catalog.json` and embedded in the single HTML file. They are generated straight from the fixture ground truth (`fixtures/truth/`, derived from the SVG sources) by `npm run presets`; `--check` mode and a unit test keep them in sync and validate them. The Play lobby (`#/play`) lists presets first, then the user's saved buildings; `#/play/<id>` opens Play. Presets are read-only. Milestone order changed with the owner's agreement: presets and M5 (world, render, movement) before M3 (importer) and M4 (editor).
- Reason: Quick testing without loading full real plans, and an HTML file that is immediately demoable.
- Impact on other modules / phases: `app` (Play lobby, routing), the build (bundled JSON, about 60 KB), `world` and `sim` tests (presets are their fixtures). No schema change. Still open: a "copy preset into the editor" action (M4).
- Update (issue #4, human's design decisions): a third preset, `preset-loop-office` ("Loop office (3 floors)"), is **generated** by `tools/preset-loop-office.mjs` rather than drawn as a fixture. Three floors share one shell: an outer ring of rooms, a **looping corridor** split by openings into four sections, and a core with Stair A, Stair B, the elevator lobby and car, restrooms, a restricted riser and storage. Together the floors use every notation element of doc 04 (every `PoiKind` except `unknown`, every `RoomType` except `unknown`, single and double doors, openings, doors leading outside, both overlay statuses with a truncated caption, restricted areas, columns, shafts, stair treads, fixtures, all three label patterns). It has a vending machine and a cafe (`markers.vendors`), a training room (`markers.trainingRoom`), a manager office (`markers.extra.managerOffice`, for SCR-015), a restricted IT room (`markers.itRoom`), 14 start desks and a spawn in the floor 1 main lobby. A unit test asserts that coverage, the corridor loop and reachability from every connector. **The presets replace M4's `npm run demo:build`**: AC-2 and the manual use the bundled presets (`preset-demo-office`) as the demo buildings, and M4 adds no `demo:build` script (doc 06, doc 01 §5.6, kickoff milestone table to update).

## SCR-015: Manager NPC and in-person meetings
- Date / milestone: 2026-12-15 / proposed after M2 (owner feedback item 3)
- Status: proposed (needs design before implementation; not part of spec v1.2)
- Spec sections affected: doc 09 §4 (economy and reward formula), §6 (NPC archetypes), §8 (inbox: invitations), §10 (quests), §14 (end of day), §16 (HUD), §19 (acceptance criteria); doc 13 (content pack schema: NPC role, meetings, quest steps, effects); doc 03 §5a (`SaveGame`: meeting attendance) and markers (manager office, meeting rooms); doc 06 / FR-EDT-05 and FR-EDT-10 (marking the manager's office, readiness check); doc 08 (NPC schedules already list `meeting(room)`).
- Change: (1) A **manager** NPC role: a key NPC who is the target of some quest steps ("visit your manager"), sends briefings, and has an office or home location. (2) **In-person meetings**: scheduled events with a room, start time and duration. Attending means being in the room during the meeting. Attending, arriving late or skipping each have effects on EP, PP and happiness, both positive and negative (for example, skipping costs PP and manager standing but saves time for a quest that pays more). Meetings come from content (fixed per day, or sent as inbox invitations) and are scored by the rules engine.
- Reason: Gives the work week real scheduling tradeoffs and a central character, as the owner requested.
- Impact on other modules / phases: Cross-cutting, Phase 2 only. Content pack schema (new `meetings` section, NPC `role`, quest step and condition kinds, effects), validator rules and the sample pack; `SaveGame` (attendance history, manager relationship if it exists); `rules` (meeting scheduler, lateness, effects); `sim` (NPCs walk to meeting rooms); `world` (room selectors for meeting rooms, manager office marker); `ui` (calendar or next-meeting HUD slot, reminders). Open design questions: whether the manager is one fixed role or a per-pack NPC flag; how lateness is graded (minutes late versus a grace window); whether meetings pause other activities or overlap them; whether skipping can be announced in advance (decline the invitation) with different consequences; how meetings interact with the Wednesday status review and Friday presentation, which are already meeting-like. Nothing to implement in Phase 1; the M2 content schema is unaffected until the design lands.

## SCR-016: Collision and clearance against exact geometry, not grid cells
- Date / milestone: 2026-12-15 / presets and walking (M5)
- Status: folded into spec v1.2 (was implemented-pending-spec)
- Spec sections affected: doc 08 §4 (collision against the nav grid, invariant), §5 (clearance map, traversability, smoothing); doc 07 §1 (`FloorModel` outputs, wall rasterization width).
- Change: The `FloorModel` gains a `CollisionGeometry` (wall segments as capsules, obstacle and restricted polygons, bars across doors that lead outside; closed doors stay solid) with a signed distance query. (1) The clearance map is the distance from each cell center to this geometry, plus a `reach` map (best distance among 3 × 3 samples in the cell). (2) Traversable means `clearance` ≥ radius; a path search falls back to `reach` ≥ radius when no such path exists (D-035). (3) Movement collision pushes the circle out of the exact geometry (X then Z, diagonal nudge, sidestep along walls) instead of out of blocked cells. The nav grid flags stay as specified and are still used for room lookup, flood fills and the "never inside a blocked cell" check. The property test asserts that the player circle never overlaps the geometry by more than 0.02 m and its center never enters a WALL, OBSTACLE, RESTRICTED or OUTSIDE cell over 10,000 random ticks.
- Reason: Cell-based clearance rounds every gap down to whole 0.15 m cells, which closed real gaps (0.71 m beside the floor 2 stairs) to a 0.56 m player and made walking along walls feel jagged.
- Impact on other modules / phases: `world` (new `collision-geometry.ts`, `clearance`/`reach` arrays in `FloorModel`), `sim` (collision). Phase 2 NPCs use the same navigator and collision. Building a floor model stays within budget (about 0.2 s per preset floor in Node, against the 1.5 s floor-change budget of NFR-PERF-03).

## SCR-017: CI runs on GitHub Actions, with a hosted preview of main
- Date / milestone: 2026-12-15 / CI setup (issue #7)
- Status: folded into spec v1.2 (was implemented-pending-spec)
- Spec sections affected: doc 10 §4 (CI pipeline as `.gitlab-ci.yml`, job list), AC-6 (CI runs lint, typecheck, dependency rules, tests, build and LOC report), M1 deliverables (CI config).
- Change: The CI platform is GitHub Actions (`.github/workflows/ci.yml`), because the repository lives on GitHub. One job runs the doc 10 §4 verify, test and build jobs (lint, format, typecheck, module boundaries, presets check, unit and golden tests with coverage, content packs, build, size budget) and the SLOC report from `scripts/sloc.sh` instead of `cloc`. Every run uploads `9to5.html` with its SHA-256 as an artifact. New: pushes to `main` deploy `9to5.html` to GitHub Pages (https://sei-szhang.github.io/9to5/) as a playable preview, switched by the repository variable `PAGES_ENABLED`. The licenses, audit, semgrep, SBOM and perf jobs are not ported yet and stay in `.gitlab-ci.yml`, which is kept. Details in D-042.
- Reason: `.gitlab-ci.yml` never ran on GitHub, so nothing checked pull requests; the owner wants hands-off merges gated on green CI and a clickable build.
- Impact on other modules / phases: None on app code. Doc 10 §4 should name GitHub Actions (or allow either), list the Pages preview, and say which of the security and report jobs are required. The repository is public so that Pages works without a paid plan.

## SCR-018: Importer S1 defaults for dark strokes
- Date / milestone: 2026-12-15 / M3 importer (issue #1)
- Status: folded into spec v1.2 (was implemented-pending-spec)
- Spec sections affected: doc 05 §10 (`inkMaxL` default 42), doc 05 S1 (classification priority: ink before colored layers).
- Change: `inkMaxL` defaults to 46. In S1, a pixel at or below `inkMaxL` with chroma ≥ 40 whose nearest red sample is crimson is classified CRIMSON, not INK. All other dark pixels stay INK, including dark raspberry overlay edges, which S5 removes as overlay edge strokes. Details in D-043 and D-046.
- Reason: gray stair treads (L* ≈ 42.4) were lost at 42, and WebP compression darkens the restricted border below the ink threshold, which broke the restricted outline on floor 1 WebP.
- Impact on other modules / phases: Profiles that override `inkMaxL` are unaffected. The spec's S1 priority list and the §10 table should be updated; the S1 test "each reference color maps to its class" should note that dark overlay edge samples classify as ink.

## SCR-019: Rotate the camera with the right mouse button
- Date / milestone: 2026-12-15 / M6 (issue #10, from the human's laptop test #8)
- Status: folded into spec v1.2 (was implemented-pending-spec)
- Spec sections affected: doc 07 §5 (camera: yaw fixed at 45°), §6 (cutaway), §7 (minimap view cone); doc 08 §3 (input bindings); doc 11 (controls).
- Change: Holding the right mouse button and dragging horizontally turns the camera yaw around the player (0.008 rad per pixel; dragging right turns the view right). Home eases the yaw back to the default 45°. The browser context menu is suppressed on the Play canvas. Pitch and zoom are unchanged. WASD stays camera-relative at the current yaw and is re-applied while the camera turns. The cutaway already works from the camera position, so it hides the walls between camera and player at any yaw. The minimap stays north-up; its view cone follows the camera. The sun keeps its place relative to the camera. The controls hint lists "Right-drag turn · Home reset".
- Reason: With a fixed yaw, room plaques on walls facing away from the camera could not be read, and the view always faced one way.
- Impact on other modules / phases: `render` (mutable yaw, `RenderHandle.rotateByDrag` and `resetYaw`), `game` (input). No data format change. Settings could later expose the rotation speed or an inverted drag.

## SCR-020: Click an object to open its info menu
- Date / milestone: 2026-12-15 / M6 (issue #11, from the human's laptop test #8)
- Status: folded into spec v1.2 (was implemented-pending-spec)
- Spec sections affected: doc 08 §3 (input: a left click on an interactable walks to it and interacts on arrival), §8 (HUD); doc 07 §1 (`FloorModel`); doc 11 (controls).
- Change: A left click within 0.75 m of an object (a POI, a stairs or elevator stop, or a door or opening within its half width) no longer walks there. It opens a small menu at the cursor with what the object is (vending machine and cafe come from `markers.vendors`), which room it is in (doors: the rooms on both sides, or "outside"), and its state (doors: open, or closed into a restricted area; stairs and elevator: the floors served; desks: start desk). The menu's entries are actions: "Take Stair A" / "Call the elevator" keep the old walk-and-use behaviour, "Go here" walks to the object, and Close (Esc) dismisses it. Entries are a list, so later actions (open a door, buy from the vending machine) are added as more entries. A click on bare floor still walks, and holding the button still steers. A click on the minimap is unchanged (walks, and uses a connector it lands on). Esc closes the menu before it opens the pause menu. `FloorModel` gains `doors` (`DoorInfo`: kind, plan position, width, closed, leads outside, room ids).
- Reason: The human wants to inspect objects; actions come later.
- Impact on other modules / phases: `world` (`FloorModel.doors`, derived, not persisted), `game` (picking, menu UI). No data format change. Phase 2 interactions (vending, NPCs) should add their actions to this menu.

## SCR-021: World scale: enlarge each building evenly so corridors and doors are roomy
- Date / milestone: 2026-12-15 / spec v1.2 (issue #21, the human chose "scale the whole floor evenly")
- Status: in spec v1.2; implementation pending
- Spec sections affected: doc 01 FR-WLD-05 (new); doc 03 §1 (game space), §3 `BuildingSpec.worldScale`, `schemaVersion` 2; doc 07 §1, §1a (new); doc 08 §9 tests; doc 06 Preview step (override); doc 11 chapter 6.
- Change: Plan geometry is shown uniformly enlarged by one factor `k` per building, derived so the narrowest corridors (10th percentile of corridor typical width) are ≥ 3 person widths and doors ≥ 1.8 person widths (person width = 2 × collider radius = 0.56 m), clamped to [1, 1.6]. Heights, wall thickness, props, nav cell size and movement parameters are not scaled. Doors still narrower than 1.8 person widths after scaling are widened in place (derived only). `BuildingSpec.worldScale` optionally overrides the derived value; `schemaVersion` becomes 2 with a no-op migration.
- Reason: The human found rooms, corridors and doors too cramped for the character, and asked that the floor plan's proportions be kept.
- Impact on other modules / phases: `core` (schema v2, migration, config `personWidthM`, `corridorPersonWidths`, `doorPersonWidths`, `maxWorldScale`), `world` (`resolveWorldScale`, scaling before all derivations, door widening), `render` (consumes game-space geometry; nothing new), `editor` (Preview shows and overrides `k`), presets (regenerated at schema v2), tests (pinned `k` per preset). `sim` is unchanged. Phase 2 travel times grow by about `k`; doc 09 balance numbers are unchanged until playtesting says otherwise.

## SCR-022: Full-floor map for finding rooms
- Date / milestone: 2026-12-15 / M6 (issue #23, split from the human's issue #22)
- Status: implemented-pending-spec
- Spec sections affected: doc 08 §8 (Phase 1 HUD), doc 08 key table (§3), doc 07 §7 (minimap); doc 11 (controls).
- Change: Tab, or a Map button next to Menu, opens a large map of one floor over the Play screen: every room with its label and name (the name only where it fits), stairs and elevators, POIs, the player and the camera's view cone (live, on the player's floor). A floor switcher shows any floor. A search box finds rooms on every floor by label, name or type; hovering a result shows it on its floor, Enter or a click walks there. A click on a room walks to the room's interior point; a click outside rooms walks to that point (and uses a stairs or elevator stop it lands on, as the minimap does). A target on another floor is reached one connector at a time: the player walks to the connector that reaches the target floor, or the one that gets closest, nearest first, and the floor is picked automatically; WASD, a click in the view or on the minimap, or "Stay here" cancels the walk. The map does not pause the simulation. Esc and Tab close it. M still toggles the minimap.
- Reason: Once gameplay exists the player needs to find specific rooms (issue #22).
- Impact on other modules / phases: `game` only (map overlay, route following in `GameSession`); reuses `render`'s minimap drawing and `sim`'s `connectorUse`. No data format change. Phase 2 tasks that name a room can open the map on it.

## SCR-023: Door host-wall check allows the gap beside the door
- Date / milestone: 2026-12-16 / M4 (issue #2)
- Status: implemented-pending-spec
- Spec sections affected: doc 03 §7 invariant 2; doc 05 S6 (`hostWallIds` = the two walls whose endpoints form the gap).
- Change: Invariant 2 now reads: the door center lies within `2 × thicknessPx` of each host wall's line, and within `widthPx / 2 + 2 × thicknessPx` of the host wall segment. Before, the center had to be within `2 × thicknessPx` of the segment.
- Reason: S6 names as hosts the two wall pieces that end at the gap, so their nearest point is half a door width from the center. Every extracted door on both fixtures failed the old check, so an imported building could never be saved. Presets were unaffected (their hosts run through the door).
- Impact on other modules / phases: `core` invariants only. More imported buildings validate; no data format change.

## SCR-024: Notation from the floor-plan extraction suite
- Date / milestone: 2026-12-16 / Phase 1 (issue #34)
- Status: implemented-pending-spec
- Spec sections affected: doc 04 (notation: doors, structural marks, stairs, text), doc 05 S4–S9, doc 12 (golden fixtures)
- Change: Doc 04 should also describe the suite's conventions: arc-free door leaves hinged at a partition corner (the gap's far jamb is the side of a wall), paired offices sharing a partition with two leaves in a V, hollow column and pier outlines up to about 40 px (some attached to a wall), fan-shaped stair runs drawn as overlapping tread groups, closed lift-shaft frames with an X, and mixed-case multi-word labels ("Forum · Conference"). Doc 12 gains `fixtures/suite` (inputs, expected JSON, scoring guide) as a second golden set. A closed outline with no door ("Open to below" voids) still becomes a room; #35 makes such rooms solid.
- Reason: The human's real plans did not extract well; the suite (generated for the human) is the new calibration target.
- Impact on other modules / phases: Importer only. The default `ImportProfile` OCR whitelist changes value, not shape.

## SCR-025: A room with no door is solid
- Date / milestone: 2026-12-16 / Phase 1 (issue #35)
- Status: implemented-pending-spec
- Spec sections affected: doc 07 §1 (world build from `FloorSpec`), doc 08 §4 (collision) and §8 (spawn)
- Change: When the game builds a floor, a room with no door or opening within 0.6 m of its outline becomes a solid block: it is drawn and collides like a column (an obstacle of kind `other`) and is not a room in play. The spawn point must lie in the floor's largest connected walkable region; a marker or start desk in an isolated pocket is skipped for the next rule.
- Reason: The human's real plans produced enclosed rooms (and voids such as "Open to below") that the player could spawn in or see as empty floor.
- Impact on other modules / phases: `world` only; the saved `BuildingSpec` is unchanged (the room stays editable). Render shows the block through the existing obstacle path.

## SCR-026: Phase 1 day clock and rollover
- Date / milestone: 2026-12-16 / Phase 1 (issue #29)
- Status: implemented-pending-spec
- Spec sections affected: doc 08 §8 (Phase 1 HUD), doc 09 §14 (day timing)
- Change: Phase 1 Play shows a 9-to-5 clock at the bottom (weekday, digital time, progress bar with %). Its real-time length is the existing `game.dayLengthMinutes` setting. At 17:00 the screen fades to dark and the next weekday starts at 9:00 with the player back at the same start point (one start point per session, all week). There is no end-of-day screen and no gameplay.
- Reason: The human's Phase 1 scope: a basic clock and day rollover, the minimal loop off the table.
- Impact on other modules / phases: `sim` gains `dayTime` and `Simulation.respawn`; `game` HUD gains `clock`. Phase 2 rules can replace the rollover with an end-of-day flow. Free Play (#39) runs without the clock.

## SCR-027: Computer station with an AI Chat app
- Date / milestone: 2026-12-16 / Phase 1 (issue #40)
- Status: implemented-pending-spec
- Spec sections affected: doc 08 §8 (Play screen, interactions), doc 10 (LLM use in Phase 1)
- Change: Every Play session places a computer station beside the start point. Using it opens a simulated computer screen with apps; "AI Chat" is a plain chat with the configured LLM endpoint and is grayed out without one. No other gameplay is attached.
- Reason: The human wants to test the LLM in game and have a starting point for computer use.
- Impact on other modules / phases: `game` only (UI and session); the LLM is passed in from `app` as a `ChatPort`. Phase 2 can add apps and tie the station to a desk.

## SCR-028: Structured floor-plan input (`9to5-floorplan` v1)
- Date / milestone: 2026-12-17 / Phase 1 (proposal `docs/proposals/structured-floorplan-input.md`, approved by the human, PR #56)
- Status: implemented-pending-spec (phase 1 of the proposal)
- Spec sections affected: doc 01 (import requirements), doc 02 §3 (module map), doc 03 (new public input format beside `BuildingSpec`), doc 05 (importer no longer the main path), doc 06 (editor flow), doc 10 and doc 12 (test sets), doc 14 (authoring guide)
- Change: 9to5 takes a `9to5-floorplan` JSON file as its main building input. It is in meters, in one building frame for all floors (origin at a building corner, x right, y down), and lists walls (polylines), walkable spaces (room, corridor, lobby, open; polygons with label, name, type, restricted), connections (door, double door, opening; position, width, the two spaces it `connects` or `outside`), obstacles, voids, POIs, stairs and elevators with one stop per floor at the landing, start points, a scale record (method, estimated) and an `uncertain` list. A validator checks the schema and checks connectivity against geometry (a connection must touch both spaces it names and a door must sit on a wall; stair stops and starts must lie in a space; reachability from the starts) and returns a problem list (severity, code, floor, element ids, message, fix hint) that can be copied back to the authoring AI. Errors block play, warnings do not. A deterministic compiler turns a valid plan into a `BuildingSpec` (1 px = 1 cm, 2 m margin, `profileId` `floorplan`, walls left closed across doors for the game to carve, first start = spawn). Exports keep schema key order and mm rounding so an unchanged file reproduces exactly.
- Reason: Tuning the image parser cost more than it returned; the human's real plans can be given to another AI, not to 9to5's developers. Parsing moves upstream and 9to5 becomes a viewer and verifier.
- Impact on other modules / phases: new DOM-free `plan` module (`plan → core`). `app` gains a Floor Plans screen (`#/plans`, also linked from Play): open or paste a file, see the problem list (click to zoom, copy, download) and floor drawings, and Play or Free Play once there are no errors (the compiled building is saved like an editor building). `BuildingSpec` shape is unchanged. The 41-case image suite ratchet (`fixtures/suite-v2`) no longer runs in CI; its files stay as examples. Phase 1 keeps SCR-025 (a room with no door is solid in play); the validator now warns about such rooms. Editor features and removing the importer come later, only as needed.

## SCR-029: Remove the building editor and the image importer
- Date / milestone: 2026-12-17 / Phase 1 (human feedback after SCR-028)
- Status: implemented-pending-spec
- Spec sections affected: doc 01 (FR-IMP, FR-EDT requirements), doc 02 §3 (module map), doc 05 (importer pipeline), doc 06 (building editor), doc 10 and doc 12 (importer golden tests, SP-1 OCR spike), doc 11 (manual)
- Change: The floorplan spec (SCR-028) is the only way to make a building. The `editor` and `importer` modules, the `#/editor` route and menu entry, the Settings "Files" tab (blueprint folder), the blueprint-folder port and adapter, Tesseract OCR (dependency, adapter, SP-1 spike) and their tests are removed. Saved buildings' Edit link opens the building's saved spec in Floor Plans.
- Reason: The human confirmed an outside AI writes very good specs and fixes them from the problem list, so the editor and importer are no longer needed.
- Impact on other modules / phases: The single-file build drops from about 8 MB to about 1.1 MB. Persisted formats are unchanged: `ImportProfile`, `BuildingSpec.profileId`, the storage profile methods and the settings fields stay so existing data still loads. Image fixtures stay in `fixtures/` as examples. Editor features, if ever needed, come back as Floor Plans tools for the spec.

## SCR-030: Revised floorplan v1 contract, secure and elevator doors
- Date / milestone: 2026-12-18 / Work Week redesign (human-supplied floorplan handoff)
- Status: implemented-pending-spec
- Spec sections affected: SCR-028 format (`docs/floorplan-spec/`), doc 03 `DoorSpec`, doc 07 §2 (restricted doors)
- Change: The `9to5-floorplan` v1 schema matches the human's revised schema: `fb-`/`f<n>-` ID prefixes on every ID and reference, required nonblank space `name`, two distinct `connects` ends, at least one start, connector stops ≥ 2. The validator adds the handoff's cross-object checks: floor-owned prefixes (`id-wrong-floor-prefix`, `floor-prefix`), per-floor name uniqueness ignoring case and spacing (`duplicate-name`), room numbers from the label shown in the name as whole identifiers (`name-missing-room-number`, warning), overlapping spaces and spaces inside voids (`space-overlap`, `space-in-void`), misaligned elevator stops (`elevator-stops-misaligned`, warning), exits off exterior walls (`exit-not-on-exterior-wall`, warning), non-restricted spaces only reachable through secure doors (`space-needs-badge`, warning); `connection-ambiguous` now names only the extra spaces. `DoorSpec` gains optional `secure` (a connected space is restricted; the game uses it instead of probing geometry) and `elevatorId` (the elevator connector whose car the door opens into: a stop of that connector lies in a connected space). No schema field for elevator doors (human decision). The AI instructions on the Floor Plans screen are the handoff's.
- Reason: Human's revised floorplan handoff (2026-12-18).
- Impact on other modules / phases: Specs with unprefixed IDs or missing names no longer validate; the AI fixes them from the problem list. Older saved buildings without the new door fields keep the geometric restricted-door test. Rendering of elevator assemblies uses `elevatorId` (next PR).

## SCR-031: Usable doors, elevator assemblies, hidden room contents, see-through walls
- Date / milestone: 2026-12-19 / Work Week redesign (human feedback "Rendering and doors", ceiling note of 2026-12-19)
- Status: implemented-pending-spec (doc 07 §2 and §6 updated in the same change)
- Spec sections affected: doc 07 §2 (doors, lintels, props, plaques), §3 (props), §6 (cutaway); doc 08 (movement through doors)
- Change: Every ordinary door starts closed and blocks movement; a click (or E) within 1.8 m opens or closes it; a door does not close on the player; a clicked path opens the closed doors it reaches. Secure doors stay shut. Elevator car doors (`DoorSpec.elevatorId`) render as a frame plus sliding panels, open on a click or on arrival and close by themselves after 4 s. POIs no longer create 3D props (map markers only). No ceilings: a closed room's contents are hidden, with a dark floor tint, unless the player is inside or one of its doors is open. Walls between camera and player turn see-through instead of dropping; Low walls keeps the drop. Plaques sit wholly on one flat wall piece. Wall ends at door gaps are no longer extended into the lintel (z-fighting fix). Door state is per session and resets each morning.
- Reason: Human feedback 2026-12-18 and the 2026-12-19 note replacing the ceiling request.
- Impact on other modules / phases: `world` geometry gains `doors`, room ids on props and slabs, and wall end flags; `sim` gains `DoorStates` and door blockers in collision; `render` gains `setOpenDoors` and `setHiddenRooms`. Work Week furnishings and coworkers must hide with their room the same way (they carry a room id).

## SCR-032: Settings in the pause menu, settings trimmed, HUD layout and controls
- Date / milestone: 2026-12-19 / Work Week redesign (human feedback "Settings and pause menu", "Controls and HUD", "Diagnostics")
- Status: implemented-pending-spec
- Spec sections affected: doc 03 §5 `Settings`; doc 01 FR-PLT-01, §8 spikes; doc 07 §8 (HUD); doc 08 §3 (input)
- Change: `Settings` drops `llm.replayMode`, `game.decisionTimeScale`, `game.presenterTools`, `game.savesAtDayStartOnly` and `content.activePackId` (old stored values are ignored) and adds `llm.enabled` (default on; off keeps the connection and sends nothing), `graphics.cameraRotationSpeed` (0.25–3, default 1) and `graphics.perfStats` (default off; replaces the F3 hotkey). The pause menu has Game, Settings (the same form as the main Settings screen; Day length is disabled during a run) and Controls tabs, and shows the build version. Shift toggles walking and running. A minimap click or Tab opens the floor map (no minimap click-to-move). HUD: EP/PP/needs slot top left, minimap and location top right, Map and Menu bottom left, prompts above the clock. Touch: tap = click, press-drag turns the camera, pinch zooms. Diagnostics: three checks numbered 1–3 with Run all; SP-1 (OCR) was removed with Tesseract (SCR-029) and SP-3 duplicated Test connection (same request from the same page), so it is removed.
- Reason: Human feedback 2026-12-18.
- Impact on other modules / phases: Work Week time pauses fully during choices (no decision time scale); content comes from Work Week setup and banks, not content packs. The legacy content-pack loader remains for its validator only.

## SCR-033: Work Week 1.1 content loading, `workweek` module, furnishing obstacles
- Date / milestone: 2026-12-19 / Work Week 1.1 (docs/workweek/requirements.md WW1.1-01, WW1.1-06)
- Status: implemented-pending-spec
- Spec sections affected: doc 02 §3 (module map), doc 03 `ObstacleSpec`, docs/workweek/content-formats.md (loading and validation)
- Change: New DOM-free module `workweek` (imports `core`, `plan`, `world`) loads a setup v2 with every file it names plus the optional building finishes file, and validates them: the bundled JSON schemas, the floorplan validator, the cross-file rules of content-formats.md, GLB assets and palettes, furnishing fit (room polygon, overlaps, 0.75 m door clearance) and reachability of coworkers, refills, restroom, pickups, computers and meeting entrances from every start computer. `ObstacleSpec.kind` gains `furnishing`: a solid furnishing or coworker footprint that blocks movement and is drawn by the furnishing layer, not as a box. Footprints keep their native size under the world scale, which a scenario pins.
- Reason: Work Week 1.1 needs the synthetic fixture loaded and checked through the normal path.
- Rendering and entry (second PR): Play lists **Work Week Demo**, which loads the bundled synthetic setup, finishes and GLBs with no file picking, starts Monday 09:00 beside a seeded eligible start computer (the same one all week) and uses the rules' day length. GLB furnishings show their palette per instance; definitions without an asset get a built-in shape. Floors and wall faces take the finishes (room preset, then default preset, then palette; a shared wall's faces follow the rooms they face). Coworkers stand at their placements with a personality ring and a label (name and personality, plus an availability badge with icon and text). Furnishings and coworkers hide with their closed room.
- Interactions (third PR): A DOM-free `WorkWeekRun` keeps run state: Inbox delivery by time (each message once), offers with exact EP, PP range and deadline, acceptance only before the deadline and 17:00, expiry, task attempts (active, completed with outcome, abandoned, expired) with their selected questions or puzzle and current entries, coworker badges (task offer, work talk, chat) and work conversations (prompt frozen per coworker and day, retired once answered, follow-up line, Reputation delta). Draws use streams seeded by run seed and event (offer id, coworker/day). The start computer has Inbox, Tasks and AI Chat; coworker panels show the badge text and the personality label beside its color; quiz (five choices, explanation) and 6×6 Sudoku (2×3 boxes, givens fixed, Submit when full, conflicts marked, entries kept on close) panels pause the clock.
- Impact on other modules / phases: The legacy content packs stay for their validator only. Work Week 1.2 adds EP/PP, needs, fetch completion, checkpoints and the week end on top of `WorkWeekRun`.

## SCR-034: Automatic doors, always-run, Q task list, minimap button, click-only interaction
- Date / milestone: 2026-12-19, Work Week 1.1 playtest polish
- Status: implemented-pending-spec
- Spec sections affected: doc 08 §3 (input), SCR-031 (usable doors), doc 07 §5 (camera default), `docs/workweek` UI notes
- Change: Doors can no longer be used by click or E. They open when the player bumps into them, ordinary doors close once the player is 3 m away, elevator doors close on their timer, and all doors close at day end. The Shift walk/run toggle and the E (use) key are removed: the player always runs and interacts by clicking. Q toggles the Work Week task list. The camera starts fully zoomed out. The minimap is shown or hidden with a button on it, not a setting. The day-length setting now applies to scenario runs.
- Reason: Human playtest feedback on the Work Week build.
- Impact on other modules / phases: `Simulation.toggleDoor` is removed; `HeldKeys.hurry` removed; `Settings.graphics.minimap` is no longer read (field kept for stored settings); new toast kinds `mail` and `reward`; `WorkWeekRun.onCompleted` and `roomOf`.

## SCR-035: Task list details, filters and sort
- Date / milestone: 2026-12-19, Work Week 1.1 playtest polish (feedback items 8–10)
- Status: implemented-pending-spec
- Spec sections affected: `docs/workweek` task list UI notes (gameplay-design "Tasks")
- Change: Each task row shows its origin (email sender or coworker name), when it was accepted, type, difficulty (color plus text), the EP reward and PP range, the status, the due time, and for active tasks a bar of the time left between acceptance and deadline (may span days). Quick filters: status (All, Open, Abandoned, Completed; default Open) and type. Quick sort: due time (soonest first), EP, max PP (highest first). Expired tasks count as Abandoned.
- Reason: Human playtest feedback items 8–10.
- Impact on other modules / phases: `Offer.origin` and `TaskAttempt.acceptedAt` added to the run; new pure helpers in `src/workweek/tasklist.ts`. No data-format change.

## SCR-036: `content/` layout, Scenario Editor and scenario table
- Date / milestone: 2026-12-19 / human feedback items 11-14 after Work Week 1.1
- Status: implemented-pending-spec
- Spec sections affected: docs/workweek/README.md and content-formats.md (example location), doc 13 (bundled pack), doc 02 §3 (repository layout), FR-APP-02 (Play lobby), FR-CNT-02
- Change: Bundled content lives in `content/`: `work-week-demo/` (the synthetic Work Week example, moved out of `docs/workweek/example/`), `presets/` (moved from `presets/`) and `user/<name>/` (git-ignored, for the player's own scenarios). A scenario is a folder; `setup.json` names its files, and a folder with only a floorplan spec stays playable. The bundled `sample-engineering` content pack is removed (its file is now a test fixture, `test/fixtures/sample.9to5pack.json`, for the legacy pack validator); no pack is bundled. The Floor Plans screen is renamed **Scenario Editor**: a new first tab lists scenarios and shows, read-only, which elements each has or misses (floor plan, furnishings, finishes, people, dialogue, tasks, schedule, rules, quizzes & puzzles) with their file contents; the floor spec viewer stays as the tab for the main piece. The Play lobby is a table of the same scenarios (demos, `content/user/`, chosen folders, presets, saved buildings) with a present/missing cell per element. Only saved buildings can be edited or deleted. "Choose another folder…" loads scenario folders from disk and remembers them in the browser until Forget; `content/two-floor-example/` holds a copy of the floorplan spec example. Play ids are the folder path under `content/` (`work-week-demo`, `user/<name>`) or `folder:<path>`.
- Reason: Human feedback 11-14: organize scenarios, drop unused content, make Play scalable to many scenarios.
- Impact on other modules / phases: `app` only (new `app/scenarios/`); `docs/workweek/tools/check_example.py` default path and doc links follow the move. Other in-flight threads (floor loading, saves, UI) are unaffected. Visual scenario editing is a later step.

## SCR-037: `elevator-door` connection kind, static elevator doors
- Date / milestone: 2026-12-19, Work Week 1.1 playtest (feedback item 15)
- Status: implemented-pending-spec
- Spec sections affected: floorplan v1 schema (`connections[].kind`), `docs/floorplan-spec` README and authoring handoff, AI authoring instructions, SCR-030 (elevator doors), SCR-031 and SCR-034 (elevator door behavior)
- Change: The `9to5-floorplan` v1 connection `kind` enum gains `elevator-door` (the existing wall, width, clearance and secure-access rules apply unchanged). The validator checks that each `elevator-door` connects two spaces of its own floor (`elevator-door-outside`, error) and that exactly one of them is an elevator car, i.e. holds a stop of an elevator connector (`elevator-door-no-car` and `elevator-door-two-cars`, errors). The compiler sets `DoorSpec.elevatorId` only for `elevator-door` connections (an `elevator-door` compiles to a `double` door whose `elevatorId` is the car's connector); the earlier rule "any door into an elevator space is an elevator door" is gone. Elevator doors are static: one frame plus two panels parked open at the authored threshold, no swing or slide animation, no timer, never a blocker; a secure one (a restricted space on either side) stays a closed secure door. The synthetic two-floor example uses `elevator-door` for `f1-lift-1-door` to `f1-lift-3-door` and `f2-lift-1-door` to `f2-lift-3-door`; the foyer doors stay ordinary.
- Reason: Human playtest feedback item 15: elevator doors need an explicit kind, not an inference from geometry, and should not be animated.
- Impact on other modules / phases: Migration: older files stay valid. An ordinary `door` or `double-door` into a car now compiles as an ordinary automatic door and the validator warns `elevator-door-kind` ("set its kind to elevator-door"). `DOOR_CONFIG.elevatorOpenS`, `DoorStates.tick` and the elevator door animation are removed; `GeometryDescription.boxes` gains `elevator-panel`; `DynamicDoor.kind` is only `hinged`. Other floorplan files (the Work Week demo scenario's floorplan, if it has car doors) should switch their car doors to `elevator-door` to keep the elevator look.

## SCR-038: Player chat with nearby coworkers

- Date / milestone: 2026-12-19, Work Week 1.1 playtest feedback (item 18).
- Status: implemented-pending-spec
- Spec sections affected: `docs/workweek/` gameplay design (Coworkers, local Chat; the 1.2 list names "local Chat"), Controls.
- Change: Enter opens a chat input. The line shows in a bubble over the player and in a persistent chat window. If the player is in a room with coworkers, the closest one replies through the configured LLM, in the window and in a bubble over them. With no LLM, the window shows "No one, not even AI, hears you..." in another color. The run counts LLM replies (`aiMessages`).
- Reason: human playtest feedback; gives the LLM endpoint a use outside the computer.
- Impact: renderer gets `setSpeech`; no data-format change. The Work Week run gains a counter that the end-of-day scorecard reads. Replies are not scripted, so tests mock the LLM.

## SCR-039: End-of-day scorecard, EP/PP awards and in-memory run saves
- Date / milestone: 2026-12-19, Work Week 1.1 playtest (human feedback item 26)
- Status: implemented-pending-spec
- Spec sections affected: docs/workweek/gameplay-design.md ("Day and week", 17:00 recap, morning checkpoints, "Rewards"), docs/workweek/requirements.md (recap and checkpoint requirements), doc 08 §8 (Play pause menu), SaveGame (doc 06)
- Change: At 17:00 every timed run (Work Week or plan-only) holds and shows a scorecard instead of fading straight to the next day. It has one row per metric (EP earned, PP earned, tasks completed, tasks accepted, emails received, people talked to, distance walked, rooms visited, floor changes, AI messages, Reputation at day end), a column per weekday (later days blank) and a total; EP and PP are the first rows and highlighted. Plan-only runs show only the session rows. Monday–Thursday the card offers **Save**, **Start <next day>** and **Quit to menu**; Friday's card ("The week is over") ends the run with **Play the week again** and **Quit to menu** (the clock no longer rolls past Friday when the scorecard is shown). A save is a morning checkpoint: the run state (`WorkWeekRun.snapshot()`: inbox, offers, attempts, Reputation, delivered/consumed ids, frozen prompts, earnings), the scorecard counters and the explored rooms (D-089) as of the end of the day, resumed at 9:00 the next morning at the start computer. Saves live only in memory for the run on screen (one per morning; a newer save of the same morning replaces it). The pause menu's Game tab lists them, plus "Start of the run (Monday 9:00 AM)", once any save exists. Quit to menu asks first while saves exist. EP and PP are now awarded (pulled forward from Work Week 1.2, gameplay-design "Rewards"): a submitted task earns its full EP and PP = round-half-up(PP min + quality × (PP max − PP min)); a finished work conversation earns its EP and no PP. The reward notice shows the earned amounts (a failed Sudoku earns EP and PP min, per the spec, instead of "no reward"). AI messages count model replies from workstation AI Chat and coworker chat (SCR-038), per day; the run's `aiMessages` total is saved with the checkpoint. The Enter-chat log is not rolled back by a resume (like AI Chat history, it is a transcript, not run state).
- Reason: Human feedback 26 (scorecard with save and resume, saves tied to the run instance, warning on quit). EP/PP had to be scored for the scorecard to mean anything.
- Impact on other modules / phases: Not persisted: SaveGame storage format unchanged; persisting checkpoints across reloads remains Work Week 1.2+ work. `workweek`: `WorkWeekRun.earnings`, `ep`, `pp`, `snapshot()`, `restore()`, `TaskAttempt.completedAt`, `basePp`. `game`: `RunStats` and `scorecardRows` (`run-stats.ts`, renamed from `scorecard.ts` so it cannot collide with `Scorecard.tsx` on Windows and macOS), `Scorecard.tsx`, `GameSession` options `onDayEnd`/`stats` and methods `nextDay()`/`restartAt(day)`; `Discovery.clear()` so a restore replaces the explored rooms. Needs, skills and meeting rewards stay deferred.

## SCR-040: Floors load on first visit, loading screen between floors
- Date / milestone: 2026-12-19, Work Week 1.1 playtest (human feedback item 25)
- Status: implemented-pending-spec
- Spec sections affected: doc 08 §6 (floor transition: FadingOut → load floor → FadingIn), doc 08 §8 (Play loading screen), doc 07 §1 (floor model cache), docs/workweek/content-formats.md (world checks: footprints, approaches, reachability)
- Change: Play builds only the start floor before the first frame, and builds it once (it was built three times for buildings and twice for Work Week scenarios: spawn search, station placement and the session each built their own; the computer station is now added to the built model without a rebuild). Other floors are built the first time a stairs or elevator trip heads to them: the simulation holds at the start of the fade, a loading screen ("Loading <floor>…") paints, the floor is built and the trip continues. Floors already built (the cache keeps the last 3, or every floor of a scenario) change without a loading screen. In Play, a Work Week scenario's world checks run only for the floors that hold start computers; the other floors' checks (approaches, coworker spots, reachability from that floor's start computers) run on the floor's first visit and any problem shows as a notice instead of blocking the load. The Scenario Editor, tests and `loadScenario` without `lazyFloors` still check every floor up front. The perf overlay shows the last floor's load time.
- Reason: Human feedback 25: load the current floor first and the others as they are visited, with a loading screen between floors. Measured on the built HTML (headless Chromium, SwiftShader, median of 6, from clicking Play to the first frame with the HUD): Demo office (2 floors) 1399 → 899 ms (−36%), Loop office (3 floors) 2344 → 1314 ms (−44%), Work Week Demo (1 floor) 1696 → 1135 ms (−33%). A first visit to Floor 2 of the Loop office shows the loading screen for about 0.7 s (0.44 s of building); before, that build froze the fade.
- Impact on other modules / phases: `world`: `FloorModelCache.has`, `put`, `building`; `withBuildingPois(model, building)`. `workweek`: `ScenarioWorld.models`, `deferred`, `checkFloor(floorId)`; `loadScenario(..., { lazyFloors })`. `game`: `SessionScene.models`/`checkFloor`, `HudState.loadingFloor`, `DebugInfo.floorLoadMs`, `PreparedSession.loadMs`. `app`: `openFolder(..., lazyFloors)` (Play passes true). The full floor map still builds a floor when you view it or search rooms (that counts as a visit; the trip there then needs no loading screen). A coworker on a not-yet-checked floor is approached at the nearest standable point.

## SCR-041: Start menu, Settings dialog with tabs, Log window and camera buttons
- Date / milestone: 2026-12-19, Work Week 1.1 playtest (human feedback 1, 2, 3, 13, 15, 16, 17)
- Status: implemented-pending-spec
- Spec sections affected: doc 08 §8 (Play HUD and pause menu), doc 08 controls table (Home, M, Esc), doc 07 §5 (Home resets the camera yaw), FR-WLD-02, doc 03 §6 (settings screen)
- Change: The bottom-left Menu button opens a start-menu-style launcher: Map (M), Tasks (Q), Chat (Enter), Log (L), Settings (T), each also by its hotkey, so touch players can reach them. Settings is the former pause menu and shows tabs Language model, Graphics and display, Game (Gameplay: work week length as a 1–60 slider, default 6), Saves and Controls; the main menu's Settings screen shows the first three. Restore defaults sits beside Discard changes and resets the open tab. Esc closes the active dialog; with none open it opens Settings. M opens the full-floor map (it no longer hides the minimap) and Home no longer resets the camera: three small icon buttons beside the minimap reset the camera, lock it behind the player, and hide the minimap. The Saves tab always lists "Start of the run". New Log window (L): the app logger's entries with real time, level and source, a level filter, Copy and Export. `Logger` entries gain optional `atWallMs`.
- Reason: Human feedback items 1, 2, 3, 13, 15, 16 and 17.
- Impact on other modules / phases: `game`: `StartMenu.tsx` (`StartMenuEntry`; `PlayScreenProps.menuEntries` lets other windows add a line), `LogWindow.tsx` (`LogPort`), `PlayScreenProps.renderSettings` (replaces `settingsPanel`), `log`; `ChatLayer` takes `openSignal`; `GameSession.resetCamera/setCameraLock`. `render`: `RenderHandle.setCameraLock`, `lockedYaw`. `core`: `Logger` optional wall clock. `app`: `SettingsForm` tabs (`extraTabs`, `restoreTab`). The chat/events window and task list rework (other threads) plug into the start menu through `menuEntries` or by taking over the Chat and Tasks lines.

## SCR-042: Scenario folders (`content/preset/`, `content/user/`), `scenario.json`, Scenario Viewer
- Date / milestone: 2026-12-19, Work Week 1.1 playtest (human feedback 6, 7, 8, 9, 19, 20, 21)
- Status: implemented-pending-spec
- Spec sections affected: doc 01 FR-APP-02 (Play list), FR-CNT-02 (sample setup path), doc 03 §9 (presets), docs/workweek/README.md and content-formats.md (path of the example setup), content/README.md
- Change: `content/` holds exactly two folders, `preset/` and `user/` (git-ignored), and each holds only one folder per scenario. A scenario's id is `preset/<name>` or `user/<name>` (the Play route is `#/play/preset%2Fwork-week-demo`). Every scenario folder carries a metadata file `scenario.json`, format `9to5-scenario` version 1: `name` (required), `description`, `author`, `source`, `created`, `modified` (see docs/scenario-folders.md). It holds nothing the files already say (floors, elements, counts). The preset buildings (demo office, loop office) became scenario folders holding a generated `building.json` plus `scenario.json`; `content/presets/` and its `catalog.json` are gone, and the two single-floor presets are no longer offered (they remain as test buildings in `fixtures/buildings/`). Play lists every scenario with **Timed Play** and **Free Play** buttons (Free Play runs any scenario without the clock); "Play the week" and "Timed (9to5)" are merged. The Scenario Editor's Inspect opens the **Scenario Viewer**: Info, Floor Spec (with the "how to make a floor plan" guide) and one tab per element; an element with several files shows them side by side, quizzes and puzzles get a nested tab per file; JSON can be edited in place (not in presets) and **Save scenario (zip)** downloads the whole folder. The Floor Plans "Saved specs" tab is gone. Delete sits next to Inspect for your own scenarios (and plans saved in the browser), never for presets. "Choose another folder" is replaced by **Refresh** and **Open scenarios folder**. A web page cannot open the OS file explorer or see new files on disk, so `npm run serve` now also serves a small local API (`tools/scenario-api.mjs`: list `content/user/`, open it in the explorer, delete a folder); without it, Refresh says how to get live updates, Open copies the folder's path, and Delete hides the scenario in the browser. The main menu has a link to https://github.com/sei-szhang/9to5 and a QR code for it drawn in the page (`qrcode-generator`, MIT, no network). The status line no longer shows the package version.
- Reason: Human feedback items 6 to 9 and 19 to 21: scenarios are whole folders with their own metadata, user content lives in one place, and the editor shows every part of a scenario.
- Impact on other modules / phases: `app/scenarios` (`meta.ts`, `live.ts`, `remove.ts`, `ScenarioToolbar`, `ScenarioViewer`, `zip.ts`; `folder.ts` and `ScenarioPanel` removed), `app/plans` (`FloorSpecPanel`), `app/menu/qr.ts`, `app/play/building-catalog.ts` (saved buildings only), `tools/make-presets.mjs` (`presetPath`, folder output, `fixture` presets), `tools/serve.mjs`. Chosen folders remembered in browser storage (SCR-034) are no longer read. New dependency: `qrcode-generator`. Saving back into `content/user/` from the page is a zip download for now (a direct write needs the local server or the File System Access API).

## SCR-043: Chat window with Events tab, task list layout, no version line
- Date / milestone: 2026-12-19, Work Week 1.1 playtest round 2 (human feedback 4, 5, 10, 11, 12, 14, 21)
- Status: implemented-pending-spec
- Spec sections affected: doc 08 §8 (Play HUD), workweek docs (task list, notifications), FR-WLD-02
- Change: The chat becomes a window just above the bottom-left Menu button, in the style of an MMO chat frame, with two tabs. Chat shows the conversation with an in-game time stamp before each speaker's name, and has the input line at its bottom. Events lists every notification (new mail, task rewards, finished work talks, notices) with its in-game time stamp. Finishing a work conversation now raises a reward notification ("Work talk done with <name>. Rewards: N EP."). Enter or the Menu's Chat line opens the window and focuses the input; Esc or × closes it. The top-left Tasks button is gone: the task list opens from the Menu (Tasks, Q). In the task list each item shows its status as a colored label at the top right and its type as a colored label at the bottom right; a "Rewards: EP … · PP …" line sits at the bottom; the time-left progress bar is replaced by "hh:mm left" next to the due time. The Settings dialog no longer shows a version line.
- Reason: Human feedback items 4, 5, 10, 11, 12, 14 and 21.
- Impact on other modules / phases: `game`: `ChatLayer.tsx` (window, tabs), `events.ts` (`EventLog`), `PlayScreen` wraps `onNotify`/`onNotice` so every notification is also an event; `PlayScreenProps.version` removed. `workweek`: `WorkWeekRun.onTalkDone`, `formatStamp`, `formatTimeLeft`, `minutesLeft` (replaces `timeLeftFraction`), `STATUS_COLORS`, `TYPE_COLORS`. The test harness (`Playtest`) records events (`g.events`).

## SCR-044: Stairs in floorplan specs draw treads and a badge; the schema example
- Date / milestone: 2026-12-19, human request (schema example with a stairwell)
- Status: implemented-pending-spec
- Spec sections affected: docs/floorplan-spec compile rules (SCR-028), doc 07 (stair treads)
- Change: The floorplan compiler turns every `stairs` connector stop that lies in a space into a `stair-treads` obstacle, the same obstacle the preset hallway stairs use, so the stairs render as a run of steps. The run follows the stairwell's longer side, keeps a 1.5 m landing at the stop's end and a 0.3 m margin, and rises away from the stop. If the stairwell has no `stairs-up` or `stairs-down` POI, the compiler adds one at the stop (up when the connector reaches a higher floor). A stairwell too small for a run gets no treads. The floorplan format itself does not change: authors model a stairwell as a space of type `stair` with the stop inside it and never draw steps. `example-two-floor.json` is replaced by `schema-example.json`, a minimal plan that uses every `kind` and `type` value of the schema except `building.scale.method` (one value per file); a test fails if a schema enum value is missing from it. AI instructions mention the stairwell rule.
- Reason: Human asked for stairs inside a stairwell, drawn like the preset stairs, and for one minimal example that covers the whole schema.
- Impact on other modules / phases: `plan` compile (`stairParts`) changes the compiled building of every scenario with a stairs connector (the Work Week demo too). `world` and `render` are unchanged. Tests that used the old example ids now use the schema example.

## SCR-045: Scenario Editor: Setup / Floor Spec / Library tabs, Save and Discard, Create and Import, local write API
- Date / milestone: 2026-12-19, Work Week 1.1 playtest round 3 (human feedback 1, 2, 3, 4, 5, 8, 9, 10, 11)
- Status: implemented-pending-spec
- Spec sections affected: docs/scenario-folders.md, content/README.md (Refresh, Save, Delete), FR-APP-02 (Play list)
- Change: The Scenario Viewer has three tabs. **Setup** (formerly Info) has a sub-tab per file that says how the banks are used: `scenario.json`, `setup.json`, the furnishing layout, the player schedule setup, the gameplay rules and the building finishes. **Floor Spec** has the sub-tabs Edit / View and "Create a Floor Plan from Image" (the guide, no longer at the page bottom). **Library** has a sub-tab per bank file (furnishing, decoration, people, dialogue, task, schedule, trivia, puzzle banks). Every JSON file uses the same editor: search, line/column status and a **Validate JSON** button; nothing is parsed while typing. The floor spec's Validate also builds the problem list and map. Non-preset scenarios have Save and Discard changes for the whole scenario in the header and for each tab; tabs, sub-tabs and the title show `*` while unsaved. Save refuses text that is not valid JSON. Save writes through the local server into `content/user/<name>/` (and sets `modified` in `scenario.json`), else keeps the folder in this browser; Export zip remains. The scenario list has **Create scenario** (from scratch: `scenario.json` and a small valid floor plan) and **Import scenario folder** (copies the JSON files and `furnishing-assets/` of a chosen folder into `content/user/`); a viewer of a preset has **Copy to my scenarios**. Delete removes the whole user folder (the server verifies it is gone and reports what it could not remove). Play no longer has Delete. **Open scenarios folder** is removed. The local API (`tools/scenario-api.mjs`) gains `PUT /api/scenarios/<name>` (JSON files and GLB assets only), loses `/api/open-folder`, and also runs on `npm run dev`, so Refresh, Save and Delete work with hot reload; `content/user/` is excluded from Vite's file watcher.
- Reason: Human feedback: the folder button did not work, Delete left files behind, scenarios could not be created or imported, the floor spec editor locked up on a syntax error (a typo swapped it for a read-only box), and the tabs mixed banks with how they are used.
- Impact on other modules / phases: `app/scenarios` (`ScenarioViewer`, `JsonFile`, `store.ts`, `browser.ts`, `template.ts`, `live.ts`, `useScenarios.ts`; `remove.ts` replaced by `store.ts`), `app/plans` (`PlanViewerScreen`, `JsonEditor`, `FloorSpecPanel`), `app/play/PlayLobby`, `tools/scenario-api.mjs`, `vite.config.ts`. Scenario files kept in this browser (no server) are stored under the storage key `scenarios:browser`.

## SCR-046: Hotkeys T and G, Esc toggles the Menu, seconds on the clock, answer letters, name and title label
- Date / milestone: 2026-12-21, Work Week 1.1 playtest round 3 (items 9, 10, 12, 20, 21, 31, 36)
- Status: implemented-pending-spec
- Spec sections affected: docs/workweek (task list, HUD, computer apps, multiple choice), doc 07 (HUD)
- Change: The task list opens and closes with T (Q is removed), Settings opens with G. Esc closes any open dialog; with none open it opens or closes the Menu (D-101's "Esc opens nothing" is replaced). The inbox line moves to the bottom, right of the Menu button. The 9to5 clock shows seconds. The computer has no Tasks app. Every multiple-choice answer has a letter. The label over a coworker shows name and title instead of name and personality label.
- Reason: Human feedback round 3.
- Impact on other modules / phases: `game` (PlayScreen, StartMenu, WorkWeekLayer, panels), `sim/day-clock`, `render/badge`; none on data formats.

## SCR-048: Task list is a sortable, filterable table
- Date / milestone: 2026-12-21, Work Week 1.1 playtest round 3 (item 34), issue #95
- Status: implemented-pending-spec
- Spec sections affected: docs/workweek (task list)
- Change: The task list is a table with columns Task, Type, Difficulty, EP, PP, Status and Due, sortable by clicking a header, with quick filters for status, type, difficulty and text. The offer lifecycle is unchanged and now covered by tests.
- Reason: Human feedback round 3, item 34; #95.
- Impact on other modules / phases: `game` (WorkWeekUi) and `workweek/tasklist`; `arrangeTasks` takes a filters object and a sort column with direction. None on data formats.

## SCR-047: Remove the needs system; bundle only two presets
- Date / milestone: 2026-12-21, round-3 feedback items 38 and 13.
- Status: implemented-pending-spec
- Spec sections affected: docs/workweek/ (gameplay-design.md "needs", requirements.md WW1.2/WW1.3 needs items, acceptance-checks.md "Needs"), docs/workweek/schemas/gameplay-rules.v1 and furnishing-bank v1/v2, docs/13-content-packs.md and docs/09 (meters), docs/03-data-model.md (`SaveGame.meters`).
- Change: There are no needs (thirst, hunger, bladder/Relief, happiness, Sustenance). `gameplay-rules` loses `sustenance` and `relief` (both were required). The furnishing kinds `water`, `food` and `restroom` are removed (existing items become `furniture`; `restroom` stays a floor-spec space type and POI kind). Content packs lose meter effects, `meterBelow`/`meterAbove` conditions, the `needDecay` skill effect, item `activity`, and the activities `water` and `restroom`. `SaveGame` loses `meters`. Only two presets are bundled in `content/preset/`: `schema-example` (named "Floor Spec Schema") and `work-week-demo` (named "Full Scenario Test"). `demo-office` and `loop-office` are generated test buildings in `fixtures/buildings/` only. Folder and file names are unchanged.
- Reason: Human feedback: not enough gameplay around needs, and trouble when no water or food is available.
- Impact on other modules / phases: the imported `docs/workweek/` prose still mentions needs and is out of date; its schema files were edited as above. `content`, `core/schema/save-game`, `workweek` (types, world), `tools/validate-content-pack.mjs`, `tools/make-presets.mjs`. Issues #91-#93 closed; needs removed from #98 and #107.

## SCR-049: First-person view
- Date / milestone: 2026-12-21, round-3 feedback item 16
- Status: implemented-pending-spec
- Spec sections affected: doc 07 §5 (camera), doc 08 §3 (input), docs/workweek (controls)
- Change: An eye button next to the camera buttons switches between the third-person camera and a first-person view at head height (1.6 m, 70° field of view); it works while walking. In first person W/S (and ↑/↓) walk forward and back, A/D (and ←/→) turn, Q/E step sideways; click (and hold) to walk still works and the cursor stays visible. Holding the right mouse button (or dragging on touch) looks around, up to 60° up or down; while the player moves the view eases back to straight ahead and level (time constant 0.9 s), and while click-walking the view turns with the body. The camera reset button looks straight ahead, level. The player's own body and speech bubble are hidden, no wall is cut away (none stands between the eye and the player), the lock button and zoom do nothing. On touch screens a translucent joystick on the left walks forward and back (up/down) and turns (sideways). Q and E are not movement keys in third person. The game exposes the player's facing (first-person heading, else the body's facing) and a frontal view cone (35° half angle, 4 m by default) for the chat cone of item 17.
- Reason: Human feedback round 3, item 16.
- Impact on other modules / phases: `render` (`setFirstPerson` on the render handle), `game` (`first-person.ts`, `input.ts`, session, Play screen); `GameSession.playerFacing()` and `viewCone()` for item 17. None on data formats or the simulation.

## SCR-052: Person attributes on the player and coworkers
- Date / milestone: 2026-12-21, round-3 feedback item 14 (second)
- Status: implemented-pending-spec
- Spec sections affected: docs/workweek (people-bank format, `.scnr` variant `player.person`)
- Change: A person has optional looks: height (short, medium, tall), size (small, medium, large), skin color, clothing color ("body color"), hair (yes or no), hair color and face (sad, neutral, happy). They are set in `lib/people-bank.json` (`people[].person`) for coworkers and in the `.scnr` (`variants[].player.person`) for the player. Missing fields take the default figure's. The renderer draws them procedurally: height and size scale the body, colors tint skin, clothes and a hair cap, and the face is a small eyes-and-mouth decal on the head. The people-bank schema stays version 1 (the field is optional). The Full Scenario Test gives Alice and Bob different looks, adds a third coworker (Sam, in the kitchen, no offers) and spreads the three coworkers over every height, size and face value.
- Reason: Human feedback round 3, item 14 (second).
- Impact on other modules / phases: `core` (`person`), `render` (`Character`, `SceneDecor.playerLook`, `CoworkerVisual.look`), `workweek` (types, `.scnr` schema, people-bank JSON schema), `game` (scene). The avatar HUD (item 22) can reuse `PersonLook`.

## SCR-051: Chat reaches the nearest coworker in a frontal cone
- Date / milestone: 2026-12-21, round-3 feedback item 17
- Status: implemented-pending-spec
- Spec sections affected: docs/workweek (chat)
- Change: A chat message is answered by the nearest coworker inside the player's frontal view cone (35° half angle, 4 m), in the player's own room, instead of the nearest coworker in the room. While the chat input has the keys (after Enter) a translucent yellow triangle flashes on the floor in front of the player, showing the cone. With nobody in the cone the log says "No one in front of you. Face someone nearby and try again." and the LLM is not called. In first person the cone follows the view heading; in third person it follows the body's facing.
- Reason: Human feedback round 3, item 17 (needed for first person).
- Impact on other modules / phases: `game` (`nearestInCone`, `ChatDeps.cone`, `GameSession.setChatAim`), `render` (`setChatCone`). The cone helper takes any cone, so NPC greetings (item 35) can pass an NPC's own cone.

## SCR-050: Scenario packages (`.scnr`) with variants, `lib/` and `cfg/`, the content/user folder grant
- Date / milestone: 2026-12-21, round-3 feedback items 1, 2, 3 and 13 (variants); backlog #97 (start office), #98 (storage part).
- Status: implemented-pending-spec
- Spec sections affected: docs/scenario-folders.md (rewritten), content/README.md, docs/workweek/content-formats.md and schemas (setup v3, building finishes), FR-CNT-02, SCR-042 and SCR-045 (scenario.json, local write API), #97.
- Change: `scenario.json` is replaced by `<folder>.scnr` (format `9to5-scenario`, version 2): the metadata plus every file of the scenario, like a C# `.csproj`. `floorSpec` names the floor spec next to it; `library` names the banks (`lib/`, GLBs in `lib/assets/`, decoration bank and puzzle banks included); `variants` lists ways to play, each with a player identity (`name`, `title`, `startRoom` {floorId, spaceId}, `person` reserved for looks) and its configs in `cfg/` (`setup`, `furnishingLayout`, `playerSchedule`, `rules`, optional `finishes`). The file list leaves `setup.json`: setup is version 3 (`setup.v3.schema.json`, v2 minus `files` and `puzzleBanks`), and building finishes no longer name their decoration bank. A variant's start room limits the start computers (the run seed still picks among them and draws bank entries); a start room with no `canStart` computer is a load error. Play uses the first variant or `?variant=<id>`. A package without variants is a floor spec only. Presets renamed: `content/preset/full-scenario-test/` (variants Alice, west office, and Bob, east office with the alternate palettes; `setup-furnishing-palettes.json` removed) and `content/preset/floor-spec-schema/`; floor specs are `floor-spec.json`. Only presets are built into `9to5.html`. Your scenarios live in a `content/user/` folder the player connects (File System Access, Chrome/Edge; handle kept in IndexedDB; Reconnect after a reload when the browser asks), else in browser storage; a status line under Refresh says which. Import takes a `.scnr` file (file filter): one already in the connected folder is opened; otherwise the folder picker opens at the file's location and the folder is copied in (the `.scnr` renamed to match its new folder). Browsers without File System Access import a `.zip` of a scenario folder. The local scenario API (`tools/scenario-api.mjs`, the dev-server plugin, `npm run serve`'s API) is removed.
- Reason: Human feedback round 3: Refresh failed without a local server, the folder import opened a file dialog on Windows, the file list belongs in one central file, banks and configs need their own folders, and scenarios need variants.
- Impact on other modules / phases: `workweek` (`package.ts`, `load.ts` takes a manifest, `loadPackage`, `Scenario.variant`, `Setup` v3 type), `game/workweek-scene` (`pickStart`), `app/scenarios` (`bundled`, `open`, `analyze`, `meta`, `store`, `import`, `user-folder`, `ScenarioToolbar`; `live.ts` removed), `app/play/PlayRoute`, `app/router` (`playVariantOf`), `vite.config.ts`, `tools/serve.mjs`. The imported `docs/workweek/tools/check_example.py` still expects a setup v2 with `files` and is out of date (it was not run in CI). Editor UI renames, per-file Save/Discard and the Play variant picker are follow-ups (S4, S7).

## SCR-054: Scenario Inspector and Editor tabs, Create from AI, version check
- Date / milestone: 2026-12-21, round-3 feedback items 2 (the .scnr box), 4, 5, 6, 7, 8.
- Status: implemented-pending-spec
- Spec sections affected: docs/scenario-folders.md ("Using a scenario"), SCR-042 and SCR-045 (page and tab names).
- Change: The scenario list page is the **Scenario Inspector**; the page of one scenario is the **Scenario Editor**. Its tabs are Floor Spec, Config (the former Setup), Library and Create from AI. Sub-tabs carry short names taken from each file's format (Furnishings, Decor, People, Dialogue, Tasks, Schedule, Trivia, Puzzles; Coworkers, Layout, Day plan, Rules, Finishes); the file name is in bold inside the tab, and two files of one format show `Label: file`. The `.scnr` is no longer a tab: its text sits in a box above the section buttons on every tab; only name, description, author and source can be edited. Each JSON file has its own Save and Discard next to Validate JSON ("Save <file name>"); the section button reads "Save Config", "Save Floor Spec" or "Save Library" and also saves the `.scnr` box. Leaving the editor (any link, back or forward, closing the tab) with unsaved edits in any file asks first. Every Library and Config file and the Floor Spec has an Edit / Create from AI sub-tab; the top-level Create from AI covers the whole scenario. Each has **Download spec** (one zip: schema, example, the current JSON, and the files it depends on, such as the floor spec or banks) and **Copy AI instructions** (the floor spec keeps the long instructions, the others a short one). A version check compares each file's `format` and `version` with the schemas bundled in the build and lists a clear message for older, newer, unknown or missing ones.
- Reason: Human feedback round 3 (2, 4-8) and the 16:52 note on the zip contents and the version check.
- Impact on other modules / phases: `app` only (`scenarios/ScenarioViewer`, `AiPane`, `ai-pack`, `formats`, `versions`, `leave-guard`, `router`); `workweek/schemas` exports `bundledSchemas` and `latestVersion`. No data format changed.

## SCR-056: `.scnr` JSON Schema and a Full Scenario Test that samples every schema feature
- Date / milestone: 2026-12-21, round-3 feedback item 14 (and the 16:37 note on finishes).
- Status: implemented-pending-spec
- Spec sections affected: docs/scenario-folders.md (the `.scnr` and a new Full Scenario Test section), docs/workweek/tools/check_example.py (now takes a `.scnr`), docs/workweek/README.md.
- Change: The `.scnr` has a JSON Schema, `docs/workweek/schemas/scenario.v2.schema.json`, generated from the zod schema and kept in step by a test. The Scenario Editor's version check and the whole-scenario Create from AI zip use it. The Full Scenario Test grows to a 36 m by 14 m, two-floor building that uses every property and enum value of the schemas, white walls and gray floors with a few slightly different rooms, and more tasks, trivia, puzzles and offers. No schema field was added or removed.
- Reason: Human feedback round 3 (14): a new schema feature must be sampled in the Full Scenario Test, so the test is a ratchet.
- Impact on other modules / phases: Tests (`test/presets/full-scenario-coverage.test.ts`, `src/workweek/package-schema.test.ts`) and `app/scenarios` (`versions`, `ai-pack`). Threads that add schema fields must extend the Full Scenario Test or the coverage test fails.

## SCR-053: Variant picker, best PP per variant, scenario EP bank, morning checkpoints that survive a reload
- Date / milestone: 2026-12-21, round-3 items 15 and 23; backlog #98.
- Status: implemented-pending-spec
- Spec sections affected: docs/workweek/gameplay-design.md ("Clock and daily state", "Rewards"), docs/workweek/requirements.md WW1.2-01, docs/scenario-folders.md.
- Change: Play lists each scenario's variants plus "Random variant" (picked when you press Play) and passes `?variant=`. Each variant keeps its best PP and the date it was reached; the run's PP so far counts at the end of every day. EP is banked per scenario across all variants: at each day's end the EP earned beyond what this run already banked goes to the bank (a high-water mark, so replaying a day after loading a save adds nothing). Play shows the best PP of the chosen variant and the EP bank; a settings button per scenario opens a dialog that resets the scenario's EP and every variant's best PP. EP is only a bank for now (the skill shop comes later). The morning save made on the scorecard is also stored (with the run's seed); on the next open of that variant in Timed Play the player is asked to continue from that morning or start over. Continuing uses the saved seed, so seeded picks repeat. No mid-day resume. Scores and the checkpoint live in `content/user/<name>/.progress.json` for a scenario in the connected user folder, else in browser storage (`progress:<scenario id>`, so presets use browser storage). A failed write shows a warning and play goes on.
- Reason: Human feedback round 3 items 15 and 23 and issue #98 (needs were removed, so the checkpoint holds no needs).
- Impact on other modules / phases: `app/scenarios/progress.ts` (new), `app/play/PlayLobby`, `app/play/PlayRoute`, `game/PlayScreen` (`progress` prop), `game/Scorecard` (`save` returns the save), `game/save-codec.ts` (new). Needs, skills and the skill shop are not involved.

## SCR-055: Avatar HUD, character sheet and NPC interaction log
- Date / milestone: 2026-12-21, round-3 items 22 and 30 (first-person eye height from item 14).
- Status: implemented-pending-spec
- Spec sections affected: docs/workweek/gameplay-design.md ("HUD", "End of day"), docs/workweek/requirements.md (HUD, scorecard).
- Change: Top left of Play shows the variant's avatar (head and shoulders drawn from its person attributes), EP and PP as numbers and a Reputation bar with a number and a sliding marker; there are no needs bars. A marked empty slot is left for the four social capital bars, which reuse the same bar. Clicking the avatar opens the character sheet (Esc closes it; the clock holds while it is open): name, title, person attributes, EP, PP, Reputation, the stats so far (as in the scorecard, with AI messages), a placeholder for the help cooldown, and the NPC interaction log. The log lists each conversation (a coworker dialog opened, or a coworker answering chat) with name, floor and room, and the game time, newest first, with the total; it is also on the end-of-day scorecard and is saved in the morning checkpoint (`StatsSnapshot.interactions`; older saves read as empty). First-person eye height is 1.6 m times the height attribute's scale (short 0.88, tall 1.12).
- Reason: Human feedback round 3 items 22 and 30.
- Impact on other modules / phases: `game` (`AvatarHud`, `Avatar`, `StatBar`, `CharacterSheet`, `InteractionLog`, `run-stats`, `PlayScreen`, `Scorecard`, `chat` gets an `onInteraction` hook), `core/person` (`eyeHeightM`). Save format: `StatsSnapshot` gains an optional `interactions` list. The help cooldown line and the social capital bars are filled in by later items (33, 37).

## SCR-057: Lean in-world LLM prompts, AI Chat state and time stamps
- Date / milestone: 2026-12-21, round-3 items 18 and 19 (and the debug log of LLM traffic).
- Status: implemented-pending-spec
- Spec sections affected: docs/workweek/requirements.md (WW1.1-02, AI Chat), docs/workweek/gameplay-design.md (AI Chat, local chat).
- Change: Every LLM call starts from one short base line: day and time, the player's name and title (from the variant) and the place. A coworker's reply adds who they are (name, title, manner) and guardrails (stay in the world, never mention AI or the game, one or two short sentences) and sends only the last six conversation lines. The AI Chat assistant gets the same base plus the game state: active tasks with deadlines, EP, PP, Reputation, time left today and the last five events, and is told to use only that state. AI Chat has a "How am I doing?" button and every line shows its in-game day and time. A separate builder for the later social-capital scorer reuses the base line. Each LLM send and receive is written to the game log at debug level. AI usage is still counted in stats. AI Chat still cannot affect game results.
- Reason: Human feedback round 3 items 18 and 19; round-3 follow-up item 5.
- Impact on other modules / phases: `game` (`llm-context`, `ai-chat`, `chat`, `ChatLayer`, `ComputerScreen`, `PlayScreen`), `app/play` (log wrapper). No data format changed. The help code paths are untouched.

## SCR-058: Help button with a shared cooldown replaces LLM help in tasks
- Date / milestone: 2026-12-21, Work Week 1.1 playtest round 3 (item 33), issues #99 and #100
- Status: implemented-pending-spec
- Spec sections affected: docs/workweek/gameplay-design.md ("Local LLM", in-task Chat and Ask for help), requirements.md WW1.2-06, minigames.md, acceptance-checks.md (LLM); gameplay-rules.v1 schema.
- Change: Trivia and Sudoku tasks have no in-task Chat or LLM Ask for help. Each has a contextual Help button that opens a confirm dialog with the effect and the cost. Using it starts one cooldown shared by all tasks: `help.cooldownMinutes` in gameplay-rules (optional, default 120 in-game minutes). Quiz help hides about half of the wrong answers of the first open question (at least one wrong answer stays). Sudoku help fills about 75% of the empty or wrong cells with the solution. Help never changes grading. `reputationHelpBoost` and `boostedProbability` (`src/workweek/help.ts`) are the hook for the reputation question's positive-outcome probability; nothing calls them until the risky-answer rework. The run exposes `run.help` (ready, minutesLeft, uses). The workstation AI Chat is unchanged and still counted in `aiMessages` (no limit on replies). The imported schema file `docs/workweek/schemas/gameplay-rules.v1.schema.json` gained the optional `help` object (as SCR-047 changed it before).
- Reason: Human feedback round 3, item 33 and answers.
- Impact on other modules / phases: `workweek` (run, help, types), `game` (WorkWeekPanels), the demo's gameplay-rules.json. The character sheet will show the cooldown once it exists. #99 is replaced by this; #100 shrinks to the existing count of workstation AI Chat replies.

## SCR-061: Blueprint rename, `bp/` folder, variants file, one Furnishings layout, no Free Play
- Date / milestone: 2026-12-21, round-3b items 8, 9, 10, 17, 18 and 25, and the removal of Free Play.
- Status: implemented-pending-spec
- Spec sections affected: docs/scenario-folders.md, docs/blueprint-spec/ (was docs/floorplan-spec/), docs/workweek/schemas/ (gameplay-rules.v1, scenario.v3, variants.v1), docs/workweek/content-formats.md (names only).
- Change: (1) "Floor spec" is now **Blueprint** everywhere: format id `9to5-blueprint` (version 1, schema `9to5-blueprint.v1.schema.json`), the file `bp/blueprint.json` next to `cfg/` and `lib/`, the `.scnr` key `blueprint`, the preset `blueprint-schema`. A file with the old format id `9to5-floorplan` gets a version-check message that names the new id. (2) `.scnr` is version 3 and no longer holds the variants: its `variants` field is the path of `cfg/variants.json` (format `9to5-variants`, version 1, `{ id?, variants: [...] }`), shown as a Variants tab under Config; a package with a library needs it. (3) The Furnishings layout is one file (`cfg/furnishings.json`, format `9to5-furnishing-layout` unchanged) that takes any mix of `paletteId`; the palette-specific second layout and its tab are gone and the tab is named Furnishings. (4) `9to5-gameplay-rules` loses `clock.realMinutesPerDay` (the day length is the player's game setting; default 6 minutes). The Config tab "Day plan" is named Schedule. (5) Free Play is removed: no `?mode=free`, one Play button, "Test in Play" in the Blueprint tab. (6) The Full Scenario Test no longer says "Work Week Demo", every preset blueprint validates with no errors or warnings (a test keeps it so), and it has a third floor so the stairs go both up and down. (7) Tesseract/OCR is removed: the vendored language data, the recognizer port, the OCR capability and the spike constants. The persisted data formats `ImportProfile.ocr`, `Room.labelSource = "ocr"` and `TextItem.ocrConfidence` are left in the schemas so saved buildings and profiles still load; the importer that used them is gone.
- Reason: Human feedback round 3b items 8, 9, 10, 17, 18 and 25, and the answer that Free Play goes away.
- Impact on other modules / phases: `workweek/package.ts` (`readPackage` reads the variants file through a reader; `ScenarioPackage.variants` is still the parsed list), `app/scenarios` (formats, versions, analyze, ai-pack), `app/router` (`playHref(id, start?, variant?)`, no play mode), `app/play` (`dayLengthFor(setting)`), `plan` and `world` identifiers (`Blueprint`), content presets, schemas. Old `.scnr` v2 files, `floor-spec.json` and `9to5-floorplan` files must be converted by hand or by an AI (the editor's version check lists them).

## SCR-070: Sudoku becomes 4×4 (solvable in under 30 seconds)
- Date / milestone: 2026-12-21, Work Week 1.1 playtest round 3 (minigame scope)
- Status: implemented-pending-spec
- Spec sections affected: docs/workweek/minigames.md, gameplay-design.md (Sudoku task), content-formats.md, acceptance-checks.md; schema `sudoku-puzzles-bank.v1.schema.json`.
- Change: New game type `sudoku-4x4` (2×2 boxes, digits 1–4), now used by the demo bank with four levels of 4–6 blanks. `sudoku-6x6` stays valid; the board size comes from the grid and the checker rejects a grid whose size does not match the game type. The bank schema accepts both game types and grids of 4 to 6 rows. The offline checker (`check_example.py`) verifies both sizes. Sudoku help leaves exactly one blank on small boards (never fewer than one when something was left to fill). The UI draws the grid, box borders and number pad from the board size.
- Reason: Human: minigames should take under 30 seconds, with a mix of genres; Sudoku stays but must be easier.
- Impact on other modules / phases: `workweek` (sudoku, help, check, load), `game` (WorkWeekPanels, CSS), the demo's puzzle bank, task bank and `.scnr`. Existing scenarios with `sudoku-6x6` keep working.

## SCR-060: Day-end auto-save, End run, quit confirmation, scenario settings and Data tab
- Date / milestone: 2026-12-21, Work Week 1.1 playtest round 3b (items 6, 12, 13, 19)
- Status: implemented-pending-spec
- Spec sections affected: docs/workweek/gameplay-design.md (end of day, saves, scores); the scenario progress file (`.progress.json`, app-level, not a spec format).
- Change: The morning checkpoint is saved by itself when a day ends; the scorecard has no Save button. After Friday the checkpoint is dropped. The scorecard offers "Start <next day>" (or "Play the week again") and "End run", which returns to the menu keeping the banked EP and PP and dropping the checkpoint. Quit to menu from Settings asks first when the run has any EP or PP (EP and PP are banked at day end, so a mid-day quit drops what was earned since). The best-PP record gains `day`, the furthest in-game day finished (1 = Monday), shown in the Play list. The scenario settings dialog has two tabs: Skills (empty, a note) and Reset (EP and PP reset separately, each confirmed). Settings has a Data tab listing the browser-cached categories (scenarios, EP/PP progress, checkpoints, settings, remembered folder grant) with a reset for each and for all. Files on disk are never touched. Play has "Change folder" (re-picks the content/user folder) and "Just Play" (random scenario that has variants, random variant, timed).
- Reason: Human feedback round 3b items 6, 12, 13, 19 and the answer on checkpoint auto-save.
- Impact on other modules / phases: `app` (play, scenarios progress and data, settings), `game` (Scorecard, PlayScreen: `PlayProgress.onDayEnd` now carries the save, `onCheckpoint` is replaced by `onEndRun`), `core` StoragePort gains `listImageKeys` and `deleteImage`. `.progress.json` best entries gain an optional `day` (older files read as 0).

## SCR-059: Character sheet tabs, Task Help Request bar, first-person turns the body, HUD polish
- Date / milestone: 2026-12-21, round-3b items 1, 3, 4, 15 and 16.
- Status: implemented-pending-spec
- Spec sections affected: docs/workweek/gameplay-design.md ("HUD", "First person"), docs/workweek/requirements.md (HUD, scorecard).
- Change: The character sheet has three tabs: Reputation (attributes, EP, PP, Reputation; social capital bars go under Reputation later), Stats and NPC interactions. Conversations with the same coworker in a row show once, with the latest time and a count such as "(3)"; the total still counts every conversation. The sheet's "Help" block becomes "Task Help Request", a bar at the top right shaded by the share of a 2-hour cooldown still left (empty = ready), driven by `run.help`. In first person, looking around sideways turns the body (the heading) so the chat cone always faces the view; only up/down look still eases back while walking. The first-person button is the leftmost camera button. Performance stats move to the bottom left above the chat window. Read-only JSON viewers (presets, the `.scnr` text) have a light gray background. Per-file and per-section Save buttons read "Save".
- Reason: Human feedback round 3b items 1, 3, 4, 15, 16.
- Impact on other modules / phases: `game` (`CharacterSheet`, `InteractionLog`, `interactions`, `first-person`, `session`, `PlayScreen`, CSS), `sim` (`setPlayerFacing`), `app` (Save labels, viewer CSS). Save format unchanged.

## SCR-080: Risky reputation answers and gate hint
- Date / milestone: 2026-12-21, round-3 item 32 and #96.
- Status: implemented-pending-spec
- Spec sections affected: docs/workweek/gameplay-design.md (work conversations, Reputation), content-formats.md (dialogue-bank), authoring-guide.md; the imported `dialogue-bank.v1.schema.json`.
- Change: A work-talk prompt has exactly three answers (lettered A to C). Each answer has a `reward` and a `penalty`, each `{ reputation, percent }`: the reward amount is positive, the penalty amount negative, and the two percents add up to 100 (checked on load). `reputationDelta` is gone. The dialog shows both outcomes on every answer, the run rolls once on a stream of the run seed (`roll:<coworker>/<day>:<choice>`), applies the reward or the penalty (clamped to the rules) and shows which happened with its chance. The bank mixes high-reward/high-risk and low-reward/low-risk answers. Reputation-question help (SCR-058) now calls `reputationHelpBoost` through `WorkWeekRun.helpPrompt`: it raises every answer's reward chance by 5 to 25 points (capped at 95%) for that prompt, once, and starts the shared cooldown; the boost is part of save points. Min/max Reputation gates stay inclusive and answered prompts stay retired. When a coworker has today's or a later entry that is closed at the present Reputation, the dialog says which Reputation it needs (`CoworkerView.gateHint`).
- Reason: Human feedback round 3, items 32 and 33; backlog #96.
- Impact on other modules / phases: `workweek` (types, run, check, help), `game` (WorkWeekPanels, CSS), the dialogue-bank schema, the Full Scenario Test dialogue bank (answer ids are now `bold`, `steady`, `safe`), the dialogue "about" text in the Create from AI pack. Older dialogue banks with `reputationDelta` no longer validate.

## SCR-100: Scenario map page, Blueprint Edit/View tabs and per-section AI packs
- Date / milestone: 2026-12-21, round-3b items 11, 14, 20 and 21.
- Status: implemented-pending-spec
- Spec sections affected: docs/scenario-folders.md (new link to the map), docs/workweek/authoring-guide.md (none), the Scenario Editor (not a spec document).
- Change: `docs/scenario-map.md` is a player-facing page with a block diagram of the `.scnr`, the blueprint, the configs and the library, what depends on what and what each file does; it opens from a **Help** button next to Export zip in the Scenario Editor. The Blueprint tab has **Edit** (JSON box with Validate JSON, Save and Discard below it), **View** (only while the JSON reads as a blueprint: floor map at the top left, problems to its right with Copy and Download problem list above them, Test in Play at the bottom; the extra Save is gone) and Create from AI. Create from AI packs now include every file of each format a file depends on (two layouts are both included, not only the first). Import picks only a `.scnr` (a `.zip` stays as the fallback for browsers that cannot read the files next to a `.scnr`; no individual JSON files). The `.scnr` panel sits once above the tabs.
- Reason: Human feedback round 3b items 11, 14, 20, 21.
- Impact on other modules / phases: `app` (ScenarioViewer, plans/BlueprintPanel, ai-pack, MapHelp). No format changes.

## SCR-101: Scenario Refresh with a conflict choice
- Date / milestone: 2026-12-21, round-3b item 24.
- Status: implemented-pending-spec
- Spec sections affected: none (Scenario Editor behavior).
- Change: Each editable scenario has a **Refresh** button that reads the saved files again (the connected content/user folder, else browser storage). A file with no edits in the editor takes the saved text; a file you edited that also changed on disk opens a dialog (keep my edits, use the saved files, cancel); a file deleted on disk stays in the editor as an unsaved file, so Save writes it again, and a scenario folder deleted on disk can be saved back whole. A file edited on disk loads into the editor. After a refresh the saved files are the baseline.
- Reason: Human feedback round 3b item 24: the files can be edited in the editor or in the person's own editor.
- Impact on other modules / phases: `app/scenarios` (refresh.ts, draft-ops.ts, ScenarioViewer). A file on disk that is not valid JSON is not listed by the folder reader, so it counts as deleted until it is fixed.

## SCR-102: Library Assets tab
- Date / milestone: 2026-12-21, round-3b item 22.
- Status: implemented-pending-spec
- Spec sections affected: docs/scenario-folders.md (`lib/assets/*.glb`, unchanged paths).
- Change: The Library has an **Assets** tab: the scenario's GLBs in a list, a click shows the model turning slowly in a preview on the right (three.js; size and palettes below it), and **Add GLB** opens a file dialog. A file is added only when it is a valid GLB and is stored under `lib/assets/` (or where the scenario's GLBs already are) with a lower-case name; it is saved with the scenario and listed with `*` until then.
- Reason: Human feedback round 3b item 22.
- Impact on other modules / phases: `app/scenarios` (AssetsTab, GlbPreview). `saveFolder` already wrote assets.

## SCR-103: Saving checks every cross-reference
- Date / milestone: 2026-12-21, round-3b item 23.
- Status: implemented-pending-spec
- Spec sections affected: docs/workweek/content-formats.md (cross-file rules are unchanged; they now also gate a save).
- Change: Saving checks that each saved file is valid JSON and that the scenario as it will be on disk has no broken link: every file the `.scnr` names exists, every variant's files pass their schemas, every id one file names exists in the file it points to, every room exists in the blueprint, every start room exists and every GLB the furnishing bank names is present and valid. Otherwise nothing is written; the editor lists the problems. The world is not built for this check (a layout that does not fit is not a broken link and still shows when the scenario loads). `checkReferences` in `workweek/scenario.ts` does the work and is DOM-free.
- Reason: Human feedback round 3b item 23: never save a scenario with broken links.
- Impact on other modules / phases: `workweek` (new export), `app/scenarios`. Saving one tab fails while another tab still breaks a link; the header Save saves the whole scenario together.

## SCR-090: Social capital (four axes, LLM scoring, preset test rolls, 3 awards per coworker per run)
- Date / milestone: 2026-12-21, round-3 item 37 and the human's answer on social capital without an LLM.
- Status: implemented-pending-spec
- Spec sections affected: docs/workweek/gameplay-design.md ("Coworkers", "HUD", end of day, saves), docs/workweek/content-formats.md (people bank), `people-bank.v1.schema.json`.
- Change: A run tracks four social capital axes, each -100..+100 starting at 0: competence (skill: clueless..capable), warmth (vibe: cold..friendly), assertiveness (power: deferential..dominant), conventionality (rules: rebel..corporate), each with its own color. An award moves every axis by a whole number in -3..+3. A coworker gives at most 3 awards per run (not per day); up to 3 gold circles next to their badge show how many (none before the first). With an LLM, after a coworker answers a chat message, a second LLM call scores the player's last message as that coworker would perceive it and must return exactly `{"competence":n,"warmth":n,"assertiveness":n,"conventionality":n}`; anything else awards nothing. Guardrails: the prompt carries the coworker's manner and leanings (spans of their preset ranges), the messages they already scored, and rules against repeats and the halo effect; in code, a message that repeats an earlier scored one (word overlap ≥ 0.6) is not sent for scoring, an all-positive score has its smallest axis cut to 0, and an all-zero score uses no award. Without an LLM, the coworker dialog has "Test social interaction": the n-th press rolls each axis uniformly from that coworker's n-th preset range (seeded by the run seed), and the dialog shows the next ranges and every roll with its range. People bank entries gain optional `socialCapital`: per axis exactly three `{min, max}` ranges (whole numbers -3..3, min ≤ max, checked); a missing axis uses -1..1. Social capital shows as four bars under Reputation on the HUD, on the character sheet (with poles and a table of every award), and on the end-of-day scorecard (with the day's change). It is part of the run snapshot, so day checkpoints keep it (older saves restore to 0).
- Reason: Human feedback round 3 item 37; answer: rewards at most 3 times per NPC per run, preset ranges and a test button when the LLM is off.
- Impact on other modules / phases: `workweek` (`social.ts`, `WorkWeekRun` social state and snapshot, people bank type and check), `game` (`chat.ts` scoring after replies, `llm-context.ts` scoring prompt, `SocialBars`, `StatBar` from-zero fill and poles, HUD, character sheet, scorecard, coworker panel), `render` (`CoworkerBadge.social` circles). Schema: people bank v1 gains an optional field (no version bump; older files stay valid). The AI usage counter still counts chat replies only; scorer calls are logged at debug level like every LLM call.

## SCR-120: Start-of-run intro popup and the Help! app
- Date / milestone: 2026-12-21, round 3b item 7.
- Status: implemented-pending-spec
- Spec sections affected: docs/scenario-folders.md (variants file), `variants.v1.schema.json`, docs/workweek/gameplay-design.md (start of run, computer apps).
- Change: Each variant of the variants file may carry `intro` with the optional text fields `background` (the scenario's story), `level` (what this level is), `role` (who the player is) and `goal` (what to do). When a fresh run starts (not when it resumes a checkpoint) a "Welcome" popup shows those fields (a missing `role` falls back to the player's name and title) plus "First time? Click the computer in front of you, then open the Help! app for a short manual."; the clock waits until it is closed (Start, Enter or Esc). The start computer's desktop gets a "Help!" app: a short manual paged with Back and Next (pages: objective and flow, controls, tasks, earning EP and PP, each with a small inline diagram). The page list is data (`src/game/help-pages.ts`); each new feature adds a page. The variant's start room already holds the start computer and the player spawns beside it.
- Reason: Human feedback round 3b item 7: onboarding for new players.
- Impact on other modules / phases: `workweek` (variant schema, `Scenario.variant.intro`), `game` (IntroPopup, HelpApp, intro.ts, help-pages.ts, PlayScreen), Full Scenario Test variants (distinct texts for Alice and Bob). Schema: variants v1 gains an optional field (no version bump; older files stay valid). The computer and the intro now sit above the chat window (z-index).

## SCR-130: Task Help Request cooldown per variant
- Date / milestone: 2026-12-21, round-3b item 2.
- Status: implemented-pending-spec
- Spec sections affected: docs/workweek/gameplay-design.md (help), `gameplay-rules.v1.schema.json` (the `help` object is removed), `variants.v1.schema.json`.
- Change: The Task Help Request cooldown is a field of each variant, `helpCooldownHours`, 1 to 8 in-game hours, default 2. It is the difficulty knob. Help is ready again at the start of every day, whatever is left of the cooldown. The character sheet bar spans the variant's cooldown. The gameplay rules no longer hold a cooldown. Full Scenario Test: Alice 2 h, Bob 5 h.
- Reason: Human feedback round 3b item 2.
- Impact on other modules / phases: `workweek` (package schema, `WorkWeekRun` takes the hours, `advance` resets help on a new day), `game` (CharacterSheet, WorkWeekLayer). A rules file with a `help` object no longer loads.

## SCR-131: A JSON file with a syntax error loads into the editor as text
- Date / milestone: 2026-12-21, round-3b item 24 follow-up.
- Status: implemented-pending-spec
- Spec sections affected: none (Scenario Editor behavior).
- Change: A scenario file on disk (or in browser storage) that is not valid JSON is no longer skipped. The folder keeps its raw text, the editor opens it as text, Refresh does not treat it as deleted, and the scenario's problem list names it with the parser's message. Saving it still needs valid JSON.
- Reason: Human feedback round 3b item 24: edit the files in the editor or in your own editor.
- Impact on other modules / phases: `app/scenarios` (`ScenarioFolder.raw`, `textsOfFolder`, `summarizeScenario`). Play still cannot load such a scenario.

## SCR-150: Play filters, New and Updated marks, focused test presets
- Date / milestone: 2026-12-21, round-3c (Play menu).
- Status: implemented-pending-spec
- Spec sections affected: docs/scenario-folders.md (presets, progress file), Play lobby.
- Change: The Play lobby has quick filters All, Preset and User (User also covers plans saved in the browser); Just Play draws only from the rows the filter shows. A scenario's progress file gains `lastPlayed` (ISO time, set when a run starts; kept by resets). A scenario row shows "New" when it was never played and "Updated" when its `.scnr` `modified` date (set by threads when they change a preset, by the editor on save) is later than the day it was last played. Focused test presets reuse the Full Scenario Test blueprint (a byte-identical copy in `bp/`): "Test: Minigames" (Sudoku and trivia offered every day by three coworkers beside the start desk) and "Test: Social & reputation" (conversations, some gated by Reputation, for the social capital bars).
- Reason: Human feedback round 3c: test one area without waiting, and see what changed after pulling a new build.
- Impact on other modules / phases: `app/scenarios` (`badges.ts`, progress), `app/play` (PlayLobby, PlayRoute records last played). Progress file stays version 1 (new optional field). Later presets (meetings, access, epics, NPC behaviours) are added by their own threads and add a line to `modified` when changed.

## SCR-160: Offline social test asks questions; every LLM call counts as AI usage
- Date / milestone: 2026-12-21, round-3 brief L.
- Status: implemented-pending-spec
- Spec sections affected: docs/scenario-folders.md (`library`), docs/scenario-map.md, docs/workweek/content-formats.md, `scenario.v3.schema.json` (new optional `library.socialQuestionBank`), new `social-question-bank.v1.schema.json`, people-bank ranges (meaning).
- Change: With no AI connected, "Test social interaction" shows a question from the new optional `9to5-social-question-bank` (`lib/social-question-bank.json`): questions with exactly three answers. The coworker's three preset ranges per axis are mapped to the three answers by a random permutation seeded by the run seed (per coworker and award); the chosen answer rolls its award from that range. Questions come from a seeded shuffle of the pool, so a coworker's three questions differ when the pool has three or more and repeat otherwise; a scenario without the bank uses one built-in question. The 3-awards-per-coworker-per-run cap is unchanged. Previously the n-th test rolled from the n-th range. Every LLM call counts towards "AI messages" (character sheet, scorecard): the social scoring call now counts too, as well as the coworker's chat reply.
- Reason: Human feedback (round 3): the offline test should feel like a choice with consequences, and AI usage must count all calls.
- Impact on other modules / phases: `workweek` (social.ts, run.ts, load/package/check, types), `game` (SocialPanel, chat.ts), `app/scenarios` (formats, analyze), Full Scenario Test and Test: Social & reputation presets (new bank), docs. Older scenarios without the bank still load. `WorkWeekRun.testSocial` now takes the answer index; awards may carry `question: { id, answerId }`.

## SCR-110: Walking coworkers
- Date / milestone: 2026-12-21, round-3 item 25.
- Status: implemented-pending-spec
- Spec sections affected: docs/workweek/content-formats.md (new "Walking coworkers" section), `setup.v3.schema.json` (coworker placement `walk`), docs/workweek/gameplay-design.md ("Coworkers").
- Change: A coworker placement may add `walk` = `where` (`random` rooms, or a `route` of rooms in order) and `when` (`random` waits of `everyMinutes.min..max` game minutes, or `scheduled` times of day). Walkers start each day at their `at` spot, set off at each departure and walk at 1.3 m/s to a free point in the room on a navigation path of their own floor (no stairs or elevators). Departures and stop points are a pure function of the run seed, coworker and day. A clock jump past a departure puts them where it led. They give way to the player (and to walkers with an earlier id) for up to 3 s. A click or a chat line addressed to them stops them for 5 s, turned toward the player; talking works as before, wherever they are. Walkers are not obstacles in the floor grid (coworkers who stay put still are). Loader checks: rooms exist on their floor, scheduled times within 09:00–16:59, `min` ≤ `max`, `at` is free floor, every room is reachable from `at`, and no `personBindings` entry names a walker. The Full Scenario Test gains Priya (random rooms, random times), Theo (route, random times) and Lena (route, scheduled times); Devon, Mira and Sam stay put.
- Reason: Human feedback round 3 item 25.
- Impact on other modules / phases: `workweek` (`walking.ts`, `walk-config.ts`, types, checks, world obstacles), `game` (scene poses are live: spots, map symbols, chat people and the renderer read them; session steps walkers, opens doors they pass for drawing only, `pauseCoworker`, `coworkerCone` for greetings), `render` (walk animation and moving badges), headless playtest (`coworker(id)`). Schema: setup v3 gains an optional field (no version bump; older files stay valid).

## SCR-111: "Test: NPC behaviours" preset
- Date / milestone: 2026-12-21, round-3 item 25 follow-up (focused presets, SCR-150).
- Status: implemented-pending-spec
- Spec sections affected: docs/scenario-folders.md (presets).
- Change: A new bundled preset `content/preset/test-npc-behaviours/` reuses the Full Scenario Test blueprint and library with its own `cfg/setup.json` and the Alice variant only. Devon stands still in the west office; Priya walks to random rooms every 5–10 minutes, Theo walks a route (east office, conference room, west office, corridor) every 5–10 minutes, and Lena walks a route at fixed times from 09:02. All start in or beside the west office, next to Alice's desk.
- Reason: Testing walking coworkers in the Full Scenario Test meant walking across the floor and waiting; this preset shows every kind within the first minutes.
- Impact on other modules / phases: content only; preset count tests and `test/e2e/play-presets.test.ts` include it.

## SCR-180: Windows (procedural and manual)
- Date / milestone: 2026-12-21, round-3 item 26 and issue #109.
- Status: implemented-pending-spec
- Spec sections affected: docs/07-world-rendering-camera.md ("Procedural exterior windows"), docs/workweek/content-formats.md ("Building finishes"), `building-finishes.v1.schema.json` (new optional `windows`), docs/scenario-folders.md.
- Change: `proceduralWindows` now renders. Per room (not corridor, stair or elevator) and per compass side that has an exterior wall, one 1.2 m x 0.9 m window with a 1.0 m sill is centered on the longest clear stretch of that wall beside the room (stretches stop at doors and corners) when it is at least 1.6 m long. A room override `windows: false` skips the room. New optional `windows` array in the finishes places a window by hand: `id`, `floorId`, `spaceId`, `side` (north, south, east, west), optional `offsetM`, `widthM`, `heightM`, `sillM`; a side with a manual window gets no procedural one. Loader checks (Scenario Inspector problem list): unknown room, duplicate id, no wall on that side, window above the wall, a window on an interior wall, a window over a door or past the end of its wall. Windows are drawn as glass plus a frame, with no collision and no navigation effect, hidden with the host wall in the cutaway and visible in first person. Not shown on the map.
- Reason: Human feedback round 3 item 26.
- Impact on other modules / phases: `world` (`windows.ts`, pure placement), `render` (`windows.ts`), `workweek` (finishes resolve, checks), Full Scenario Test finishes. Schema stays version 1 (new optional field).

## SCR-170: NPC greetings
- Date / milestone: 2026-12-21, round-3 item 35.
- Status: implemented-pending-spec
- Spec sections affected: docs/workweek/content-formats.md (new "Greeting coworkers" section), `setup.v3.schema.json` (coworker placement `greets`), `dialogue-bank.v1.schema.json` (line pool `use` gains `greeting`), docs/workweek/gameplay-design.md ("Coworkers").
- Change: A coworker placement may set `greets: true`. Once per game day each greeter says hello to the player: a coworker who is walking greets when the player is inside their frontal cone (35° half angle, 4 m, same room), one who stands still (including a walker between walks) greets when the player is within 2.5 m in the same room. The line is drawn from a dialogue-bank line pool with `use: "greeting"` and the coworker's personality, on a stream of the run seed, coworker and day, with no LLM. It shows as a speech bubble over their head and a line in the chat. A greeting does not count as a conversation (no EP, no NPC interaction entry, no social capital). Loader check: a greeter's personality must have a greeting pool with lines.
- Reason: Human feedback round 3 item 35.
- Impact on other modules / phases: `workweek` (`greeting.ts`, `WorkWeekRun.greetingLine`, types, checks), `game` (session checks greetings each frame after the walkers move and calls `onGreet`; `ChatController.greet`), headless playtest (`greetings`). Schema: optional field and one more enum value (no version bump). The Full Scenario Test and "Test: NPC behaviours" have Devon (stands still) and Theo (walks) greeting, with greeting pools for both personalities.

## SCR-190: Fetch tasks (pick up, carry, turn in)
- Date / milestone: 2026-12-21, issue #94.
- Status: implemented-pending-spec
- Spec sections affected: docs/workweek/gameplay-design.md ("Tasks", fetch), `task-bank.v1.schema.json` (fetch `recipientKey`), docs/workweek/content-formats.md (object and room bindings).
- Change: A fetch task now runs the whole loop. The task's `pickupKey` names an object binding (a placement); using that furnishing within reach (a click, 1.8 m) puts the item in the player's hands for every active fetch attempt bound to it, tracked per attempt (a second use gives nothing more). The item shows on the HUD under the social bars ("Carrying: ..."). `recipientKey` may name a person binding (hand it over with a button in that coworker's panel) or a room binding (turning in happens on entering that room). Handing over finishes the task with full quality and pays EP and PP as for any task. Abandoning the task or its expiry drops the item. A fetch task can only be picked up while it is active and before its deadline. The carried flag lives on the attempt, so checkpoints keep it. The task list says where to find the item and whom to take it to.
- Reason: Fetch tasks could be accepted but never finished (issue #94).
- Impact on other modules / phases: `workweek` (`WorkWeekRun.pickUp/carried/turnIn/enterRoom/itemLabel`, loader check accepts a room key as recipient), `game` (session pickups and room-change hook, pickup list in the scene, coworker panel, HUD), headless playtest (`walkToPickup`, `pickUp`; stepping reports the room to the run). Content: "Test: NPC behaviours" gains a parcel shelf in the start room and Devon's Monday offer (parcel to Mira); the Full Scenario Test keeps its notebook task (Mira, Tuesday, Reputation 45 or less). No schema change.

## SCR-191: "Updated" compares timestamps
- Date / milestone: 2026-12-21, round-3 follow-up to SCR-150.
- Status: implemented-pending-spec
- Spec sections affected: docs/scenario-folders.md (`.scnr` `modified`).
- Change: `modified` in a `.scnr` is written as a full ISO timestamp (the editor does this on save; threads that change a preset set the current time). The lobby shows "Updated" when `modified` is later than `lastPlayed`, so a change made after a run started shows even on the same day. A date-only `modified` still loads and counts as midnight UTC.
- Reason: Same-day changes to a preset never showed as Updated.
- Impact on other modules / phases: `app/scenarios` (`badges.ts`, editor save). Every preset's `modified` was bumped.

## SCR-140: Meetings resolved with the run seed, invitations, unannounced meetings and the Calendar
- Date / milestone: 2026-12-21, round 3 item 27, issues #102 and #103 (Increment 3).
- Status: implemented-pending-spec
- Spec sections affected: docs/workweek/requirements.md WW1.3-01; docs/workweek/gameplay-design.md "Meetings"; docs/workweek/content-formats.md (player schedule setup, "Runtime"); `player-schedule-setup.v1.schema.json`.
- Change: At run start the week's meetings are resolved from each day's candidates and `meetingsToSelect` with the run seed (sorted by id, seed-shuffled, first feasible non-overlapping combination with backtracking; half-open intervals; all end by the rules' `meeting.latestEnd`, 16:30). A meeting reaches the player in one of two ways: an Inbox invitation (an email with `meetingCandidateId`; an invitation to a candidate the seed did not pick is never sent) with Accept and Decline, or no invitation, when it is on the calendar from the start of the run or, with the new optional candidate field `appearsAt` ("HH:MM" from 09:00 and before its start), appears unannounced at that time with a notification. A candidate with an invitation may not have `appearsAt` (checked). A meeting's status is Not started, Starting (the first `meeting.joinCutoffMinutes`, 15), Started, Done. The Calendar (C, or Calendar in the Menu, anywhere) has a Day view (one 9-to-5 strip per day with a vertical line at the current time) and a Week view (Monday to Friday) of the meetings known so far; each entry shows name, room, day, time and length, number of meeting tasks and the reward range (sum of the template tasks' EP and PP ranges). While a meeting is Starting the player may teleport to the spot outside its room's entrance door, once per meeting (refused when declined, used, or not starting). Pending invitations are also listed above the task table. Every room that hosts a meeting candidate has a purple calendar symbol on the minimap and floor map from the start. Meeting answers, teleports and attendance are part of the run snapshot (older saves restore to none).
- Reason: Human feedback round 3 item 27 and the answers on meetings (starting = first 15 min, teleport once, invitations or just on the calendar).
- Impact on other modules / phases: `workweek` (new `meetings.ts`; `WorkWeekRun.meetings`, `calendar()`, `statusOf`, `respondToInvitation`, `canTeleport`/`teleport`, `setAttendance`, `meetingTasks`, `onMeetingRevealed`, `onMeetingStatus`; `entranceSpot`, `roomCenter` in `world.ts`; `appearsAt` check), `game` (Calendar window, Inbox invite card, menu entry and C key, map symbol kind `meeting`, `GameSession.entranceSpot`/`teleportTo`, Help! page). Schema: player schedule v1 gains an optional field (no version bump; older files stay valid). Joining, declining from inside the room, the meeting activity and its rewards are the next step (#104, #105) and use this API.

## SCR-210: Joining meetings and the meeting dialog
- Date / milestone: 2026-12-22 / round 3 items 28 and 29 (#104, #105)
- Status: implemented-pending-spec
- Spec sections affected: docs/workweek/gameplay-design.md "Meetings"; requirements WW1.3-02..04; schedule bank format.
- Change: A meeting can be joined only while "starting" and only from inside its room. A join dialog opens when the meeting starts with the player there, or when they walk in during the window; "Not now" (or Esc) puts them outside the entrance door and walking in asks again. The meeting dialog cannot be closed, only abandoned (with a confirmation): it shows the authored opening lines, then the meeting's tasks (trivia or minigame) and reputation questions one at a time with a count. The clock is stopped meanwhile, then jumps to the scheduled end with the player outside the door. Each finished task pays at once; abandoning keeps what was earned and the meeting cannot be rejoined. No late-arrival PP ceiling. Meeting questions change Reputation. Schedule bank meetings gain optional `dialogue` and `promptIds`.
- Reason: Human round 3 feedback items 28 and 29 and follow-up answers.
- Impact on other modules / phases: Replaces the spec's join-in-time ceiling, commit-once awards and "meetings do not change Reputation". Meetings that name talk or fetch tasks are now reported as problems.

## SCR-200: Remove secure doors and restricted areas (blueprint v2)
- Date / milestone: 2026-12-22 / round 3, Access config
- Status: implemented-pending-spec
- Spec sections affected: docs/blueprint-spec (schema, README, authoring handoff); BuildingSpec; restricted-area rules and rendering.
- Change: The blueprint has no `restricted` fields any more and its version is 2 (`9to5-blueprint.v2.schema.json`). BuildingSpec is schemaVersion 3; older building specs migrate by dropping the restricted flags. Nothing is drawn as restricted or refused for it. The version check in the Scenario Inspector flags a version 1 blueprint and says to remove every `restricted` field and set the version to 2.
- Reason: Human feedback: the Access config replaces the idea of a secure door or area.
- Impact on other modules / phases: plan, world, render, sim, game, editor, authoring prompt and all presets. A version 1 blueprint in a user scenario must be updated by hand or by an AI.

## SCR-201: Access config
- Date / milestone: 2026-12-22 / round 3, Access config
- Status: implemented-pending-spec
- Spec sections affected: docs/workweek/content-formats.md; scenario package and variants; navigation.
- Change: A variant may name an `access` config file (`access.v1.schema.json`). It lists doors with an initial `open` or `closed` state and a `locked` or `unlocked` state, and floors that are accessible or not. Each lock may open at a weekday and time. Anything not listed is closed, unlocked and accessible. A locked door cannot be opened or walked through and an inaccessible floor cannot be chosen on stairs or in an elevator; both refuse with a message that says when it opens, if that is known. Walking coworkers ignore locks. The Calendar's teleport refuses while the meeting's floor or entrance door is locked.
- Reason: Human feedback: doors and floors have an access state that changes over the week.
- Impact on other modules / phases: workweek (`access.ts`, loader), sim (`SimAccess`), game, editor. A file without `access` plays as before.

## SCR-202: Task reward `unlock`
- Date / milestone: 2026-12-22 / round 3, Access config
- Status: implemented-pending-spec
- Spec sections affected: Task bank format; morning checkpoint.
- Change: A task's reward may list door and floor ids in `unlock`. They open when the task's result is submitted, with a notice, and stay open for the rest of the run. The offer and the task list show what a task unlocks. Tasks done in a meeting unlock too. The checkpoint stores the unlocked ids in an optional field.
- Reason: Human feedback: unlocks as rewards give a sense of progression.
- Impact on other modules / phases: workweek run and snapshot; Inbox and task list. Older checkpoints load unchanged.

## SCR-203: Softlock check
- Date / milestone: 2026-12-22 / round 3, Access config
- Status: implemented-pending-spec
- Spec sections affected: Scenario validation.
- Change: The scenario check reports a start room, meeting room, pickup, recipient or task giver that cannot be reached in time because of locks, including a lock whose only key lies behind itself. Because a joined or declined meeting puts the player in front of the room's entrance door, that door must also be open by the end of the meeting's joining window. Unknown door and floor ids are reported too, also in rewards.
- Reason: A wrong Access config could make a run impossible to finish.
- Impact on other modules / phases: `src/workweek/access-check.ts`, used by the loader and the Scenario Inspector.

## SCR-204: Access state on the maps
- Date / milestone: 2026-12-22 / round 3, Access config
- Status: implemented-pending-spec
- Spec sections affected: Minimap and full map.
- Change: A locked door gets a padlock on the maps once the player has come near it, and loses it when it opens. The full map marks a floor "(locked)" once the player has met that lock. What was encountered is saved with the explored rooms.
- Reason: Human feedback: access status is shown on the map as you encounter it.
- Impact on other modules / phases: game (`access-map.ts`, discovery state gains an optional field).

## SCR-230: Map info popups instead of tooltips
- Date / milestone: 2026-12-22 / round 3c
- Status: implemented-pending-spec
- Spec sections affected: Full map and minimap (SCR-022: click a room to walk there).
- Change: A click or tap on a point of interest of the full map (room, door, stairs or elevator, coworker, computer, meeting room) opens an info popup and no longer walks at once. The popup shows what it is, where it is, who is in an explored room, and the lock state the player has met. Its commands walk there: "Go here", or "Go to <floor>" (stairs and elevators offer one per floor they serve; disabled for a floor known to be locked). A coworker's popup follows them as they walk. A click outside every point of interest closes the popup and no longer walks there. The maps have no hover tooltips. A click on the minimap still opens the full map, and a click on a room in the search results still walks there.
- Reason: Human feedback: the map is getting crowded, and touch screens have no hover.
- Impact on other modules / phases: game (`map-info.ts`, `MapPopup.tsx`, `FloorMap.tsx`, `session.ts`).

## SCR-240: Task chains
- Date / milestone: 2026-12-22 / round 3c, task chains and epics
- Status: implemented-pending-spec
- Spec sections affected: Task bank format; offers.
- Change: A task may list `requires`, ids of tasks that must be finished (any submitted result) before it can be accepted. Until then a coworker does not offer it, and a mail offer shows "Requires <title>". The list may not contain a cycle, and meeting tasks cannot have one.
- Reason: Human request: tasks lead to other tasks.
- Impact on other modules / phases: workweek (run rules, checks), game (offer card).

## SCR-241: Epics
- Date / milestone: 2026-12-22 / round 3c, task chains and epics
- Status: implemented-pending-spec
- Spec sections affected: Task bank format; rewards; scenario validation.
- Change: The task bank may define `epics` (id, name, description, optional reward of EP, PP and unlocked doors or floors). A task joins one with `epicId`. The epic reward is paid once, when every task of the epic has been finished. The scenario check also reports a chained task that is offered only before its requirements can be done, and the softlock check (SCR-203) follows chains and epic rewards.
- Reason: Human request: chained tasks are part of an epic.
- Impact on other modules / phases: `src/workweek/access-check.ts`; saves are unchanged (progress is derived from attempts, the reward from earnings).

## SCR-242: Epics in the task list
- Date / milestone: 2026-12-22 / round 3c, task chains and epics
- Status: implemented-pending-spec
- Spec sections affected: Task list.
- Change: Once the player has accepted a task of an epic, the list shows a heading row with the epic's name, description, progress and reward, its tasks nested under it, and the tasks not yet accepted as "Locked" or "Open". Sorting and filters apply within and across epics.
- Reason: Human request: the task menu shows the hierarchy with epic information at the top.
- Impact on other modules / phases: game (task list).

## SCR-280: Scenario Editor tab names and help diagrams
- Date / milestone: 2026-12-22 / playtest feedback, items 20 and 21
- Status: implemented-pending-spec
- Spec sections affected: Scenario Editor layout (SCR-045, SCR-054, SCR-100, SCR-102); Help! app.
- Change: Every JSON format has its own tab name. In the Library the furnishing bank and the GLB models are one **Assets** tab with Edit, GLB and Create from AI; the schedule bank's tab is **Events**. Config keeps **Furnishings** and **Schedule**. The editor's Help shows one diagram of which tabs use which, and lists each file once. On each file's Edit sub-tab, **Go to** buttons next to Validate JSON open the files it uses. No file names or formats change.
- Reason: Human feedback: two tabs shared a name, and the help repeated itself with diagrams that were hard to read.
- Impact on other modules / phases: none on data.

## SCR-260: Settings confirmations, model list and graphics presets

- Date / milestone: 2026-12-22, playtest feedback
- Status: implemented-pending-spec
- Spec sections affected: doc 05 (Settings screen, FR-PLT-01), doc 07 §6 (graphics quality presets)
- Change: (1) "Restore defaults" asks for confirmation. (2) "Get models" asks the endpoint for its model list and the Model setting is a dropdown of it; a name can still be typed, and a failed or empty list switches to a text box. `LlmPort` gains `listModels`. (3) Low quality draws the 3D view at 75% resolution, so it differs from Medium on every screen; each preset has a one-line description; antialiasing is always on. (4) The work week length slider stops at set values (1 to 60 minutes per day) with the 6-minute default in the middle. (5) A data reset is confirmed where it was asked: Reset and Cancel replace the button that was pressed.
- Reason: human playtest feedback.
- Impact on other modules / phases: fakes of `LlmPort` need `listModels`. No stored format changes; a saved day length between two stops is kept until the slider is moved.

## SCR-250: UI scale setting
- Date / milestone: 2026-12-22 / round 3, mobile UI
- Status: implemented-pending-spec
- Spec sections affected: doc 03 §5 (Settings), doc 07 §8 (graphics and display).
- Change: `Settings.ui` gains `scale`: "auto" (default), "80", "90", "100", "115" or "130". It sizes the Play screen's HUD and windows, not the 3D view. "auto" is 100%, 90% when the short side of the window is under 360 CSS px, and 115% from 1300 px. Settings saved without the field read as "auto".
- Reason: Human feedback: UI elements are too big on phones.
- Impact on other modules / phases: core settings schema, Settings screen, Play screen.

## SCR-251: Phone layout of the Play screen
- Date / milestone: 2026-12-22 / round 3, mobile UI
- Status: implemented-pending-spec
- Spec sections affected: Play HUD and dialogs (doc 08 §8).
- Change: In a window at most 640 px wide or 480 px high the HUD takes a compact form (small avatar and minimap, camera buttons two by two, social capital as four unlabeled bars, Menu and clock in one row), the chat window starts closed, dialogs and windows use the screen and scroll inside, controls are at least 40 px, and mail and reward toasts wait while a window is open. Dialogs never exceed the window on any screen size. The scenario table shows one card per scenario on upright phones.
- Reason: Human feedback: the game covered the whole screen on a phone.
- Impact on other modules / phases: new windows and popups should use the existing dialog or window classes to get this layout.

## SCR-320: Play table counts config and library files; Play, Record and Settings columns
- Date / milestone: 2026-12-22, human playtest feedback
- Status: implemented-pending-spec
- Spec sections affected: doc 01 FR-APP-02 (Play list); SCR-036 (scenario table).
- Change: In the Play list the per-part check marks are replaced by three columns: **Blueprint** (present or missing), **Config** and **Library**, each shown as "have/possible" with a green check mark when complete. The possible files are one per config format (7, the Variants file included) and one per library format (9). The variant choice with the Play button, the scenario record (best PP, furthest day, EP bank) and the settings button each have their own column. On narrow screens each row is a block with labeled cells. The Scenario Inspector keeps its per-part columns.
- Reason: Human feedback: fewer columns are easier to read.
- Impact on other modules / phases: `app` only (`scenarios` summary gains `counts`; `ScenarioTable`, `PlayLobby`). No data format change.

## SCR-330: Unlocks need a fully right result
- Date / milestone: 2026-12-22 / round 3, Access follow-up
- Status: implemented-pending-spec
- Spec sections affected: SCR-202; task bank format.
- Change: A task's `reward.unlock` opens its doors and floors only when the result is fully right: every quiz answer right, the puzzle solved, the talk or delivery done. A worse result still finishes the task and pays its EP, but the lock stays, for the rest of the run unless something else opens it. This replaces "any submitted result" of SCR-202. An epic still pays its own reward, unlocks included, when all its tasks are finished; the next task of a chain opens after any finished result. The task list says "Did not unlock", and a started epic says what is still locked and that later tasks may be out of reach.
- Reason: Human feedback: a wrong answer should not unlock; a door that stays locked is fine.
- Impact on other modules / phases: workweek run, game (offer card, task list). `EpicView` gains `stillLocked`. No format or save change.

## SCR-331: Answers in talks and meetings can unlock
- Date / milestone: 2026-12-22 / round 3, Access follow-up
- Status: implemented-pending-spec
- Spec sections affected: Dialogue bank format; work talks and meeting questions.
- Change: The `reward` of a prompt choice may list `unlock` door and floor ids. They open when the choice's reward is rolled, so `percent` 100 makes it certain. The dialog of a talk, task or meeting shows the result: "Unlocks the door to Supply storage 108." or "The door to Supply storage 108 stays locked." Locks say whether a task or a talk can open them.
- Reason: Human feedback: some choices unlock a door and the dialog shows it.
- Impact on other modules / phases: workweek (access, run, softlock check), game dialogs, dialogue bank schema (optional field, no version bump).

## SCR-332: Softlocks are warnings unless the player is stuck
- Date / milestone: 2026-12-22 / round 3, Access follow-up
- Status: implemented-pending-spec
- Spec sections affected: SCR-203; scenario validation.
- Change: The softlock check reports an error, which stops saving and playing, only when the player is truly stuck: the start floor is closed, or they can never leave the start room, or only with a reward they may miss. A meeting room, pickup, recipient or coworker that stays out of reach is a warning. The Scenario Editor lists warnings after a save and still saves.
- Reason: Human feedback: closing off a meeting or coworker is up to the scenario designer, as long as the player is not truly stuck.
- Impact on other modules / phases: `ScenarioProblem` gains an optional `severity`; the loader ignores warnings, `checkReferences` returns them.

## SCR-300: Thinking bubble while a coworker replies
- Date / milestone: 2026-12-22 / round 4, NPC dialogs
- Status: implemented-pending-spec
- Spec sections affected: local chat (SCR-038, SCR-051).
- Change: From the moment a chat line is sent until the reply arrives or fails, the coworker shows a thought bubble. Further lines addressed to that coworker are discarded, and the chat window says the message was not sent.
- Reason: Human feedback.
- Impact on other modules / phases: game chat; a thought bubble style in render.

## SCR-301: White dialog bodies with a colored title bar
- Date / milestone: 2026-12-22 / round 4, NPC dialogs
- Status: implemented-pending-spec
- Spec sections affected: Play dialogs (playtest feedback 5: distinct windows).
- Change: The computer, coworker, task, meeting, task list and calendar windows have a white body. Their kind is told apart by the color of the title bar and frame.
- Reason: Human feedback: color coding was hard to see on colored bodies.
- Impact on other modules / phases: styles only.

## SCR-302: Reputation requirement bar
- Date / milestone: 2026-12-22 / round 4, NPC dialogs
- Status: implemented-pending-spec
- Spec sections affected: coworker dialog (SCR-080).
- Change: A coworker entry with a Reputation requirement shows a bar with the accepted side colored and labeled YOU and REQ marks. The requirement names its day ("Tuesday's task offer"), not "a later" one. The "Test: NPC behaviours" preset gives Priya a work talk on Tuesday too.
- Reason: Human feedback. A requirement for a later day read as today's, and on Tuesday that preset had no way to lower Reputation.
- Impact on other modules / phases: workweek coworker view; preset content.

## SCR-303: Portrait header in the coworker dialog
- Date / milestone: 2026-12-22 / round 4, NPC dialogs
- Status: implemented-pending-spec
- Spec sections affected: coworker dialog.
- Change: The dialog starts with the coworker's avatar, name and title, drawn as on the character sheet.
- Reason: Human feedback.
- Impact on other modules / phases: none.

## SCR-304: Every reward and finished activity is a notification
- Date / milestone: 2026-12-22 / round 4, NPC dialogs
- Status: implemented-pending-spec
- Spec sections affected: notifications and the Events tab.
- Change: The work talk dialog states its EP. Notifications (and so events) also report Reputation changes from talks and meeting questions, social capital awards, and a finished or abandoned meeting with its total rewards.
- Reason: Human feedback.
- Impact on other modules / phases: workweek run listeners; game notices.

## SCR-305: Sudoku without live checking
- Date / milestone: 2026-12-22 / round 4, NPC dialogs
- Status: implemented-pending-spec
- Spec sections affected: Sudoku minigame (WW1.1-04).
- Change: Entries are not marked as conflicting while playing. Help sits above the board, as in the quiz. After submitting, the board and number pad are locked.
- Reason: Human feedback.
- Impact on other modules / phases: none.

## SCR-310: Runs are not saved

- Date / milestone: 2026-12-22, playtest feedback
- Status: implemented-pending-spec
- Spec sections affected: docs/workweek (clock and daily state, checkpoints), doc 03 §8 (saves), doc 11 §6a (saving and loading)
- Change: A run lasts only while its scenario is on screen. The day-end checkpoint and the "Continue where you left off?" screen are gone, as is the Checkpoints row in Settings → Data; checkpoints stored earlier are removed. What stays between plays: the scenario's EP bank and each variant's best PP and furthest day, written when a day ends. Leaving mid-run keeps the finished days' results and drops everything after the last day end. Going back to an earlier morning (Saves tab) works within the run only.
- Reason: Human feedback: a stored run can break when its scenario changes, and could collect EP or PP twice.
- Impact on other modules / phases: run state no longer needs a text form (the save codec is removed), so new run state needs only `snapshot` and `restore`.

## SCR-360: Next-step hints for chained tasks
- Date / milestone: 2026-12-22 / round 3c follow-up
- Status: implemented-pending-spec
- Spec sections affected: Task list; coworker dialog; notifications (SCR-240 to SCR-242).
- Change: A task of an epic that is not accepted yet says where to get it (Inbox, a coworker and room, a later day or mail time, a meeting) instead of "Not accepted yet". A coworker involved in a chained task says what must be finished first, or where to accept it. A notification says when finishing a task makes another available.
- Reason: Human feedback: it was not clear why "Count the stock with Sam" could not be accepted after the parcel; it was waiting in the Inbox.
- Impact on other modules / phases: workweek (`whereToGet`, `chainHints`, `onTaskOpened`), game.

## SCR-390: Schema tab and schema validation in the Scenario Editor
- Date / milestone: 2026-12-22 / playtest feedback
- Status: implemented-pending-spec
- Spec sections affected: Scenario Editor layout (SCR-045, SCR-054).
- Change: Every JSON file has a **Schema** sub-tab next to Edit, showing the schema it must match. **Validate JSON** checks syntax, format, version and that schema, and lists each problem with its path, line and what is expected. An older version also gets a note on what to change. Links between files are still checked on Save.
- Reason: Human feedback: validation should explain why a file does not conform.
- Impact on other modules / phases: the schema shown, checked and exported for AI comes from one place (`src/app/scenarios/schema-docs.ts`). No data formats change.

## SCR-270: Windows are see-through openings
- Date / milestone: 2026-12-22, human feedback (windows).
- Status: implemented-pending-spec
- Spec sections affected: docs/07-world-rendering-camera.md ("Procedural exterior windows"); amends SCR-180.
- Change: A window is now a real opening in the drawn wall with a frame and a faint pane, not glass painted on a solid wall. Visual only: collision, navigation, picking and shadows treat the wall as solid. The opening shows while the frame does (a faded or lowered wall has neither). In first person there is a sky and ground to the horizon, so there is something to see outside.
- Reason: Human feedback: windows must be actual windows that show the other side.
- Impact on other modules / phases: `render` only (`meshes.ts` `wallSegments`, `WallMesh`, `windows.ts`, `renderer.ts`, `palette.ts`). No data format change.

## SCR-271: Floor labels at stair and elevator entry points
- Date / milestone: 2026-12-22, human feedback (stair and elevator entry).
- Status: implemented-pending-spec
- Spec sections affected: docs/07-world-rendering-camera.md (connectors and props).
- Change: Every stair and elevator stop has a permanent round label on the floor ("STAIRS" or "ELEVATOR", dark disc with white ring), turned to read upright from the camera. It sits on the entry badge, or in front of the steps when they would cover it. The blue nearby ring goes around the label, and clicking the label uses the connector.
- Reason: Human feedback: the entry point showed only once it had been clicked.
- Impact on other modules / phases: `render` only (`connector-labels.ts`). No data format change.

## SCR-380: Create from AI prompts rewritten
- Date / milestone: 2026-12-22, human feedback (Create from AI instructions).
- Status: implemented-pending-spec
- Spec sections affected: none in the spec package; amends SCR-054 (Create from AI) and docs/blueprint-spec/authoring-handoff.md ("AI instructions").
- Change: Every Copy AI instructions prompt is short and asks the AI to check first what is not clear (extend or start new, what experience, floor plans for a new building). Prompts name no versions or file formats beyond the format id; the schema and example in the zip carry those. They keep only the rules a schema cannot check, and ask the AI to bring an older file up to date (a blueprint with the old format id still gets the blueprint pack). Sections are called Blueprint, Library and Manifest, and hold elements. The package pack includes every element, other packs also include the elements they name, and the whole-scenario zip no longer carries the two guide documents.
- Reason: Human feedback: the blueprint prompt still said version 1, and the prompts were long and repeated what the JSON already says.
- Impact on other modules / phases: `app` only. No data format change.

## SCR-290: Meetings reach the calendar only when accepted

- Date / milestone: 2026-12-22, round-4 feedback items 6, 10, 12
- Status: implemented-pending-spec
- Spec sections affected: docs/workweek gameplay-design "Meetings", content-formats "Validation beyond JSON Schema"; setup v3 schema; replaces the unannounced calendar entries of SCR-140
- Change: A meeting is on the calendar only after the player accepts it, from an Inbox invitation or from a coworker (new optional `meetingOffer` on a coworker day), until it stops being "starting". The invitation then leaves the Inbox or coworker. The calendar shows when and from whom it was accepted and, after attending, the EP and PP earned; its only buttons are Delete (permanent) and Teleport. Only accepted meetings can be joined. The "starting" notification has a Details button that opens the calendar on that meeting.
- Reason: Human playtest feedback.
- Impact: A candidate that nothing offers now sends a game-written Inbox invitation at `appearsAt` (default 09:00), so older scenarios keep working.

## SCR-291: Meetings may overlap

- Date / milestone: 2026-12-22, round-4 feedback item 11
- Status: implemented-pending-spec
- Spec sections affected: docs/workweek content-formats "Deterministic selection and availability"
- Change: The daily draw no longer avoids overlaps and validation only rejects a count larger than the pool. Overlapping meetings can all be accepted; the player attends one at a time. Clicking a time on the calendar lists every meeting under it.
- Reason: Human playtest feedback.
- Impact: Scenarios whose pools overlap may now draw overlapping meetings for the same seed.

## SCR-420: Ceilings in first person
- Date / milestone: 2026-12-22 / human feedback
- Status: implemented-pending-spec
- Spec sections affected: docs/07-world-rendering-camera.md (walls and cutaway); narrows the "No ceilings" rule of SCR-031.
- Change: In the first-person view every room has a ceiling at the floor's wall height, and every wall stands at full height even with Low walls on. The third-person view is unchanged (no ceilings).
- Reason: Human feedback: ceilings should completely render in first person.
- Impact on other modules / phases: Rendering only.

## SCR-421: Floor labels and map symbols for usable items
- Date / milestone: 2026-12-22 / human feedback
- Status: implemented-pending-spec
- Spec sections affected: docs/07-world-rendering-camera.md (floor labels, maps); extends SCR-190, SCR-230 and SCR-271.
- Change: The player's computer and every item an object binding names (for example the supply shelf) have a permanent "USE" label on the floor in front of them, styled like the stair and elevator labels; a click on it counts as a click on the item. The label hides with the contents of an unopened room. Bound items also get their own map symbol (teal diamond) once their room is explored, with an info popup, and room popups list them.
- Reason: Human feedback: interactable items should have a floor indicator and show up on the map.
- Impact on other modules / phases: No data format change.

## SCR-430: People directory (P)
- Date / milestone: 2026-12-22 / human feedback
- Status: implemented-pending-spec
- Spec sections affected: Play screen menu and controls; adds to the start menu of SCR-041.
- Change: A People entry in the game menu, hotkey P, opens a searchable list of every coworker in the scenario: name, title, their own room, where they are now (floor and room, "walking" while moving) and what there is to do with them (hand in, task talk, task offer, meeting invitation, work talk, chat).
- Reason: Human feedback: a quick searchable directory of all people.
- Impact on other modules / phases: No data format change.

## SCR-311: The EP bank counts each day once

- Date / milestone: 2026-12-22, playtest feedback
- Status: implemented-pending-spec
- Spec sections affected: docs/workweek (rewards, EP), doc 03 §8 (stored progress)
- Change: When a day ends, only the EP above the most that the same variant's same day has banked before, in any run, is added to the scenario's EP bank. The day results say what was earned, what was already banked and what was added. PP stays a best score. Editing a scenario keeps what is banked; resetting EP clears it.
- Reason: Human feedback: repeating a day must not farm EP.
- Impact on other modules / phases: stored progress gains an optional `banked` map (variant → day → EP).

## SCR-272: Windows show from both sides of their wall
- Date / milestone: 2026-12-22, human feedback (windows).
- Status: implemented-pending-spec
- Spec sections affected: docs/07-world-rendering-camera.md ("Procedural exterior windows"); amends SCR-270.
- Change: A see-through wall (in front of the camera) keeps its window openings, with a nearly solid frame and light glass, so a window is seen from the back as well as the front. Lowered walls (Low walls) still have none.
- Reason: Human feedback: a window must show on the other side of its wall.
- Impact on other modules / phases: `render` only (`meshes.ts` `WallMesh`, `windows.ts`, `renderer.ts`). No data format change.

## SCR-370: Close buttons at the top right of every popup

- Date / milestone: 2026-12-22, playtest feedback
- Status: implemented-pending-spec
- Spec sections affected: doc 08 §8 (play mode overlays), doc 02 modal host (FR-EXT-06)
- Change: Every popup and window that can be closed has an × at its top right, including app dialogs and notices. Bottom "Close" buttons are gone; in the floor picker, "Stay here" is the ×. Esc and Tab still close as before.
- Reason: Human feedback.
- Impact on other modules / phases: new popups use `CloseButton` inside a `.dialog-head` (`src/ui`); the phone smoke test checks the position.

## SCR-371: The log is a tab of the Settings dialog

- Date / milestone: 2026-12-22, playtest feedback
- Status: implemented-pending-spec
- Spec sections affected: SCR-041 (start menu entries and hotkeys), SCR-046
- Change: The Menu has no Log entry and the L hotkey is gone. The Settings dialog opened during play has a Log tab with the level filter, Copy and Export.
- Reason: Human feedback: the Log menu item was not used.
- Impact on other modules / phases: none. The L key is free.

## SCR-372: Readable, smaller notices on phones

- Date / milestone: 2026-12-22, playtest feedback
- Status: implemented-pending-spec
- Spec sections affected: FR-APP-04 (notices), SCR-251 (phone layout)
- Change: Mail and reward notices keep dark text in dark mode, as does the AI Chat. On phones, notices are smaller and mail and reward text is cut after two lines (the full text is in the Events tab); while a window is open, other notices move to the bottom.
- Reason: Human feedback: grey text on a white popup was hard to read and it was too big.
- Impact on other modules / phases: none.

## SCR-400: The Config section is now the Manifest

- Date / milestone: 2026-12-22, Increment 1 polish
- Status: implemented-pending-spec
- Spec sections affected: docs/scenario-folders.md ("Words we use"), docs/scenario-map.md; screen wording of the Scenario Editor, Scenario Inspector and Play (SCR-054, SCR-320).
- Change: A scenario has three sections, Blueprint, Manifest and Library, and each section holds elements. "Config" is renamed Manifest wherever it means that section. The `cfg/` folder, format ids and the `config` key of a `.scnr` variant are unchanged, so existing scenarios load as before. Other meanings of "config" (build, app settings) are unchanged. Earlier entries in the logs keep the old word.
- Reason: Human: "Config" was overloaded.
- Impact on other modules / phases: `app/scenarios` group and tab ids are `manifest`; `workweek`'s `LoadManifest`/`manifestOf` are `LoadList`/`loadListOf`, so "manifest" has one meaning.

## SCR-340: Inventory tab with a pick-up and delivery log

- Date / milestone: 2026-12-22, Work Week playtest feedback
- Status: implemented-pending-spec
- Spec sections affected: SCR-055 (character sheet), SCR-190 (fetch tasks).
- Change: The character sheet has an Inventory tab: what is carried now, and a log of every pick-up, delivery and drop (abandoned or expired task) with the game time, the item, the task, the room and, for a delivery to a person, their name. The "Carrying" line under the HUD stats is gone. The log lasts for the run.
- Reason: Human feedback: fetch tasks need a record of what was picked up and delivered, when and where.
- Impact on other modules / phases: `WorkWeekRun.inventory`; `RunSnapshot` gains an optional `inventory`.

## SCR-341: Player block in one row of three columns

- Date / milestone: 2026-12-22, Work Week playtest feedback
- Status: implemented-pending-spec
- Spec sections affected: SCR-055, SCR-090 (HUD), SCR-251 (phone layout).
- Change: The top-left stats are one box with three columns: EP, PP and Reputation; Skill and Vibe; Power and Rules. The avatar frame has the same height as that box. Phones use the same layout with narrower bars that keep their names and drop their numbers.
- Reason: Human feedback.
- Impact on other modules / phases: HUD only.

## SCR-342: Character sheet in the Menu, key H

- Date / milestone: 2026-12-22, Work Week playtest feedback
- Status: implemented-pending-spec
- Spec sections affected: SCR-041 (Menu and hotkeys), SCR-055.
- Change: The Menu has a Character sheet entry with the hotkey H. H opens and closes the sheet; the avatar still opens it.
- Reason: Human feedback.
- Impact on other modules / phases: Controls list and Help! pages name H.

## SCR-350: Floor maps are discovered by visiting
- Date / milestone: 2026-12-22 / round 4
- Status: implemented-pending-spec
- Spec sections affected: Full map (SCR-022, SCR-230).
- Change: The full map draws a floor only once the player has been on it; until then it reads "Undiscovered" and nothing on it can be picked. Room search still finds its rooms, listed as undiscovered and not clickable. The first visit to a floor after the start floor shows a notification and an event, "New floor map discovered".
- Reason: Human request: exploring should reveal floors, and tapping rooms upstairs must not probe for locks.
- Impact on other modules / phases: game (`discovery.ts`, `FloorMap.tsx`).

## SCR-351: Floor status on the map
- Date / milestone: 2026-12-22 / round 4
- Status: implemented-pending-spec
- Spec sections affected: Full map; SCR-204.
- Change: Every floor is unlocked (green), unknown (yellow) or locked (red), shown as a dot on its floor button and in words under the map. It replaces the "(locked)" suffix. A floor is unlocked once visited, or when a lock on it opened and was announced; locked when the player has met its lock; otherwise unknown.
- Reason: Human request.
- Impact on other modules / phases: game (`access-map.ts`), ui (`Segmented` gains an optional tone).

## SCR-352: A lock not yet met does not refuse from afar
- Date / milestone: 2026-12-22 / round 4
- Status: implemented-pending-spec
- Spec sections affected: SCR-201, SCR-230.
- Change: "Go to <floor>" toward a floor whose lock the player has not met walks to the stairs or elevator, and the refusal is given there. A lock already met still refuses at once.
- Reason: Human request: the map must not reveal whether a floor is locked before the player finds out.
- Impact on other modules / phases: game (`session.ts`).

## SCR-410: Short Help! pages and Inspector source filters
- Date / milestone: 2026-12-22, human feedback.
- Status: implemented-pending-spec
- Spec sections affected: Help! app (SCR-120); Scenario Inspector (SCR-054).
- Change: The Help! pages are rewritten to about half the text, so each fits its window without scrolling on desktop and phone. The Help window is taller than the computer's desktop, its page is white in either theme, and its diagrams are colored; upright phones leave the diagrams out. The Scenario Inspector has the Play menu's All / Preset / User filters (its own choice: it does not change what Just Play picks from). The welcome popup's short sections are no longer centered, which looked like an indent.
- Reason: Human feedback.
- Impact on other modules / phases: game, app. No data format change.

## SCR-460: Exclamation mark over usable items
- Date / milestone: 2026-12-22 / human feedback
- Status: implemented-pending-spec
- Spec sections affected: docs/07-world-rendering-camera.md (markers); replaces the "USE" floor label of SCR-421.
- Change: Every usable item (the player's computer and the items object bindings name) has a yellow exclamation mark above it instead of a floor label. It stays under the ceiling, is hidden by walls in front of it and with the contents of an unopened room, and a click on it counts as a click on the item. The map symbol of SCR-421 and the stair and elevator floor labels are unchanged.
- Reason: Human feedback: items should have an exclamation mark overhead instead of a floor marker.
- Impact on other modules / phases: Rendering only.

## SCR-470: The Scenario Inspector table matches the Play table
- Date / milestone: 2026-12-22, human playtest feedback
- Status: implemented-pending-spec
- Spec sections affected: SCR-036 and SCR-320 (scenario table).
- Change: The Inspector's per-part check marks are replaced by **Blueprint**, **Manifest** and **Library** columns, as in the Play list. The counted group formerly headed Config is headed Manifest in both.
- Reason: Human feedback.
- Impact on other modules / phases: `app` only.

## SCR-471: Missing manifest and library elements have empty editor tabs
- Date / milestone: 2026-12-22, human playtest feedback
- Status: implemented-pending-spec
- Spec sections affected: docs/scenario-folders.md (Scenario Editor).
- Change: The editor has a tab for every manifest and library format. One the scenario has no file for opens an empty editor; left blank, nothing is written. Saving content puts the file at its usual path and names it in the `.scnr` (banks, variants file) or in every variant that has no config of that kind. A scenario with no library yet keeps saved banks unnamed, and says so, until all required banks and the variants file exist. Saves still refuse broken links.
- Reason: Human feedback: add a missing element in the editor.
- Impact on other modules / phases: `app` only. No data format change.

## SCR-440: Notifications and Updates tabs replace Events
- Date / milestone: 2026-12-22 / human feedback
- Status: implemented-pending-spec
- Spec sections affected: docs/workweek UI (chat window); changes the tabs of SCR-043.
- Change: The chat window has the tabs Chat, Notifications (blue text) and Updates (green text). Notifications lists what asks for attention: mail, meeting invitations and a meeting starting. Updates lists what happened: rewards, Reputation changes, finished tasks and epics, newly opened tasks, unlocks and other notices.
- Reason: Human feedback: the Events tab was too coarse.
- Impact on other modules / phases: No data format change.

## SCR-441: Identity tab and dialog separators
- Date / milestone: 2026-12-22 / human feedback
- Status: implemented-pending-spec
- Spec sections affected: docs/workweek UI (character sheet, coworker dialog).
- Change: The character sheet's Reputation tab is renamed Identity. Social capital (heading, four bars and the text below) sits in its own box, spaced from the Reputation bar. The coworker dialog has a gray line under the portrait header.
- Reason: Human feedback.
- Impact on other modules / phases: UI only.

## SCR-450: Walking coworkers change floors
- Date / milestone: 2026-12-22 / Work Week (round 4 feedback)
- Status: implemented-pending-spec
- Spec sections affected: docs/workweek/content-formats.md ("Walking coworkers"), `setup.v3.schema.json` (`walk.where.rooms`); extends SCR-110.
- Change: A room of a walk may be `{ floorId, spaceId }` on any floor. The walker takes the stairs or elevator on their way, as the player does; locked floors and doors do not hold them. A plain space id still means the coworker's own floor. Validation requires stairs or an elevator between the floors and a walkable way to them and from them. "Test: NPC behaviours" adds Omar (stairs) and Nia (elevator).
- Reason: Feedback: NPC pathing should go between floors.
- Impact on other modules / phases: `workweek` (`walking.ts`, new `walk-route.ts`, checks, access check), `render` (every walker is built so one can arrive on the floor on screen). A coworker's current floor is their live pose (`Walkers.pose`), not their placement.

## SCR-490: User manual in the main menu
- Date / milestone: 2026-12-22 / playtest feedback
- Status: implemented-pending-spec
- Spec sections affected: doc 11 (user manual), doc 01 FR-APP-01 (main menu)
- Change: The main menu has a Manual line (route `#/manual/<chapter>`, also linked from About). It shows `docs/manual/user-manual.md` one chapter at a time, with contents, search and previous/next. The Help! pages, the controls list and the Scenario Editor's scenario map are included from their sources. The chapters follow the game as it is now, not doc 11's outline, which describes the removed image importer.
- Reason: Human asked for a complete manual with diagrams.
- Impact on other modules / phases: A feature that changes what the player sees updates the manual. A test fails when a Help! page or manual diagram is left out.

## SCR-510: Test, Premade and User scenario lists
- Date / milestone: 2026-12-22 / playtest feedback
- Status: implemented-pending-spec
- Spec sections affected: doc 01 FR-APP-02 (lobby), docs/scenario-folders.md (`.scnr` fields); replaces the filters of SCR-150.
- Change: The filters of the Play lobby and the Scenario Inspector are All, Test, Premade and User, and both start on Premade. A `.scnr` may say `"collection": "premade"` (or `"test"`). A built-in scenario is Premade when it says so and Test otherwise, so every scenario now shipped is Test. Scenarios of your own are User whatever the field says. An empty list says so and points to Test.
- Reason: Human asked that new players do not play test scenarios.
- Impact on other modules / phases: An optional field of the version 3 package; older files load unchanged, and links and progress are keyed by folder as before. A premade scenario is a folder under `content/preset/` with the field set.

## SCR-520: Build report for main
- Date / milestone: 2026-12-22 / backlog (issue #129)
- Status: implemented-pending-spec
- Spec sections affected: doc 10 (CI pipeline); extends SCR-017.
- Change: Every build of main (push or manual run) also produces one artifact, `build-report-<commit>`, with the unit test results, a CycloneDX SBOM and CodeQL static analysis results, plus a summary of all three on the run page. Pull request builds are unchanged.
- Reason: Human request.
- Impact on other modules / phases: CI only. CodeQL alerts appear under the repository's Security tab.

## SCR-540: Variant popup before a run
- Date / milestone: 2026-12-22 / game design feedback
- Status: implemented-pending-spec
- Spec sections affected: doc 01 FR-APP-02 (lobby); replaces the variant list in each lobby row (SCR-050).
- Change: Play and Just Play open a popup before a scenario with variants starts. The choices (each variant and "Random variant") are on the left; the chosen variant's avatar, name, title, start room, record, intro texts and difficulty are on the right (stacked on phones). Just Play picks the scenario and opens its popup on "Random variant". The row's Record column shows the best PP and furthest day of any variant; each variant's own record is in the popup. Links with `?variant=` start directly.
- Reason: Human asked that players know what they are getting into before they choose.
- Impact on other modules / phases: `app/play` only; `game` now exports `Avatar`. No data format change. The popup also shows the variant's difficulty rating, starting values and daily objectives (SCR-530).

## SCR-530: Daily objectives and starting values per variant
- Date / milestone: 2026-12-22 / playtest feedback
- Status: implemented-pending-spec
- Spec sections affected: variants file (`9to5-variants` version 1, docs/scenario-folders.md); run rules (docs/workweek/gameplay-design.md).
- Change: A variant may say its difficulty, its starting Reputation and social capital, and what each day asks for: goals (PP, a task, an epic, Reputation, social capital), how many of them must be met, bonus goals that pay EP, day-long limits, a midday check-in, and how extra PP carries over to the next day. A day that is not passed ends the run.
- Reason: Human request, to gate progress, add difficulty and give variants different identities.
- Impact on other modules / phases: All fields are optional, so existing scenarios load and play unchanged. The variant picker reads them. Delivered in steps: the format and starting values first, then the rules and screens.

## SCR-531: A day's objectives gate the next day
- Date / milestone: 2026-12-22 / playtest feedback
- Status: implemented-pending-spec
- Spec sections affected: docs/workweek/gameplay-design.md (day end, rewards); extends SCR-039 and SCR-530.
- Change: A day with objectives shows them in a popup at its start (the first day's are part of the intro popup) and at the top of the task list. At 17:00 the results show each goal, limit and bonus with its current value and target. A day not passed ends the run: the next day cannot be started, and the player tries the day again from its morning or ends the run. Bonus goals pay their EP on a passed day. The midday check-in sends a notice when the day is not on track.
- Reason: Human request.
- Impact on other modules / phases: Days and variants without objectives play as before. Saves within the run stay. A new test scenario, Test: Objectives.

## SCR-560: Quest marks overhead
- Date / milestone: 2026-12-22 / game design feedback
- Status: implemented-pending-spec
- Spec sections affected: replaces the constant exclamation mark over usable items (SCR-460).
- Change: Overhead marks work like a quest system, over coworkers, items and rooms. "!" means something new: a coworker offers a task, a meeting or a work talk. "?" means a goal of the player's is done there: a talk or delivery target, an item still to be fetched, the room a carried item goes to, or the room of a meeting that can be joined now. "?" wins over "!". No mark means nothing to do there. The start computer always shows its own mark, "@".
- Reason: Human request.
- Impact on other modules / phases: `render` (marks), `workweek/marks.ts` (rules), `game` (wiring). No data format change.

## SCR-550: Pictures on walls and floors
- Date / milestone: 2026-12-22 / game design feedback
- Status: implemented-pending-spec
- Spec sections affected: docs/workweek/content-formats.md (new formats), docs/scenario-folders.md (`.scnr` library and variant `config`), doc 07 (rendering).
- Change: Two optional formats. `9to5-image-bank` (Library, `library.imageBank`): pictures as SVG text (`svg`) or as `.svg`, `.png`, `.jpg` files next to the bank (`file`, at most 2 MB). `9to5-picture-layout` (Manifest, variant `config.pictures`): each picture hangs on a side of a room (`on: "wall"`, `side`, `offsetM`, `bottomM`) or lies on its floor (`at` or `atPct`, `yawDeg`), with `widthM` and `heightM`; the picture keeps its shape inside that box. A wall picture must fit on one stretch of wall, clear of doors, windows and other pictures. A `popup` (title, text) makes it something to walk up to and read, with a "!" overhead until read, a map symbol and a window showing the picture and the text. SVG with scripts, event handlers or outside links is refused, and pictures are only ever drawn as images. The Scenario Editor has an Images element and a Pictures element, each with a Preview; Create from AI covers both.
- Reason: Human asked for ways to theme a building beyond room colors.
- Impact on other modules / phases: Optional keys of the version 3 package and variants; older scenarios load unchanged. Scenario zips, imports and user folders now carry picture files.

## SCR-532: Shorter start-of-run popup
- Date / milestone: 2026-12-22 / playtest feedback
- Status: implemented-pending-spec
- Spec sections affected: variants file `intro` (SCR-120); start of a run.
- Change: The popup at the start of a run shows only the scenario name, the first day's objectives and the first-time help line. The variant's background, level, role and goal are shown in the variant popup before the run.
- Reason: Human request: the story was shown twice.
- Impact on other modules / phases: No data change.

## SCR-533: Larger social capital awards
- Date / milestone: 2026-12-22 / playtest feedback
- Status: implemented-pending-spec
- Spec sections affected: people bank `socialCapital` ranges and the social scorer (SCR-090).
- Change: One award may move each axis by up to 10 points (was 3), in preset ranges and in LLM scoring. Three awards per coworker per run is unchanged. The coworkers of Test: Social & reputation and Test: Objectives have clearly different ranges on each axis.
- Reason: Human request that social capital from coworkers be noticeable and distinct.
- Impact on other modules / phases: Existing files stay valid. The limit is one constant (`SOCIAL_DELTA_MAX`) and the bounds of the people bank schema.

## SCR-500: Nine more minigames
- Date / milestone: 2026-12-22
- Status: implemented-pending-spec
- Spec sections affected: Work Week minigames (docs/workweek/minigames.md), content formats (`9to5-puzzle-bank`), task list.
- Change: minigame tasks may use `gameType` `inbox-sort`, `cable-connect`, `stapler-timing`, `spreadsheet-sum`, `meeting-memory`, `copier-jam`, `coffee-run`, `spot-the-typo` or `calendar-tetris`. Each has a level schema, `docs/workweek/schemas/<gameType>-puzzles-bank.v1.schema.json`, and every level must be winnable. A partly right result (sorting, sums, typos, cables, stapler, memory, coffee) earns PP in proportion and counts as done, not solved. Tasks show their type as "Minigame · <name>". A scenario may have one puzzle bank per game.
- Reason: human request ("start implementing all remaining minigames"; all playable on mobile, the type shown as a subtype).
- Impact on other modules / phases: scenario check, Scenario Editor (more bank tabs), Create from AI schemas. Replaces the older roadmap games in docs/workweek/minigames.md.

## SCR-570: Tasks played at a place

- Date / milestone: 2026-12-22 / Launch Week mechanics.
- Status: implemented-pending-spec.
- Spec sections affected: docs/workweek/content-formats.md (task bank); gameplay-design.md (tasks).
- Change: a `trivia` or `minigame` activity may name `placeKey`, an `objectBindings` key of the setup. The task is accepted as usual but played only after using that object: elsewhere its panel says where to go, the offer lists "Where", and the object shows "?" while the task is active. Meeting tasks ignore it.
- Reason: human asked for it (Launch Week design).
- Impact on other modules / phases: `workweek` (checks, softlock), `game`. Optional field; existing scenarios load unchanged.

## SCR-571: Going home early

- Date / milestone: 2026-12-22 / Launch Week mechanics.
- Status: implemented-pending-spec.
- Spec sections affected: gameplay-design.md (day end).
- Change: an objective day may carry `goHome: { tasks? }`. Once the day's objectives are met and those tasks finished, the computer's "Go home" app ends the day after listing what would be missed. Time moves to 17:00 as usual, so mail, deadlines and timed unlocks are processed and the day is judged as always.
- Reason: human asked for it.
- Impact on other modules / phases: variants file only; a day without `goHome` behaves as before.

## SCR-572: Endings

- Date / milestone: 2026-12-22 / Launch Week mechanics.
- Status: implemented-pending-spec.
- Spec sections affected: content-formats.md (new `9to5-endings` v1); gameplay-design.md (week end).
- Change: an optional Manifest element (`config.endings`) holds `headlines` (first match wins, the last is the default) and `lines` (every match). Conditions: `choice`, `task`, `epic`, `reputation`, `pp`, `social`. It shows on the last day's scorecard when that day is passed. The run remembers the answer picked for each reputation question, whatever the roll; trying a day again forgets that day's answers.
- Reason: human asked for it.
- Impact on other modules / phases: variants and `.scnr` accept one more optional path; Scenario Editor and Create from AI cover it.

## SCR-600: content/ folders match the list filters
- Date / milestone: 2026-12-22 / design spec update
- Status: implemented-pending-spec
- Spec sections affected: docs/scenario-folders.md (layout, `.scnr` fields); replaces the `collection` field of SCR-510.
- Change: `content/preset/` is split into `content/test/` and `content/premade/`, next to `content/user/`. The folder a shipped scenario is in decides its filter, and the `.scnr` field `collection` is removed (a file that has it is now reported as having an unknown field; no shipped scenario had it). A premade scenario is a folder under `content/premade/`.
- Reason: Human asked that the files under content/ match the app's filters.
- Impact on other modules / phases: Scenario ids stay `preset/<name>` in both folders, so links and stored progress are unchanged (D-650).

## SCR-610: Design spec 2.0
- Date / milestone: 2026-12-22 / design spec update
- Status: implemented
- Spec sections affected: all of docs/. SCR entries marked "implemented-pending-spec", up to SCR-600 and SCR-630, are folded in.
- Change: the spec is rewritten from the code. Work Week documents are merged into docs 01 to 10, schemas move to `docs/schemas/`, a UI style guide is added, and the changelog names commit IDs. No data format or behavior changes.
- Reason: Human asked for the spec to match the app and still be enough to build it.
- Impact on other modules / phases: `workweek` reads the schemas from their new path.

## SCR-620: Avatars are separate from variants

- Date / milestone: 2026-12-22 / Launch Week mechanics.
- Status: implemented-pending-spec.
- Spec sections affected: docs/04-scenario-format.md (variants file), `variants.v2.schema.json`, 05-gameplay.md (start of run), 06-screens-and-editor.md (lobby).
- Change: variants file version 2. A new `avatars` list holds who the player is (`id`, `name`, `person`, optional `adjust` of starting Reputation and social capital, -30 to 30, added to the variant's values and kept within the scales). A variant holds `title`, `startRoom`, an optional default `avatar` and everything else it had. The start popup picks an avatar and a variant independently, each optionally at random. `?avatar=<id>` joins `?variant=`; without it the variant's default avatar is used. `{player}` in scenario texts shows the avatar's name. Version 1 files still load: each player becomes an avatar and stays its variant's default.
- Reason: human asked for it, so that picking an avatar for a variant is a matter of strategy.
- Impact on other modules / phases: `workweek` (package, load, checks), `app` (popup, router). Records and EP stay per variant.

## SCR-630: First person hides the labels of coworkers out of sight

- Date / milestone: 2026-12-22 / bug report.
- Status: implemented-pending-spec.
- Spec sections affected: gameplay-design.md ("First person").
- Change: in first person a coworker's name label, availability badge, social capital circles, quest mark and speech bubble show only while a sight line from the eye reaches their head or body. Walls, lintels, shut doors and columns block it; open doors and windows do not; furniture does not count. The whole label shows or hides (it is never cut in half by a wall), and a hidden label cannot be clicked. Third person is unchanged.
- Reason: human reported labels showing through walls.
- Impact on other modules / phases: `render` only (`sight.ts`). No data format change.

## SCR-640: Work talk odds are drawn as a bar
- Date / milestone: 2026-12-22 / feedback on NPC dialogs.
- Status: implemented.
- Spec sections affected: doc 05 §8, §9; doc 09 §5.
- Change: each answer shows its Reputation gain (left, "▲") and loss (right, "▼") beside one bar split by the chance of each. The loss part is striped, so color is not the only cue. The objectives of the day are set off from the task table by a line, and the inventory's "Carrying now" and "Log" are each boxed. The start menu line "Character sheet" is named "Character".
- Reason: human asked for it.
- Impact on other modules / phases: manual.

## SCR-641: Start a task from the coworker's dialog
- Date / milestone: 2026-12-22 / feedback on NPC dialogs.
- Status: implemented.
- Spec sections affected: doc 05 §8.
- Change: while a quiz or minigame task a coworker gave is active, their dialog lists it with "Start now", which opens the task. A task played at a place says where to go instead.
- Reason: human asked for it.
- Impact on other modules / phases: manual.

## SCR-642: The chat triangle stays visible anywhere
- Date / milestone: 2026-12-22 / bug report.
- Status: implemented.
- Spec sections affected: doc 05 §8.
- Change: the triangle was culled as off screen once the player had walked away from where it first appeared, because its bounds were computed only once. The bounds now follow each shape.
- Reason: human reported that the triangle sometimes does not appear.
- Impact on other modules / phases: none.

## SCR-650: Repeatable minigame tasks
- Date / milestone: 2026-12-22 / minigame testing
- Status: implemented-pending-spec
- Spec sections affected: docs/workweek/content-formats.md (task bank); gameplay-design.md (offers).
- Change: a `minigame` activity may set `repeatable: true`. Its Inbox offer says Play and opens the game at once. A finished attempt can be played again (from the offer or its window) until the deadline and before 17:00, with a newly drawn puzzle and shuffle. Each play pays and counts again. While a replay is open the task counts as not finished.
- Reason: Human asked that every minigame be easy to test.
- Impact on other modules / phases: `workweek` (run), `game`. Optional field; existing task banks load unchanged. Used by Test: Minigames (all ten games) and once in the Full Scenario Test.

## SCR-651: Preview tab for puzzle banks
- Date / milestone: 2026-12-22 / Scenario Editor
- Status: implemented-pending-spec
- Spec sections affected: docs/scenario-folders.md (editor tabs).
- Change: each puzzle bank has a Preview tab next to Edit and Schema: pick a puzzle and play it with the game's own screen, with Help and Restart. It plays the edited text, saved or not; a text that breaks the schema shows the problems instead. Nothing is scored or stored.
- Reason: Human asked to try each puzzle in the editor.
- Impact on other modules / phases: `game` exports `PuzzlePreview` to `app`.

## SCR-652: One Minigames element in the Library
- Date / milestone: 2026-12-22 / Scenario Editor
- Status: implemented-pending-spec
- Spec sections affected: docs/scenario-folders.md (editor tabs, element names); docs/scenario-map.md.
- Change: the separate puzzle bank tabs are one Library tab, Minigames, with a tab per game named after the game, Sudoku first. The element "Puzzles" is renamed "Minigames" (table column "Quizzes & minigames"). The buttons that open the files an element uses are labelled "Dependencies:" instead of "Go to:", with one Minigames button for all puzzle banks.
- Reason: Human found the tabs too many and too wordy.
- Impact on other modules / phases: none; file names, formats and `.scnr` entries are unchanged.

## SCR-670: Personality types

- Date / milestone: 2026-12-22 / Launch Week mechanics.
- Status: implemented.
- Spec sections affected: 03-data-model.md (run state); 04-scenario-format.md ("Personality types", people and dialogue banks); 05-gameplay.md §8.
- Change: a personality may name one social capital (`capital`) and carry `socialCapital` ranges for everyone of the type; `color` is optional when it has a capital. A person may set `manner`. Greeting pools and work prompts may name a `personId` instead of a `personalityId`. The People directory shows each person's type, as "unknown" until the player has been in the same room. All fields are additions: existing scenarios load and play as before, apart from the directory line.
- Reason: human asked for it in the Launch Week design review.
- Impact on other modules / phases: `workweek` (new `personality.ts`), `game` (directory, sightings), Create from AI through the schemas.

## SCR-671: One AI chat a day, beside the offline question

- Date / milestone: 2026-12-22 / Launch Week mechanics.
- Status: implemented.
- Spec sections affected: 05-gameplay.md §8 (social capital).
- Change: "Test social interaction" stays when an LLM is connected (3 per coworker per run). The scored chat is counted apart: one per coworker per day, at half its points, and within the type's ranges when the type has them. Before, a connected LLM replaced the questions and shared the limit of 3.
- Reason: human asked for both. The share of one half was confirmed by the human (D-720).
- Impact on other modules / phases: none on data formats. The circles over a head count the offline questions only.

## SCR-672: A circle for today's AI chat

- Date / milestone: 2026-12-22 / Launch Week mechanics.
- Status: implemented.
- Spec sections affected: 05-gameplay.md §8; 07-world-rendering-camera.md (overhead labels).
- Change: a coworker whose chat has counted today shows one blue circle over their head, apart from the gold question circles; it is gone the next day. Their dialog shows the same circle, empty until the chat counts.
- Reason: human asked for it, and confirmed that the chat counts for half.
- Impact on other modules / phases: none on data formats.

## SCR-690: Minigames show what happened; Submit in Cable Connect and Spot the Typo

- Date / milestone: 2026-12-22 / minigame polish.
- Status: implemented.
- Spec sections affected: 05-gameplay.md §7.
- Change: Cable Connect and Spot the Typo end on **Submit**, no longer by themselves. Spot the Typo marks up to three words, which can be unmarked, instead of judging each click. Calendar Tetris meetings can be dragged by mouse or touch. A finished game keeps its board up under the result. Each game has visible feedback for its moves. Scoring and level formats are unchanged. Restart in the editor's Preview mounts a fresh board (it did nothing before).
- Reason: human's playtest of the editor previews.
- Impact on other modules / phases: `game` only, plus two instruction strings in `workweek`.

## SCR-691: Test: Minigames has one coworker per game

- Date / milestone: 2026-12-22 / minigame polish.
- Status: implemented.
- Spec sections affected: 04-scenario-format.md (test scenarios).
- Change: ten coworkers stand in the start room, each offering one game as a repeatable task. Monday's mail still offers all ten. The quizzes, meetings and errands are gone from this scenario.
- Reason: human asked to test every game without walking out of the room.
- Impact on other modules / phases: none; the Full Scenario Test still covers the rest.

## SCR-692: Coffee Run allows 5 to 20 obstacles

- Date / milestone: 2026-12-22 / minigame polish.
- Status: implemented.
- Spec sections affected: schemas/coffee-run-puzzles-bank.v1.schema.json; 05-gameplay.md §7.
- Change: `obstacles` takes 5 to 20 entries instead of exactly 5. Existing banks stay valid.
- Reason: human found the easy level too simple.
- Impact on other modules / phases: none.

## SCR-693: One timer bar for timed minigames

- Date / milestone: 2026-12-22 / minigame polish.
- Status: implemented.
- Spec sections affected: 05-gameplay.md §7.
- Change: Inbox Sort, Stapler Timing, Meeting Memory and Coffee Run show the time left in one bar at the bottom of the game, with the seconds inside, instead of a text countdown or a bar of their own.
- Reason: human asked for it.
- Impact on other modules / phases: `game` only.

## SCR-700: Avatars in their own file

- Date / milestone: 2026-12-22 / Scenario Editor.
- Status: implemented.
- Spec sections affected: 04-scenario-format.md (folder layout, `.scnr`, variants file, avatars file).
- Change: avatars move from `cfg/variants.json` to `cfg/avatars.json` (`9to5-avatars` version 1), named by a new `.scnr` field `avatars`. The variants file becomes version 3 without `avatars`. Versions 1 and 2 still load, and the editor moves their avatars out with one button. The `.scnr` stays version 3, since the field is optional.
- Reason: human asked for avatars in a separate file with its own tab.
- Impact on other modules / phases: `workweek` (`package.ts`), Scenario Editor, Create from AI, the bundled scenarios.

## SCR-701: Visual avatar editor

- Date / milestone: 2026-12-22 / Scenario Editor (first part of editing through a viewer, issue #152).
- Status: implemented.
- Spec sections affected: 06-screens-and-editor.md §5.
- Change: the Avatars element opens in **Visualize**, where the avatar turns in 3D and every field is edited, with add, duplicate and delete. Edit stays for the JSON.
- Reason: human asked for it, as the first JSON file that can be edited completely without reading it.
- Impact on other modules / phases: `render` now exports the character figure; the shared form controls are for the next visual editors.

## SCR-710: A work talk can name its prompt

- Date / milestone: 2026-12-22 / Launch Week.
- Status: implemented.
- Spec sections affected: 04-scenario-format.md ("Personality types"); 05-gameplay.md §8 (work talk).
- Change: a conversation offer in the setup takes an optional `promptId`. That day asks exactly this prompt, and no other day draws it. The checker reports an unknown prompt, one of another person, a meeting question, and a prompt named twice. Without the field a prompt is drawn as before.
- Reason: a designed week has talks that only make sense on their day, such as a goodbye on Friday or the question that opens the stockroom on Tuesday.
- Impact on other modules / phases: `workweek` (run, checks, softlock check); setup schema v3 gains an optional field. Sample: Priya on Monday in the Full Scenario Test.

## SCR-711: Meeting Memory with chosen faces

- Date / milestone: 2026-12-22 / Launch Week.
- Status: implemented.
- Spec sections affected: 04-scenario-format.md (files table); 05-gameplay.md §7.
- Change: a Meeting Memory level takes an optional `people` list of four faces: a coworker (`personId`) or a person made up for the level (`name`, optional looks). The checker reports an unknown person and two faces with the same name. Without the list four coworkers are drawn as before.
- Reason: a scenario can use the game to introduce the people of a new floor, or visitors who are not coworkers.
- Impact on other modules / phases: `workweek` (rules, checks), the minigame view; the puzzle bank schema gains an optional field. Sample: `memory-visitors` in the Full Scenario Test.

## SCR-730: Settings previews, order and the Data tab

- Date / milestone: 2026-12-22 / feedback wave.
- Status: implemented.
- Spec sections affected: 06-screens-and-editor.md §2.
- Change: the running game shows a draft's display settings at once (still stored only by Save settings). Tab order is Saves, Controls, Graphics and display, Language model, Game, Log, Data. Data is in the main menu's Settings only. The in-game dialog keeps its top in one place across tabs.
- Reason: human asked.
- Impact on other modules / phases: none on data formats.

## SCR-740: Blueprint View and Test tabs rework

- Date: 2026-12-22
- Status: implemented.
- Spec sections affected: 06-screens-and-editor.md §5.
- Change: the Blueprint's Validate, Save and Discard moved above the editor and its "Save Blueprint"
  bar is gone. View picks the floor from a dropdown with the floor's counts beside it, can be dragged
  and zoomed, and a room clicked twice opens the new **Test** tab, which now holds Test in Play.
- Reason: human asked for it; many floor buttons ran over the problem list.
- Impact on other modules / phases: none; editor only, no data format changes.

## SCR-750: Eleven personality types: pairs and a neutral one

- Date / milestone: 2026-12-22 / personality types, round 2.
- Status: implemented.
- Spec sections affected: 04-scenario-format.md ("Personality types"); 05-gameplay.md §8.
- Change: a personality may name a pair of social capitals or none (`capitals`, beside the single `capital`). A pair shows both colors, a neutral type grey. A type without ranges takes defaults (single +6..+9, pair +4..+6 on both, neutral +1..+3 on all four). A scored AI chat with such a type is now held to -1..1 on the axes the type has no range for, so it gains most in its own capitals. The bundled test scenarios use eleven types; Delivery focused, Risk aware and New starter are gone, with their dialogue reassigned. Scenarios with older types load and play as before.
- Reason: human asked for it and approved the names, gains and colors.
- Impact on other modules / phases: `workweek`, `game` and `render` (two-color swatches). Additive format change.

## SCR-800: Social answers that depend on what they say

- Date / milestone: 2026-12-22 / feedback on Launch Week.
- Status: implemented.
- Spec sections affected: 04-scenario-format.md ("Social questions"); 05-gameplay.md §8 (social capital).
- Change: an answer of a social question takes an optional `result` (`good`, `okay`, `poor`) and `reply`, and a question an optional `personId` or `personalityId`. The result picks the coworker's first, second or third range; types without ranges of their own have defaults for the three. Without results the ranges are mapped by chance, as before.
- Reason: human found that every answer paid about the same, so there was no reason to read.
- Impact on other modules / phases: `workweek` (social, personality, run, checks), the coworker dialog; the social question bank schema gains optional fields. Launch Week has 36 new questions. Sample: Mira and the Keeper type in the Full Scenario Test.

## SCR-720: Section colors, Dependencies order and folder status

- Date / milestone: 2026-12-22 / testing feedback.
- Status: implemented.
- Spec sections affected: 06-screens-and-editor.md §4, §5; 09-ui-style-guide.md §2.
- Change: Blueprint, Manifest and Library have their own color (light blue, light green, light orange) on tabs, Dependencies buttons, table headings and the scenario map. Dependencies buttons follow tab order and mark another section with `↗`. Manifest elements that name tasks also list Trivia and Minigames; Variants also lists Tasks. The saved-folder status moved to the right of the header of Play and the Scenario Inspector.
- Reason: human asked for it in testing.
- Impact on other modules / phases: none on data formats. A test fails when a Manifest schema gains an id field whose element is not listed.

## SCR-760: Built-in minigame levels, time limits and harder mechanics

- Date / milestone: 2026-12-22 / feedback wave.
- Status: implemented.
- Spec sections affected: 04-scenario-format.md; 05-gameplay.md §7; puzzle bank and task bank schemas.
- Change: 10 easy, 10 medium and 10 hard levels of every game are part of the game. A task draws
  by difficulty (the scenario's own levels of that difficulty take over when it has any) or names
  a level, and may set `seconds`. Puzzle banks are optional. Every built-in level has a time limit
  of at most 30 s. New optional level fields: `seconds`; Cable Connect `size`, `walls` and up to 6
  pairs; Stapler Timing `hits`, `presses`, `zoneSwing`, `swingSeconds`, `shrink`, `surge`;
  Spreadsheet Sum `pick`; Meeting Memory `pairs`, `preview`, `swapEvery`; Coffee Run two-lane
  obstacles and `sight`; wider limits elsewhere. Levels written before still load and play.
- Reason: human asked for many levels per game, with control over difficulty.
- Impact on other modules / phases: none on saved data.

## SCR-761: Create from AI writes no minigame levels

- Date / milestone: 2026-12-22 / feedback wave.
- Status: implemented.
- Spec sections affected: 06-screens-and-editor.md.
- Change: the whole-scenario pack leaves out the puzzle bank schema and example, puzzle bank tabs
  have no Create from AI, and the prompt says a task only names a game and a difficulty. The
  Library's Minigames tab gains **Built in**, which plays any level by game, difficulty and id.
- Reason: human asked; AI effort should go into the story.

## SCR-770: Every floor loads at the start

- Date / milestone: 2026-12-22 / testing feedback.
- Status: implemented.
- Spec sections affected: 01-requirements.md FR-BLD-05; 03-data-model.md §3; 08-simulation-movement.md §4. Supersedes the first-visit loading of SCR-040.
- Change: Play builds every floor behind the start loading screen and keeps them all. There is no loading screen between floors. A scenario's deferred checks still run on a floor's first visit.
- Reason: human reported that on a tall building the map froze on an elevator click, was slow to type a search into, and was slow to show a floor for the first time. Only three floors were cached, so each of these rebuilt floors.
- Impact on other modules / phases: `FloorModelCache` keeps every floor by default; `HudState.loadingFloor` is gone; `DebugInfo.floorLoadMs` is the start preparation time. The start loading screen is longer on big buildings.

## SCR-771: Floor dropdown on the full map

- Date / milestone: 2026-12-22 / testing feedback.
- Status: implemented.
- Spec sections affected: 07-world-rendering-camera.md (full map).
- Change: with more than four floors the map's floor buttons are a dropdown, with "(unknown)" or "(locked)" after a floor's name.
- Reason: human asked for it, as in the Scenario Editor.

## SCR-860: The start-of-day popup holds the game

- Date / milestone: 2026-12-22 / testing feedback.
- Status: implemented.
- Spec sections affected: 05-gameplay.md §1, §9.
- Change: the welcome popup and the day's objectives popup close with Esc or their button, no longer
  Enter. While one is up the clock and the player stand still and no key opens anything behind it.
- Reason: human asked for it; time ran and windows opened behind the popup.
- Impact on other modules / phases: none on data formats.

## SCR-861: Phones show the UI at 80%

- Date / milestone: 2026-12-22 / testing feedback.
- Status: implemented.
- Spec sections affected: 09-ui-style-guide.md §6.
- Change: on a phone-sized window each UI scale setting is shown at 0.8 of its desktop size, and the
  scale also applies to the object menu, the loading screen and the screens outside Play.
- Reason: human found the game hard to play on a phone and 80% the right default.
- Impact on other modules / phases: the saved setting is unchanged; a phone user who had chosen 80%
  now sees 64%.

## SCR-862: A facing arrow under every figure

- Date / milestone: 2026-12-22 / testing feedback.
- Status: implemented.
- Spec sections affected: 07-world-rendering-camera.md §4.
- Change: the ring under the player and coworkers is a navigation arrow in the same color, pointing
  where the figure faces.
- Reason: human asked for it.
- Impact on other modules / phases: `render` only.

## SCR-863: Scenario name in Settings, building name on the Map

- Date / milestone: 2026-12-22 / testing feedback.
- Status: implemented.
- Spec sections affected: 06-screens-and-editor.md §2.
- Change: the in-run Settings dialog, the welcome popup and the loading screen show the scenario's
  name; the full map shows the building's (blueprint) name under its title.
- Reason: human asked for it; Settings showed the company name.
- Impact on other modules / phases: none.

## SCR-890: A work area behind a door hides like any other room

- Date / milestone: 2026-12-22 / feedback wave.
- Status: implemented.
- Spec sections affected: 07-world-rendering-camera.md §3.
- Change: a room of type `lobby` or `open-work` always shows its contents only when part of its
  outline is open: an `opening`, or a stretch without a wall. With walls and doors all around, it
  hides its contents until a door opens or the player is inside. Corridors always show, as before.
- Reason: human saw into Launch Week's workshop through its closed door.
- Impact on other modules / phases: `world` geometry (`enclosed` of a slab). No data-format change.

## SCR-820: Music and sound effects

- Date / milestone: 2026-12-22 / sound.
- Status: implemented.
- Spec sections affected: 04-scenario-format.md ("Music and sound"); 06-screens-and-editor.md §2, §5.
- Change: a scenario may have an audio bank (Library, `lib/audio-bank.json`, files in `lib/audio/`) and a sound layout (Manifest, `cfg/sounds.json`): music per floor, sounds for ten events, and wordless greeting voices for coworkers. A missing file is silent. Settings has an Audio tab after Graphics and display (mute; music, effects and voice volumes). The Audio element's Create from AI gives one prompt per file for any audio AI, built from the scenario.
- Reason: human asked for it.
- Impact on other modules / phases: `workweek`, `game`, `sim` (an `AccessRefused` event), settings, editor. Additive data format; older scenarios are unchanged and silent.

## SCR-821: Built-in sounds, menu music player, music in the test scenarios

- Date / milestone: 2026-12-22 / sound.
- Status: implemented.
- Spec sections affected: 04-scenario-format.md ("Music and sound"); 06-screens-and-editor.md.
- Change: the game ships four music tracks (two made by ChatGPT, two by Gemini) and its own sound effects and greetings, once each, under ids starting `game-`. A layout may name them like clips of its own bank; a bank clip with the same id wins. Effects and greetings now play by default: a cue or coworker with no file of the scenario's own gets the built-in one, also in a scenario with no sound layout. Music still plays only where a layout names it. The built file's CSP allows `media-src data: blob:` (doc 02), without which the editor's Play buttons of SCR-820 did nothing. The main menu screens have a small player bottom right (previous, play or pause, next, repeat, shuffle, mute) showing each track's title and maker; its mute, repeat and shuffle are kept in settings (`audio.menu`). The test scenarios with a variant use the four tracks as floor music.
- Reason: human asked for the player, the tracks in the test scenarios and ready-made effects.
- Impact on other modules / phases: `workweek` (built-in clip list), `game`, `app`, settings. Replaces the optional `main-menu.*` file of SCR-820. A missing file is no longer silent for effects and greetings. The built 9to5.html grows by about 6 MB, nearly all music.

## SCR-864: A legend under the maps

- Date / milestone: 2026-12-22 / testing feedback.
- Status: implemented.
- Spec sections affected: 06-screens-and-editor.md.
- Change: the Blueprint View and the full map show a compact legend of their symbols, from one
  shared component. It replaces the help sentence under the full map.
- Reason: human asked for it.
- Impact on other modules / phases: `ui` gains `MapLegend`.

## SCR-780: Inbox list, and nothing to start from the task list

- Date / milestone: 2026-12-22 / feedback on tasks and inbox.
- Status: implemented.
- Spec sections affected: 05-gameplay.md §3, §4, §11.
- Change: the Inbox opens with no mail selected; mail from earlier days is grayed; mail with a button still to press has a "!". The task list no longer lists meeting invitations. Declining a meeting (from mail or a coworker) is final.
- Reason: human asked for it.
- Impact on other modules / phases: `game`, `workweek` (`canAcceptMeeting`).

## SCR-781: Reloading a day restores the chat window and AI Chat

- Date / milestone: 2026-12-22 / same feedback.
- Status: implemented.
- Spec sections affected: 05-gameplay.md §1.
- Change: a day save also keeps the Chat, event and AI Chat lines; loading it puts them back, so a replayed day does not list the same mail or rewards twice.
- Reason: human asked for it (duplicate "New mail" lines after a reload).
- Impact on other modules / phases: `game` only; saves live in memory, so no stored format changes.

## SCR-782: Events tab in the chat window

- Date / milestone: 2026-12-22 / same feedback.
- Status: implemented.
- Spec sections affected: 05-gameplay.md §10.
- Change: a tab Events between Chat and Notifications lists notifications and updates together in time order, each in its own color.
- Reason: human asked for it.
- Impact on other modules / phases: `game` only.

## SCR-830: Doors open only when someone heads through them

- Date / milestone: 2026-12-22 / testing feedback.
- Status: implemented.
- Spec sections affected: 08-simulation-movement.md §4; 01-requirements.md FR-MOV-03; changes SCR-034.
- Change: a closed door no longer opens because the player is near it. The player's route must cross its gap, or the held direction must push at it. Walking coworkers' doors follow their route the same way.
- Reason: human saw doors fling open while auto-walking past them.
- Impact on other modules / phases: `sim` (door rule), `workweek` (`Walkers.route`), `game` (walker doors). No data format changes.

## SCR-790: Start popup shows bars and a tab per day

- Date / milestone: 2026-12-22 / feedback wave.
- Status: implemented.
- Spec sections affected: 06-screens-and-editor.md §3.
- Change: the starting Reputation and social capitals are bars, all four capitals shown, zeros included. Daily objectives are one tab per day, the first day open.
- Reason: human asked.
- Impact on other modules / phases: none on data formats.

## SCR-791: Social interaction results layout

- Date / milestone: 2026-12-22 / feedback wave.
- Status: implemented.
- Spec sections affected: 05-gameplay.md §8.
- Change: in a coworker's dialog the social capitals are rows and the interactions columns. In the character sheet the capitals stay columns, with one row per coworker adding up every award; the "When" column and the "(test)" mark are gone.
- Reason: human asked. "(test)" marked an award from the Test social interaction button and read like part of the coworker's name.
- Impact on other modules / phases: `workweek` gains `awardTotals`; awards are stored as before.

## SCR-792: Daily popup headed by the weekday

- Date / milestone: 2026-12-22 / feedback wave.
- Status: implemented.
- Spec sections affected: 05-gameplay.md §9.
- Change: the popup at the start of a day is headed by the weekday alone, and the welcome popup's first-day section likewise.
- Reason: human asked.
- Impact on other modules / phases: none.

## SCR-870: The social capitals are Skill, Vibe, Power and Rules

- Date / milestone: 2026-12-22 / feedback wave.
- Status: implemented.
- Spec sections affected: 04-scenario-format.md; 05-gameplay.md §8; 09-ui-style-guide.md; the schemas of avatars, variants, people bank and endings.
- Change: skill, vibe, power and rules replace competence, warmth, assertiveness and conventionality in the UI, the file formats, the schemas and the AI prompts. Files with the earlier names load unchanged in meaning; the visual avatar editor and the Create from AI packages write the new names.
- Reason: human asked for the simpler words.
- Impact on other modules / phases: data format change with no version bump; `upgradeAxisNames` renames on read. A schema checker outside the game rejects the earlier names.

## SCR-871: Tester title and character sheet tab order

- Date / milestone: 2026-12-22 / feedback wave.
- Status: implemented.
- Spec sections affected: 05-gameplay.md §1; 06-screens-and-editor.md.
- Change: a run with no variant (a Blueprint test) shows "Scenario Tester" under "You". Stats is the last tab of the character sheet.
- Reason: human asked.
- Impact on other modules / phases: none.

## SCR-872: People filters by social capital

- Date / milestone: 2026-12-22 / feedback wave.
- Status: implemented.
- Spec sections affected: 05-gameplay.md §8.
- Change: All, Skill, Vibe, Power and Rules filters in People; "Type: unknown" reads "Not met yet". Neutral types and people not met yet match no capital filter.
- Reason: human asked; the type names mean little to most players.
- Impact on other modules / phases: `PersonalityLook` carries its capitals.

## SCR-873: AI chat scores across the coworker's own range

- Date / milestone: 2026-12-22 / feedback wave.
- Status: implemented.
- Spec sections affected: 05-gameplay.md §8.
- Change: an AI chat's score on each axis runs from the lowest to the highest that coworker's questions can give, replacing the half-points rule. 0 is always allowed. A reply with "+7" is read; a chat that counts nothing says why. The coworker's dialog marks the chat column.
- Reason: human asked for a wide range, and reported that chats with one coworker paid nothing without saying so.
- Impact on other modules / phases: `workweek` (`socialSpan`, `spanOf`), `game` (scorer prompt, dialog). No data format change.

## SCR-850: Clothes for avatars and coworkers

- Date / milestone: 2026-12-22 / feedback wave.
- Status: implemented.
- Spec sections affected: 04-scenario-format.md (avatar fields); 07-world-rendering-camera.md §4.
- Change: `person` takes `top` (t-shirt, long-shirt, suit, hoodie, sleeveless, dress), `bottom` (pants, shorts, skirt, long-skirt) and `bottomColor`; `clothingColor` is the top's color. Left out, a figure looks as before (long shirt, dark pants). The test scenarios dress everyone differently.
- Reason: human asked; it tells people apart.
- Impact on other modules / phases: `core` (look), `render`, `game` (portrait, character sheet); people bank and Meeting Memory schemas gain optional fields.

## SCR-851: First and last name; avatars file version 2

- Date / milestone: 2026-12-22 / feedback wave.
- Status: implemented.
- Spec sections affected: 04-scenario-format.md ("The avatars file").
- Change: an avatar has `firstName` and an optional `lastName` in place of `name`. Version 1 files and avatars inside older variants files still load, splitting `name` at its first space. Texts may say `{first}` and `{last}` beside `{player}`.
- Reason: human asked.
- Impact on other modules / phases: data format of `cfg/avatars.json`; `workweek`, `app`.

## SCR-852: Greetings say the first name

- Date / milestone: 2026-12-22 / feedback wave.
- Status: implemented.
- Spec sections affected: 04-scenario-format.md ("Greeting coworkers").
- Change: a greeting line without the player's first name starts with it.
- Reason: human asked; no scenario needs rewriting.
- Impact on other modules / phases: `workweek`.

## SCR-853: Portraits on white, adjustment sliders in bar colors

- Date / milestone: 2026-12-22 / feedback wave.
- Status: implemented.
- Spec sections affected: 06-screens-and-editor.md §5.
- Change: portraits and the editor's 3D figure have a white background; the Reputation and social sliders of Visualize are drawn like the game's bars, in their colors.
- Reason: human asked; dark skin was hard to see.
- Impact on other modules / phases: none on data formats.

## SCR-810: Every minigame scores time or accuracy

- Date / milestone: 2026-12-22 / feedback wave.
- Status: implemented.
- Spec sections affected: 05-gameplay.md §7.
- Change: PP scales with quality × speed × care (full speed marks in the first half of the time
  limit, down to half at its end; Stapler Timing −10 % a miss). Every game has a time limit, 30 s
  where a level sets none. Solved and unlocks still depend on quality alone. An abandoned game
  cannot be replayed.
- Reason: human asked; no game should pay in full after waiting at will.
- Impact on other modules / phases: none on data formats.

## SCR-880: Smaller game window and Resume

- Date / milestone: 2026-12-22 / feedback wave.
- Status: implemented.
- Spec sections affected: 05-gameplay.md §7.
- Change: on screens of at least 960 × 544 the game window leaves the corner elements visible; a
  game started and closed offers **Resume**, with the same board and time left.
- Reason: human asked.
- Impact on other modules / phases: none.

## SCR-840: One kind of user scenario, Copy instead of Import
- Date / milestone: 2026-12-22, feedback wave.
- Status: implemented.
- Spec sections affected: 01-requirements.md FR-PLY-01, FR-SCN-03; 06-screens-and-editor.md §3, §4, §5.
- Change: Play and the Scenario Inspector no longer list floor plans saved on their own in the browser; the ones already there become user scenarios once (skipped when a scenario holds the same plan). Play rows have no Edit button. Import and "Copy to my scenarios" are gone; the Inspector has **Copy** on every row. New columns: Location, EP (Play), Config Size and File Size (Inspector). Record shows the furthest weekday. Play and the Inspector share one filter.
- Reason: human asked for it in testing.
- Impact on other modules / phases: none on file formats. Without folder access there is no way to bring an exported zip back in.

## SCR-841: Which element uses which is written in the schemas
- Date / milestone: 2026-12-22, feedback wave.
- Status: implemented.
- Spec sections affected: 04-scenario-format.md ("Which element uses which"), schemas/.
- Change: the newest schema of each format that names other elements has an `x-uses` list; the editor's Dependencies buttons and Help map read it. Scenario files are unchanged.
- Reason: human asked for the dependencies to live with the JSON; agreed to keep them in the schemas.
- Impact on other modules / phases: schemas gain an annotation keyword that validators ignore.

## SCR-842: Moving scenarios from the browser to the folder
- Date / milestone: 2026-12-22, feedback wave.
- Status: implemented.
- Spec sections affected: 06-screens-and-editor.md §4; 03-data-model.md (where records are kept).
- Change: after connecting, reconnecting or changing the content/user folder while scenarios are kept in the browser, the game asks whether to move them; each such row in the Inspector also has **Move to folder**. A move writes into a new folder (never an existing one), reads every file back, then removes the browser copy and takes the records along. Saving no longer moves a browser scenario to disk by itself. Delete removes only the listed copy.
- Reason: human asked for it.
- Impact on other modules / phases: none on file formats.

## SCR-854: Thought bubbles

- Date / milestone: 2026-12-22 / feedback wave.
- Status: implemented.
- Spec sections affected: 04-scenario-format.md ("Thoughts").
- Change: the avatars file takes optional `thoughts`, for everyone and per avatar. The player thinks one when Reputation or a social capital reaches or passes a mark, and after closing a minigame midway.
- Reason: human asked.
- Impact on other modules / phases: data format of `cfg/avatars.json`; `workweek` (marks, run), `game` (chat), `render` (cloud). The Full Scenario Test and Test: social and reputation hold thoughts.

## SCR-920: Launch Week uses the newer features

- Date / milestone: 2026-12-22 / feedback wave.
- Status: implemented.
- Spec sections affected: none of the format; the design in `scenario-designs/launch-week.md`.
- Change: Launch Week has floor music, a set voice per coworker, distinct outfits, themed thoughts for everyone and per avatar, and ending lines for a high social capital. Its music files are listed before they are made; the main theme's clip shares the id of a built-in track, which plays until the file is there.
- Reason: human asked for music and thoughts on theme, and for the scenario to keep up with the game.
- Impact on other modules / phases: none.

## SCR-900: One small test scenario per feature

- Date / milestone: 2026-12-22 / feedback wave.
- Status: implemented.
- Spec sections affected: none (shipped content).
- Change: every "Test: …" scenario holds only what its one feature needs, and all of it can be
  tried from the first morning. Scenarios covering several features are split. Those that need no
  upper floor keep the ground floor of the Full Scenario Test building. The Full Scenario Test is
  unchanged.
- Reason: human asked.
- Impact on other modules / phases: the ids `preset/test-access`, `preset/test-day-features`,
  `preset/test-npc-behaviours` and `preset/test-social-reputation` are gone, so their links and
  records no longer match anything.

## SCR-910: The music player on every menu screen

- Date / milestone: 2026-12-22 / testing feedback.
- Status: implemented.
- Spec sections affected: 06-screens-and-editor.md; replaces the "main menu only" player of SCR-821 and D-870.
- Change: the music player shows on every screen except a run, the Scenario Editor included, and the music now plays there too. On Library → Audio → Preview the music waits and the player's buttons are disabled; leaving the tab resumes from the same place if it was playing. Each preview row starts with its Play button.
- Reason: human asked for it.
- Impact on other modules / phases: `app` only.

## SCR-930: Launch Week's own music, and who made a sound

- Date / milestone: 2026-12-22 / feedback wave.
- Status: implemented.
- Spec sections affected: 04-scenario-format.md (audio bank).
- Change: "Wind-up Waltz" by Gemini plays on every floor of Launch Week, in place of a built-in track and the listed versions per floor. A clip of an audio bank takes an optional `credit`, shown on the Audio element's Preview tab as for the built-in tracks.
- Reason: human supplied the music.
- Impact on other modules / phases: audio bank schema gains an optional field.

## SCR-940: MIT license and acceptable-use rules

- Date / milestone: 2026-12-22 / demo preparation.
- Status: implemented.
- Spec sections affected: 01-requirements.md (non-goals, NFR-UX-02, new §5.1 with NFR-USE-01 to 03).
- Change: the repository has an MIT `LICENSE`. The game must not be used to simulate violence or
  harm; a scenario uses no real person without their consent; real building data and personal
  details go only to an AI model approved for their classification. The README states the rules and
  every Create from AI prompt carries the first two.
- Reason: human asked.
- Impact on other modules / phases: `app` prompt text only. No data format changes.

## SCR-980: The clock stands at 9:00:00 behind the first popup

- Date / milestone: 2026-12-23 / feedback wave.
- Status: implemented.
- Spec sections affected: 05-gameplay.md §9.
- Change: a run whose start popup is up begins paused, so no game time passes before it.
- Reason: human feedback.
- Impact on other modules / phases: `game` only.

## SCR-981: Objectives are bars

- Date / milestone: 2026-12-23 / feedback wave.
- Status: implemented.
- Spec sections affected: 05-gameplay.md §9, 06-screens-and-editor.md §3.
- Change: the day-start popups, task list, scorecard and character picker draw each goal, limit and
  bonus goal as one bar with a mark at the target and `value / target`.
- Reason: human asked for visuals in place of text.
- Impact on other modules / phases: `workweek` goal statuses also carry the numbers of the bar. No
  data format changes.

## SCR-982: The day is a subtitle of the start popups

- Date / milestone: 2026-12-23 / feedback wave.
- Status: implemented.
- Spec sections affected: 05-gameplay.md §9.
- Change: both start popups are headed by the scenario's name with the weekday large and centered
  under it (the later days' popup was headed by the weekday alone, SCR-792).
- Reason: human feedback.
- Impact on other modules / phases: `game` only.

## SCR-983: Character sheet and picker

- Date / milestone: 2026-12-23 / feedback wave.
- Status: implemented.
- Spec sections affected: 06-screens-and-editor.md §3, 04-scenario-format.md (`intro`).
- Change: the character sheet names colors in words, capitalizes values, drops the face line and
  says "Dress" for a dress; "NPC interactions" is now "Encounters". The picker orders Background,
  Your goal, Who you are and no longer shows "This level" (the `intro.level` text and the help
  cooldown). A chosen avatar is pictured beside "Random variant".
- Reason: human feedback.
- Impact on other modules / phases: `core` gains color names. `intro.level` is still accepted.

## SCR-984: Settings tabs; no units setting

- Date / milestone: 2026-12-23 / feedback wave.
- Status: implemented.
- Spec sections affected: 03-data-model.md §5, 06-screens-and-editor.md §2.
- Change: "Graphics and display" is "Display", "Language model" is "LLM API", `ui.units` is removed
  (nothing read it; a stored value is ignored), and the Controls tab is one short line per control.
- Reason: human feedback.
- Impact on other modules / phases: settings schema only.

## SCR-985: The code sandbox check is removed

- Date / milestone: 2026-12-23 / feedback wave.
- Status: implemented.
- Spec sections affected: 01-requirements.md §7.
- Change: Diagnostics no longer has Check 3 (spike SP-5). The sandboxed code runner stays; the
  content validator uses it.
- Reason: human asked.
- Impact on other modules / phases: `app` diagnostics and `tools/spikes`.

## SCR-1030: Objectives and tasks are tracked on screen

- Date / milestone: 2026-12-23 / feedback wave.
- Status: implemented.
- Spec sections affected: 09-ui-style-guide.md §4.
- Change: under the player block a tracker shows today's objectives as bars (limits only once
  broken, bonus goals not at all) and the open epics and tasks by name. Clicking it opens the task
  list. A button beside the minimap's hides and shows it. The menu line reads **Tasks (n)**, n
  being the open tasks.
- Reason: human asked not to have to reopen the task list to know what to do.
- Impact on other modules / phases: `game` only. No data format changes.

## SCR-1031: A new meeting invitation is marked

- Date / milestone: 2026-12-23 / feedback wave.
- Status: implemented.
- Spec sections affected: 09-ui-style-guide.md §4.
- Change: while an invitation waits that is not answered, not opened in the Inbox and not seen in
  the Calendar, **!** stands beside **Calendar** in the menu and on the Menu button. The Calendar
  names the invitations still waiting in the Inbox.
- Reason: human asked for new meetings to be marked.
- Impact on other modules / phases: `game` only.

## SCR-970: Outlined facing arrows and clean wall joints

- Date / milestone: 2026-12-23 / feedback wave.
- Status: implemented.
- Spec sections affected: 07-world-rendering-camera.md.
- Change: The arrow under every person is an outline, partly see-through. Wall ends and column tops are kept off the faces they met, ending the flicker at wall joints.
- Reason: human asked for it.
- Impact on other modules / phases: `render` only.

## SCR-971: Door borders show what the player knows of a lock

- Date / milestone: 2026-12-23 / feedback wave.
- Status: implemented.
- Spec sections affected: 07-world-rendering-camera.md.
- Change: A locked door the player has come across has a red border, green once unlocked.
- Reason: human asked for it.
- Impact on other modules / phases: `render`, `game`.

## SCR-972: Stairs and elevator icons show access, and are the target

- Date / milestone: 2026-12-23 / feedback wave.
- Status: implemented.
- Spec sections affected: 07-world-rendering-camera.md; 08-simulation-movement.md.
- Change: The icon ring turns green or red once the player has reached the landing. The icon itself, where it is drawn clear of the steps, now counts as the connector for reach and clicks.
- Reason: human asked for it.
- Impact on other modules / phases: `world` (connector spot), `sim`, `render`, `game`.

## SCR-973: Target ring and dotted path for walks

- Date / milestone: 2026-12-23 / feedback wave.
- Status: implemented.
- Spec sections affected: 07-world-rendering-camera.md.
- Change: Every click or map walk shows its destination and a faint dotted path, also walks that end at stairs.
- Reason: human asked for it.
- Impact on other modules / phases: `render`, `game`.

## SCR-974: Window doors

- Date / milestone: 2026-12-23 / feedback wave.
- Status: implemented.
- Spec sections affected: 04-scenario-format.md; blueprint spec; 07-world-rendering-camera.md.
- Change: New blueprint connection kind `window-door`: a single door with a window. The room behind shows through even when locked.
- Reason: human asked for it.
- Impact on other modules / phases: Blueprint schema gains an enum value; `BuildingSpec` doors gain `glazed`. Older files are unchanged.

## SCR-975: Door colors

- Date / milestone: 2026-12-23 / feedback wave.
- Status: implemented.
- Spec sections affected: 04-scenario-format.md; building-finishes schema.
- Change: Finishes take `defaultDoorColor` and `doorColors`.
- Reason: human asked for it.
- Impact on other modules / phases: Optional fields; older files are unchanged.

## SCR-976: Wandering coworkers

- Date / milestone: 2026-12-23 / feedback wave.
- Status: implemented.
- Spec sections affected: 04-scenario-format.md; setup schema.
- Change: A coworker placement may set `wander` to stroll about their own room.
- Reason: human asked for it.
- Impact on other modules / phases: Optional field; older files are unchanged.

## SCR-990: Less text on Play and the Scenario Inspector

- Date / milestone: 2026-12-22 / testing feedback.
- Status: implemented.
- Spec sections affected: 06-screens-and-editor.md §3 and §4.
- Change: neither screen has an introduction above its table; what the Inspector's said is in the
  scenario map (the Help popup), which the Inspector now opens too. The Inspector gains **Open to
  Play**. Its Blueprint column shows the building's name. **Location** is renamed **Storage** and
  shows, on both screens, only while the list has a user scenario.
- Reason: human asked for it.
- Impact on other modules / phases: `app` only.

## SCR-991: Hold to delete or reset

- Date / milestone: 2026-12-22 / testing feedback.
- Status: implemented.
- Spec sections affected: 05-gameplay.md (calendar), 06-screens-and-editor.md, 09-ui-style-guide.md.
- Change: deleting a scenario or a meeting and resetting stored data, EP or PP take a 2 second hold,
  with a bar filling the button, instead of a second click.
- Reason: human asked for it.
- Impact on other modules / phases: a shared `HoldButton` in `ui`.

## SCR-992: Built-in levels in each game's tab

- Date / milestone: 2026-12-22 / testing feedback.
- Status: implemented.
- Spec sections affected: 06-screens-and-editor.md §5; replaces the **Built in** tab of SCR-760.
- Change: Library → Minigames has a tab for every game. The built-in levels are read and played there;
  the **Built in** tab is gone. The levels stay shared by all scenarios and in the game.
- Reason: human asked why there was a separate tab.
- Impact on other modules / phases: `app` only. No data format changes.

## SCR-993: Meeting Memory always starts with Start

- Date / milestone: 2026-12-22 / testing feedback.
- Status: implemented.
- Spec sections affected: 05-gameplay.md §7.
- Change: every level shows **Start** before the cards, not only those with a first look, and the
  clock runs from Start rather than from the first flip.
- Reason: human saw that only some levels had it.
- Impact on other modules / phases: none.

## SCR-1020: Auto play planner

- Date / milestone: 2026-12-23 / testing feedback.
- Status: proposed (the planner is in; its controls follow).
- Spec sections affected: new docs/autoplay.md; 05-gameplay.md when the controls land.
- Change: a planner that says the best next step of a run and can play it, and a rehearsal of the
  week that finds tasks to leave for a later day. No scenario format changes.
- Reason: human asked for auto play and hints.
- Impact on other modules / phases: `workweek` and `game`; nothing in the game calls it yet.

## SCR-1021: Text bubbles fit their text

- Date / milestone: 2026-12-23 / testing feedback.
- Status: implemented.
- Spec sections affected: 06-screens-and-editor.md (chat bubbles).
- Change: speech and thought bubbles over heads are only as wide as their text, with little room
  around it, and the text is centered. The chat's character limit and the wrapping width stay.
- Reason: human asked.
- Impact on other modules / phases: `render` only.

## SCR-960: Popups keep between the player's stats and the clock

- Date / milestone: 2026-12-23 / feedback wave.
- Status: implemented.
- Spec sections affected: 09-ui-style-guide.md (§3, §4).
- Change: in a run every dialog, window, map and menu starts below the avatar and stat box, ends
  above the clock bar at the latest and scrolls inside. Outside a run a dialog keeps between the top
  bar and the version bar, which now stays at the bottom of the window. Toasts stack without
  reaching the minimap. The main menu's QR code moves to the top right with the address under it.
- Reason: human feedback.
- Impact on other modules / phases: new dialogs get the bounds from `play__dialog`,
  `computer__screen` or `ui-modal`.

## SCR-961: Tighter phone layout, and 100 % is the default UI scale

- Date / milestone: 2026-12-23 / feedback wave.
- Status: implemented.
- Spec sections affected: 09-ui-style-guide.md (§6), 03-data-model.md (`ui.scale`).
- Change: `ui.scale` defaults to `100` instead of `auto`; on a phone 100 % is the size that was
  shown as 80 % (SCR-861). Phones get one closer set of text sizes, less padding, controls from
  32 px instead of 40, a thinner clock bar and an unshrunk main menu. iOS no longer enlarges text
  or zooms into a focused field.
- Reason: human feedback on iPhone.
- Impact on other modules / phases: stored settings keep their value.

## SCR-977: The player's color follows the leading social capital

- Date / milestone: 2026-12-23 / feedback wave.
- Status: implemented.
- Spec sections affected: 07-world-rendering-camera.md.
- Change: the player's arrow, target ring and dotted path start in the neutral color and take the color of the highest social capital from the first change on; ties stay with the earlier one.
- Reason: human asked for it.
- Impact on other modules / phases: the run snapshot keeps the leader; `render`, `game`, `workweek`.

## SCR-1060: Every room of Launch Week has a purpose

- Date / milestone: 2026-12-23 / feedback wave.
- Status: implemented.
- Spec sections affected: none of the format; the design in `scenario-designs/launch-week.md`.
- Change: extra errands start or end in the rooms that had no part in the week, and eight of them hold something small to read. A test checks that every room has a reason to visit it.
- Reason: human asked; empty rooms make exploring feel pointless.

## SCR-1050: Objects offer minigames

- Date / milestone: 2026-12-23 / feedback wave.
- Status: implemented.
- Spec sections affected: 04-scenario-format.md (Objects with games), 05-gameplay.md (§7),
  `setup.v3.schema.json` (`objectTasks`, optional).
- Change: a placed furnishing can offer a minigame: one rewarded game a day that pays EP only, and
  unlimited practice. Two older rules change: a task can now start from an object as well as from
  the Inbox or a coworker, and practice can be replayed freely. A rewarded game still cannot be
  replayed after Abandon.
- Reason: human request.
- Impact on other modules / phases: files without `objectTasks` are unchanged; older builds reject
  files that have it. Object games are kept apart from tasks, so task lists and objectives ignore
  them.

## SCR-1051: Built-in models for the games

- Date / milestone: 2026-12-23 / feedback wave.
- Status: implemented.
- Spec sections affected: 04-scenario-format.md (Objects with games).
- Change: `modelKey` `game-<name>` on a furnishing shows one of ten GLB models built into the app.
  An unknown `game-` key is a scenario problem.
- Reason: human request (a model for each minigame); built in so that any scenario, including one
  written by an AI, can use them.
- Impact on other modules / phases: about 220 kB in the built file.

## SCR-1052: Object dialog

- Date / milestone: 2026-12-23 / feedback wave.
- Status: implemented.
- Spec sections affected: 05-gameplay.md (§7, §10).
- Change: using such an object opens its picture, a line of its own, Play and Practice. It carries
  "!" while today's game is not started and "?" while it is under way.
- Reason: human request.
- Impact on other modules / phases: none.

## SCR-1022: Auto play and hints

- Date / milestone: 2026-12-23 / testing feedback.
- Status: implemented.
- Spec sections affected: 05-gameplay.md (help, records); docs/autoplay.md.
- Change: the task list offers Auto play and Hint. Auto play walks the week and passes every
  dialog except the day results; moving or clicking stops it. A run that used it earns no EP and
  sets no records. A hint says the next step, marks the place and costs a help. While auto play
  runs the character thinks built-in lines.
- Reason: human asked.
- Impact on other modules / phases: the run keeps an `autoplayed` flag in its snapshot. No
  scenario format changes.

## SCR-1061: Lines of one day

- Date / milestone: 2026-12-23 / feedback wave.
- Status: implemented.
- Spec sections affected: doc 04 (things of one day), dialogue bank schema.
- Change: a line of a line pool may have `days`. It is said on these days only, before the pool's other lines. Launch Week uses it for greetings that hint at something to see.
- Reason: human approved overheard hints that turn out to be true.
- Impact on other modules / phases: none; lines without `days` work as before.

## SCR-1062: Pictures and decorations of one day

- Date / milestone: 2026-12-23 / feedback wave.
- Status: implemented.
- Spec sections affected: doc 04 (things of one day), picture layout and furnishing layout schemas.
- Change: a picture or a furnishing that is not solid may have `days`. It is drawn, marked, mapped and readable on these days only. Two pictures may share a spot on different days.
- Reason: human approved rooms that change during the week.
- Impact on other modules / phases: the renderer and the maps are told the day. Solid furnishings stay all week, so paths never change.

## SCR-1063: Insights in work talks

- Date / milestone: 2026-12-23 / feedback wave.
- Status: implemented.
- Spec sections affected: doc 04 (things of one day), doc 05 §8, dialogue bank schema.
- Change: a prompt may have an `insight`, a fourth answer for a player who has looked at a picture. Until then the dialog says that a look around could give a better answer. It works in meetings too.
- Reason: human approved knowledge that pays off.
- Impact on other modules / phases: the pictures a player has read are kept in save points; older saves have none. The dialogue bank now also uses the pictures.

## SCR-1064: Objects with minigames in Launch Week

- Date / milestone: 2026-12-23 / feedback wave.
- Status: implemented.
- Spec sections affected: none of the format; the design in `scenario-designs/launch-week.md`.
- Change: ten objects, one per minigame, stand in rooms off the main story. They get harder during the week and pay 1 to 3 EP once a day.
- Reason: human asked for a variety of practice games throughout the building.
- Impact on other modules / phases: none.

## SCR-1065: Pocket toys in Launch Week

- Date / milestone: 2026-12-23 / feedback wave.
- Status: implemented.
- Spec sections affected: none of the format; the design in `scenario-designs/launch-week.md`.
- Change: one set of collectibles, each with a picture, a hint and flavor text, and an ending line for the whole set.
- Reason: human wanted something to look for that lasts beyond one run.
- Impact on other modules / phases: none.

## SCR-1066: Launch Week's own look in minigames

- Date / milestone: 2026-12-23 / feedback wave.
- Status: implemented.
- Spec sections affected: none of the format; the design in `scenario-designs/launch-week.md`.
- Change: the company logo behind every minigame, and a title and a line of its own for each game the week uses.
- Reason: human wanted minigames that fit the scenario.
- Impact on other modules / phases: none.

## SCR-1040: Task goals on the maps
- Date / milestone: 2026-12-23, human feedback.
- Status: implemented-pending-spec
- Spec sections affected: 07-world-rendering-camera.md §8; SCR-031 (symbols in explored rooms).
- Change: the minimap and full map show a "?" ("Task goal" in the legend) on everything that has a
  "?" overhead, on any floor, explored or not. A floor button with a goal carries a "?", and the
  minimap shows a corner badge with an arrow toward goals on other floors. "Test: Locked floors"
  adds a coworker to meet on the locked floor 2.
- Reason: human wants goals visible as in a role-playing game.
- Impact on other modules / phases: game and ui. No data format change; floors behind a task use the
  existing `reward.unlock`, and the softlock check already covers task goals.

## SCR-1041: Silhouette for floors not yet visited
- Date / milestone: 2026-12-23, human feedback.
- Status: implemented-pending-spec
- Spec sections affected: 07-world-rendering-camera.md §8; replaces the "Undiscovered" text of SCR-350.
- Change: an unvisited floor's full map shows its outline and task goals only, with nothing to
  click.
- Reason: human request.
- Impact on other modules / phases: game.

## SCR-962: Minigames fit the smaller game window on phones

- Date / milestone: 2026-12-23 / feedback wave.
- Status: implemented.
- Spec sections affected: 05-gameplay.md (§7, window layout).
- Change: with the popup bounds of SCR-960 a game window is lower. On a sideways phone it has a
  thinner title bar and margins, Inbox Sort's two buttons sit under the belt, and Meeting Memory's
  cards are sized by the height. On a small upright phone board cells may be smaller than 32 px.
- Reason: every minigame must play without scrolling on a phone.
- Impact on other modules / phases: styles only.

## SCR-1000: The Menu's windows are apps on the computer

- Date / milestone: 2026-12-23 / testing feedback.
- Status: implemented.
- Spec sections affected: 06-screens-and-editor.md (computer), 08-simulation-movement.md (keys).
- Change: under a line on the computer's desktop are Map, Tasks, Calendar, People and Me, the same windows as the Menu's, so each can be read while the clock is held. The Menu's "Character" is now "Me", and Map and Me have the frame of the others. No app has a Back button: × and Esc leave an app for the desktop, and the desktop for the game. "Go here" on the map and Teleport in the calendar close the computer. AI Chat without an LLM says "No LLM API" under its name.
- Reason: human asked.
- Impact on other modules / phases: `game` only.

## SCR-1001: A company picture behind the desktop

- Date / milestone: 2026-12-23 / testing feedback.
- Status: implemented.
- Spec sections affected: 04-scenario-format.md (picture layout).
- Change: the picture layout takes an optional `desktopImageId`, an image of the image bank shown faintly behind the computer's desktop. Without one the desktop shows a plain "9to5" mark. Launch Week and the Full Scenario Test set it.
- Reason: human asked.
- Impact on other modules / phases: picture layout schema gains an optional field; old files load unchanged.

## SCR-1002: Sounds of the computer and the windows

- Date / milestone: 2026-12-23 / testing feedback.
- Status: implemented.
- Spec sections affected: 06-screens-and-editor.md.
- Change: opening a computer app sounds like a mouse double click; opening a Menu window and clicking a tab or switch in a window sounds like a soft keyboard key. Both follow the sound effects volume and are not set by a scenario's sound layout.
- Reason: human asked.
- Impact on other modules / phases: none; no data format changes.

## SCR-1003: Trivia help grays answers out

- Date / milestone: 2026-12-23 / testing feedback.
- Status: implemented.
- Spec sections affected: 05-gameplay.md.
- Change: the wrong answers removed by Task Help stay in place, grayed out, and cannot be picked.
- Reason: human asked.
- Impact on other modules / phases: `game` only.

## SCR-1004: Song progress on the music player

- Date / milestone: 2026-12-23 / testing feedback.
- Status: implemented.
- Spec sections affected: 06-screens-and-editor.md.
- Change: a line between the track's name and the player's buttons fills from left to right as the song plays. It has no times and cannot be dragged.
- Reason: human asked.
- Impact on other modules / phases: `app` only.

## SCR-1010: A door that opens when a task is accepted

- Date / milestone: 2026-12-23 / new-player feedback.
- Status: implemented.
- Spec sections affected: 04-scenario-format.md (access.json), 05-gameplay.md §6, the access schema.
- Change: a locked door may name a task in `unlocksOnAccept`. Accepting it unlocks the door for the
  run; so does the deadline of the task's first offer. Only tasks offered by mail or by a coworker
  count. The softlock check knows this kind of opening, and the computer's mark pulses while a door
  waits for a mail task. Launch Week's desk room uses it for "Say hello to Nell".
- Reason: human asked; a new player who walked away without accepting a task was lost.
- Impact on other modules / phases: access schema gains an optional field and now uses the task
  bank; old files load unchanged.

## SCR-1070: Collectibles hidden in the building

- Date / milestone: 2026-12-23 / feedback wave.
- Status: implemented.
- Spec sections affected: 04-scenario-format.md (Collectibles), 05-gameplay.md §12.
- Change: a new optional Manifest element `9to5-collectibles` (sets of items with a hint, a flavor
  text, a picture and a place); an ending condition `collection`; an optional `itemImageId` on a
  fetch activity. A new test scenario, "Test: Collectibles and discovery".
- Reason: human asked for reasons to explore.
- Impact on other modules / phases: schemas, checks, Create from AI, editor, renderer, inventory.

## SCR-1071: Collectibles are a record across runs

- Date / milestone: 2026-12-23 / feedback wave.
- Status: implemented.
- Spec sections affected: 05-gameplay.md §12, 03-data-model.md (scenario progress `found`).
- Change: scenario progress keeps the ids ever found, saved at once. The Play lobby has a
  Collectibles column, the Reset tab clears it, and moving a scenario to disk carries it.
- Reason: human: finding a new one should be meaningful.
- Impact on other modules / phases: progress files gain an optional field; old ones load.

## SCR-1072: Exploring rooms pays EP and fills a bar per floor

- Date / milestone: 2026-12-23 / feedback wave.
- Status: implemented.
- Spec sections affected: 05-gameplay.md §12.
- Change: 1 EP per newly entered room, 5 EP per full floor, a bar and shaded unvisited rooms on the
  full map.
- Reason: human liked a discovery bar tracked on the map.
- Impact on other modules / phases: a run's EP now includes this.

## SCR-1053: A scenario's own words in minigames

- Date / milestone: 2026-12-23 / feedback wave.
- Status: implemented.
- Spec sections affected: 04-scenario-format.md, 05-gameplay.md (§7), `setup.v3.schema.json`
  (`minigameText`, optional).
- Change: a title and one line per game, shown above the board wherever the game is played.
- Reason: human request (scenario-specific minigames).
- Impact on other modules / phases: none without the field.

## SCR-1054: The company logo behind minigames

- Date / milestone: 2026-12-23 / feedback wave.
- Status: implemented.
- Spec sections affected: 04-scenario-format.md, 05-gameplay.md (§7), `setup.v3.schema.json`
  (`minigameLogo`, optional).
- Change: a variant can show the desktop's picture faintly behind every minigame. One logo setting
  (`desktopImageId`, SCR-1001) serves both.
- Reason: human request.
- Impact on other modules / phases: none without the field.

## SCR-1090: Compact controls on phones

- Date / milestone: 2026-12-23 / feedback wave.
- Status: implemented.
- Spec sections affected: 09-ui-style-guide.md (phones). Supersedes the 32 px tap targets of SCR-961.
- Change: on phones controls are at least 24 px (close buttons 26 px) with less padding, the minimap's
  buttons are 24 px, each task in the task list is a block instead of a table row on upright phones, and the clock bar stops short of the right edge.
- Reason: human request (still too much padding on a real phone).
- Impact on other modules / phases: smaller tap targets. Not tested on real iOS.

## SCR-1091: The map's floors are always a dropdown

- Date / milestone: 2026-12-23 / feedback wave.
- Status: implemented.
- Spec sections affected: 07-world-rendering-camera.md (full map). Supersedes the floor buttons of SCR-771.
- Change: any building with two floors or more has a floor dropdown, without status dots.
- Reason: human request.
- Impact on other modules / phases: the segmented control lost its unused dot and badge. The user
  manual is updated with the end-of-wave refresh.

## SCR-1092: Less text

- Date / milestone: 2026-12-23 / feedback wave.
- Status: implemented.
- Spec sections affected: none.
- Change: the main menu has no tagline; the map's explore bar is labeled "Explored" only; the notice
  for a new room reads "Found <room>: +N EP." instead of "New room"; the lobby's "Just Play" button
  reads "Random play".
- Reason: human request.
- Impact on other modules / phases: none.

## SCR-1120: Collectible and minigame sounds

- Date / milestone: 2026-12-23 / testing feedback.
- Status: implemented.
- Spec sections affected: 05-gameplay.md, 06-screens-and-editor.md.
- Change: picking up a collectible plays a rising sparkle on a first find and a short pop on a find made before. Every minigame, Sudoku included, sounds what the player does: starting, tapping, sliding, snapping into place, right and wrong. They join the interface's sounds (SCR-1002): they follow the sound effects volume and are not set by a scenario's sound layout. The editor's minigame preview stays silent.
- Reason: human asked.
- Impact on other modules / phases: none; no data format changes.

## SCR-1121: Picking up a task item is heard and told

- Date / milestone: 2026-12-23 / testing feedback.
- Status: implemented.
- Spec sections affected: 05-gameplay.md.
- Change: picking up any task item plays a sound and shows the notice "You picked up: …", whether the player or auto play picked it up. It follows the sound effects volume.
- Reason: human asked.
- Impact on other modules / phases: none; the run gains an `onPickedUp` listener.

## SCR-1100: Auto play works only for the objectives

- Date / milestone: 2026-12-23 / feedback wave.
- Status: implemented.
- Spec sections affected: 05-gameplay.md (auto play and hints).
- Change: auto play and hints no longer collect every point. They do what the objectives, bonus
  goals and each day's main tasks need, and leave out other tasks and the games of objects. The
  button reads "Auto play" and asks to confirm on a run's first start.
- Reason: human request.
- Impact on other modules / phases: a week played by auto play ends with fewer points.

## SCR-1110: A game speed setting replaces the day length

- Date / milestone: 2026-12-23 / feedback wave.
- Status: implemented.
- Spec sections affected: 03-data-model.md (settings), 05-gameplay.md, 06-screens-and-editor.md.
- Change: `game.dayLengthMinutes` (1–60) is replaced by `game.speed` (five steps, ×0.6 to ×1.4,
  default normal). The factor scales the whole world's time, not only the clock, and can be changed
  in a run. A stored day length is dropped, so those players start at normal.
- Reason: human request; a faster clock without faster walking could make a scenario impossible.
- Impact on other modules / phases: none on scenarios.

## SCR-1111: Coworkers greet each other

- Date / milestone: 2026-12-23 / feedback wave.
- Status: implemented.
- Spec sections affected: 04-scenario-format.md (greeting coworkers), 05-gameplay.md.
- Change: bubble-only hellos between coworkers, from the greeting pools, by first name.
- Reason: human request.
- Impact on other modules / phases: none on data formats.

## SCR-1122: The audio preview lists music and sounds apart

- Date / milestone: 2026-12-23 / testing feedback.
- Status: implemented.
- Spec sections affected: 06-screens-and-editor.md.
- Change: Library → Audio → Preview lists music and sounds separately, both for the scenario's clips and the built-in ones. Every clip with a file shows its length and size. The game's own window, pickup and minigame sounds are listed too.
- Reason: human asked.
- Impact on other modules / phases: none; no data format changes.

## SCR-1093: The game windows follow light or dark mode

- Date / milestone: 2026-12-23 / feedback wave.
- Status: implemented.
- Spec sections affected: 09-ui-style-guide.md (color).
- Change: Tasks, Inbox, Calendar, People, the computer's desktop and Help! take the device's light or
  dark mode, like the menus and Settings. They were always white. Title bars and minigame pieces keep
  their own colors.
- Reason: human request (menu and Settings differed on an iPhone in dark mode).
- Impact on other modules / phases: manual screenshots are retaken with the end-of-wave refresh.

## SCR-1140: Big-headed, more detailed people

- Date / milestone: 2026-12-23 / feedback wave.
- Status: implemented.
- Spec sections affected: 07-world-rendering-camera.md (§4).
- Change: people have a larger head on shorter legs, rounded bodies, hands, shoes and a modelled
  face. The HUD and dialog portraits are drawn to match, with a thin line around the person so
  pale hair and clothes show on the white. The look fields are unchanged.
- Reason: human request; the human picked this option from three mock-ups.
- Impact on other modules / phases: none on scenarios or saved data.

## SCR-1170: Two menu tracks by Claude

- Date / milestone: 2026-12-23 / feedback wave.
- Status: implemented.
- Spec sections affected: 04-scenario-format.md (music and sound), 06-screens-and-editor.md.
- Change: the menu playlist gains "Paper Trail" and "Window Seat", credited to Claude, under the
  ids `game-paper-trail` and `game-window-seat`. They follow the main menu music brief and are
  synthesized by `tools/make-music.mjs`. SCR-821 had all music coming from other AIs.
- Reason: human request.
- Impact on other modules / phases: the built file grows by about 2.5 MB.

## SCR-1130: Leaving a run asks first

- Date / milestone: 2026-12-23 / feedback wave.
- Status: implemented.
- Spec sections affected: 05-gameplay.md §1.
- Change: going back during a scenario run asks "Leave this run?" (Leave anyway, Stay) and holds the
  game; closing or reloading the tab brings up the browser's own question. iOS Safari has no such
  question for a closed or reloaded tab.
- Reason: human feedback; a stray Back lost the run.
- Impact on other modules / phases: `app`, `game` (a `held` prop on the play screen).

## SCR-1131: A window door shows only a little of its room

- Date / milestone: 2026-12-23 / feedback wave.
- Status: implemented.
- Spec sections affected: 04-scenario-format.md; 07-world-rendering-camera.md (replaces the part of
  SCR-974 that showed the whole room).
- Change: a room with a window door hides like any other, except for a wedge seen from the door.
  Looking through it no longer marks the room explored.
- Reason: human feedback; Launch Week's kitchen was visible from outside.
- Impact on other modules / phases: `world` geometry, `render`, `game`; no data format change.

## SCR-1132: An offer says it opens a door

- Date / milestone: 2026-12-23 / feedback wave.
- Status: implemented.
- Spec sections affected: 05-gameplay.md §6.
- Change: the offer of a task named in a locked door's `unlocksOnAccept` says "Accepting it unlocks
  the door."
- Reason: human asked for it (Launch Week, "Say hello to Nell").
- Impact on other modules / phases: `workweek`, `game`.

## SCR-1190: Mail icon instead of the mail line

- Spec sections affected: 05-gameplay.md §3, 09-ui-style-guide.md.
- Change: an envelope with a dot while mail is unread, right of the player's bars and in the task
  list's title bar, replaces the "unread" line at the bottom. It does not open the mail.
- Reason: human asked for it (the line sat in an odd place on an iPhone).
- Impact on other modules / phases: `game`.

## SCR-1191: Collectibles have their own tab

- Spec sections affected: 05-gameplay.md, 06-screens-and-editor.md.
- Change: the character sheet's Collectibles tab holds the sets; Inventory keeps what is carried and
  the log. The tab is left out where a scenario has no collectibles.
- Reason: human asked for it.
- Impact on other modules / phases: `game`.

## SCR-1192: Phone notices at the bottom right; floor on the minimap; joystick bottom left

- Spec sections affected: 07-world-rendering-camera.md §8, 09-ui-style-guide.md.
- Change: phones show notices bottom right above the clock, not at the top. The block over the minimap
  names only the room; the floor is inside the minimap's frame. The joystick sits above Menu.
- Reason: human asked for it.
- Impact on other modules / phases: `game`.

## SCR-1193: Social capital shows results only

- Spec sections affected: 05-gameplay.md.
- Change: the coworker dialog no longer prints the range behind a social capital result. Ranges
  still decide the result.
- Reason: human asked for it ("adds too much text").
- Impact on other modules / phases: `game`, `workweek`.

## SCR-1210: Gender and greeting voice for every person

- Spec sections affected: 04-scenario-format.md ("Music and sound", avatars), 05-gameplay.md.
- Change: `person` (avatars and people bank) takes optional `gender` and `voice`. Eight built-in
  voices made with ElevenLabs. Without a `voice` a random one of the gender plays each time; a
  layout's `greetings.people` and own shared clips still count. The built-in low, mid and high
  greetings are neutral. Launch Week moves its voices from `cfg/sounds.json` to its people.
- Reason: human asked for it.
- Impact on other modules / phases: `core`, `workweek`, `game`, `app`.

## SCR-1211: When voices are heard

- Spec sections affected: 05-gameplay.md.
- Change: coworkers are heard greeting the player, greeting each other in the player's room, and
  when clicked; the avatar on sending a chat message and when picked in the start popup.
- Reason: human asked for it. Only the same room, so that a busy floor stays quiet.
- Impact on other modules / phases: `game`, `app`.

## SCR-1212: ElevenLabs voices kept apart from the MIT license

- Spec sections affected: 04-scenario-format.md ("Music and sound").
- Change: the eight ElevenLabs clips live in `src/game/sound/builtin/elevenlabs/` with a NOTICE:
  outside the MIT license, to be removed for commercial use. Without the folder the build works and
  those voices fall back to the wordless ones.
- Reason: human asked for it; the clips are from the free plan (non-commercial, credit required).
- Impact on other modules / phases: `game`, `workweek`.

## SCR-1240: Voices easy to hear and set

- Spec sections affected: 04-scenario-format.md, 06-screens-and-editor.md.
- Change: the start popup plays the preselected avatar as it opens; the avatar editor shows Voice
  above Looks with a Play voice button, which also plays a random voice. These previews use an audio
  element, as the Sounds tab does.
- Reason: human could not find the fields or hear the avatar.
- Impact on other modules / phases: `app`.

## SCR-1241: Visualize view for People

- Spec sections affected: 06-screens-and-editor.md.
- Change: Library → People opens in a view of each coworker's figure, portrait, title, personality
  and manner, with Gender, Greeting and Play voice.
- Reason: human asked for a preview.
- Impact on other modules / phases: `app`.

## SCR-1250: Four more menu tracks, menu music at 80 kbps

- Date / milestone: 2026-12-23 / feedback wave.
- Status: implemented.
- Spec sections affected: 04-scenario-format.md (music and sound).
- Change: the menu playlist gains "Coffee Before the Elevator" and "The Door Ajar" (ChatGPT), "Ink
  and Morning Light" and "Arrival at Desk Four" (Gemini), ten tracks in all. Every menu track is now
  stored at 80 kbps stereo, down from 96, and the silence at the ends of the two new Gemini tracks
  is trimmed.
- Reason: human request. At 96 kbps ten tracks would take the built file past its 25 MB budget.
- Impact on other modules / phases: the built file grows by about 4.4 MB.

## SCR-1220: Mail icon and tracker button left of the avatar

Asked by human, 2026-12-23. The mail icon moves from the right of the stat bars to the left of the
avatar, and the tracker's show/hide button moves from the camera buttons to under it, on every
screen size. On phones the player block grows to the height of the two 24 px targets (50 px on
screen). The camera buttons are two by two there again. The Tasks window no longer shows a mail icon
(asked by human the same day).

## SCR-1221: Auto play banner over the clock; no click hint while auto play runs

Asked by human, 2026-12-23. The auto play and hint banner is centered over the clock bar on every
screen size (on wide screens it stood right of center). While auto play runs, the bar that says
what to click is not shown; with a hint, the banner stands above it. The Auto play and Hint buttons
are the same height.

## SCR-1222: One-line status bar; N/A for no collectibles

Asked by human, 2026-12-23. The status bar stays one line high; spare height under a short screen
such as the main menu is left blank. The Play table's Collectibles cell says "N/A" for a scenario
without collectibles.

## SCR-1270: The built file may be up to 35 MB

- Date / milestone: 2026-12-23 / feedback wave.
- Status: implemented.
- Spec sections affected: 01-requirements.md, 10-quality-testing-ci.md, ADR-002.
- Change: the size budget for `9to5.html` goes from 25 MB to 35 MB, for now.
- Reason: human request.
- Impact on other modules / phases: only the build check.

## SCR-1280: The web version downloads its songs when they play

Asked by human, 2026-12-23. The page published on GitHub Pages is built with `vite build --mode web`.
Sound files over 200 KB (the menu tracks and long floor music such as Launch Week's theme) are in
`audio/` beside the page instead of inside it; short sounds and voices stay inside. The menu shows before
any song has loaded; only the first may load behind it, and the next is downloaded while one plays. A scenario's floor music
is downloaded when its run starts. A song that cannot be downloaded is passed over in the menu and
silent in a run. Copying or exporting a shipped scenario downloads its songs first, and fails with a
message rather than leave them out. `media-src` allows the page's own site in this build only. The
single file (local build and CI artifact) is unchanged and needs no network.

## SCR-1290: Perks bought with EP, set by a Perks element

- Date / milestone: 2026-12-23 / perk tree.
- Status: implemented.
- Spec sections affected: 03-data-model.md, 04-scenario-format.md, 05-gameplay.md, schemas.
- Change: a variant may name `config.perks` (`9to5-perks`). Perks are bought with banked EP,
  equipped one per tier and change the run's rules. The first eight need no new controls in the
  building; movement, map and coworker perks follow. A scenario without the element plays as
  before. Progress keeps the perks owned and equipped, and the Data wipe removes them.
- Reason: human request (design settled in the perk tree design doc).
- Impact on other modules / phases: package and variant schemas, editor element list, Play.

## SCR-1291: Perks column, tree popup and finish bonus; scenario settings dialog removed

- Date / milestone: 2026-12-23 / perk tree.
- Status: implemented.
- Spec sections affected: 05-gameplay.md, 06-screens-and-editor.md.
- Change: the Play table's Settings column becomes Perks. The dialog with Skills and Reset is gone;
  EP, PP, collectibles and perks are wiped only in Settings > Data. The start popup equips perks and
  the character sheet shows them. A finished week banks 20 % of its EP on top.
- Reason: human request.
- Impact on other modules / phases: progress of a scenario on disk is wiped by deleting its
  `.progress.json`.

## SCR-1300: The other twelve perks

- Date / milestone: 2026-12-23 / perk tree.
- Status: implemented.
- Spec sections affected: 05-gameplay.md, 06-screens-and-editor.md, 08-simulation-movement.md,
  schemas.
- Change: all twenty perks exist. Teleports from the map, a Walk there button in the People
  directory, a map star for unfound collectibles, bonus minigame time, faster walking, doors that
  stay open and chat through walls. Locked buttons name the perk that unlocks them. Launch Week
  sells every perk. A best PP is kept with the names of the run's perks.
- Reason: human request.
- Impact on other modules / phases: progress (`best.perks`), Launch Week variant config.

## SCR-1310: Coworkers edited visually, with ids that carry their references

- Date / milestone: 2026-12-23 / feedback wave.
- Status: implemented.
- Spec sections affected: 06-screens-and-editor.md §5.
- Change: the People bank's Visualize view edits every field avatars have, except strengths and
  weaknesses, and adds, duplicates and deletes people. Changing a person's id rewrites every
  `personId` that names it in the scenario's files. A person a file names cannot be deleted.
- Reason: human request.
- Impact on other modules / phases: none on data formats. References are found by the `personId`
  key in every file, not by the schemas' `x-uses`, which the social question and puzzle banks do not
  declare.

## SCR-1311: An icon on tabs that have a previewer

- Date / milestone: 2026-12-23 / feedback wave.
- Status: implemented.
- Spec sections affected: 06-screens-and-editor.md §5.
- Change: an element tab with a previewer or visual editor shows an eye. `scenarios/previewers.ts`
  lists them, and the sub-tabs come from it. The open scenario drops its "All scenarios" button and
  says under its name whether it is Test, Premade or User.
- Reason: human request.
- Impact on other modules / phases: a new previewer is registered in that file.

## SCR-1312: The three wordless greeting voices are removed

- Date / milestone: 2026-12-23 / feedback wave.
- Status: implemented.
- Spec sections affected: 04-scenario-format.md, "Music and sound".
- Change: `game-hello-low`, `-mid` and `-high` are gone. Files that name them still load and count as
  `random`. Without the ElevenLabs folder a greeting is text only, unless the scenario has voice clips.
- Reason: human request.
- Impact on other modules / phases: the voices' NOTICE, credits and schema descriptions.

## SCR-1320: The menu player shows what is really playing

Asked by human, 2026-12-23. When the browser blocks sound until the first click or key press, the
menu player shows Play instead of Pause, and the music starts at that click or key, or at the Play
key itself. It also shows Play when something outside the game pauses the music. Music the person
paused is not started again.

## SCR-1340: Unused importer and content-pack code removed
- Date / milestone: 2026-12-23
- Status: implemented-pending-spec
- Spec sections affected: doc 02 §3 (platform module), §4 (ports)
- Change: `CodeRunnerPort` and the grader port are gone. Storage no longer offers import profiles or
  content packs, and new databases have no store for either. Nothing the player sees changes.
- Reason: human request.
- Impact on other modules / phases: none; no screen used them.

## SCR-1350: The confirming hold takes 1 second

- Date / milestone: 2026-12-23 / feedback wave.
- Status: implemented.
- Spec sections affected: none; supersedes the 2 seconds of SCR-991.
- Change: every hold-to-confirm button (deleting a scenario or a meeting, resetting stored data, EP or
  PP) acts after 1 second.
- Reason: human request.
- Impact on other modules / phases: only `HoldButton`.

## SCR-1341: Saved-game format and the wasm permission removed
- Date / milestone: 2026-12-23
- Status: implemented-pending-spec
- Spec sections affected: doc 02 §7 (CSP)
- Change: storage no longer offers save slots and new databases have no store for them. The built
  file's content security policy no longer allows compiling WebAssembly. Nothing the player sees
  changes.
- Reason: human request.
- Impact on other modules / phases: none; no screen used either.

## SCR-1360: Limits on scenario files
- Date / milestone: 2026-12-23
- Status: implemented-pending-spec
- Spec sections affected: doc 02 §8, doc 04 (files of a scenario)
- Change: A model must hold all of its data and is at most 2 MB, and the game loads models without
  network access. PNG and JPEG pictures are at most 4096 pixels a side. A JSON file is at most 2 MB.
- Reason: human request (security review).
- Impact on other modules / phases: every shipped file is within the limits. A scenario of yours over
  a limit now lists the problem and does not play.

## SCR-1361: Remember key on this device
- Date / milestone: 2026-12-23
- Status: implemented-pending-spec
- Spec sections affected: doc 01 (NFR-SEC-02), doc 03 §5
- Change: `llm.rememberKey`, off by default. Off, the API key is kept only while the page is open. A
  key stored before this change stays stored, with the box ticked.
- Reason: human request.
- Impact on other modules / phases: none; the settings version is unchanged.

## SCR-1410: Social questions look like quiz questions

- Date / milestone: 2026-12-23 / feedback wave.
- Status: implemented.
- Spec sections affected: 05-gameplay.md (social capital).
- Change: a social question is laid out like a quiz question (bold question, lettered full-width
  choices). After answering, the question stays with the pick marked and the reply under it. Neither
  answer is marked right or wrong, and no ranges are shown.
- Reason: human asked.
- Impact on other modules / phases: `game` only.

## SCR-1411: Test scenarios ask for as little walking as possible

- Date / milestone: 2026-12-23 / feedback wave.
- Status: implemented.
- Spec sections affected: 04-scenario-format.md ("Test scenarios").
- Change: in the "Test: …" scenarios the people, objects and rewards a feature needs are in the
  starting room, unless leaving it is the feature (locked doors and floors, floor changes, walking
  coworkers, meetings). Both variants of Test: Objectives start in the west office.
- Reason: human asked.
- Impact on other modules / phases: shipped content only.

## SCR-1412: View buttons at the very top, room name in the minimap frame

- Date / milestone: 2026-12-23 / feedback wave.
- Status: implemented.
- Spec sections affected: 07-world-rendering-camera.md (camera), 09-ui-style-guide.md (HUD).
- Change: the top right buttons sit at the top edge. The room name moves from above them to the
  bottom of the minimap frame; with the minimap hidden it stays under the buttons.
- Reason: human asked.
- Impact on other modules / phases: `game` only.

## SCR-1330: Auto play also works on a social goal beside a Reputation goal

- Date / milestone: 2026-12-23 / difficulty measuring.
- Status: implemented.
- Spec sections affected: spec/autoplay.md.
- Change: on an "any N" day, when a goal being worked on is Reputation, the easiest social goal left
  is worked on too.
- Reason: Reputation comes from a few rolled answers. When they ran out short of the target, auto play
  chatted with nobody and failed Launch Week's Thursday in some runs.
- Impact on other modules / phases: auto play and hints only.

## SCR-1380: A welcome screen before the main menu

- Date / milestone: 2026-12-23
- Status: implemented
- Spec sections affected: doc 06 §1
- Change: opening the game at the main menu first shows "Welcome to Nine to Five" over a picture of
  the Launch Week team. Any click, tap or key goes on to the menu, and so starts the menu music;
  Escape, modifier keys and browser shortcuts do nothing. It shows once per load: a link to another
  screen or to a scenario skips it, and returning to the menu does not show it again.
- Reason: human request. A browser blocks sound until the first click or key, so this makes the music
  start the same way every time.
- Impact on other modules / phases: the app shell only; browser scripts that open the menu go past it.

## SCR-1420: PP Record with its details in a tooltip

- Date: 2026-12-23
- Spec sections affected: doc 01 (FR-PLY-01), doc 03, doc 06
- Change: the Play table's Record column is **PP Record**: one bold number and an info button listing
  the furthest day, the date, the character and the variant, all of the variant holding the best PP
  (the furthest day used to be the highest of any variant). `best.<variant>.character` is new and
  optional in the progress file.
- Reason: human request.
- Impact on other modules / phases: older progress files still load; their tooltip has no
  "Character" line.

## SCR-1421: Leave Work, in every scenario

- Date: 2026-12-23
- Spec sections affected: doc 05 §3 and §9
- Change: the "Go home" app is **Leave Work**, alone in the desktop's third row, shown in every
  scenario and grayed with a short reason while it cannot be used. The `goHome` key of the variants
  file keeps its name.
- Reason: human request.
- Impact on other modules / phases: none for data.

## SCR-1390: A reloaded morning puts back what the perks hold

- Date / milestone: 2026-12-23 / perk feedback.
- Status: implemented.
- Spec sections affected: spec/05-gameplay.md §1.
- Change: returning to a morning from the Saves tab or a scorecard showed none of the start room's
  symbols, lost Insider's map, kept Hold the door's doors open and could leave Help recharging. Each
  is now as it was that morning. A day save keeps the held doors and the Help cooldown.
- Reason: human bug report.
- Impact on other modules / phases: `RunSave.doors`, `RunSnapshot.helpFullAt`.

## SCR-1400: Perk screen with icons, an EP cap and equipping on Customize only

- Date / milestone: 2026-12-23, feedback
- Status: implemented
- Spec sections affected: 05 Perks and EP bank, 06 main menu and start popup
- Change: The tree shows large icons with names; descriptions of the pressed perk in a box under the scrolling
  tree. One button
  enables (+) or disables (−) a perk, with "+ All" and "- All"; equipping is a checkbox. The start popup only
  shows the three equipped perks. A help page explains perks. The EP pool, spent and unspent, is
  capped at the price of every offered perk. Perk names are title case; the locked tooltip reads
  "Unlocks with perk: X". Test: Perks pays the cap with its one task.
- Reason: Human feedback: too wordy, and EP is a closed system.
- Wording (human feedback the same day): perks are enabled or disabled, equipped or unequipped; the
  screen, help page, tooltips and docs no longer say buy, sell, own or refund.
- Impact on other modules / phases: none on data formats. A saved pool above the cap is brought
  down when shown or added to.

## SCR-1401: Remote Work perk

- Date / milestone: 2026-12-23, feedback
- Status: implemented
- Spec sections affected: 05 Perks, perks schema
- Change: A tier 3 Knowledge perk, `remote-work`: the mail icon opens the computer from anywhere.
- Reason: Human asked for it.
- Impact on other modules / phases: one more perk id; auto play unchanged.

## SCR-1430: Pictures that carry information can be zoomed

- Date / milestone: 2026-12-23 / feedback wave.
- Status: implemented.
- Spec sections affected: 06-screens-and-editor.md, 09-ui-style-guide.md.
- Change: screenshots and diagrams in the manual and Help, the scenario map, pictures opened in a
  run and the editor's image previews open over the whole screen. A tap or pinch looks closer; Esc
  closes only the picture.
- Reason: human request.
- Impact on other modules / phases: `ui` gains `ZoomImage`.

## SCR-1431: Help screen page as a numbered list; no grayed buttons

- Date / milestone: 2026-12-23 / feedback wave.
- Status: implemented.
- Spec sections affected: 06-screens-and-editor.md §3.
- Change: the Help page about the screen lists its parts as a numbered list matching the picture's
  numbers. The first page has no Back button and the last no Next button.
- Reason: human request.
- Impact on other modules / phases: none.

## SCR-1450: A variant can set a minimum Reputation

- Date / milestone: 2026-12-23 / feedback wave.
- Status: implemented.
- Spec sections affected: spec/04-scenario-format.md, spec/05-gameplay.md, spec/autoplay.md,
  variants schema.
- Change: optional `minReputation` on a variant, 0 when left out. Falling below it ends the run at
  once (after the dialog that shows why): the day is a Failure, its EP is not banked and only the
  day or the run can be played again. Every Reputation bar marks it with a red tick. An avatar
  starting below it is an error.
- Reason: human asked for another way to make a variant hard.
- Impact on other modules / phases: `workweek` (run, auto play, validation), `game`, the
  difficulty tool. Existing scenarios are unchanged.

## SCR-1451: Day results say Success or Failure, and fold away the details

- Date / milestone: 2026-12-23 / feedback wave.
- Status: implemented.
- Spec sections affected: spec/05-gameplay.md, spec/09-ui-style-guide.md.
- Change: the title is "End of <day>" with "Success" or "Failure" beside it. "Metric" is now
  "Stats". Stats, Social capital and Encounters are sections that start closed. A day without
  objectives is a Success unless the run fell below its minimum Reputation.
- Reason: human asked.
- Impact on other modules / phases: `game` only.

## SCR-1460: Notices start in the bottom right corner

- Change: in Play, notices appear in the very bottom right corner, level with the Menu button, and
  stack upward, on desktop and on phones. Where the clock bar and the auto play or hint banner leave
  too little of that corner (auto play on an upright phone, large UI scales, narrow windows), they
  stand above those bars instead. An upright phone shortens the clock bar to make room.
- Reason: human feedback that they appeared too high. They ended where popups end, above the clock
  bar's height, although the corner itself was free.
- Impact on other modules / phases: replaces the notice position of SCR-1192 and SCR-1221. The phone
  smoke test checks that a notice covers neither the Menu button nor the clock bar.

## SCR-1461: The prompt near a usable thing is a button

- Change: the purple prompt drops "Click - " and is a button. A click or tap on it does what a click
  on the object does: opens the computer, talks, picks up, or takes the stairs or elevator.
- Reason: human asked for it.
- Impact on other modules / phases: `game` only.

## SCR-1462: A UI tab with a scale for each area of the screen

- Spec sections affected: 06-screens-and-editor.md, 09-ui-style-guide.md, the settings schema.
- Change: the in-game Settings have a UI tab (not the main menu's). It holds Master UI Scale (moved
  from Display) and a scale for the top left, top right, bottom left, center bottom and bottom right,
  each a slider over 80, 90, 100, 115 and 130 % with an Auto box. An area's scale multiplies the
  master; Auto on an area follows the master. Dialogs, menus and minigames follow the master only.
  Changing the bottom right shows a test notice that no window or log records.
- Data: `ui.areas` is new in the settings, each "auto" by default, so saved settings look as before.
- Limits: the two top blocks are held to what fits side by side, and on a sideways phone the minimap
  column to the screen's height. The joystick follows the bottom left scale only, as it never
  followed the master.
- Reason: human asked for it.
- Impact on other modules / phases: `core`, `game`, `app`.

## SCR-1470: The player's face follows Reputation

- Date / milestone: 2026-12-23 / feedback wave.
- Status: implemented.
- Spec sections affected: 04-scenario-format.md (`person`), 05-gameplay.md (scores),
  06-screens-and-editor.md (Avatars), 07-world-rendering-camera.md (figures); avatars and older
  variants schemas.
- Change: an avatar no longer names a `face`. The player's face has five expressions that follow
  Reputation between the variant's minimum and 100. Coworkers keep their authored `face`. An avatar
  file that still names one loads with it ignored; the visual editor drops it on the next edit.
- Reason: human asked.
- Impact on other modules / phases: `core` (moods), `workweek` (avatar schema), `render`, `game`.

## SCR-1480: One logo for the game

- Date / milestone: 2026-12-23
- Status: implemented
- Spec sections affected: doc 09 §3 and §8
- Change: the game has one logo, `src/ui/brand/logo.svg` (a white clock on a purple square), shown
  on the main menu, About, README, as the tab and home screen icon, as the company logo of the two
  test scenarios that have one, and on the computer desktop of a scenario without its own picture
  (before: the text "9to5"). The web build also publishes `apple-touch-icon.png` beside the page.
- Reason: human request. The only logo was the test scenarios' yellow one.
- Impact on other modules / phases: build (icons are put into the single file), no data format
  change.

## SCR-1490: Units are in the column heading

- Date: 2026-12-23
- Spec sections affected: doc 06 (Scenario Inspector, audio preview), doc 09 §3
- Change: tables name a column's unit once, in its heading: "Config Size (Lines)", "File Size (KB)".
  Each sound list is a table with "Length (s)" and "Size (KB)". Columns of numbers line up on the
  right. A table whose rows measure different things keeps the unit in the cell.
- Reason: human request.
- Impact on other modules / phases: none for data.

## SCR-1500: The start popup waits for the office

- Date: 2026-12-23
- Status: implemented
- Spec sections affected: doc 05 (days and objectives)
- Change: the popup that starts a run or a day opens only once the 3D world is loaded and drawn (and,
  for a later or reloaded day, has faded in). From the start until it is closed the clock stands at
  9:00:00, the day's mail and meetings are not delivered, auto play presses nothing and no key or
  click reaches the game. Floor music plays as before.
- Reason: human request.
- Impact on other modules / phases: none for data.

## SCR-1510: Endings can multiply a week's EP and PP

- Date / milestone: 2026-12-23 / feedback wave.
- Status: implemented.
- Spec sections affected: spec/04-scenario-format.md, spec/05-gameplay.md, endings schema.
- Change: optional `epMultiplier` and `ppMultiplier` (1 to 3) on an ending headline. They apply to
  the whole week when its last day is passed; replaying for a better ending banks only the
  difference; auto play runs record nothing.
- Reason: human asked that different endings be worth different EP and PP.
- Impact on other modules / phases: `workweek` (endings, types), `game` (day end, scorecard), `app`
  (progress). Existing scenarios are unchanged.

## SCR-1511: A variant can require another to be beaten

- Date / milestone: 2026-12-23 / feedback wave.
- Status: implemented.
- Spec sections affected: spec/04-scenario-format.md, spec/05-gameplay.md, variants schema, progress
  file.
- Change: optional `requires` on a variant naming an earlier one. The variant is locked in the
  start popup until that one's week has been passed without auto play. The progress file gains
  `beaten` (variant ids).
- Reason: human asked for harder variants that open after the first.
- Impact on other modules / phases: `workweek` (package checks), `app` (start popup, play route,
  progress).

## SCR-1520: episodes of a world

- Date / milestone: 2026-12-23
- Status: implemented
- Spec sections affected: 04-world-format (scenarios, dialogue bank, social question bank)
- Change: a scenario may have an episode name apart from its job title. Line pools, work prompts
  and social questions may name the scenarios that use them. The locked-scenario note names the
  scenario to finish by its name in lists.
- Reason: Topple & Co.'s second scenario is a sequel (docs/world-designs/themed/topple-and-co.md) and
  replaces the approved but unbuilt "The Relative".
- Impact on other modules / phases: scenarios and bank schemas, scenario picker.

## SCR-1521: scenarios of a world share config files

- Date / milestone: 2026-12-24
- Status: implemented
- Spec sections affected: 04-world-format (setup, picture layout, endings)
- Change: days of a colleague or of an object task, minigame texts, pictures, ending headlines and
  ending lines may name the scenarios that use them, as bank entries already could (SCR-1520). A list
  of days may hold more than five entries, one per weekday and scenario. Topple & Co.'s two
  scenarios now share one setup, one picture layout and one endings file.
- Reason: human asked for less repeated config between the two scenarios.
- Impact on other modules / phases: setup, picture layout and endings schemas; loading and checking
  a world. What each scenario plays is unchanged.

## SCR-1530: new names for the main elements

- Date / milestone: 2026-12-23
- Status: implemented
- Spec sections affected: all of docs/spec/, docs/schemas/, the manual and the content
- Change: Scenario is now **World**, Variant is **Scenario**, Coworker is **Colleague** (NPC is fine in
  design docs), Avatar is **Character** and the Premade filter is **Themed**. The first themed world,
  Launch Week, is **Topple & Co.** File formats follow: `<folder>.scnr` / `9to5-scenario` is
  `<folder>.world` / `9to5-world`; `cfg/variants.json` / `9to5-variants` is `cfg/scenarios.json` /
  `9to5-scenarios`; `cfg/avatars.json` / `9to5-avatars` is `cfg/characters.json` / `9to5-characters`;
  `coworkerPlacements` and `coworkerId` are `colleaguePlacements` and `colleagueId`. Links use
  `?scenario=` and `?character=`. Format versions are unchanged. The blueprint format is unchanged.
- Old files and saved progress no longer load: the human said nothing but a v2 blueprint exists.
- Reason: clearer to new players (human's feedback).
- Impact on other modules / phases: everything that reads or writes world files.

## SCR-1531: a Challenge class of worlds

- Date / milestone: 2026-12-23
- Status: implemented
- Spec sections affected: 01-requirements FR-PLY-02, 04-world-format, 06-screens-and-editor
- Change: a **Challenge** filter and the folder `content/challenge/`, beside Test, Themed and User.
  No challenge world exists yet; its rules are a later design.
- Reason: the human's feedback.
- Impact on other modules / phases: the Play and World Inspector lists.

## SCR-1540: Questions are timed and asked in a window of their own

- Date / milestone: 2026-12-23
- Status: implemented
- Spec sections affected: 05 §4, §5, §8; 04 (question banks); schemas trivia-bank, dialogue-bank,
  social-question-bank
- Change: quiz, work talk, social and meeting questions start from a button and open in their own
  window with a time limit (`seconds`, else from the word count). A timeout picks an answer at
  random. Meeting questions, not named by the request, are treated like work talks.
- Reason: human feedback (pressure, and no lingering answers).
- Impact: a later Challenge setting can make a timeout a miss (`WorkWeekRun.timeoutChoice`).

## SCR-1541: What runs on a clock can only be finished or abandoned

- Date / milestone: 2026-12-23
- Status: implemented
- Spec sections affected: 05 §4, §7
- Change: replaces "a closed game keeps its clock stopped until Resume". An unanswered question and a
  started minigame or Sudoku have no Close, and Esc and the window hotkeys do nothing. Abandon gives
  up one question; practice games at objects have Abandon too.
- Reason: human feedback.

## SCR-1542: One Help button per charge, off when it would do nothing

- Date / milestone: 2026-12-23
- Status: implemented
- Spec sections affected: 05 §5
- Change: two charges show as two buttons (and two Hint buttons) and two bars on the character sheet.
  A world that gives everyone every perk now shows the Perks tab with all of them enabled, which is
  where the second charge in the Full World Test's Coordinator scenario comes from.
- Reason: human feedback.

## SCR-1550: One button style, colored by what a press does

- Date / milestone: 2026-12-23
- Status: implemented
- Spec sections affected: doc 09 §3 (Button)
- Change: every button on menus, editors and in play shares one style in the heading face. Its color says
  what a press does (open, main, start, again, aid, lose, game key). No button is gray. Minigame Submit
  turns from blue to green, like every other commit button.
- Reason: feedback from the human: buttons looked different from each other and like boring gray buttons.
- Impact on other modules / phases: styles only; new buttons use a `ui-button--*` class.

## SCR-1551: A minigame task can be offered again after Abandon

- Date / milestone: 2026-12-23
- Status: implemented
- Spec sections affected: doc 04 (task bank), doc 05 §4 and §7; `task-bank.v1.schema.json`
- Change: a `minigame` activity may set `retryAfterAbandon` (default false). An abandoned attempt is
  then taken back and the task is offered again with a new puzzle. An abandoned replay keeps what was
  earned and leaves Play again. Without the flag nothing changes. The minigame test world sets it.
- Reason: feedback from the human: in the minigame test world, players want to keep practicing.
- Impact on other modules / phases: none; meetings ignore the flag.

## SCR-1552: One Start, Submit, Abandon and Play again for every minigame

- Date / milestone: 2026-12-23
- Status: implemented
- Spec sections affected: doc 05 §7
- Change: every game starts with a Start button that names the difficulty, not seconds or counts.
  "Give up" in Copier Jam and Calendar Tetris is now Submit, as it always scored what was there.
  Abandon is a hold button, as on questions. Play again is centered at the foot of the window. An
  abandoned replay says "Abandoned" instead of repeating the earlier result. Stapler Timing now keeps
  its window open while running, like the other games.
- Reason: feedback from the human: unclear "27 s", uneven buttons, and "Solved!" after Abandon.
- Impact on other modules / phases: none.

## SCR-1560: Social gains as bars, and a total per colleague

- Date / milestone: 2026-12-23
- Status: implemented
- Spec sections affected: 05 §8
- Change: the colleague dialog shows "Social interactions:" with dots and, in place of the table of rolls, a "Gains" bar per social capital. The character sheet table has a Total column and nothing shows before the first award.
- Reason: human feedback.

## SCR-1561: The AI chat bonus is a secret

- Date / milestone: 2026-12-23
- Status: implemented
- Spec sections affected: 05 §8
- Change: the dialog line about a daily chat and the Help! line are gone; a counted chat only adds the fourth dot, over the head and in the dialog. The manual, at its end-of-wave rewrite, must not tell of the bonus either.
- Reason: human feedback.

## SCR-1562: Talk dialogs are titled by the kind of talk

- Date / milestone: 2026-12-23
- Status: implemented
- Spec sections affected: 09
- Change: the colleague dialog title is Chat, Work talk, Task offer or Meeting invite (the badge at the top right is gone, its color moved to the title bar); the work talk and social questions are titled "Work talk" and "Social interaction", with the colleague's portrait and name inside.
- Reason: human feedback.

## SCR-1563: A hint keeps the task list open

- Date / milestone: 2026-12-23
- Status: implemented
- Spec sections affected: 05 §13, autoplay.md
- Change: the hint pops up over the task list and the rows it is about flash until the list closes or the task is no longer open.
- Reason: human feedback.

## SCR-1564: Less help text in the game screens

- Date / milestone: 2026-12-23
- Status: implemented
- Spec sections affected: 09
- Change: empty Tasks, Notifications, Chat, Encounters, Inbox and social lists are blank; the perk screen and teleport button lost their instructions; the Help effect for a work talk or meeting reads "Raises every answer's odds." New style rule: help or manual text never sits in the game UI.
- Reason: human feedback.

## SCR-1585: a world can be 1 to 5 days long

- Date / milestone: 2026-12-23
- Status: implemented
- Spec sections affected: 01-requirements FR-WW-01, 04-world-format, 05-gameplay, autoplay
- Change: the `.world` takes an optional `days` (1 to 5, default 5). The run is Monday to that
  day. The last day does what Friday did: the ending and its multipliers, the finish bonus, and the
  unlock of a scenario that `requires` this one. The colleague and schedule day lists hold exactly
  those days, and no deadline or objective may be later. The Play and World Inspector tables show a
  **Days** column beside Floors. Test worlds now end on their last day with something new to try,
  and their descriptions are shorter.
- Reason: the human's feedback: no empty days to sit through, and endings can be tested quickly.
- Impact on other modules / phases: the manual's pictures of the world tables (end-of-wave retake).

## SCR-1590: The full map zooms and drags, and opens close on phones

- Date / milestone: 2026-12-23
- Status: implemented
- Spec sections affected: 07 (full map)
- Change: the full map pinches and drags (up to 6 times the whole floor). On a phone it opens zoomed
  around the player when the floor would fill less than the frame, and a button switches between
  "Whole floor" and "Zoom in". Its header is one line, and a sideways phone puts the floor, search,
  status and legend in a column beside the map. A room search shows the whole floor.
- Reason: human: the map on an upright phone was too small to use.
- Impact: `floor-map.ts` (view maths), `map-view.ts` (gestures).

## SCR-1591: Bottom center, clock bar, camera buttons and tracker headings

- Date / milestone: 2026-12-23
- Status: implemented
- Spec sections affected: 07 (camera buttons), 09 (screen layout)
- Change: the prompt for what the player can do stands right above the clock bar as part of the
  bottom center, on every screen. On an upright phone the clock bar runs to the right edge, and ends
  short of a notice while one shows (without its percentage). The camera buttons are one row, and
  wrap only if they are wider than the minimap. The tracker names its two parts "Objectives" and
  "Tasks".
- Reason: human's phone feedback.
- Impact: Play screen styles and `Tracker.tsx`.

## SCR-1595: Auto play faces what it acts on

- Date / milestone: 2026-12-23
- Status: implemented
- Spec sections affected: autoplay
- Change: on arriving at a colleague, object or computer, auto play turns the character to it, and
  acts a tick later.
- Reason: human's phone feedback.
- Impact: `Autopilot` and its live body.

## SCR-1596: The upright phone's clock bar fills its row

- Date / milestone: 2026-12-24
- Status: implemented
- Spec sections affected: 09 (screen layout)
- Change: on an upright phone the clock bar ends one margin short of a notice beside it, and reaches
  the right edge whenever none stands in its row: closed, faded, hidden by an open window, or moved
  above. SCR-1591 kept it short while a hidden notice was in the page, and capped it on wide phones.
- Reason: human: the bar still stopped short.
- Impact: `notices.ts`.

## SCR-1610: Colleague is now NPC

- Date / milestone: 2026-12-23
- Status: implemented
- Spec sections affected: all of docs/spec/, docs/schemas/, the manual and the content
- Change: the element SCR-1530 named **Colleague** is named **NPC**, in the screens, the code, the
  docs and the file formats: `colleaguePlacements` and `colleagueId` are `npcPlacements` and `npcId`.
  Format versions are unchanged, and so is the blueprint. What people in the story say or write
  (dialog, mail, questions, task and scenario texts) keeps "colleague" or "coworker".
- Old world files no longer load: the human said nothing but a v2 blueprint exists.
- Reason: the human's feedback: "colleague" was a bad name for it.
- Impact on other modules / phases: everything that reads or writes world files.

## SCR-1611: Random shows only when there is a choice

- Date / milestone: 2026-12-23
- Status: implemented
- Spec sections affected: 01-requirements FR-PLY-04, 06-screens-and-editor
- Change: in the start popup, "Random" (character) and "Random scenario" show only when there is more
  than one to pick from. A locked scenario cannot be picked, so it does not count. A lone character or
  open scenario is already chosen.
- Reason: the human's feedback.
- Impact on other modules / phases: none.

## SCR-1620: The user manual is a short player's guide

- Date / milestone: 2026-12-24
- Status: implemented
- Spec sections affected: 06 §1
- Change: the manual says only what a player needs in order to play, and lists no worlds or other
  content. The world-making pages moved to `docs/manual/world-making.md`, which the app does not
  show, and the manual no longer pulls in the world map. It has seven pictures of the game and no
  diagrams of its own beyond those of the Help! pages' text it includes.
- Reason: human: make it far shorter, like a video game's manual for the player.
- Impact: `src/app/manual`, `tools/pictures.mjs`, `tools/screenshots.mjs`, the Manual line of the
  main menu.

## SCR-1630: Challenge scenarios

- Date / milestone: 2026-12-24
- Status: implemented
- Spec sections affected: doc 04 (scenarios), doc 05 §1
- Change: a scenario may have a `challenge` field (`missCost`, `finalTask`, `pp`). It plays as a
  test with a few lives: no day clock, no offers or deadlines, no Help, perks, hints, auto play,
  social test or chat bonus; misses cost Reputation; each attempt draws new questions with the
  answers shuffled; winning pays PP once and ends the run. `content/challenge/video-game-trivia`
  is the first such world and Test: Challenge samples the field. Create from AI's whole-world zip
  gains `CHALLENGE.md`.
- Reason: the human's feedback, point 6: a Video Game Trivia Challenge.
- Impact on other modules / phases: scenarios schema, run rules, Play screen, results.

## SCR-1640: The upright phone's clock bar cannot stay short

- Date / milestone: 2026-12-24
- Status: implemented
- Spec sections affected: 09 (screen layout), no change to what it says
- Change: with no notice in the page a style rule gives the clock bar its whole row, over any
  measured width. The bottom row is also measured again once a second, for changes that nothing
  reports, such as a notice hidden or shown by an attribute.
- Reason: human saw the bar stay short once after a notice left. The cause was not found.
- Impact: `notices.ts`, `compact.css`.

## SCR-1641: Walking up to something ends in front of it, facing it

- Date / milestone: 2026-12-24
- Status: implemented
- Spec sections affected: 08 (click to move), autoplay
- Change: every walk to an NPC, item, picture or computer (a click, the People panel, a map popup,
  auto play) ends about 0.9 m in front of it, or at its authored approach point, and the player
  turns to it on stopping. Using something already in reach turns to it too. Steering or another
  walk gives up the turn. Before, a walk to an NPC ended on them and only auto play turned.
- Reason: human.
- Impact: `GameSession.walkUpTo`, `stand-spot.ts`, the auto play body.

## SCR-1650: unread pictures get a blue "i" overhead

- Date / milestone: 2026-12-24.
- Status: implemented.
- Spec sections affected: docs/spec/05-gameplay.md §10, docs/spec/07-world-rendering-camera.md §2
  (marks); changes the mark of SCR-550 and SCR-560.
- Change: a picture with a popup that has not been read shows a white "i" on a blue disc instead
  of "!". It goes once read. "!" is left for things that offer something to do (offers, work
  talks, meetings, object games), "?" for goals, "@" for the computer.
- Reason: human feedback: "!" reads as "gives a task", and a picture gives none.
- Impact on other modules / phases: none. Maps draw no "!", and no world data changes.

## SCR-1660: Perk descriptions pop up beside the icon

- Date / milestone: 2026-12-24
- Status: implemented
- Spec sections affected: 06 §1

Asked by the human, who found the description too far from its icon and the character sheet's two
vertical scroll bars confusing.

- The box under the perk tree is gone. A small popup sits beside the perk's icon while a mouse or
  the keyboard is on it, or once tapped. It is not a dialog: a press elsewhere, scrolling, or Esc
  closes it, and Esc leaves the window behind open.
- No timer closes it, so nobody loses it halfway through reading.
- The character sheet scrolls only as a whole; the tree has no scroll of its own there.
- In Customize the checkbox sits under the +/− button, so a tier's three perks fit in one row.
- On an upright phone a theme's tiers stack, each row labeled with its tier and price.

## SCR-1670: Challenge paths, a trophy ending and PP per answer

- Date / milestone: 2026-12-24
- Status: implemented
- Spec sections affected: doc 04 (scenarios, trivia bank), doc 05 §1
- Change: a scenario's `challenge` is now `missCost`, `seconds`, `ppPerRight` and `paths`
  (`finalTask`, `trophy`); `finalTask` and `pp` at its top are gone. Right answers pay PP at once, a
  finished path's trophy ends and wins the run, a lost run keeps its PP, and scenarios differ in
  time per question. A trivia question's `difficulty` is optional. The Video Game Trivia Challenge
  is rebuilt as a "+" of four paths.
- Reason: the human's feedback after test playing: not to gate the game behind old arcade trivia,
  to let a long run score high, and not to rate questions by difficulty.
- Impact on other modules / phases: scenarios and trivia schemas, run rules, results, content.

## SCR-1671: A Challenge may have no start computer

- Date / milestone: 2026-12-24
- Status: implemented
- Spec sections affected: doc 04, doc 05 §1
- Change: the layout of a Challenge needs no `canStart` workstation. The run then starts at the
  blueprint's start point, reachability is checked from there, and nothing opens a computer.
- Reason: the human's feedback: a start desk in a Challenge only confuses.
- Impact on other modules / phases: world checks, office checks, session scene, Play screen.

## SCR-1672: A collectible at the end of each Challenge path

- Date / milestone: 2026-12-24
- Status: implemented
- Spec sections affected: doc 04 (scenarios), doc 05 §1
- Change: a Challenge path may name a `collectible`. It is in the building only once the path is
  done, and taking a trophy also picks up those of finished paths. The Video Game Trivia Challenge
  has one per path: a golden joystick, a dragon egg, a rocket boot and a golden puzzle piece, all
  original objects rather than anything from a real game.
- Reason: the human's feedback: PP alone does not show how many paths were completed.
- Impact on other modules / phases: scenarios schema, run rules, content.

## SCR-1680: An open info button gets room below its table

- Date / milestone: 2026-12-24 / Challenge test play feedback.
- Status: implemented.
- Spec sections affected: spec/06.
- Change: while the PP Record's "i" shows its lines, the Play table grows downward to hold them.
- Reason: with one world listed, the lines caused a second scroll bar.
- Impact on other modules / phases: None.

## SCR-1681: Answers read from the left

- Date / milestone: 2026-12-24 / Challenge test play feedback.
- Status: implemented.
- Spec sections affected: spec/09.
- Change: the answers of a timed question are left aligned and wrap; the time bar is as wide as they are.
- Reason: human feedback: easier to read.
- Impact on other modules / phases: None.

## SCR-1682: The character sheet's perk tree matches Customize

- Date / milestone: 2026-12-24 / Challenge test play feedback.
- Status: implemented.
- Spec sections affected: spec/06.
- Change: the sheet widens on its Perks tab, so three perks of a tier sit on one line.
- Reason: human feedback.
- Impact on other modules / phases: None.

## SCR-1683: Small test worlds keep the player in the start room

- Date / milestone: 2026-12-24 / Challenge test play feedback.
- Status: implemented.
- Spec sections affected: spec/04.
- Change: a test world whose features are all in the start room locks its door until 16:59 on its last day.
- Reason: human feedback: walking an empty building confuses. The world check refuses a start room that never opens, so the lock has an unlock time.
- Impact on other modules / phases: None.

## SCR-1684: A work talk warns that Reputation is at stake

- Date / milestone: 2026-12-24 / Challenge test play feedback.
- Status: implemented.
- Spec sections affected: spec/05.
- Change: before a work talk that can change Reputation, "Your reputation is on the line!" replaces its EP, in the NPC's dialog and the question window.
- Reason: human feedback: the EP line left out what matters most.
- Impact on other modules / phases: None.

## SCR-1685: A building with no scenario is known from the start

- Date / milestone: 2026-12-24 / Challenge test play feedback.
- Status: implemented.
- Spec sections affected: spec/05-gameplay.md §1.
- Change: in a world with no scenario (nothing but a building), every floor and room is known on
  arrival, so no floor reads as unknown on the maps. A world with a scenario explores as before.
- Reason: human feedback: testing a blueprint should not hide its floors.
- Impact on other modules / phases: none.

## SCR-1690: Every hinged door has knobs

- Date / milestone: 2026-12-24
- Status: implemented
- Spec sections affected: 07 §2

Asked by the human.

- Each leaf has a knob on both faces, away from the hinge, and it swings with the leaf. Double doors
  have one per leaf; doors with a window have them too. Elevator doors and open passages have none.
- The knobs of a floor are one instanced draw call.

## SCR-1691: Readable room signs, and signs in Topple & Co.

- Date / milestone: 2026-12-24
- Status: implemented
- Spec sections affected: 07 §2

Asked by the human, who saw no room signs in the shipped worlds. Topple & Co. had no room labels,
and a room without a label gets no sign. The test worlds had signs, but small, with names cut off.

- Topple & Co.'s rooms are labeled with their names (not stairs, elevators or corridors). The
  company has no room numbers.
- Signs are larger (0.64 × 0.36 m). Long text wraps and shrinks instead of being cut.
- A sign, a map label and a room line say a name once: a name equal to the label, or holding the
  room number, is not repeated.
- The world best practices and the blueprint rules in Create from AI ask for a label on every room.

## SCR-1730: every part of a door moves with it

- Date / milestone: 2026-12-26, batch 1 bugs
- Status: implemented-pending-spec
- Spec sections affected: doc 07 (doors)
- Change: a door's leaf, knobs and glass are placed from one open amount per frame. Before, each part advanced the swing again, so knobs floated off moving doors or stayed in empty doorways, and window doors stopped short of shut.
- Reason: human feedback.
- Impact on other modules / phases: none.

## SCR-1731: a switched-off button says why when pressed

- Date / milestone: 2026-12-26, batch 1 bugs
- Status: implemented-pending-spec
- Spec sections affected: doc 06, doc 09 (buttons), manual
- Change: a button or tab that cannot be used now stays pressable and answers with a small popup that gives the reason. This replaces the reason written under a grayed desktop app. Busy buttons, finished minigame pieces and form fields are unchanged.
- Reason: human feedback.
- Impact on other modules / phases: new `off()` and `watchOff()` in `ui`.

## SCR-1732: camera reset, calendar cleanup

- Date / milestone: 2026-12-26, batch 1 bugs
- Status: implemented-pending-spec
- Spec sections affected: doc 05 (meetings), doc 07 (camera), manual
- Change: Reset camera also resets the zoom, leaving first person resets the camera, and the button is off while the camera is locked. Meetings can no longer be deleted. The calendar has no invitation banner, a meeting's tasks line is a number, and times read as 12-hour ones.
- Reason: human feedback.
- Impact on other modules / phases: `rsvp` loses `removed`.

## SCR-1733: phone layout and UI scale

- Date / milestone: 2026-12-26, batch 1 bugs
- Status: implemented-pending-spec
- Spec sections affected: doc 06, doc 09 (UI scale, phone layout)
- Change: UI scale offers Auto and 60 to 140 in tens (Auto's large size is 110). The day's end buttons stay in view while the results scroll. A double tap no longer zooms the page; pinching still does. On phones the chat window sits just above Menu, and a sideways phone centers the clock. Touch screens put the menu music player in the page. The World Inspector's title is sized like the others.
- Reason: human feedback.
- Impact on other modules / phases: a saved size that is no longer offered falls back to the default.

## SCR-1734: smaller batch 1 fixes

- Date / milestone: 2026-12-26, batch 1 bugs
- Status: implemented-pending-spec
- Spec sections affected: doc 05 (notices, saves, AI chat), doc 06 (main menu)
- Change: completion messages show + before EP and PP. Restarting a run drops its daily saves. The main menu's QR code is the link to GitHub, with no address beside it. The AI Chat prompt says what EP and PP are. The Topple & Co. and trivia descriptions fit every scenario. A test checks that every listed audio clip of a shipped world has its file.
- Reason: human feedback.
- Impact on other modules / phases: none.

## SCR-1740: blueprint version 3, labels and descriptions

- Date / milestone: 2026-12-26, batch 2 world and blueprint formats
- Status: implemented
- Spec sections affected: doc 04, blueprint-spec
- Change: floors and spaces have a `label` (required) and an optional `description` in place of `name`. Wall signs show the label large and the description small, corridors have no sign, and the elevator, stairs and map show the floor's label and description. Labels and names are in title case. A building may set the colors of its signs (`signColors`). `tools/upgrade-world.mjs` converts a version 2 blueprint or world once.
- Reason: human feedback.
- Impact on other modules / phases: every blueprint must be converted.

## SCR-1741: one question bank, shared Access, Schedule and Sounds, simple names

- Date / milestone: 2026-12-26, batch 2 world and blueprint formats
- Status: implemented
- Spec sections affected: doc 04, doc 05
- Change: every world JSON file has a `simplename` for its tab. A question bank replaces the social question bank and takes the work talk prompts from the dialogue bank. Access, Schedule and Sounds have one file per world, with a scenario's differences under `scenarios`. NPCs no longer set a face, and a person no longer sets social capital ranges; both follow Reputation and the personality type. Dependencies buttons show what an element uses and what uses it. A test checks every shipped JSON file against its schema.
- Reason: human feedback.
- Impact on other modules / phases: worlds made for the old formats must be converted.

## SCR-1750: one hint button, 4 hour cooldowns and new perks

- Date / milestone: 2026-12-26, feedback batch 3.
- Status: implemented.
- Spec sections affected: 05 §2 (perks), §5 (hints), §14; 04 (`helpCooldownHours`); autoplay.
- Change: the base hint and teleport cooldown is 4 game hours. Five perks are replaced under their
  old ids (Errand Runner, Future Sight, Mastermind, Social Butterfly; Networker gains a teleport),
  Thick Skin moves to tier 2, and others are retuned as in 05 §2. Every help control is one
  lightbulb hint button. The character sheet drops the help status and shows Speed.
- Reason: human feedback.
- Impact on other modules / phases: no data format change. The maximum EP of a pool is 50 lower.

## SCR-1751: tester codes in chat

- Date / milestone: 2026-12-26, feedback batch 3.
- Status: implemented.
- Spec sections affected: 05 §5.
- Change: `/epm`, `/win`, `/unl` and `/auto` typed in chat.
- Reason: testers need max EP and a won scenario quickly (GitHub #352).
- Impact on other modules / phases: runs with `/epm`, `/win` or `/unl` set no best PP.

## SCR-1760: One minigame result screen and batch 4 minigame changes

- Date / milestone: 2026-12-26, feedback batch 4
- Status: implemented
- Spec sections affected: doc 05 §7
- Change: Every minigame and Sudoku ends on one result screen (performance, PP multiplier,
  rewards), also in the World Editor's preview, which now plays the game's sounds. Coffee Run ends
  at the first spill and scores the time survived. Cable Connect hands itself in and has a quarter
  less time. Calendar Tetris has no Submit, is dragged by the block's middle and numbers no block.
  Spot the Typo submits only with every mark used. Stapler Timing shows hearts and staples. Inbox
  Sort shows a still mail card. The 4×4 Sudoku keypad is 3 × 2. Trivia and social answers sound
  right or wrong. Games in a meeting no longer put the time bar over a control.
- Reason: human feedback.
- Impact on other modules / phases: none on file formats.

## SCR-1770: map fog, the Directory, discovery EP and the Play table

- Date / milestone: 2026-12-26, feedback batch 5.
- Status: implemented.
- Spec sections affected: 05 §2, §8, §12; 06 §3, §4, §6; 07 §8.
- Change: a room is discovered once entered. The full map and its search show only discovered
  rooms by name; a new floor pays 5 EP. People is now the Directory (R) and lists the people talked
  with, the first talk paying 1 EP. The game map and Blueprint View have a zoom slider and a reset
  button. The Play table has a simple and a detailed view with Play last and green.
- Reason: human feedback.
- Impact on other modules / phases: no data format change. Day snapshots also keep who was met. A
  week can earn more EP; the pool's limit (the price of the offered perks) is unchanged.

## SCR-1780: Only trivia and minigames can be abandoned; four task statuses

- Date / milestone: 2026-12-26, feedback round, game UI
- Status: implemented
- Spec sections affected: 05 §4, §8
- Change: talk and fetch tasks have no Abandon. A task's status reads Open, Done, Abandoned or
  Declined; an expired task reads Abandoned. Epic headings fold. The faces' five steps run up to the
  most Reputation the run can reach.
- Reason: human's feedback.
- Impact: auto play and saves are unchanged.

## SCR-1781: Reputation is a bonus on the week's EP and PP

- Date / milestone: 2026-12-26, feedback round, game UI
- Status: implemented
- Spec sections affected: 05 §9
- Change: a passed week adds the final Reputation to EP and to PP before the ending's multiplier
  (bonus objective EP included). The scorecard shows the Reputation and ending bonuses. A Challenge
  has neither. Perk prices are unchanged. The day's scorecard has no Social capital section; Stats
  has a row for each axis's daily change.
- Reason: human's feedback.

## SCR-1782: Exit, mail popup, calendar by day, and other popups

- Date / milestone: 2026-12-26, feedback round, game UI
- Status: implemented
- Spec sections affected: 05 §1, §3, §4, §11, §13, §15
- Change: the Menu ends with Exit (X), which always asks; Settings has no Quit. The mail icon opens
  a popup with the unread count and Teleport to computer. The calendar's days are columns with the
  details at the right. The stairs or elevator popup is titled by its kind. A teleport plays an
  effect. The day's results have a sound each. The menu music player sits at the bottom center.
- Reason: human's feedback.

## SCR-1783: Auto play and hint buttons, and what auto play turns off

- Date / milestone: 2026-12-26, feedback round, game UI
- Status: implemented
- Spec sections affected: 05 §13
- Change: the two buttons sit at the right of the "<weekday> objectives" line; auto play is a robot
  button and confirms in a popup. A run that used it shows a robot by EP and PP, "Auto play used" on
  its save slots, and has no collectibles until restarted. A ready hint adds one Updates line.
- Reason: human's feedback.

## SCR-1790: World Editor feedback (batch 7)

- Date / milestone: 2026-12-26
- Status: implemented-pending-spec (spec docs updated in the same PR)
- Spec sections affected: docs/spec/06 §4 and §5, docs/spec/04 (music and sound), world-map.md,
  audio bank schema
- Change: View, Test, Play and Create from AI are off while anything is unsaved; Discard changes is
  held. The room test button reads "Play from (room id)" and is green like Play, and leaving a run
  started from the editor returns to the Blueprint Test tab. Refresh shows only for a folder on
  disk, at the top right. The Assets tab is named Objects and its GLB view is Preview. The editor
  no longer adds model, picture or sound files. A listed sound whose file is missing is an error.
  The editor's Help has searchable sections. The minigame preview has one level dropdown. The
  computer's AI Chat answers more vaguely and in the world's voice.
- Reason: human feedback.
- Impact on other modules / phases: a world that lists a sound without its file no longer saves or
  loads. Create from AI for sounds now ends with "Add found sounds to the list".

## SCR-1800: Video Game 1 has three rooms of three NPCs on each path

- Date / milestone: 2026-12-26
- Status: implemented-pending-spec (world design doc updated in the same PR)
- Spec sections affected: none; docs/world-designs/challenge/
- Change: the first Challenge world is renamed from "Video Game Trivia Challenge" to "Video Game 1"
  (folder and ids unchanged, so PP records and unlocks stay). Each path grows from two rooms to
  three, with three NPCs in each and a locked door between them, so a run holds 36 questions. The
  miss limit stays at three.
- Reason: human feedback.
- Impact on other modules / phases: none in code. Later Challenge worlds copy this shape.

## SCR-1801: Bigger Reputation swings for Winifred and Bea

- Date / milestone: 2026-12-26
- Status: implemented-pending-spec (world design doc updated in the same PR)
- Spec sections affected: none; docs/world-designs/themed/topple-and-co.md
- Change: in Topple & Co., both episodes, Winifred's work talk rewards and penalties are doubled and
  Bea's are one and a half times what they were. Chances are unchanged.
- Reason: human feedback.
- Impact on other modules / phases: in Ep. 2, losing bold answers with both can now take Reputation
  below the minimum of 17.

## SCR-1820: The built file may be up to 100 MB

The size budget of `9to5.html` goes from 35 MB to 100 MB (human, 2026-12-26), to leave room for
the art of selectable rendering styles. `npm run size-budget`, the GitLab pipeline, the
requirements and ADR-002 follow. A file near the new limit would be slow to open on a phone.

## SCR-1830: The social test shows odds and rolls one color

- Date / milestone: 2026-12-26, feedback round, game rules
- Status: implemented
- Spec sections affected: 04 (people bank, social questions), 05 §8
- Change: each answer shows its chance of landing on each of the four colors, the NPC's color
  favored by how good the answer is; a slider rolls one color, which alone gains 3 to 8. A hint
  leans the odds. Personality types no longer carry `socialCapital`, and an AI chat's range comes
  from the type. Topple & Co.'s social goals and ending lines are lowered to match.
- Reason: human's feedback.
- Impact: a world file that still has `socialCapital` fails validation;
  `tools/upgrade-world.mjs` removes it.

## SCR-1831: The World Editor upgrades worlds of the older format

- Date / milestone: 2026-12-26, feedback round, World Editor
- Status: implemented
- Spec sections affected: 06 §5
- Change: a user world of the older format shows **Upgrade a copy** in the World Editor. It makes a
  new world named "... (upgraded)", with the records, and never writes to the original. The
  converter moved to `src/workweek/upgrade.ts`; `tools/upgrade-world.mjs` uses the same one.
- Reason: human's feedback, so worlds saved in a browser, or by someone without the tools, can be
  upgraded.
- Impact: none on formats. Changes older than blueprint version 2 are still not converted.

## SCR-1840: Frame rate limit and tiled props on big floors

Settings > Display gets a frame rate limit: Off (the default), 60, 30 or Auto. Auto drops to 30
while frames keep coming late and lifts the limit once drawing is light again. A kind of built-in
prop with many copies is drawn as one instanced mesh per 16 m tile, so only the tiles in view cost
drawing time (human, 2026-12-26: huge floors, unsteady performance). Walls, floors and doors stay
whole: they are few triangles, and splitting them would add draw calls.

## SCR-1841: Rendering styles, and Lifelike as the default

Settings > Display gets a **Style**, switchable while playing. **Lifelike** is the new default;
**Toybox**, the first look, stays selectable until Lifelike has been checked on a phone (spec 07
§10). The settings gain `graphics.style`; world files gain nothing (human, 2026-12-26).

The built file's policy now allows fonts from data URLs (`font-src data:`), for the style's
embedded Inter font (SIL OFL, `src/render/styles/NOTICE.md`). Ambient occlusion is painted into
the wall shader rather than computed after drawing: a screen-space pass does not see lowered or
see-through walls and would darken the floor behind them.

## SCR-1842: Comic and Pixel styles

**Style** also offers Comic (cel shading with inked outlines) and Pixel (a small dithered picture
with sprite people), each with its own labels, marks, floor markers, fonts and interface skin
(spec 07 §10; human, 2026-12-26).

## SCR-1843: Storybook style

**Style** also offers Storybook, a fantasy retelling of the floor with robed people, door lanterns,
parchment labels and the Cinzel font; flames glow on Medium and High (spec 07 §10; human,
2026-12-26).

## SCR-1844: Sketch, Noir, Papercraft and Cyber styles

**Style** also offers Sketch, Noir, Papercraft and Cyber, each with its own surfaces, people, labels,
marks, floor markers, fonts and interface skin. Lock and connector colors stay readable in every
style, and switching styles redresses every surface from the world's own color (spec 07 §10; human,
2026-12-26).

## SCR-1870: Completion replaces the PP record

- Date / milestone: 2026-12-26, feedback round, Play
- Status: implemented
- Spec sections affected: 01 §4.2 (FR-PLY-01), 05 §2, 06 (Play lobby and start popup)
- Change: the lobby's **PP Record** column is now **Completion**, a percent of the world's max PP.
  The start popup shows a scenario's best PP and percent, with an info button. The max is worked
  out from the world's files (`src/workweek/max-pp.ts`) and is never shown.
- Reason: human's design, to encourage exploring and to show how much is left.
- Impact: none on formats or saved progress.

## SCR-1880: a bottom-center panel for people and objects

- **Date / milestone:** 2026-12-26
- **Status:** done
- **Spec sections affected:** 05 §4, §8
- **Change:** the large dialog windows for people, objects, pictures and finds are one panel above
  the time bar: picture, line, choices. Quizzes, questions and games open above it while it shrinks
  to a strip. "Test social interaction" is "Get to know". Social gains float up briefly instead of
  standing as bars.
- **Reason:** the old windows showed too much text at once and hid the world (human, 2026-12-26).
- **Impact:** game UI only. The computer and meetings are unchanged.

## SCR-1881: interaction text speed

- **Date / milestone:** 2026-12-26
- **Status:** done
- **Spec sections affected:** 03 (settings), 05 §4
- **Change:** what a person or object says appears one word at a time. A new setting,
  `game.textSpeed` (slow, normal, fast, instant; default normal), sets the pace. A long line
  scrolls inside the panel.
- **Reason:** asked by the human (2026-12-26).
- **Impact:** settings schema gains one field with a default.

## SCR-1882: the chat window fades unless pinned

- **Date / milestone:** 2026-12-26
- **Status:** done
- **Spec sections affected:** 05 §10
- **Change:** a pin button beside close. Unpinned (the default), the window fades after 6 seconds
  without activity and returns with a new line or when opened.
- **Reason:** asked by the human (2026-12-26).
- **Impact:** game UI only.

## SCR-1890: Style feedback: Toybox removed, one typeface, light and dark

The first look (**Toybox**) is gone; a saved setting that names it becomes Lifelike. Every style's
interface uses one typeface and one panel border width, has a light and a dark palette, and dresses
the chat window. Sketch and Noir floors are quieter, Cyber glows less, and Settings colors the
default style's button (spec 07 §10; human, 2026-12-26).

## SCR-1891: A walk, particles and a portrait for every style

Each style now walks its own way (Lifelike with knees and elbows), puts its own particles around
the player, and draws the play screen's portraits in its manner. Lantern flames flicker. Particles
are off on Low and, with the flicker, under reduced motion (spec 07 §10; human, 2026-12-26).

## SCR-1900: pin, buttons and task facts after the first look

- **Date / milestone:** 2026-12-26
- **Status:** done
- **Spec sections affected:** 05 §4, §10
- **Change:** the chat pin is a drawn pushpin in the close button's ink, filled when pinned. The
  panel's way out looks like every other choice. A task on offer shows only its name and rewards,
  and the on-screen task list stays up while the panel is open.
- **Reason:** asked by the human (2026-12-26).
- **Impact:** game UI only.

## SCR-1901: a Done button on a minigame's result screen

- **Date / milestone:** 2026-12-26
- **Status:** done
- **Spec sections affected:** 05 §6
- **Change:** the result screen (and "Abandoned.") of a minigame or Sudoku in its own window has a
  **Done** button that closes the window. A meeting keeps its **Next**.
- **Reason:** asked by the human (2026-12-26).
- **Impact:** game UI only.

## SCR-1902: a bare social strip that always bounces

- **Date / milestone:** 2026-12-26
- **Status:** done
- **Spec sections affected:** 05 §9
- **Change:** a social answer's strip shows colors and widths only. The slider bounces with reduced
  motion on too; before, it appeared in its final place, which is how an iPhone with Reduce Motion
  showed it.
- **Reason:** asked by the human (2026-12-26).
- **Impact:** game UI only.

## SCR-1910: either teleport perk reaches the computer

- **Date / milestone:** 2026-12-26
- **Status:** done
- **Spec sections affected:** 05 §2, §3
- **Change:** the room with the starting computer, its map symbol and the mail icon's **Teleport to
  computer** work with Back to Work or, on the computer's floor, Room Hop. A ready one is used, Back
  to Work first; without either, the reason names both.
- **Reason:** a player with only Room Hop saw the button off in that room (human, 2026-12-26).
- **Impact:** map popup, mail popup, map legend. No data format change.

## SCR-1911: a perk's teleport asks first

- **Date / milestone:** 2026-12-26
- **Status:** done
- **Spec sections affected:** 05 §2
- **Change:** every teleport by a perk (map, mail icon, Directory) opens a confirmation with the
  recharge time, Quick Recharge counted. The calendar's meeting teleport is not a perk's and is
  unchanged.
- **Reason:** human feedback, 2026-12-26.
- **Impact:** game UI only.

## SCR-1912: Display and Game settings in a run only; performance stats under the minimap

- **Date / milestone:** 2026-12-26
- **Status:** done
- **Spec sections affected:** 06 §2
- **Change:** the main menu's Settings have no Display or Game tab. The performance stats sit under
  the minimap at the top right, at that area's UI scale, and move up when the minimap is hidden.
- **Reason:** human feedback, 2026-12-26.
- **Impact:** game UI only.

## SCR-1913: items to take and keep, with no task

- **Date / milestone:** 2026-12-26
- **Status:** done
- **Spec sections affected:** 04 (setup), 05 §4, §7
- **Change:** the setup gains optional `keptItems` (`id`, `key` of an object binding, `label`,
  `imageId?`, `scenarios?`). Using the object takes the item for the rest of the run; the Inventory
  lists it. A task no longer has to own an item.
- **Reason:** human, 2026-12-26: future scenarios need keys, badges and the like.
- **Impact:** setup schema, run state, inventory, overhead marks. Full World Test has a spare key.
  Nothing is unlocked by holding one.

## SCR-1920: Themed worlds are now Story worlds

- Date / milestone: 2026-12-26
- Status: implemented-pending-spec
- Spec sections affected: 01 (FR-PLY-02, FR-SCN-07), 04 (content folders), 06 (Source column)
- Change: the **Themed** world list and filter are **Story**, `content/themed/` is `content/story/`
  and `docs/world-designs/themed/` is `docs/world-designs/story/`. The folder alone says what a world
  is, so no world file stores it: world formats, ids and saved progress are unchanged, and no world
  needs upgrading.
- Reason: human asked, to keep world types apart from rendering styles.
- Impact on other modules / phases: branches that add a world or design under the old folders move it.

## SCR-1930: Three more trivia worlds; two scenarios a world

- Date / milestone: 2026-12-26
- Status: implemented-pending-spec
- Spec sections affected: Challenge world designs and brief
- Change: Sports 1, Cinema 1 and Culinary 1 are built in `content/challenge/`. Every trivia world,
  Video Game 1 included, has 216 questions, six for each asker, easy in a path's first room, medium
  in its second and hard in its third. Each world has two scenarios, Three Lives (the third miss ends
  the run) and Sudden Death (the first), 30 seconds a question; Steady, Quick and Lightning are gone,
  and best scores kept under them no longer show. PP and Completion needed no change: a Challenge
  already pays one PP a right answer and nothing else, and a test now holds that only a perfect run
  is 100%.
- Reason: human asked.
- Impact on other modules / phases: none; configuration, docs and tests only.

## SCR-1940: A social answer can gain or lose

- Date / milestone: 2026-12-26, feedback round, game rules
- Status: implemented
- Spec sections affected: 05 §8, 09
- Change: each answer of a social question shows one number from −10 to +10 (never 0), drawn at
  random; the color the answer lands on moves by it. The strip sits under the answer, a color
  legend sits above the hint button, a hint turns the biggest loss into a gain, and Rules is
  gold instead of green. Auto play answers only where the expected change helps a goal.
- Reason: human's feedback.
- Impact: replaces the 3 to 8 gain and the hint that leaned the odds (SCR-1830). No data change.

## SCR-1941: The sender briefs each meeting step

- Date / milestone: 2026-12-26, feedback round, worlds
- Status: implemented
- Spec sections affected: 04 (schedule bank), 05 §11; `schedule-bank.v1.schema.json`
- Change: a meeting may hold `briefing`, words by task or prompt id, said at that step by whoever
  sent the meeting. Optional, so older worlds load. Topple & Co. has a line for every step.
- Reason: human's feedback: a meeting's task had no context and nobody talking.
- Impact: Create from AI asks for briefings.

## SCR-1950: A world names its default rendering style

- Date / milestone: 2026-12-27
- Status: implemented
- Spec sections affected: 04 (`.world` fields), 06 (Settings, character select), 07 §10
- Change: the `.world` takes an optional `style`, one of the eight rendering styles; left out means
  Lifelike. Settings stores only a style the player picked (`graphics.styleChoice`); picking the
  world's own style clears it. The colored button is the world's default. Character select portraits
  are drawn in the style in force for that world. The World Editor edits the field.
- Reason: feedback; the human expected the default style to be in the world file.
- Impact on other modules / phases: the old `graphics.style` setting is not read any more, so a
  stored pick is dropped once. Tutorial worlds may set `style`.

## SCR-1951: The hint button asks in the same popup as auto play

- Date / milestone: 2026-12-27
- Status: implemented
- Spec sections affected: 05, autoplay.md (Hint)
- Change: pressing a hint button opens a confirmation popup over the screen, the one auto play uses,
  instead of a box inside the window. Esc cancels it.
- Reason: feedback.
- Impact on other modules / phases: `game/ConfirmPopup.tsx` is shared by both.

## SCR-1952: Buttons at the foot of a dialog stay in view

- Date / milestone: 2026-12-27
- Status: implemented
- Spec sections affected: 06, 09
- Change: in every dialog with buttons at its foot, the rest scrolls and the buttons stay. In a run's
  Settings only the open tab scrolls, between the tab strip and Save; the Settings screen's Save
  stays above the version bar.
- Reason: feedback.
- Impact on other modules / phases: none.

## SCR-1953: Directory travel buttons, About in character select, small wording

- Date / milestone: 2026-12-27
- Status: implemented
- Spec sections affected: 05, 06
- Change: the Directory's travel buttons are **Go here** (was Walk there) over **Teleport**, in a
  column at the right of each row. Character select shows Background, Your goal and Who you are in a
  popup behind an **About** button beside the scenario's name. The character sheet writes Speed
  without a colon; a task offer quotes its epic's name; the hidden minimap's room name is centered.
- Reason: feedback.
- Impact on other modules / phases: the manual still says Walk there; it is refreshed after the wave.

## SCR-1954: Reputation at its minimum flashes

- Date / milestone: 2026-12-27
- Status: implemented
- Spec sections affected: 05, 09
- Change: while Reputation is at or below the scenario's minimum, the solid part of its bar is in the
  danger color and flashes, on the HUD and the character sheet. With reduced motion it does not
  flash.
- Reason: feedback.
- Impact on other modules / phases: none.

## SCR-1956: Play's and the World Inspector's tables are level

- Date / milestone: 2026-12-27
- Status: implemented
- Spec sections affected: 06
- Change: both lists have the same spacing above the table, so switching between them does not move
  it. On phones the World Inspector's list is shown at Play's UI scale; one world opened in the
  Inspector keeps its size.
- Reason: feedback.
- Impact on other modules / phases: none.

## SCR-1957: Turning to someone happens once; strafing never turns

- Date / milestone: 2026-12-27
- Status: implemented
- Spec sections affected: 07, 08
- Change: the turn to what is used is drawn at once, while its dialog holds time, and nothing turns
  after the dialog closes. In first person, strafing and backing up never change the facing, also
  while coming to a stop.
- Reason: feedback (two bugs).
- Impact on other modules / phases: `Simulation.setPlayerFacing` also updates the snapshots.

## SCR-1959: An Interact button and the F key

- Date / milestone: 2026-12-27
- Status: implemented
- Spec sections affected: 06, 08
- Change: F, and an Interact button in the top right row, do what the prompt above the clock does.
  The prompt ends with "(F)" and, on phones, stands in the middle of the screen. The button is off when nothing is in reach, and the key does nothing
  while a window is open.
- Reason: feedback.
- Impact on other modules / phases: Settings > Controls lists F.

## SCR-1960: Upgrade a copy wherever an old blueprint is

- Date / milestone: 2026-12-26
- Status: implemented
- Spec sections affected: 06-screens-and-editor.md (World Editor)
- Change: a user world holding a version 2 blueprint offers **Upgrade a copy** also when it has no
  `.world` file, or one that does not name the blueprint. Only the blueprint is upgraded then; the
  copy gets a `.world` like any copy. The version message names the button.
- Reason: human saw the version message and no button.
- Impact on other modules / phases: none.

## SCR-1961: a perk needs the earlier tiers of its theme

- Date / milestone: 2026-12-26
- Status: implemented
- Spec sections affected: 05-gameplay.md (Perks)
- Change: a perk is enabled only when every listed perk of an earlier tier in its theme is enabled.
  Disabling one also disables the later ones that need it. A saved pool that breaks the rule gets
  those perks' EP back.
- Reason: human's feedback.
- Impact on other modules / phases: none.

## SCR-1962: EP only where perks are enabled with it

- Date / milestone: 2026-12-26
- Status: implemented
- Spec sections affected: 04-world-format.md (Perks), 05-gameplay.md (EP bank)
- Change: a scenario whose Perks element does not have `enabled` true (or that has none) pays no EP:
  none from discovery, people, talks, tasks, epics, goals or the Reputation and ending bonuses, and
  no EP is shown or banked. No new setting; PP is unchanged.
- Reason: human's feedback: EP cannot be spent where there is no perk tree to customize.
- Impact on other modules / phases: test worlds without a Perks element no longer show EP.

## SCR-1963: quizzes end on a result screen; EP and PP reward lines

- Date / milestone: 2026-12-26
- Status: implemented
- Spec sections affected: 05-gameplay.md (quizzes, minigame results)
- Change: a finished quiz shows the minigames' result screen. Both show **EP Rewards** (only where
  EP is paid) and **PP Rewards** as "+n / max", the max being the task's `ppMax`, or in a Challenge
  `ppPerRight` for each question or game.
- Reason: human's feedback.
- Impact on other modules / phases: none.

## SCR-1964: people answer how their quiz went

- Date / milestone: 2026-12-26
- Status: implemented
- Spec sections affected: 05-gameplay.md (quizzes)
- Change: after a person's quiz, their line in the interaction panel is one of a few built-in lines
  for right, wrong or partly right. No world field. Notices also move to the bottom right corner
  beside the panel where there is room (09-ui-style-guide.md).
- Reason: human's feedback.
- Impact on other modules / phases: none.

## SCR-1970: Title-case task and epic names; no blueprint schema world

- Date / milestone: 2026-12-27
- Status: implemented
- Spec sections affected: docs/spec/04-world-format.md (shipped worlds)
- Change: every task title and epic name of a shipped world is title case, and a test holds it. The
  "Blueprint Schema" world is no longer shipped or listed. The blueprint schema example stays in
  `docs/blueprint-spec/`, which Create from AI and the schema tests use.
- Reason: human feedback.
- Impact on other modules / phases: none.

## SCR-1972: A day can end by itself; collectible and game goals

- Date / milestone: 2026-12-27
- Status: implemented
- Spec sections affected: docs/spec/04-world-format.md (objectives), scenarios v3 schema
- Change: `goHome.auto` ends the day once it could be left, after the player has closed what was
  open (on the last day the week ends with it). It needs a goal or a main task. Two new kinds of
  goal and bonus goal: `collectibles` (picked up in this run) and `games` (today's object games
  won, practice aside). Auto play plays object games for a `games` goal and leaves collectibles to
  the player.
- Reason: tutorial worlds end when their one objective is met.
- Impact on other modules / phases: optional fields; existing worlds are unchanged.

## SCR-1973: The Test worlds are Tutorial worlds

- Date / milestone: 2026-12-27
- Status: implemented
- Spec sections affected: docs/spec/01-requirements.md (FR-PLY-02), 04-world-format.md (tutorial worlds)
- Change: the list filter **Test** is **Tutorial**, `content/test/` is `content/tutorial/`, and each
  small world `test-<feature>` is `tutorial-<feature>`, named "Tutorial: …". Full World Test keeps
  its name under the new filter. Records kept under the old ids no longer show.
- Reason: human asked.
- Impact on other modules / phases: links to `preset/test-*` no longer resolve.

## SCR-1974: Each tutorial world teaches one mechanic

- Date / milestone: 2026-12-27
- Status: implemented
- Spec sections affected: docs/spec/04-world-format.md (tutorial worlds)
- Change: every "Tutorial: …" world is one day with one mechanic and one simple objective, and ends
  once it is met (Leaving Work Early and Endings end with Leave Work). Names, tasks and descriptions
  are plain. Work talks remain only in Social Capital, Reputation and Minimum Reputation. The
  Minigames tutorial is now objects with repeatable games and practice, and the separate Object
  games tutorial is gone. Engine tests that need richer worlds use `test/fixtures/worlds/`.
- Reason: human asked.
- Impact on other modules / phases: `preset/tutorial-object-games` no longer exists.

## SCR-1980: Welcome picture in Lifelike

- Date / milestone: 2026-12-26
- Status: implemented-pending-spec
- Spec sections affected: 06 (welcome screen)
- Change: the two welcome screen pictures are retaken in the Lifelike style on High graphics quality,
  with the same team and poses. The wall and floor colors behind them follow the new pictures, and a
  soft shade behind the title keeps the words readable on the lighter wall. In Lifelike, the hips of
  a figure now stay inside the torso's hem, which removes a jagged line at the waist.
- Reason: human asked for the new pictures.
- Impact on other modules / phases: none.

## SCR-1981: Lifelike portraits with a larger head

The Lifelike portrait now uses the plain portrait's head size and framing, with soft light, a fine
line, a nose and a shine on the hair, in place of the small head on a long neck (human, 2026-12-27).

## SCR-2000: A world's own starting point

- Date / milestone: 2026-12-27
- Status: implemented
- Spec sections affected: 04, 05 §3
- Change: an optional `startingPoint` in `.world` names what stands where the computer does: the
  object, its desktop, its mark, and the name and icon of each app, the AI chat included. Every
  text that named the computer or an app uses these words; what is left out keeps the computer's.
  The World Editor edits them, its checks warn about world texts that keep a replaced word, and a
  renamed mark also replaces the computer icon of Back to Work, Remote Work and the mail button.
- Reason: feedback; each new world should feel like its own place. Tied to the world, not the
  rendering style, because a player can switch styles in Settings.
- Impact on other modules / phases: the seven new story worlds use it. Pictures in the Help! pages
  still show a computer.

## SCR-2001: The starting point may be any shape

- Date / milestone: 2026-12-27
- Status: implemented
- Spec sections affected: 05 §3, 08
- Change: besides being within 1.8 m of the object's middle, standing at its approach point uses
  it, and a click anywhere within its footprint's radius counts.
- Reason: a wide or deep object would otherwise be out of its own reach.
- Impact on other modules / phases: auto play walks to the approach point of such an object.

## SCR-1990: A fourth difficulty, extreme

- Date / milestone: 2026-12-27, groundwork for the story worlds.
- Status: implemented-pending-spec (docs 04 and 05 updated).
- Spec sections affected: doc 04 (scenario rating, task, trivia, puzzle and object-task schemas), doc 05 §7.
- Change: `extreme` joins `easy`, `medium` and `hard` wherever a difficulty is named: the scenario
  rating, tasks, trivia questions, puzzle levels, draw selections and object tasks.
- No built-in extreme minigame levels were added. An extreme task draws the world's own extreme
  levels when it has any, else the built-in hard ones with 80 % of their time (rounded to whole
  seconds; Inbox Sort divides it over its emails). Extreme trivia has no fallback: a world writes it.
- Reason: the Story worlds design has hard and extreme scenarios, and the hard levels with less time
  are all still winnable (tested), so 330 more levels would add work and little else.

## SCR-1991: The difficulty check plays with perks and reports Completion

- Date / milestone: 2026-12-27, groundwork for the story worlds.
- Status: implemented (docs/engineering/simulated-playtesting.md updated).
- Spec sections affected: none of the game's; the measuring tool only.
- Change: `npm run difficulty` takes `--all` (auto play takes up all work) and `--perks <ids>`, and
  prints the idle share of the week and Completion. It also stops after the world's last day.
- Reason: hard and extreme scenarios must need well-chosen perks to reach 100 % Completion.
- Impact: the planner has an `all` option that only the tool sets.

## SCR-1992: Walls at a slant can be slid along, and pictures hang on curves

- Date / milestone: 2026-12-27, groundwork for the story worlds.
- Status: implemented-pending-spec (docs 04, 07 and 08 updated).
- Spec sections affected: doc 08 §2 (collision), doc 07 §6 (pictures and windows), doc 04.
- Change: walking into a slanted wall slides along it instead of stopping. A wall picture follows
  its wall's angle, and may cross the pieces of a gentle curve.
- Reason: the story worlds have curved and angled walls. Walking with the keyboard stuck at every
  slanted wall, and a picture on one cut into it.
- Impact: none on formats. Axis-aligned walls behave as before. Windows on curves still need one
  straight piece.

## SCR-2020: Topple & Co. is three easy scenarios

- Date / milestone: 2026-12-27, story worlds.
- Status: implemented (world content; the design is docs/world-designs/story/topple-and-co.md).
- Spec sections affected: none.
- Change: Ep. 2 drops from Hard to Easy (every task and game easy, no minimum Reputation, lower daily
  goals, Help every 4 hours). Ep. 3, The Secret Send-off, is new and opens after Ep. 2.
- Reason: the approved story world set is E E E.
- Impact: records and EP of Ep. 2 are kept under the same id. No format or code change.

## SCR-2030: Two Names on the Door is built, from a world builder

- Date / milestone: 2026-12-27, the first of the seven new story worlds.
- Status: implemented.
- Spec sections affected: none. Formats and rules are unchanged.
- Change: the shipped world `content/story/two-names/` (three weeks, one floor, its own starting
  point). Its files are written by `node tools/build-world.mjs two-names` from
  `tools/worlds/two-names/`; the low-poly model writer moved to `tools/worlds/glb.mjs`, shared with
  `tools/make-game-props.mjs`.
- Reason: the approved story world designs. Writing a world once, as rooms, people and a day table,
  keeps its many files consistent and gives the next worlds a pattern.
- Impact: none on the app. Shared furniture models are copied from Topple & Co. at build time.

## SCR-2040: The Little Museum is built

- Date / milestone: 2026-12-27, the third of the new story worlds.
- Status: implemented.
- Spec sections affected: none. Formats and rules are unchanged.
- Change: the shipped world `content/story/little-museum/` (three weeks, one floor of galleries, the
  catalogue desk as its starting point, Papercraft style), written by
  `node tools/build-world.mjs little-museum` from `tools/worlds/little-museum/`.
- Reason: the approved story world designs.
- Impact: none on the app or on `tools/worlds/kit.mjs`.

## SCR-2041: The Little Museum has more to do on easy

- Date / milestone: 2026-12-27.
- Status: implemented.
- Spec sections affected: none. Formats and rules are unchanged.
- Change: “The Dinosaur Room” gets three optional errands a day; “The Borrowed Collection” asks for
  Reputation 56 instead of 55 on Thursday.
- Reason: human asked for both misses to be closed: doing everything on easy should take about twice
  as long as passing, and careless play on medium should pass under 60 %.
- Impact: none on the app.

## SCR-2050: Stair treads are drawn in stairwells only

- Date / milestone: 2026-12-27, The Millwheel Bakery
- Status: implemented
- Spec sections affected: blueprint spec (stairs connectors)
- Change: a stairs stop draws treads only when it lies in a space of type `stair`. A stop on a
  landing or in a room gets the up or down badge and keeps its floor free.
- Reason: treads fill the space they are in and are solid. On a round landing or in an open loft they
  blocked the doors. A world there places its own stair model.
- Impact: none on existing buildings, whose stops all lie in stairwells.

## SCR-2051: The world builder takes several floors, odd shapes and a choice without a meeting

- Date / milestone: 2026-12-27, The Millwheel Bakery
- Status: implemented
- Spec sections affected: none (tooling, `tools/worlds/kit.mjs`)
- Change: a room may say its `level`, and a world may bring its own `blueprint`. A scenario may lock
  floors (`floorLocks`) and ask its week's choice in a work talk on one day (`choice`). Object games
  are offered on the world's own days only.
- Reason: the Millwheel Bakery has three floors, round walls, three days and no meetings.
- Impact: Two Names on the Door builds unchanged.

## SCR-2060: Capeside Support is built, with changes to its design

- The world is `content/story/capeside/`, written by `node tools/build-world.mjs capeside`.
- **A meeting every day** in all three scenarios, two and a half hours in Ep. 1 and three and a
  quarter in Ep. 2 and 3. The design had one or two a week. In a small tower with a lift that left
  an average player idle 75 to 81 % of the week.
- **Five o'clock couriers** in Ep. 2 and 3, as in Two Names, so that 100 % Completion needs perks.
- "Lift and stair" is two rooms. Every goal and bonus was retuned by measurement; the design's
  tables hold the built numbers.

## SCR-2070: Bitmap Basement, the second story world

The approved design is built: a game studio of 1987 on two floors with three scenarios (Hard, Hard,
Extreme), pixel style. Sources are in `tools/worlds/bitmap-basement/`; the shared kit now builds
worlds with several floors, stairs and open tunnel joins. No format or rule change.

## SCR-2080: The Harbor Gazette is built

- Date / milestone: 2026-12-27, the fifth of the new story worlds.
- Status: implemented.
- Spec sections affected: none. Formats and rules are unchanged.
- Change: the shipped world `content/story/harbor-gazette/` (three weeks, three floors, a wedge-shaped
  newspaper building, the copy desk as its starting point, Noir style), written by
  `node tools/build-world.mjs harbor-gazette` from `tools/worlds/harbor-gazette/`.
- Reason: the approved story world designs.
- Impact: none on the app or on `tools/worlds/kit.mjs`. The building uses the polygon floor writer in
  `tools/worlds/millwheel-bakery/geometry.mjs`.

## SCR-2090: One hint cooldown in every scenario

- Date / milestone: 2026-12-27, human feedback.
- Status: implemented.
- Spec sections affected: 04 (scenario fields), 05 §5.
- Change: a hint is ready again 4 in-game hours after it is used, in every scenario, and every
  morning. The scenario field `helpCooldownHours` (SCR-130) is removed; a scenarios file that still
  has it no longer loads. "Upgrade a copy" and `tools/upgrade-world.mjs` delete it. Perks that
  shorten or double up the cooldown are unchanged.
- Reason: the cooldown for a hint should be the same at every difficulty.
- Impact: difficulty now comes from goals, minimum Reputation, game difficulty, meetings and
  timers. Weeks that had 6 or 8 hours offer more hints. The simulated players take no hints without
  Mastermind, so the measured idle and pass numbers do not change.

## SCR-2100: The story worlds differ in bonus goals, task paths, talk, walls and names

Asked by the human on 2026-12-27. No format or rule change; only content and the story world builder.

- Built worlds but Topple ask for a second bonus of their own: social scales, ticket stubs or a named
  job daily, spare Reputation on Capeside's Friday, a machine game on Bitmap's Thursday. The PP
  bonus pays 2 EP instead of 3 and the second 1.
- Tasks use `requires`, which no story world did: paths in order (Museum), main tasks in order
  (Bakery).
- The Museum and the Bakery have their own work talk odds.
- Capeside's first week asks a little more on Friday, and Two Names' third week a little less Reputation.
- Angled walls in Two Names, the Museum and Bitmap Basement's basement. Some furniture moved to fit.
- Shared Topple models are tinted per world.
- Names used by more than one world were changed.

## SCR-2120: Skyport Nine built

The eighth story world, from its approved design, with these differences: angled floors, a Monday meeting in each scenario, a late courier each day so that 100 % Completion needs perks, meeting times of 11:00 or later, goals retuned from simulated play, and no hint cooldown of its own. As the variety rules ask, Friday has a second bonus (one whole story cleared) and all furniture is the world's own models.

## SCR-2140: Each story world ships its own song

- Date / milestone: 2026-12-27.
- Status: implemented-pending-spec
- Spec sections affected: none of the formats; the story world designs' music.
- Change: each story world plays its own song from its audio bank instead of a built-in menu track.
  Topple & Co. keeps its two songs for Ep. 1 and 2 and gets a third for Ep. 3, so it alone has music
  per scenario. The songs are credited to Claude.
- Reason: human liked the eight sample clips and asked for full songs in the worlds.
- Impact on other modules / phases: the world builder keeps `lib/audio/` and writes the audio bank.
  The single file grows by about 9 MB.

## SCR-2150: The audio preview is a media player

- Date: 2026-12-27.
- Status: implemented; spec updated.
- Spec sections affected: doc 06 §5 (Audio preview).
- Change: the World Editor's Audio preview lists every sound in one panel, filtered by kind and
  search, and plays them from a second panel with a position slider, previous, play or pause, stop,
  next, repeat, shuffle, mute and volume. Each sound says where the world uses it. The menu's little
  player is hidden while the preview is open, instead of grayed out.
- Reason: the human asked for a more robust audio editor, laid out as a media player, now that
  there is much more media.
- Impact: editor only. No data format changes.

## SCR-2160: Credits that scroll, as a game's do

- Date / milestone: 2026-12-27, human feedback.
- Status: implemented-pending-spec
- Spec sections affected: 06 §1 (About).
- Change: About's "AI credits" list is replaced by a **Credits** button. It opens a dialog whose
  credits climb by themselves, grouped by role: direction and design (the human, by name, as the
  human asked), programming and content, music song by song with its maker (the menu tracks and each
  world's audio bank), greeting voices with the elevenlabs.io link, playtesting, test data, fonts and
  libraries. Holding it stops it, it can be scrolled by hand, and with reduced motion it stands
  still.
- Reason: human request.
- Impact on other modules / phases: a world's music with a `credit` in its audio bank is listed with
  no further change.

## SCR-2180: Story worlds in order of difficulty, each with its style's icon

- Date: 2026-12-27.
- Status: implemented.
- Spec sections affected: doc 06 §3.
- Change: story worlds are listed by total difficulty (their scenarios' ratings added up), lowest
  first. In Play each shows an icon of its own rendering style beside its name.
- Reason: human feedback.
- Impact: a new story world takes its place from its ratings; there is no list to keep.

## SCR-2181: Real time played, shown in Play

- Date: 2026-12-27.
- Status: implemented.
- Spec sections affected: doc 03 §6, doc 06 §3.
- Change: progress keeps the real time spent playing each scenario, and the Play table has a Played
  column with each world's total.
- Reason: human feedback.
- Impact: a new optional `playedMs` field in the progress file. Older files read as never timed.

## SCR-2182: No Interact button; the joystick gives way to menus

- Date: 2026-12-27.
- Status: implemented.
- Spec sections affected: doc 08 (keys).
- Change: the Interact button at the top right is gone (F and the prompt above the clock stay). On
  touch screens the first-person joystick is hidden while the Menu or a window is open.
- Reason: human feedback.
- Impact: none elsewhere.

## SCR-2190: High graphics by default, and a local frame record

- Date / milestone: 2026-12-27, human feedback.
- Status: implemented-pending-spec
- Spec sections affected: 03 §4; 07 §9.
- Change: Graphics quality starts on High. Settings are version 2; a version 1 store with Medium moves to High, since it cannot be told from the old default. The game keeps a local tally of frame times per style and quality, which nothing shows or sends.
- Reason: human request.
- Impact on other modules / phases: None.

## SCR-2191: Ceilings with color and decor

- Date / milestone: 2026-12-27, human feedback.
- Status: implemented-pending-spec
- Spec sections affected: 07 §5.
- Change: First-person ceilings take each room's wall and floor colors, with beams, tiles or coffers, lamps and an occasional fan or vent.
- Reason: human feedback: ceilings were plain white.
- Impact on other modules / phases: None.

## SCR-2192: Stair treads stay inside their stairwell; Capeside grows

- Date / milestone: 2026-12-27, human feedback.
- Status: implemented-pending-spec
- Spec sections affected: 03 §2.
- Change: Treads are trimmed to fit a stairwell with slanted or curved walls. Capeside's floors grow from 16 × 12 m to 20 × 15 m and its round lounge from a 3.5 m to a 4.75 m radius.
- Reason: human feedback: Capeside was cramped and stairs poked through a wall.
- Impact on other modules / phases: Capeside's generated files change; its difficulty was measured again, with meetings 15 minutes shorter in Ep. 1 and 2 and higher Reputation goals in Ep. 1. The bakery's spiral stair is lowered to fit under its ceiling.

## SCR-2200: A base library of models that worlds reference

Asked by human: are assets copied into every world, and can a world bring its own and reference a
base library for the rest.

- Twenty everyday models (desk, chair, table, sofa and so on) were copied into up to 36 worlds. They
  are now in `src/game/props/base/`, once each. A furnishing names one with
  `"modelKey": "base-<name>"`, as minigame objects already name `game-<name>`.
- New optional field `tint` on a furnishing definition: a color mixed half and half into a base
  model's colors. The story world builder writes it in place of a tinted copy of the file.
- A world keeps its own GLB files (`lib/assets/`) for what only it has. A test fails if a shipped
  world copies a base model or repeats another world's model.
- GLB files under `content/` went from 7.9 MB to 2.8 MB, plus 0.7 MB for the base library.
- Library > Objects > Preview lists the base models a world uses after its own.
- A world with its own copies still loads as before.

## SCR-2220: A goodbye chat before the week's results

- Date / milestone: 2026-12-27, human feedback.
- Status: implemented-pending-spec
- Spec sections affected: 04 (endings file), 05 §9.
- Change: an endings headline may carry `farewell` (a `personId` of the people bank and 1 to 6
  lines). Passing the last day opens a chat with that person in the interaction panel; the scorecard
  shows after Goodbye. Every story world's headlines have one.
- Reason: human request: the results popped up too suddenly.
- Impact on other modules / phases: the endings schema gains an optional field and now uses the
  people bank. Auto play stays on until the chat has ended.

## SCR-2240: Reputation answers look and roll like social answers

- Date / milestone: 2026-12-27
- Status: implemented
- Spec sections affected: 05 (Work talk), 09 (offers and odds)
- Change: a reputation question's bar (work talk and meeting) sits under its answer, shows the
  chances as widths only, with "+N" and "−N" at the ends. The picked answer's slider bounces along
  the bar and stops in the part rolled; the answer counts when it stops. The result line no longer
  gives the chance. The run can roll an answer without applying it (`rollPrompt`,
  `rollMeetingPrompt`), on the same seeded stream, so outcomes are unchanged.
- Reason: human asked.
- Impact on other modules / phases: none.

## SCR-2250: Favors, a sure way to Reputation and social capital

- Date / milestone: 2026-12-27, human feedback.
- Status: implemented-pending-spec
- Spec sections affected: 04 (setup file, task bank), 05 §2, auto play.
- Change: a setup person may carry `favor`, a fetch task that ends with them. It is offered, again
  and again, while the run is below a day's Reputation or social capital goal that it raises. A
  task's reward may add `reputation` and `capital` (to the colors of the offering person's type),
  and its `ep` may be 0. Every story world, and three tutorial worlds, have favors.
- Reason: human request: goals that depend on chance need a deterministic route that takes longer.
- Impact on other modules / phases: setup and task-bank schemas gain optional fields; world checks,
  auto play and hints know favors; a social award may come from a task. Average and careless players
  pass more often.

## SCR-2260: Each rendering style has its own ceiling

- Date / milestone: 2026-12-27, human feedback.
- Status: implemented-pending-spec
- Spec sections affected: 07 §10.
- Change: The ceiling's pattern, lamps and odd pieces follow the rendering style, not only the room; its shade still comes from the room's walls and floor.
- Reason: human feedback: ceiling decor did not change with the style, unlike everything else.
- Impact on other modules / phases: `src/render` only; no format or gameplay change.

## SCR-2270: Favors only after the day's other goals

- Date / milestone: 2026-12-27, human feedback.
- Status: implemented-pending-spec
- Spec sections affected: 05 §2, auto play.
- Change: a favor is offered only once the day's goals other than Reputation and social capital are
  met (on a day that asks for some of its goals, as many of those others as can count). Goals are
  not retuned until more play testing.
- Reason: human request.
- Impact on other modules / phases: Bitmap Basement's favor items stay on the person's own floor, so
  that two favors still fit a day. Pass rates for slower players fall back a little.

## SCR-2280: A bigger end of day

- Date / milestone: 2026-12-28.
- Status: implemented.
- Spec sections affected: 04 (daily objectives: `teaser`), 05 (scorecard).
- Change: the day results count up PP, EP and Reputation (skipped by any press), stamp "New best"
  when the run beats the scenario's earlier best PP, and show the day's teaser about tomorrow. A day
  of `objectives` may carry `teaser`, at most 60 characters; every story scenario has one on each
  day but its last.
- Reason: human request, so that players want to start the next day.
- Impact on other modules / phases: scenarios schema (version unchanged, field optional), the
  story world kit, run progress.

## SCR-2290: Light follows the clock

- Date / milestone: 2026-12-27, polish wave
- Status: implemented-pending-spec
- Spec sections affected: 07 §11 (new)
- Change: the world is lit for the time on the workday clock: bright morning, golden afternoon,
  dusk by 5 PM, per rendering style. Challenges keep the midday light.
- Reason: the human approved it as polish. Days feel different and time visibly runs out, with no
  added text.
- Impact on other modules / phases: the renderer gained `setTimeOfDay`. Only colors, light
  strengths and the sun's height change, so there is no new drawing pass or rebuild.

## SCR-2300: Rewards are felt

- Date / milestone: 2026-12-27, approved polish list.
- Status: implemented-pending-spec
- Spec sections affected: 03 §6, 05 §10.
- Change: Points that rise fly to their bar at the top left and a bar that falls shakes; the NPC involved cheers or slumps, as a figure and a portrait; the phone buzzes where it can. New setting `game.vibrate`, on by default. Reduced motion keeps only an outline on the bar.
- Reason: human approved "rewards you can feel": points fly to their bar, the NPC reacts, phones buzz.
- Impact on other modules / phases: `src/game/rewards` (new), the interaction panel, `src/render` figures; settings gain one field with a default; no world format change. The notices are unchanged.

## SCR-2320: Lighter drawing, a slow-game notice and a load test

- Date / milestone: 2026-12-27, performance wave
- Status: implemented-pending-spec
- Spec sections affected: 07 §9
- Change: only ceilings that can be seen are drawn (SCR-2320); sound calls a browser refuses are
  taken quietly (SCR-2321); shaders compile behind the loading screen (SCR-2322); a slow game is
  told of, with a way to Display settings (SCR-2323); a lost graphics context is told and logged
  (SCR-2324); a load test plays world after world (SCR-2325); repeated furnishings are instanced
  (SCR-2326); draw counts include a style's extra passes (SCR-2327).
- Reason: the human saw the game lock up or not load properly once, and asked for load tests,
  optimizing from them, and a notice when performance suffers.
- Impact on other modules / phases: the renderer gained `ready`; the Settings form takes a tab to
  open on. Exit now releases the graphics context.

## SCR-2330: X leaves from the Exit dialog

- Date / milestone: 2026-12-27, human feedback
- Status: implemented-pending-spec
- Spec sections affected: 05 (Exit)
- Change: in the Exit dialog, X confirms Exit, and the button shows the key. A held key does not
  count.
- Reason: the human wants to quit with Esc, X, X.
- Impact on other modules / phases: none.

## SCR-2331: Challenge worlds start with their doors closed

- Date / milestone: 2026-12-27, human feedback
- Status: implemented-pending-spec
- Spec sections affected: world-designs/challenge (How it plays)
- Change: in all four Challenge worlds, the doors that stood open at the start are ordinary closed
  doors. Locked doors are unchanged.
- Reason: human feedback.
- Impact on other modules / phases: content only (Access of each Challenge world).

## SCR-2332: The time bar stays unfaded under the map

- Date / milestone: 2026-12-27, human feedback
- Status: implemented-pending-spec
- Spec sections affected: 05 (clock)
- Change: while the map opened from the game is up, the time bar stands in front of its backdrop, as
  it looks when time is running. Windows that stop the clock still fade it.
- Reason: the map is the one window that does not stop time, and the faded bar said otherwise.
- Impact on other modules / phases: none.

## SCR-2340: Goals for a low social result

- Date / milestone: 2026-12-27, human feedback.
- Status: implemented-pending-spec
- Spec sections affected: 04 (scenario goals, setup `favorLow`), 05 (goals,
  favors, social questions, Social Butterfly), auto play.
- Change: a new goal kind `social-low` (`axis`, `max`): a color at or below a value at the end of a
  day. One scenario asks a color one way only. A favor's capital moves each color the way the scenario asks; a setup
  person may carry `favorLow`, offered in place of `favor` where a color of theirs is low. Four story scenarios ask one color to be low.
- Reason: human request: answers that lose social capital should sometimes be the ones to pick.
- Impact on other modules / phases: scenarios and setup schemas; favors, hints, Social
  Butterfly and auto play follow the goal's direction.

## SCR-2360: The clock runs under the Menu's windows

- Date: 2026-12-28
- Status: implemented
- Spec sections affected: 05 §1, 02, ADR-015
- Change: Tasks, Calendar, Directory, the character sheet and Exit no longer pause the game, like
  the full map already did; Settings still does. The time bar stands over them. Movement keys do
  nothing behind them (the map apart). A meeting to join, or the person, thing or starting point the
  player walks up to, takes their place. Dialogs that need an answer, tasks, minigames and the
  starting point's screen pause as before.
- Reason: human feedback.

## SCR-2361: Style names and "Start here!" in the Play list

- Date: 2026-12-28
- Status: implemented
- Spec sections affected: 06 §3
- Change: the style icons are replaced by the style's name; the easiest story world shows
  "Start here!".
- Reason: human feedback.

## SCR-2362: A notice when the primary objectives are done

- Date: 2026-12-28
- Status: implemented
- Spec sections affected: 05 §9
- Change: once a day, when the day's goals and limits are first met, a notice says so and that the
  player can leave early at the starting point, by its name; with main tasks still open it names one
  instead and says later that leaving is possible. It replaces "You're done for today".
- Reason: human feedback.

## SCR-2363: Customize marks a perk that can be enabled

- Date: 2026-12-28
- Status: implemented
- Spec sections affected: 06 §3
- Change: a red "!" on a world's Customize button while its banked EP can enable a perk at once and
  a tier has no perk equipped.
- Reason: human feedback.

## SCR-2370: Hold the Door is removed, and saves drop removed perks

- Date: 2026-12-28
- Status: implemented
- Spec sections affected: 05 §2 "Perks", 08 (doors), perks schema
- Change: the Hold the Door perk is gone, so doors close again once the player is away. Every world
  that offers all perks now holds 50 EP less (1100 → 1050). A saved pool gets back what was paid
  for a perk its world no longer sells (also unequipped), is then held to the new most, and is
  written back when the Play list shows it. A world file that still lists a retired perk loads
  without it.
- Reason: human feedback: many doors held open would cost performance.

## SCR-2380: A crash while the office loads

- Date: 2026-12-28
- Status: implemented
- Spec sections affected: 03, 07 §9
- Change: the end of the log is kept in `localStorage`, so the page after a crash can show it with the
  loading step reached (SCR-2380). After a crash while loading, Graphics quality is saved as Low and a
  notice says so (SCR-2381). Phones and tablets use a smaller shadow map and picture textures and
  compile about four shaders at a time; a floor's music waits for the office to be on screen
  (SCR-2382).
- Reason: human feedback: on an iPhone the browser showed the loading screen twice, then its "Can't
  open this page" screen. The browser had ended the page twice, and nothing was left in the log.

## SCR-2390: A Challenge of minigames

- Date: 2026-12-28
- Status: implemented
- Spec sections affected: 04 "Challenge scenarios", 05 §1
- Change: a Challenge of minigames draws a new level each time the run is tried again and plays none
  twice while there are more. A solved game pays `ppPerRight` scaled by speed, as minigames are
  scored elsewhere, in place of all or nothing. The trivia bank schema no longer asks for at least
  one category and one question, so that a world without quizzes holds none.
- Reason: the minigame Challenge world (human feedback, issue #449).

## SCR-2410: Basic controls at first play, and Help! for new players

- Date / milestone: 2026-12-28
- Status: implemented
- Spec sections affected: 03 (world progress), 05 (start popups), 06 (Settings → Controls)
- Change: the first time each world is played, an overlay shows the basic mouse or touch controls
  after the start popup. World progress gains `controlsSeen`. Settings → Controls shows the same
  picture for both. Help! pages are rewritten for new players (EP and PP spelled out, touch
  controls), and Help! and Manual pictures have a zoom button.
- Reason: feedback from the first outside player; human asked for the overlay in every world.
- Impact on other modules / phases: none. Older progress files have no `controlsSeen`, so each
  world shows the overlay once.

## SCR-2420: a scenario may start social interaction on a later day

- Date / milestone: 2026-12-28, first outside playtest
- Status: implemented-pending-spec
- Spec sections affected: docs/spec/04-world-format.md (scenario fields)
- Change: scenarios file version 3 gains an optional `socialFrom` weekday. Before it no one asks a
  social question, the NPC panel has no "Get to know" choice and no circles, and an AI chat scores no
  social capital. Topple & Co.'s first scenario sets `tue`.
- Reason: a new player could not tell whether the social question was required, and it crowded out
  the first tasks.
- Impact: Monday asks for PP only there, and questions are counted per run, so later social goals are
  as reachable as before.

## SCR-2421: the whole answer is the button, and notices stay clear of it

- Date / milestone: 2026-12-28, first outside playtest
- Status: implemented-pending-spec
- Change: an answer of a question window is one block button. While a question is open, notices move to
  the top of the screen and let presses through, except on their close button.
- Reason: a player reported that only part of an answer button could be clicked. Notices raised by
  meeting someone lay over the answers on short screens.

## SCR-2422: "!" for tasks waiting in the Tasks window, in place of the count

- Date / milestone: 2026-12-28, first outside playtest
- Status: implemented-pending-spec
- Change: the Menu button and its Tasks entry carry the red "!" while an open quiz, game or Sudoku has
  no place to go to, so it is played from the Tasks window. A meeting's task is not counted. The entry
  no longer shows the number of open tasks.
- Reason: a new player did not know that some tasks are done from the Tasks menu.

## SCR-2423: a flag marks a task objective, in place of "?"

- Date / milestone: 2026-12-28, first outside playtest
- Status: implemented-pending-spec
- Spec sections affected: docs/spec/05-gameplay.md (marks), 07-world-rendering-camera.md (marks, maps)
- Change: the mark over a coworker, item or room that is a goal, the map's task goal symbol and its
  off-floor badge are a flag. The floor list shows a flag after a floor with a goal. The meaning of the
  marks is unchanged, and a "?" that opens help stays.
- Reason: "?" read as help.

## SCR-2430: the page does not zoom on phones

- **Date / milestone:** 2026-12-28
- **Status:** done
- **Spec sections affected:** 09
- **Change:** neither a pinch nor a double tap zooms the page, popups included. The camera, the maps
  and zoomable pictures keep their own pinch, and popups still scroll. A page the browser zoomed all
  the same can be pinched back. This ends SCR-961's and SCR-1733's "pinching still does".
- **Reason:** human feedback from the first outside player: an accidental zoom in a popup is very hard
  to get out of.
- **Impact:** `index.html` viewport tag, `theme.css`, `src/ui/page-zoom.ts`. Desktop browser zoom is
  unchanged. A player who relied on page zoom to read has the UI scale settings instead.

## SCR-2431: Display and Game in the main menu's Settings again; a Default style

- **Date / milestone:** 2026-12-28
- **Status:** done
- **Spec sections affected:** 06
- **Change:** the main menu's Settings have the Display and Game tabs again (undoes that part of
  SCR-1912; UI stays in a run only). Style has a **Default** choice, selected unless the player picked
  one, which draws each world in its own style. No style is colored as the default any more (ends
  SCR-1950's mark). Picking the style a world already has now keeps it for every world.
- **Reason:** human feedback.
- **Impact:** game UI only; stored settings are unchanged (no `styleChoice` means Default).

## SCR-2432: the camera starts closer

- **Date / milestone:** 2026-12-28
- **Status:** done
- **Spec sections affected:** 07
- **Change:** the third-person camera starts, and resets, at 22 m instead of fully out at 34 m. The
  range is still 12 to 34 m.
- **Reason:** human feedback: the starting room should mostly fill the view.
- **Impact:** every world. An upright phone shows less width than a desktop at the same distance.

## SCR-2440: Controls are written for the player's device

- Date: 2026-12-28.
- Status: implemented.
- Spec sections affected: doc 06 §1.
- Change: the first-play picture, Help!, the Manual and Settings → Controls name only the controls
  of the device: touch on a phone or tablet, mouse and keyboard on a PC.
- Reason: asked for by human.

## SCR-2441: Reset everything gives a first run

- Date: 2026-12-28.
- Status: implemented.
- Spec sections affected: doc 03 (stored data), doc 06 §2.
- Change: Reset everything empties every store of the browser, not only the listed categories, and
  loads the game again from the welcome screen. The per-kind resets are unchanged.
- Reason: asked for by human: the first-play controls and the New marks did not come back.
- Impact: the storage port gains `clear()`.

## SCR-2442: Customize waits for EP; Play comes first in the list

- Date: 2026-12-28.
- Status: implemented.
- Spec sections affected: doc 06 §3.
- Change: in the Play list, a world's Customize button is off until that world has earned EP, and
  says "Earn some EP by playing!" when pressed. The Play button is the first column.
- Reason: asked for by human.

## SCR-2450: auto play runs the clock while it waits

- **Date / milestone:** 2026-12-28
- **Status:** done
- **Spec sections affected:** autoplay
- **Change:** with nothing to do until a later time (including a meeting's start and 5:00 PM), auto
  play shows "Waiting" and the clock runs there in 2 seconds instead of jumping. Stopping it on the
  way leaves the clock where it got to. The clock stands still while a window is open or the page is
  hidden.
- **Reason:** human feedback: the player should have time to interrupt while time advances.
- **Impact:** live play only. The clock jumps after a finished meeting or leaving work are unchanged.

## SCR-2451: coworkers walk through skipped time

- **Date / milestone:** 2026-12-28
- **Status:** done
- **Spec sections affected:** autoplay
- **Change:** whenever the clock jumps forward (auto play's waiting, the end of a meeting, leaving
  work), coworkers are moved through the skipped time in short steps, so they end up where they would
  have been had it passed.
- **Reason:** human feedback: fast forward should not change where coworkers are.
- **Impact:** live play. Floors that are not loaded work as in normal play.

## SCR-2460: People talk in a meeting before its tasks

Human feedback, 2026-12-28. What is said in a meeting (opening lines and the sender's briefing) is
no longer text inside the meeting window. Each speaker talks in the interaction panel, as in a chat,
with **Continue** as the only choice. A small window above holds the world's meeting picture and
**Abandon**. The step's window opens after the last line. Abandoning is confirmed in a pop-up, never
inside a dialog. Changes SCR-1941 (portrait and words inside the window).

## SCR-2470: A floating joystick in first person (human feedback, 12-29)

The joystick fixed in the bottom left corner is gone. In first person on a touchscreen, a finger
that lands on the left half of the view holds a joystick there, and any other finger looks around.
It fades quickly on release, and a new press cancels the fade and shows it at the new spot. The
base follows a finger past the rim, there is a small dead zone, and a press under 0.3 s that stays
put still counts as a tap. Sideways on the stick still turns, as before (no strafing). The third
person keeps its controls. Code: `src/game/touch-controls.ts`.

## SCR-2471: No shortcut keys on phones (human feedback, 12-29)

Phones and tablets (the main pointer is a finger) show no shortcut keys beside buttons and menu
lines: every `kbd` is hidden there, whatever the screen's size, and the prompt above the clock
drops its "(F)".

## SCR-2472: Sideways on the stick steps sideways

On touchscreens in first person, the joystick's sideways axis now strafes instead of turning, since
the right half of the view does the looking (SCR-2470), as most phone games do. Keys are unchanged.
This replaces the "sideways still turns" line of SCR-2470.

## SCR-2480: In-game help, with a setting and a dialog for each first

- Date / milestone: 2026-12-29
- Status: implemented
- Spec sections affected: 03 (settings, world progress), 05 (start popups), 06 (Settings → Game)
- Change: a new setting, Settings → Game → **Show in-game help** (`game.inGameHelp`, default on).
  With it on, the basic controls show at the start of every run, and a short dialog with a picture
  explains, once per run, the first task, collectible, EP, PP, Reputation change, social capital
  change and primary objective met. Each has the setting's switch. The clock waits under them,
  they open one at a time once no other window is up, and they never show under auto play.
  World progress no longer keeps `controlsSeen`. Replaces the once-per-world overlay of SCR-2410.
- Reason: human feedback.
- Impact on other modules / phases: none. An old `controlsSeen` in a progress file is ignored.

## SCR-2490: Everything is used from its own room

Human feedback, 2026-12-29. NPCs, objects, pictures, collectibles, the starting computer, stairs and
elevators are used only from the room they stand in, never through a wall. This holds for the use
prompt, clicks and taps, and auto play. A walk up to something ends inside its room.

## SCR-2491: Collectibles lie on the floor

Human feedback, 2026-12-29. A collectible is a picture lying flat on the floor with its sparkles over
it, not a picture standing in the air. One placed inside furniture lies on the free floor beside it,
in the same room. Changes SCR-1070 (drawing only).

## SCR-2492: The Directory lists kinds of offerings and their requirements

Human feedback, 2026-12-29. Under a person the Directory lists what there is by kind (Active task,
Task offer, Meeting invitation, Work talk, Social interaction, Chat), without names. One that has a
Reputation requirement today says it in parentheses, and is grayed while the player does not meet it.
No world has a social capital requirement. The search no longer finds task or meeting names.

## SCR-2493: Objective bars say the bound

Human feedback, 2026-12-29. Beside a Reputation or social capital goal, or a limit, a bar says only
"≥ 20" or "≤ -20"; the bar itself shows where the player stands. A count (PP, games, collectibles)
keeps "got / needed" during a run and says only the bound in the scenario picker.

## SCR-2494: Go here in the mail popup

Human feedback, 2026-12-29. The popup of the mail icon has **Go here** above the teleport: it walks
back to the starting computer, across floors. It needs no perk.

## SCR-2495: A favor is not offered beside its own reward

Human feedback, 2026-12-29. Right after a task is finished in an NPC's panel, the panel no longer
offers their favor again; it is there the next time they are talked to. The choice reads **Accept
favor** with the favor's name, and what it pays stands under the line, as for any task offer.

## SCR-2500: Story worlds grow from Topple to Skyport Nine

- Date / milestone: 2026-12-29
- Status: implemented
- Spec sections affected: world designs, story-worlds.md "Sizes"
- Change: every story world is larger than Topple & Co. and no larger than Skyport Nine, in the order
  given in "Sizes". Stair and lift icons keep 0.75 m of clear floor. Meetings are shorter so that free
  time stays near each level's range.
- Reason: human feedback; some worlds were cramped, and the Millwheel Bakery's stairs sat under a wall.
- Impact on other modules / phases: none on the file formats.

## SCR-2501: Bonus goals pay more, and more scenarios ask a social color low

- Date / milestone: 2026-12-29
- Status: implemented
- Spec sections affected: world designs, story-worlds.md "Bonus goals"
- Change: a story world's bonus goal pays 5 to 20 EP by the scenario's level, up from 1 to 5. The Box
  Art War asks for low Power instead of high; The Shuffled Labels and Three Weddings offer low Power
  as one more goal to choose. Perk prices are unchanged.
- Reason: human feedback.
- Impact on other modules / phases: none on the file formats. More EP a week means perks are enabled
  sooner.

## SCR-2510: A line can wait for finished tasks

Human feedback, 2026-12-29: stories should be more engaging without more text, with greetings, chat
and questions that refer to the world, its people and what the player has done. A dialogue bank line
gains an optional `after`: task ids that must all be finished before the line is said. Such lines,
with the day's `days` lines, come before the pool's plain ones. A line with both needs both. Every
pool keeps a line with neither, and an NPC greeting another NPC says only those. The content check
reports an `after` task that is not in the task bank. The dialogue bank stays version 1.

## SCR-2540: No abandoning or declining

- Date: 2027-01-02
- Status: implemented
- Spec sections affected: 01 FR-MTG-04; 04 minigame activities; 05 tasks, timed questions,
  minigames, objects, meetings; task bank schema.
- Change: a task, quiz, work talk, social question, game or meeting, once started, cannot be
  abandoned, and no task or meeting invitation can be declined. A task is done or expires; an
  invitation left alone lapses. `retryAfterAbandon` is removed from the task bank. In Challenge
  worlds a task is finished as it is started.
- Reason: human feedback. Abandoning no longer had a use, confused players and could leave an
  objective with no way to finish it.
- Impact: every timed question and game still ends when its time runs out, so nothing can stick.

## SCR-2541: Expired tasks say so

- Date: 2027-01-02
- Status: implemented
- Spec sections affected: 05 tasks.
- Change: a task past its deadline (or the end of its day) has the status **Expired**. It is not
  listed as open anywhere, its epic leaves the on-screen tracker when nothing of it can still be
  done, and the task list can be filtered to expired tasks.
- Reason: human feedback.
- Impact: none on saved formats or scoring.

## SCR-2542: One social question per person

- Date: 2027-01-02
- Status: implemented
- Spec sections affected: 05 social capital and perks; 04 social questions.
- Change: each coworker asks one scored social question per run instead of three; Networker gives
  a second one. Favors stay the sure way to a social capital goal.
- Reason: human feedback. Three per person was too much.
- Impact: Topple & Co's social ending lines move down to match (D-2580).

## SCR-2543: Click anywhere to say goodbye

- Date: 2027-01-02
- Status: implemented
- Spec sections affected: 05 interaction panel.
- Change: when the only choice in a person's or object's panel is leaving, a click or tap anywhere
  closes it.
- Reason: human feedback.
- Impact: none.

## SCR-2544: The same menu and app names in every world

- Date: 2027-01-02
- Status: implemented
- Spec sections affected: 04 starting point; 05 starting point; world schema.
- Change: the menu, the desktop apps and the computer desktop carry the same names in every world,
  those of Topple & Co. A world's `startingPoint` keeps only its `name` and `mark`; `desktop`,
  `apps` and `icons` are removed, and text tokens are `{station}`, `{Station}` and `{mark}`.
- Reason: human feedback. Custom names caused more confusion than they were worth.
- Impact: world files with the removed fields no longer load; the editor shows name and mark only.

## SCR-2550: The hosted version is separate files; the single file stays for local use

- Date / milestone: 2027-01-01 wave, point 33 (refactoring R7, R8)
- Status: implemented
- Spec sections affected: doc 02 §6 and §7, doc 10 (CI), ADR-002
- Change: human decision. `dist/9to5.html` stays one file that opens with a double-click. The hosted
  version is a small page that downloads worlds, models, pictures, sounds and fonts as files when
  they are needed, with no file over 25 MB, checked in CI, and it no longer offers the single file.
  Failed downloads are tried three times, then reported; a reload tries again. The shipped worlds'
  JSON is minified in both builds, so the sizes the lists show are smaller.
- Reason: hosts such as Cloudflare Pages limit each file to 25 MiB, and a page that holds every
  world made every visitor download all of them.
- Impact on other modules / phases: code that reads a shipped world beyond what the lists show calls
  `loadFolder` first. The address `/9to5.html` of the Pages site is gone.

## SCR-2560: The menu says Editor, and plainer screens

Human feedback, 2027-01-01 (points 39, 44, 45, 47, 52). The main menu's World Inspector is now
**Editor**. Its list offers **Inspect** for a built-in world and **Edit** for a user world, and the
opened world is titled **World Inspector** or **World Editor** to match. Menu descriptions were
rewritten and the office locations beside them removed. About drops its introduction line and its
link to the manual, which the menu already has. **Dependencies** and **Used by** are rows of their
own between a file's name and its buttons, without the `↗` mark. The menu music player is drawn
over the page's controls, such as the map zoom slider.

## SCR-2561: A blueprint test teleports to any room

Human feedback, 2027-01-01 (point 51). A run started from the Blueprint's **Test** tab shows every
floor and room on the map, and each room's popup has **Teleport**, with no perk and no wait. The tab
says in one line that it plays the raw blueprint, and that **Play** at the top of the editor uses all
configs. The run is marked in its address (`test=blueprint`) and always loads the saved blueprint,
never a world folder with the same id.

## SCR-2570: Coffee Run has no gentle levels

- Date / milestone: 2027-01-02, feedback wave of 01-01
- Status: implemented
- Spec sections affected: doc 05 §7 (shared levels)
- Change: Coffee Run's ten easy levels are gone. The former medium levels are now easy, the former
  hard levels medium, and hard has ten new levels of 23 to 28 obstacles in 20 s.
- Reason: the human found easy too easy.
- Impact: every world's Coffee Run tasks get harder; extreme tasks draw from the new hard levels.

## SCR-2571: Stapler Timing's hearts and triangles swap meanings

- Date / milestone: 2027-01-02, feedback wave of 01-01
- Status: implemented
- Spec sections affected: doc 05 §7
- Change: triangles are the staples still to land and hearts are the misses left. The game ends when
  the last heart goes, instead of after a fixed number of presses.
- Reason: the human asked for a hit to take a triangle and a miss to take a heart.
- Impact: a level that can no longer be won ends at once, so presses left over earn no partial hits.

## SCR-2572: Minigames show instructions, not flavor text

- Date / milestone: 2027-01-02, feedback wave of 01-01
- Status: implemented
- Spec sections affected: doc 04 (setup), doc 05 §7; setup schema
- Change: the setup's `minigameText` is removed from the format and from every world. A game shows
  one short instruction (Sudoku gains one), and the interaction panel under it is blank.
- Reason: flavor text distracts new players.
- Impact: a world file that still has `minigameText` no longer matches the schema.

## SCR-2574: Minigames are laid out in one centered column

- Date / milestone: 2027-01-02, feedback wave of 01-01
- Status: implemented, layout approved by human from screenshots
- Spec sections affected: doc 05 §7 (Window)
- Change: every game, Sudoku included, reads top to bottom: what to do, its numbers, the board, its
  buttons, the time bar. The game window uses the height there is. Only a short window (a phone held
  sideways) puts the text in a column on the left. Memory cards shrink the face, never the name.
- Reason: on tablets the numbers, the board and the buttons were scattered across the window.
- Impact: replaces the side column on desktop and tablet; no format change.

## SCR-2580: The bottom center is always in the middle

- Date: 2027-01-02.
- Status: implemented.
- Spec sections affected: 09 §3 (bottom center, phone layout, toasts).
- Change: the time bar, the interact button and the auto play or hint banner are one column across
  the screen, in the middle at every size. The chat window ends above them. The interact button is
  no longer hidden while the chat window is open on a phone-sized screen. On upright phones the
  clock no longer fills its row up to a notice (replaces SCR-1596): notices stand above it.
- Reason: human feedback. The clock kept a left edge clear of the chat window, so narrowing a
  window shrank it from the right and pushed it off center, then jumped beside **Menu**. Earlier
  fixes added an offset for each size and a measured width.
- Impact: the Menu button has a width of its own, its red mark on the corner; `play-screen/bottom.tsx` is new; `--clock-left` and `--clock-width` are gone. The smoke
  test narrows and widens the window and fails when either is off center.

## SCR-2581: A day starts standing

- Date: 2027-01-02.
- Status: implemented.
- Spec sections affected: 05 (the run).
- Change: a new day puts the player at the starting point standing still, and drops held keys, the
  mouse, the joystick and any walk ordered but not begun.
- Reason: human feedback: after a day that ended in mid walk, the player stood there in a walking
  pose.
- Impact: `Simulation.respawn` also resets the animation (teleports use it too);
  `CommandQueue.clear`.

## SCR-2582: Rewards fly with reduced motion too

- Date: 2027-01-02.
- Status: implemented.
- Spec sections affected: 05 §10, 09 §2.
- Change: the dots that fly to the Reputation and social capital bars, the swell and the shake play
  also when the device asks for reduced motion.
- Reason: human feedback: on a phone only a border showed around the bars. That outline was the
  reduced motion rendering.
- Impact: `rewards/fly.ts`, `rewards/rewards.css`.

## SCR-2590: A locked door names the room on the other side

- Date / milestone: 2027-01-01 wave, point 1
- Status: implemented
- Spec sections affected: doc 05 §6
- Change: human decision. The refusal at a locked door, and its map label while the player stands beside it,
  name the room behind the door as seen from where the player is.
- Reason: the message could say the room the player was in was locked.
- Impact on other modules / phases: `AccessState.message` takes the name; `beyondDoor` finds it.

## SCR-2591: Doors out of the building are for leaving work

- Date / milestone: 2027-01-01 wave, point 48
- Status: implemented
- Spec sections affected: docs 05 §6, 08
- Change: human decision. Doors to `outside` are locked until the day can be left early, then ask the same
  Leave Work question as the starting point. Declining keeps the player inside.
- Reason: a second, natural way to go home.
- Impact on other modules / phases: no data format change: any connection to `outside` is such a door, so blueprints
  need no update. Auto play still leaves from the starting point.

## SCR-2592: Doors out of the building look like exterior doors

- Date / milestone: 2027-01-01 wave, point 48
- Status: implemented
- Spec sections affected: doc 07
- Change: dark steel leaves with a daylight window, push bar and kick plate, and a green mat inside.
- Reason: they must be told apart from room doors.
- Impact on other modules / phases: every world and rendering style draws them alike.

## SCR-2593: Story world collectibles lie mostly by walls

- Date / milestone: 2027-01-01 wave, point 2
- Status: implemented
- Spec sections affected: doc 05 §12
- Change: human decision. In each of the eight story worlds about six of the eight collectibles lie within
  half a meter or so of a wall, on varied sides of the room, so that the camera must be turned. The
  Challenge and tutorial worlds are unchanged.
- Reason: they were too easy to spot in the middle of rooms.
- Impact on other modules / phases: `collectibles.json` and the world builders only; a test holds the share.

## SCR-2600: Decor has a visual editor

Asked by: human (2027-01-01), the first of the visual editors in the
[visual editors proposal](../architecture/visual-editors.md), built one at a time.

Library → Decor opens in **Visualize**: the finishes as color chips, the picked one on a 3D sample
room beside its name, id and floor and wall color. See
[Screens and editor](../spec/06-screens-and-editor.md#5-world-editor). No format change.

## SCR-2601: Read-only visual editors show their controls, off

Asked by: human (2027-01-01). A built-in world's visual editor shows the same controls as one of
your own, turned off. Before, **Characters** and **People** hid Add, Duplicate, Delete, Save and
Discard there.

## SCR-2610: Perks have their own sounds

Enabling, disabling, equipping and unequipping a perk each play a sound of their own (human
feedback 53). They are interface sounds (`perk-enable`, `perk-disable`, `perk-equip`,
`perk-unequip`), made by `tools/make-sounds.mjs`, at the effects volume of Settings. "+ All" plays
the enable sound once and "- All" the disable sound once.

## SCR-2611: The Studio plays every world's sounds

The main menu has a **Studio** (human feedback 46): every world's own music and sounds, then the
built-in ones and the game's own, in one list beside the World Editor's player. It filters by kind,
world and search, names each sound's world, and names no file. A world's sound has a link to that
world's Library → Audio → Preview. Listing loads no sound file; the hosted version's catalog holds
each world's sound list, so that no world is downloaded either. Test worlds come last.

## SCR-2620: Line counts by language, folder and file

Asked by: human (2027-01-01). `scripts/sloc.sh` (`tools/sloc.mjs`) counts total lines and lines of
code for every text file git tracks, by area, language, folder and file. Data (JSON, SVG) and
documents are listed by language only, so they do not swamp the code totals. `tools/loc.mjs`, which
needed `cloc`, is gone.

## SCR-2621: CodeQL metrics and coverage in the build report

Asked by: human (2027-01-01). The CodeQL job runs the JavaScript pack's Metrics queries on the
database it has just analyzed (`tools/codeql-metrics.mjs`), and the build report shows them with
coverage and code size. The job also runs the code quality queries, not only the security ones.
CodeQL's duplicated and similar line queries return nothing, so the report leaves them out.

## SCR-2630: A plainer task list

- An epic's row has no "n of m done" and no bar. Its reward stands under the EP and PP columns, with
  ✓ once earned.
- The map legend's padlocks replace "Unlocks", "Requires" and the missed-unlock sentence.
- The search box stands above the status filters; the type and difficulty lists are gone, as the
  columns sort by both.
- A task that can be started from the list has a red "!" beside its button.
- The day's main goals are headed "Primary" there ("Primary: any 2 of 3" where not all count).

## SCR-2631: Future Sight and Remote Work trade places

Remote Work is now the Knowledge perk of tier 2 and Future Sight that of tier 3, with each tier's
price and "one per tier" rule. Future Sight's line stands at the top of the task list, above the
search box. Networker's text names its 4 h cooldown.

## SCR-2632: No × on result screens; marks for a starting meeting

- Question and minigame result screens have only their own Continue or Done, which is centered.
- While a meeting on the calendar is starting, Menu, Calendar and the meeting show a red "!".
- Countdowns in tooltips change while shown.
- AI Chat without an LLM is grayed out with a tooltip and no line under it.

## SCR-2633: The Exit dialog's two amounts; idle time

The Exit dialog shows what earlier days keep and what today would lose on a line each. The day's
stats gain **Idle time**, the share of the running clock's time spent standing still.

## SCR-2640: A Challenge's PP counts only by a trophy, which can be played past

Asked by: human (2027-01-01). Each path of a shipped Challenge world ends in a trophy room behind
its third room, with the path's collectible in front of the trophy. The trophy asks **Take it** or
**Play on**; playing on gives that trophy up. A run sets a PP record only when it leaves by a
trophy. Taking a trophy no longer picks up collectibles on its own: they are picked up as usual.
The last trophy left cannot be given up, so that no run is left without a way to end.

## SCR-2641: A Challenge shows the controls help only

Asked by: human (2027-01-01). The dialogs that explain each first of a run are not shown in a
Challenge.

## SCR-2642: A Challenge's start popup states its rules

Asked by: human (2027-01-01). In place of the number of misses allowed, the popup says the seconds a
question, what a miss is, which miss ends the run, what an answer or game pays, and that PP counts
only by a trophy. The lines follow from the scenario's rules and the paths' tasks.

## SCR-2650: Finishes, furnishings and pictures per scenario

Asked by: human (2027-01-01): each scenario should look different on the same blueprint, with
defaults for all scenarios at the top and overrides below.

The building finishes, furnishing layout and picture layout take an optional `scenarios` object, by
scenario id: list entries replace or add by room, door or id, `remove` drops defaults, and other
fields replace the file's own. See
[World format](../spec/04-world-format.md#finishes-furnishings-and-pictures-of-one-scenario).
Older files load unchanged.

## SCR-2660: emotes

Asked by: human (2027-01-01, points 61). People make emotes. The player types one in chat
(`/bow`, `/wave`, `/clap`, `/facepalm`, `/dance`); NPCs wave with a greeting, dance for a finished
task, and clap or facepalm as the player leaves them with more or less Reputation (SCR-2662). Eight
more commands are proposals for the human to keep or drop: `/cheer`, `/shrug`, `/nod`, `/point`,
`/salute`, `/think`, `/spin`, `/stretch`. They have no trigger of their own.

## SCR-2661: first person shows the own body

Asked by: human (2027-01-01, point 62). Looking down in first person shows the player's body, emotes
included. The head is left out and the body stands a little back and lower than it is, so that the
view ahead stays clear. Looking down now goes to 75°, from 60°.

## SCR-2662: NPC emotes replace the hop and the slump in the office

The figure's hop and slump (SCR-2300) would have played over the new emotes, so the office figure
now only emotes; the panel's portrait still cheers or slumps. An NPC's emote plays also with reduced
motion on, like their walking, since many phones have it on without the player knowing.

## SCR-2663: people in story worlds walk from object to object

Asked by: human (2027-01-01, point 60). Everyone in the story worlds who stays in one room now has
`wander`, and a stroll goes from their own spot to one or both of the two objects nearest it and back,
instead of to a random point. They rest 1 to 2 minutes at their spot (was 4 to 14 seconds
everywhere): with shorter rests and any object of a big room, the walk to people made the tight
scenarios much harder. Rooms with fewer than two objects got more. The default stays standing still, as in Challenge
worlds.

Because people are not always at their spot, two courier times moved so that the same perks still
reach every one: Two Names' week three couriers arrive at 16:34 (was 16:38), and Lost Luggage's
Tuesday one at 16:39 so that it stays too far to run without perks. For the average player the
tightest scenarios pass 0 to 13 points less often than before (over 100 weeks);
the perfect player still passes every day of all 24.

## SCR-2670: Networking with coworkers

A payoff for social capital (human, point 50 of the 01-01 wave). The people bank gains an optional
`network` per person: one or two needs (a social capital at least or at most a value) and a line.
The world's progress gains `networked`, the ids of the people ever networked. Play gains a Network
column, and Collectibles moves after it; both open a popup (point 54). Rules: doc 05, Networking.

## SCR-2671: Characters lean harder on social capital

So that different characters are needed to network with everyone, the three other characters of a
story world start +20 on one social capital and −10 on another (before: +10 and −5), and one of
them +15 on the capital none of the others leads in. The first character stays balanced.
Reputation adjustments are unchanged.
One exception: Nika in Skyport Nine starts +10 Vibe and −15 Rules, because +20 Vibe put the
"Vibe low" day goals out of reach.

## SCR-2672: A scenario can set how much its networking needs move

Harder weeks should take more runs to network with everyone, and difficulty alone did not give
that in every world. A scenario may now set `networkStep` (0 to 30), the points added to every
colored person's needs, in place of the step its difficulty gives. Capeside Support, Topple & Co.
week 3 and The Harbor Gazette weeks 2 and 3 set it; Pip in Capeside asks 1 less of each color.
Needs do not touch day objectives, so day pass rates are unchanged.
