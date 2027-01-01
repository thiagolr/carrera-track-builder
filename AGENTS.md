# Carrera Track Builder

## Project language and purpose

Use English for commit subjects and bodies, code comments, identifiers, test descriptions, developer diagnostics, documentation, pull requests and review comments. Default the interface and user-facing messages to English. Offer English and Brazilian Portuguese in Settings. Persist the choice locally, localize numbers and keep both languages in sync. Use English catalog item names and preserve user-entered names, existing data keys and literal UI strings in tests.

Build a bilingual web app for planning Carrera slot car circuits. Users can record collections, build manually or generate layouts, compare lane distances and identify missing physical parts. These instructions apply throughout the project. Update them when user decisions change the rules.

## Architecture and deployment

- Keep text files in LF. Commit only source, tests, required assets, data, licenses, documentation and project configuration. Keep previews, comparisons, screenshots, design studies and personal circuit exports out of Git. Write local artifacts under `.verification/` and check new output paths with `git check-ignore -v`.

- Prioritize a static GitHub Pages app. Core features must work without accounts, custom servers or API keys.
- For a new project prefer TypeScript, React, Vite, SVG for the 2D editor and Vitest. Keep geometry, inventory and generation independent of the UI and DOM.
- Separate catalog data from code. Adding parts with supported geometry should require only data and tests.
- Save collections and projects locally in the browser. Explain browser-local storage and offer backups. Support versioned JSON import and export. Validate before modifying existing data.
- Support asset paths under subdirectories such as /CarreraTrackBuilder/. Avoid routes requiring server redirects.
- Use GitHub Actions to validate changes and deploy the static main branch build to GitHub Pages after tests and compilation. Document local commands and repository configuration in the README.

## Carrera catalog

- Support only Digital 132, Digital 124 and Evolution. Default to Digital 132. Never assume compatibility across lines, scales or electrical systems.
- Use stable internal IDs. Store manufacturer codes as strings with leading zeros, names, families, scales, categories, variants, compatibilities and sources. Distinguish package codes from individual physical parts.
- Cover straights, curves of different radii and angles, junctions, adapters, lane changers, crossings, switches, pit lanes, control units and accessories. Support accessories without lanes and record attachment points where applicable.
- Verify codes and dimensions against manufacturer documentation, technical drawings or attributed measurements. Record provenance and confidence. Never invent codes, measurements or connections. Keep incomplete items in inventory and identify what prevents snapping or measurement.
- Model physical outlines, connectors, slot positions and outward directions, permitted travel directions and possible internal paths in local coordinates. Use millimeters internally and document angle conventions.
- Show real package photos directly in the library, loaded on demand from external sources. Exclude copies from builds and keep inventory usable offline.
- Generate drawings from geometry. Use external images only with permission.

## Collections and planning

- Store one shared collection of parts, cars and sets across supported lines and multiple independent layouts in browser storage. Include both in backups and show quantity totals on each collection tab. Offer a searchable car catalog by line, name and code with on-demand external photos. Preserve manual entry.
- Allow packs and sets in the library. Multiply known component and car counts by package quantity. Keep loose parts separate and preserve loose cars when reducing or removing packs.
- Support code and name searches, family and category filters and nonnegative integer quantities. Count physical parts. Expand only known set compositions.
- Keep the catalog, owned quantities and placed instances separate. Editing layouts must never modify collections.
- Unrestricted stock allows missing or excess pieces. Highlight shortages on the drawing and list code, name, used, available and missing quantities. Calculate missing per item as max(0, used − available).
- Offer stock limits for both manual assembly and generation. Distinguish shortages from physical incompatibility.

## Editor and snapping

- Use the shared in-app dialog for all confirmations, including backup imports and clearing, replacing or deleting tracks. Identify permanent deletion in My Tracks. Keep the curve direction toggle in the track toolbar. Delete removes the selected piece, attached shoulder or entire selected section in section mode.

- Support sequential and free assembly independently of stock limits. In free mode allow manipulation of individual pieces or entire sections and snap sections together. Preserve all sections when returning to sequential mode.
- Provide a top view with zoom, pan, optional grid and scale. Support insertion, movement, rotation, connection, disconnection, deletion, undo and redo with mouse and touch.
- Find nearby compatible free connectors within a visual pixel tolerance adjusted for zoom. Preview snapping and allow cancellation.
- Apply rigid rotation and translation to align positions and oppose outward directions. Check slot alignment and correspondence. Never deform or mirror pieces to force a fit.
- Record confirmed connections explicitly. Validate every affected joint including final closure using documented geometric tolerances independent of zoom.
- Detect collisions from physical outlines, allowing edge contact. Handle designed crossings and different elevations according to part data. Flag invalid overlaps, open ends and isolated sections.

## Distances and validation

- Trace each slot centerline through connections from a start line. Preserve route identity through lane changes.
- Use path length for straights and slot radius times absolute angle in radians for arcs. For special paths use documented length or error-controlled integration. Round only for display in meters.
- Distinguish direct and alternative paths at switches and forks. Identify each reported route and allow alternatives. Never sum mutually exclusive paths or assign a single distance to ambiguous routes.
- Show each lane length and differences between comparable routes. Report lane changes at lap end and distinguish one lap from the full return to the starting lane.
- Show partial lengths per connected open section. Identify missing geometry by part and mark totals incomplete. Never treat unknown lengths as zero.

## Random generation

- Allow collection items to be required at least once per suggestion. Treat Hairpin R1 as a complete kit and respect available kit counts even with unrestricted stock.
- Run “Gerar pista” in the browser. Accept stock mode, compatible family and optional area, target length and reproducible seed.
- Use randomized search with backtracking. Prune collisions, incompatible parts, stock overruns in limited mode and out-of-bounds candidates early.
- Reuse editor validation. Report closure only after checking geometric closure and slot continuity. Preview dimensions, distances and shortages before replacing the current project.
- Bound search, support cancellation and keep the UI responsive. On exhaustion explain that no solution was found within the attempts, suggest constraints to review and preserve the previous project.

## Implementation order

1. Confirm the first family, collect sources and validate a minimal straight and curve catalog against a reference circuit.
2. Implement collections, persistence, snapping, shortages and lane measurements.
3. Add special parts, alternative routes and accessories as data becomes verified.
4. Implement generation under the same rules and validate GitHub Pages deployment.

## Acceptance criteria

- Test a synthetic circle with four 90° turns. Radii of 300 and 400 mm must yield 600π and 800π mm respectively under rotation and translation.
- Test snapping at different zoom levels, misaligned closure, occupied connectors, incompatibility, collisions, open tracks, lane changes and forks.
- With two owned and three used, show one missing in unrestricted mode and block the third in limited mode. Check deletion, undo and redo.
- Test fixed seeds, insufficient stock, cancellation and validation of each solution. Verify that saving and reopening preserves connections, routes and quantities.
- Before completing code changes run relevant tests, type checks and the build. Verify visual changes on small and large screens. Report verification and outstanding limitations.

## Overpasses

- Pool the eight #20587 support elements with #85201 across all lines. Preserve known feet and column types, leave unclassified components unspecified and reserve explicit height assignments first.

- Count four physical #20587 sections per bridge across all three lines, including set #30127. Keep loose quantities in sections.

- Allow raising and lowering pieces for figure eights. Persist levels across saves and reloads. Crossings on different levels never connect slots.

## Digital equipment

- Allow multiple Driver Displays per #30360. Show four sockets (two per side) and respect remaining capacity across manual placement, generation and imports. Allow dragging accessories between free compatible sockets on the same or different Adapter Units without changing stock counts. Let users click individual sockets on the track and preserve the chosen local side and position when moving, removing or saving accessories.

- Include a Control Unit (#30352) by default in each new Digital 132 or Digital 124 layout. Allow an explicit switch to the legacy Black Box (#30344) and keep its equipment separate. Respect stock in limited mode.
- Automatically attach available accessories according to catalog mounts. Use an available Adapter Unit for Position Tower, Driver Display and Start Light.
- When opening saved digital layouts or importing legacy backups, install compatible equipment, prioritizing equivalent straights. Preserve closed circuits, connections, elevations and existing accessories. Warn when space is insufficient.

## Shoulder end pieces

- Count two #20598 end pieces per #20602 (including #30374) and per #20603 and #20604. Count the #20602 straight shoulder as #20560, including in #30374. Merge legacy reta-20602 quantities into #20560. Merge legacy terminal-20602 and end-20603 quantities into #20598.

- Automatically fit #20598 end pieces at exposed ends of continuous curve shoulders on each physical side. Respect collection stock even in unrestricted mode and reserve complete Hairpin kits first.
- During generation, fit owned compatible curve shoulders automatically within collision and area limits. Show shoulders and available end pieces in previews and collection usage.
- Fit and count shoulder end pieces only beside connected straight sections, never over a curve or at an unconnected end.
- Allow individual attached shoulders to be selected and removed without deleting the host. Keep the red and white stripe pattern continuous along each connected shoulder run.

## Library

- Keep the Pit Stop Adapter replacement #30361 in My Collection and out of the editor library.

- Show each complete Hairpin R1 (17 pieces) and Bottleneck Shoulder #20603 (6 pieces) as one item in the editor library. Show the composition beside the code. Count the #10109 and #30021 spacers as #30359. Keep physical component accounting elsewhere.

- Temporarily hide Installation in Settings, the toolbar and library shortcuts. Preserve saved installation data. Hide Auto and inventory-only items and unavailable installation shortcuts from the editor library, including remaining stock. Keep them in My Collection.

- Keep + Parts, + Cars and + Sets together at the top. Use the same search and empty states across collection tabs. Place the catalog line selector to the right of search in add views. Keep My Tracks and export outside the collection. Preserve existing custom packs without offering a custom pack creation form.

- In My Tracks, size the Carrera line selector to its options and place Create to its right. Keep Generate Track separate from the toolbar at the top right of the track area. Offer Save as New Track alongside Replace Track. Prompt for the name in a custom dialog with the automatic name preselected before saving. Open the saved suggestion as a separate track and confirm in a custom in-app dialog before replacing an existing layout.

- Keep My Tracks next to My Collection. Preserve an empty track list after the last deletion, including across reloads and backups. Manage tracks there and provide a quick track selector in the header. Keep track management out of Settings. Show dimensions, individual lane lengths by connected section and shared collection shortages on track cards using the same calculations as the editor. Expand nonzero shortages in place with the same thumbnails as My Collection, part names, codes, owned quantities including set contents and missing quantities without switching tracks.

- Hide usage tags by default. Persist the Settings toggle locally and show enabled tags beside part codes in the editor library and at the top left of part cards in My Collection. Place both stock toggles below the scrolling list of library parts. Keep the usage dropdown and the Figure Eight and Open Digital Example shortcuts out of the editor library.

- Open My Collection on Tracks. Use a mosaic with geometry-based thumbnails, grouped by type with straights and curves first. Keep the editor sidebar for assembly.
- Show owned Tracks, Cars and Sets in separate tabs. Use the main collection area for + Parts, + Sets, the car catalog and manual car entry. Keep car photos and quantities in the mosaic.

## Four-lane sections

- Place Multistart Lane #30370 alongside Control Unit #30352 in either a straight center pair or a manually assembled parallel row. Anchor the checkered timing marks to both pieces. Snap compatible parallel straights and concentric arcs in free mode without joining lanes across the roadbeds. Keep one start per digital layout and preserve previously saved standalone pieces.

- Build four-lane sections from two adjacent two-slot roadbeds using compatible catalog geometry. Keep their routes independent and join coincident parallel ends only at matching elevations.
- Offer paired automatic 2 → 4 → 2 straight expansions on Digital 132 and 124. Count both #30350 and #30351 plus center straights and mark schematic outer route lengths as estimates.
- Allow users to set and resize the four-lane center in pairs of #20509 straights. Show center and overall lengths separately and preserve closed circuits.
- Support curves within automatic four-lane sections using concentric catalog radius pairs. Preserve individual slot lengths, route identities, stock counts and downstream joints.
- In Digital 132 and Digital 124 generation, offer an optional mixed four-lane section with automatic or specified straight-pair count. Include both transitions, straights and concentric curves in each enabled suggestion. Reserve their stock and validate the complete circuit.
- Let users specify the exact number of mixed four-lane sections per generated circuit. Apply the straight-pair count to each section and report aggregate kit and piece usage. Preserve the requested count under stock and area constraints.
- Offer varied four-lane sections when generating two or more. Every varied result must differ in straight counts and curve sequences within that circuit. Treat the pair count as a maximum in this mode and show each center length and bend sequence in the preview.

## Famous tracks

- Keep original two-lane circuit profiles separate from catalog geometry. Label adaptations clearly and validate them through the standard planner before applying.
- Prefer validated map-based approximations for real circuits. Identify compact interpretations separately and preserve attribution and dataset licenses.
- Keep supplied GT7 variants separate and prefer the smallest normalized outline error when no stock maximization or target length takes priority.
- For famous tracks, prefer catalog-backed multi-radius curves (15°, 30° and 60°) and fractional straights. Avoid artificial zigzags. Preserve genuine esses and validate closure and stock before previewing each option.
- Keep Nürburgring GP, Nordschleife, 24h and Tourist separate. Use the Döttinger Höhe start for the closed Tourist lap. Do not substitute generic layouts for map-only configurations.
