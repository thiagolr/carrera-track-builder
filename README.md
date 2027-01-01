# Carrera Track Builder

This static app opens in English by default. Choose **Settings → Language** to switch between English and Brazilian Portuguese. The choice is saved in this browser and stays separate from project backups. The Portuguese labels below match the Brazilian Portuguese interface. After building it, open `dist/CarreraTrackBuilder.html` in Chrome or start the development server. The sample Digital 132 layout starts with an empty inventory.

## Repository hygiene

Git uses LF for text files. Keep application assets in `public/` or `src/`. Save screenshots, previews, comparisons, design experiments and circuit exports under `.verification/`. These files stay local. Check a generated path with `git check-ignore -v -- path/to/file`. Run `git ls-files -ci --exclude-standard` to find tracked files covered by ignore rules. The result should be empty.

## Getting started

- Open **My Collection** to manage parts, cars and sets across Digital 132, Digital 124 and Evolution. Tab counts include quantities, including known set contents. Each track uses the compatible subset of the shared collection independently.
- Open **My Tracks** to create, open, rename, duplicate or delete tracks. Switch tracks directly from the header dropdown. Deleting the last track leaves My Tracks empty until you create a track. A JSON backup contains the entire collection and all tracks. Importing replaces both after confirmation. Version 2 starts fresh and ignores previous per-track inventories and backups.
- The browser saves automatically. Export before changing browsers, addresses or HTML files. Local file storage varies across browsers.
- Clear the example with the trash button. Click a library piece to append it or drag it within 55 pixels of the red endpoint. Set the turn direction below the library. Select a placed piece to insert after it, reverse a turn or delete it. The rest of the sequence follows.
- Yellow dots flag shortages. Click the piece count for details. **Só minha coleção** limits additions and generation while keeping existing pieces.

## Fitting a layout to a table

1. Open **Gerar pista**. Enter usable width and depth in centimeters after allowing clearance. Leave either blank for an unrestricted dimension. Accepting a layout saves the dimensions and stock setting.
2. **Só minha coleção** includes loose parts, packs and custom sets. It starts enabled if you own turns or already limit stock in the editor. Disable it to explore layouts with missing pieces.
3. **Usar o máximo de peças** enables the stock limit and adds a search favoring short parts. Results prioritize physical piece count within the table bounds, counting both chicane halves. Target lap length breaks ties. Disabling the stock limit clears this preference.
4. **Variado** mixes shapes. **Clássico** turns in one direction, **Técnico** adds reverse turns and **Em 8** requires an overpass. Try **Em 8** with twelve 20571 turns, four 20509 straights, a 180 × 140 cm table and seed 41.
5. **Volta ideal** ranks results by how close the average lane length comes to the target in meters. Enabled size and stock limits are mandatory. The search tests orientations every 15°. The dashed rectangle represents the table.
6. Browse with the arrows or **Outra**. Review measurements and **Ver lista**. Choose **Save as New Track**, keep or edit the suggested name and select **Save** to open a separate track in My Tracks. **Replace Track** replaces the current layout after confirmation if it already has a layout. You can undo it. Identical seeds, catalogs, stock and options reproduce the same order. **Nova busca** changes the seed.

The local search combines geometric templates with randomized backtracking. It has a limit and supports cancellation. If it finds nothing, try another seed or relax the constraints. Figure-eight templates require 720° of turns across both loops. That alone cannot guarantee a fit. Nominal footprints omit external clearances, ramps, supports, extra borders and peripheral housings.

## Free assembly

Click **Sequencial** to switch to **Livre**. Older projects open in sequential mode. Projects and backups retain the mode and placement of each piece.

- Drag from the library or select a piece and tap its destination. Start a separate section away from existing connectors.
- **Peça** detaches just the piece you move or rotate. **Trecho** moves the connected section. Holding Shift when starting a drag also moves the section.
- Drag the blue handle to rotate around the selected piece's center or use the 15° buttons. Drag again after rotating to snap.
- **Soltar** disconnects both ends. **Dividir** opens only the exit. Cut twice to split a loop into two sections. **Fechar** joins aligned endpoints.
- With **Snap** enabled, bring a red exit within 26 pixels of a free blue entrance or vice versa. Green previews the connection on release. Both ends connect if aligned. Hold Alt to suspend snapping or press Esc to cancel.
- **Trecho** at bottom left lists section lengths. The footer measures the selection. Area and parts usage cover the entire project.
- Click **Livre** to return. A single section follows connection order. With multiple sections, choose one for a sequential copy. The original remains in **Projetos**.

## Catalog and accuracy

- Digital 132, Digital 124 and Evolution share basic geometry. See the [Carrera reference track](https://backend.carrera-toys.com/api/cms/download/333684) and [2009–2010 catalog](https://www.slotcar-union.com/img/cms/gallery/catalogues/Anciens/CARRERA%20Catalog%202009-2010.pdf#page=32). Product codes identify kits. Count individual segments except for complete digital modules.
- Planning assumes 198 mm width and [99 mm slot spacing](https://www.freeslotter.de/index.php?thread/941716-adapterschiene-digital132-zu-profi-wie-am-besten-umsetzen/). Estimated center radii of 297, 495, 693 and 891 mm follow from width and the [198 cm R4 outer diameter](https://www.slotcarscheune.de/?cat=c234_Carrera-Evolution-Carrera-Evolution-234.html). Allow extra room for borders and assembly.
- [Digital 132](https://carrera-toys.com/en/collections/digital-132-accessories) and [Digital 124](https://carrera-toys.com/en/collections/digital-124-accessories) use product references in `src/digitalAccessories.json` and explicitly shared products in `src/evolution.json`. A complete digital track module counts as one unit. [#30374](https://carrera-toys.com/en/products/20030374-pit-lane-with-shoulder) supplies the #30356 module and the five #20602 shoulder pieces. #26959 contains four standard straights and four R3/30° curves per the [kit listing](https://www.rcteam.com/en/products/carrera-extension-set-4-124-132-x8-26959).
- The [#30368 single-lane adapter](https://carrera-toys.com/en/products/20030368-single-lane-adapter-unit) extends the pit lane by 345 mm alongside a #20509. It can be combined with #30341. Electrical ports are not simulated. Transformer #30326 is restricted to Digital 132 and #20768 to Digital 124.
- Evolution uses [Carrera's accessory catalog](https://carrera-toys.com/collections/evolution-accessories). Each entry in `src/evolution.json` links to a product. Pack records expand known track components separately from loose inventory. #20601 contains two #20509 straights. #26953 and #26955 count documented road sections only, without unquantified clips.
- [#20515](https://carrera-toys.com/en/products/20020515-evolution-connecting-section) and [#20518](https://www.slotcar-union.com/en/power-supplies-controllers/19805-carrera-evolution-20518-electronic-connecting-section-and-standard-straight-section-4007486205185.html) each supply a 345 mm analog connector and a separate 345 mm straight. The editor models standard slots without simulating electrical behavior.
- The [Carrera banked curve table](https://www.toy.cz/db/downloads/364_carrera_autorennbahn_racetrack_2022.pdf#page=93) specifies 30° pieces for R1–R3 and 15° for R4. Amber dashes identify these turns. The planner estimates the plan view and both distances using the corresponding nominal flat radii. Actual banking, transitions, car clearance and supports must be checked on the table. #20599 caps the narrow inside shoulder. Available [#20600 connectors](https://www.toy.cz/db/downloads/364_carrera_autorennbahn_racetrack_2022.pdf#page=92) join it to a standard shoulder.
- [#20587](https://www.myracer.de/EVOLUTION/EVO-Schienen/EVO-Gerade-Schienen/Carrera-UeBERFAHRT-4-teilig%3A%3A693.html) spans four 345 mm sections. Existing inventory counts four individual sections on Evolution and one complete module on digital lines. The planner uses a 1,380 mm projection, reserves the first and last quarters for ramps and permits a lower crossing under the middle half. This is a clearance estimate. Choose the figure-eight style to require an overpass. #20597 uses four shoulder pieces per side.
- The [#30373 chicane](https://carrera-toys.com/en/products/20030373-chicane-for-digital-124-132) spans 3 × 345 mm. The product photo shows a straight slot and an offset slot. The estimated minimum separation is 11/44 of the end separation measured in the photo. Smooth transitions occupy the first and last thirds. #20604 adds three shoulder sections. The [#30358 connector](https://downloads.revell.de/Manuals-Carrera/IM_20030358_0.pdf#page=6) uses a #30359 complement on #30352, #30360 or #30370.
- The [Evolution lap counter #71590](https://www.manualslib.de/manual/1362569/Carrera-71590.html?page=12) fits over a flat straight. The editor uses a ground-level #20509 and records the counter without adding lane length. Its external clearance must be checked separately.
- See [planning geometry](src/planningGeometry.json) for the 345 mm timing and wireless straights and their sources. The planner represents these as individual two-slot roadbeds. It does not simulate power, port capacity, timing or wireless pairing. Electrical accessories are counted once per selected host. [Wireless receivers](https://www.carrera-revell-toys.com/carrera/product/20010122) use the Control Unit. [Charging stations](https://www.carreraclub.com/fileadmin/user_upload/downloads/Carrera_Catalogue_US_2013_screen.pdf#page=43) also accept an Adapter Unit. [#20709](https://carrera-revell-toys.com/carrera/product/20020709-evolution-speed-controller) uses #20515.
- Only these three lines are supported. On startup, the app removes local projects for other lines. Backup imports must contain only supported lines.
- Sequential positions follow piece order. Free placement stores millimeters, heading in radians and the next piece index. Y increases downward and positive angles rotate clockwise. Closure requires less than 0.01 mm error and angular difference cosine above 1 − 10⁻¹⁰. Collision checks approximate arcs with quadrilaterals spanning up to 3°. Lane one is on the left facing forward. Open tracks show partial distances.
- Projects support up to 250 pieces and internal module diversions. Free branching and electrical validation are unavailable. Closure measures geometric continuity only.

## Digital 132 and Digital 124 modules

Enable **Incluir módulos digitais** in the preview to combine straight modules and curved lane changers according to stock. The generator rechecks geometry after assembly. You can add external accessories and borders manually.

- Click to insert on an open track. On a closed track, select a module and its replacement section. Eligible sections contain contiguous standard straights without accessories or, for curved lane changers, a standard straight and matching 1/60° curve. Replacements cannot cross the start line.
- **Percursos** selects direct or alternate travel per module for every car entering the compatible lane on every lap. The panel shows the arrival lane and distance back to the start, or indicates that return is impossible. The checkered line sets the start independently of the Control Unit.
- Active 30347 swaps both lanes. Parts 30343 and 30345 exit left and right respectively. Directional parts 30362–30365 combine a straight and a 1/60° curve. See the [Carrera catalog](https://www.toy.cz/db/downloads/370_carrera_katalog_2023_original.pdf#page=90), [curve components](https://www.carreraslots.com/slot-car/30362.html) and [assembly direction](https://www.gokarli.de/Carrera-Digital-124-132-Spurwechselkurve-links-innen-nach-aussen-30362).
- [Pit Lane 30356](https://www.slotcar-union.com/en/digital-tracks/778-carrera-digital-30356-pit-lane-4007486303560.html) spans three standard straights. The model branches left along the arrows and rejoins the same lane. One optional [30341 extension](https://www.slotcar-union.com/en/digital-tracks/777-carrera-digital-30341-single-lane-straight-4007486303416.html) uses an additional 20509 straight and adds 345 mm. The pit border approximates the full drawing length.
- Count complete digital modules even when sold in sections. The included 30361 counts once. Record spares separately.
- Estimated alternate paths carry ≈. Drawing and measurement share cubic lateral interpolation. Integration doubles resolution until the difference falls below 0.001 mm or reaches 4096 segments. Physical accuracy may differ.
- Select a library accessory and a compatible piece. Repeat to remove it. The lap counter and AppConnect attach to the Control Unit. Driver Display, Position Tower and Start Light use the Adapter Unit. Symbols omit housing dimensions, port checks and electronic simulation. Check [display requirements](https://carrera-toys.com/en-eu/products/20030353-driver-display) before assembly.
- Nominal 100 mm borders affect collision checks. Straights accept one reversible border. Standard turns accept inner and outer borders. **Inventário** lists items without an independent placement, including components consumed by assemblies.

## Figure eights

Open **Generate Track**, choose **Em 8** and confirm with **Substituir pista**. For a manual bridge, select each upper piece and click **Elevar**. Blue outlines indicate raised pieces. **Baixar** restores ground level.

Levels are symbolic. Crossings leave lanes disconnected and overlap warnings apply within each level. Measurements remain planar. Check ramps, supports and clearance before assembly.

## Required parts and Hairpin R1 (20613)

Under **Gerar pista → Peças obrigatórias**, search by code or name. Each suggestion includes at least one of each selected track part or supported accessory. Filtering preserves selections. **Limpar seleção** clears requirements. An unsuccessful search leaves the project intact.

In Digital 132, Digital 124 or Evolution, find **20613** under **Curvas**. Click **Hairpin R1** on an open track to insert the kit in the chosen direction. Free assembly uses the active section's open exit. Drag to place elsewhere. Generation respects complete kit stock even with **Só minha coleção** disabled. The preview reports kit usage.

Each insertion reserves 17 physical parts per the [Carrera catalog, p. 89](https://www.slotcar-union.com/img/cms/gallery/catalogues/CARRERA%20SLOT%20Catalog%202024.pdf#page=89). All count toward **Usar o máximo de peças**. Availability accounts for loose parts, packs and borders used elsewhere without changing inventory.

The approximate centerline uses two straights each measuring three quarters of 345 mm and three 60° R1 arcs of nominal radius 297 mm. The outline allows 100 mm per side for borders and simplifies the end caps. In the [package photo](https://www.slotcar-union.com/18991-product_main_2x/carrera-20613-hairpin-curve.jpg), slot spacing near the apex appears to be 9 pixels across a 50-pixel track, compared with 99 mm across 198 mm at entry. Perspective limits accuracy. The model uses 36% of entry spacing on the arc with cubic transitions on the straights and Simpson integration over 64 intervals. Check clearance for measurements marked ≈.

## Development and GitHub Pages

Use Node.js 24. Run `npm ci`, then `npm run dev`. Run `npm test` for unit tests and `npm run build` for type checking and distribution. After building, use installed Chrome with `npm run smoke`, `node planner-smoke.mjs`, `node free-smoke.mjs` and `node hairpin-smoke.mjs`.

Select Settings → Pages → Source → GitHub Actions. The workflow in `.github/workflows/pages.yml` tests and builds pull requests and deploys `dist` from `main`. Relative paths support subdirectories.

### Guardrail estimates

Curve guardrails extend onto connected, aligned straight edges in the editor and generator preview. The planner tries a uniform 100, 75, 50 or 25 mm per end, in that order, limited to the adjacent straight. If no size fits the remaining tape and supports without increasing fitting shortages, it retains the original rails. Overlapping extensions on a short straight form one continuous strip. Extensions are recalculated from the collection and connections without changing manually selected sides.

Select a track piece and choose a side. Open **Parts used** to compare lengths and supports with inventory. The calculation follows the nominal edge, including shoulders, and excludes cutting waste. Each open run needs two end caps. Closed runs use one connector at the closure. The cutting estimate consumes continuous 3 m kit strips before 20 m rolls, adding a connector only where a strip ends inside a run. The [#85220 kit](https://gtslotcars.com/85220-carrera-red-white-guardrail-approx-10ft-1-24-slot-car-track-accessory/) includes 12 caps and 6 connectors. Only available fittings are drawn. Green bars mark available supports, distributed evenly per run in allocation order. Red dots mark caps and blue dots mark splices. Missing fittings do not remove the rail. Changes in edge offset split runs. Each continuous run on each side uses an estimated eight supports per meter, rounded up with a minimum of two. This planning assumption uses the [#85220 kit contents](https://www.pendleslotracing.co.uk/carrera-guardrail-set.html), also listed by [Modellbau Ostheimer](https://www.modellbau-ostheimer.de/P007410/carrera-evolution-exclusiv-85220-leitplanken). Actual mounting positions may vary.

Each #85220 inventory unit represents a full 3 m kit with 24 supports. Kits are allocated first, then 20 m rolls (#85509) and individual supports (#85219). Record only additional loose supports separately. The report pools stock across runs and assumes full rolls before cutting. Stock comparisons require compatible catalog entries.

## Four-lane sections

Select a piece and choose **4 lanes** to add a parallel roadbed on the left or right in the direction of travel. The editor enters free mode. Repeat on neighboring original pieces to extend the section. Matching ends on the same level connect automatically. For example, one outer pair of R2 30° curves follows an R1 60° bend. Each roadbed has its own two slots and measurements. Open ends remain independent until connected. This operation does not create a two-to-four-lane junction.

### Automatic 2 → 4 → 2

On Digital 132 and Digital 124, select an open output or any of five consecutive bare #20509 straights on one level. Choose **4 lanes → Automatic · 2 → 4 → 2**. Replacement takes priority over extension. For a longer center, choose **4 lanes → Length and curves…** and enter 1–123 pairs of #20509 straights. Each pair adds 345 mm. To resize an existing expansion, select it and click its four-lane length. Closed circuits need adjacent bare straights on the same level for growth and recover straights when shortened. Open tracks can move the downstream section. You can also convert a parallel run with two spare host straights at each end. The editor recenters the two roads and treats the result as a single movable assembly. Undo restores the original pieces.

The [paired chicanes](https://www.carreraslots.com/slot-car/30350.html) use one [left kit #30350](https://www.slotfun.de/Schienen-Zubehoer-Carrera/Digital-132/124-Zubehoer/Sonstiges-Zubehoer/Carrera-Digital-132-124-Engstelle-links-4-teilig-30350%3A%3A9136.html) and one [right kit #30351](https://slotcardatenbank.de/set/30351_545/918255556.pdf), plus two #20509 per center row. The editor stores the pair under #30350 and counts both kits. The four standard straight lengths of the kits are split equally between entry and exit in the schematic. The tapered outlines and smooth outer slot paths are planning approximations. Check clearance on the physical track. **Use outer lanes** switches both routes together. Each returns to its own lane. Keep the lap counter on the two-lane section.

### Curves within an expansion

Choose **Length and curves…** or click the length of an existing expansion. Pick R1/R2, R2/R3 or R3/R4 and the number of straight pairs before the turn. Add left or right 30° bends in travel order. Three at the same position form a 90° turn. Position zero precedes all center straights. A curved center can have zero straight pairs. The editor supports up to 24 bends per assembly.

The two roadbeds use adjacent catalog radii. Each 30° bend uses one piece per roadbed except R4, which uses two 15° pieces. The preview measures the axis between roadbeds. Route lengths use each slot radius and the selected transition paths. On open tracks the downstream section rotates and translates with the exit. Open a closed circuit before changing the exit pose.

### Generating a four-lane section

On Digital 132 or Digital 124, enable **4 lanes with straights and curves** in **Generate Track**. Choose 1–10 **4-lane sections** (default 1). Each suggestion includes exactly that many highlighted 2 → 4 → 2 sections. Leave **Pairs per section** blank for automatic sizing or enter 1–123 pairs per section. For example, three sections with two pairs each consume 12 standard straights, three #30350 kits and three #30351 kits, plus the curves and the rest of the track. This count excludes the two transition kits and the ordinary two-lane return leg. Classic circuits use concentric turns distributed around the circuit. Technical and figure-eight layouts use counter-turns. The search reserves both kits and the center pieces for every section before filling the rest of a stock-limited circuit. Area limits, required parts, target length, seed and the normal closure checks still apply. The additional digital modules option is independent.

### Varying sections within one circuit

With two or more four-lane sections, enable **Vary lengths and curves**. The pairs field becomes a per-section maximum (2–123, automatic up to 8 when blank). Each result uses at least two different straight counts and two different bend sequences. Larger circuits can repeat a combination. Leave the option off to keep the same pair count throughout the circuit.

The preview lists each section in traversal order. Its length follows the central axis between the two transitions and excludes both transitions. Arrows show turn direction, angle and inner/outer radius pair. Classic layouts balance different radii around the loop. Technical and figure-eight layouts can also use two-lane counter-turns to match the displacement of a four-lane section. These return legs require additional space and stock.

## Famous tracks

In Generate Track, enable Famous tracks and choose a venue. The [2026 F1 calendar](https://www.formula1.com/en/racing/2026) and [GT7 location list](https://www.gran-turismo.com/us/gt7/tracklist/) identify the groups. Shared venues use the same routes. Most real venues use one two-lane configuration each, such as the Daytona oval or Nürburgring GP. They do not reproduce a specific season or elevation profile.

For 41 real venues, a bidirectional beam search fitted sequences to equally spaced samples of projected centerlines at several sizes. S denotes a 345 mm straight, L and R a 60° R1 bend. The planner combines consecutive runs, tries equivalent parts and checks closure, overlap, stock and area. The multi-radius routes below take priority. Suzuka and Autumn Ring start on the elevated crossing. The original compact profiles remain available when no map fit works or no map exists.

- [29 fitted routes by venue](src/traces.json) derived from [Tomislav Bacinger's GeoJSON](https://github.com/bacinger/f1-circuits), [MIT license](src/F1-LICENSE.txt).
- [12 additional venues](src/openTraces.json) derived from © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), via [OpenTrackData](https://github.com/chendo/opentrackdata) for ten and directly for Goodwood and Willow Springs. This separate derived dataset is available under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/).

- [27 GT7 configurations](src/gtTraces.json) adapted from the user-supplied GT ENG!NE PNG maps in tracks.zip. The 20 locations include seven additional variants. Autumn Ring adds 12 fitted sizes from the user-supplied [StrategyWiki GT5 SVG](https://strategywiki.org/wiki/File:GT5_Circuit_Autumn_Ring.svg). It uses the classic layout and starts on the elevated crossing. The images are excluded from the build.

For multi-radius fits and the supplied maps, candidate outlines are sampled at 256 positions, centered and normalized. The stored error compares the outline and the piece sequence after cyclic alignment and rotation. Smaller errors rank first by default. The preview tries the fitted orientation before other table rotations. This comparison measures the overall silhouette, not driving direction, elevation or start line accuracy. The two simple ovals use straight runs and semicircles.

### Multi-radius fits

The [precomputed fits](src/smoothTraces.json) cover 69 distinct configurations. S, T and Q denote standard, one-third and quarter straights. A, B, C, D and E denote R1/60°, R1/30°, R2/30°, R3/30° and R4/15°. Uppercase bends turn right and lowercase bends turn left. The generator reads dimensions from the active catalog and combines adjacent straight or same-radius runs before allocating stock.

An offline bidirectional beam search followed the reference outlines from both directions. It penalized rapid turn reversals, varied radii and straight lengths to align the two halves, and filtered candidates through the editor. The stored angle aligns each preview to the reference or the earlier preview orientation. Each fit separates opposite bends with at least two quarter-straight lengths (172.5 mm). If no multi-radius fit passes the constraints, the planner tries legacy fits without adjacent opposite R1 turns, then schematic profiles. Tight parallel runs may need extra separation, particularly in Baku. Elevations require physical supports.

The same data sources and licenses listed above apply to their respective configurations in smoothTraces.json. Entries for the 12 OpenStreetMap venues remain available under ODbL 1.0.

## Installation and stock

Installation controls are temporarily hidden. Saved installation settings remain in each project. In Settings, enable **Show usage tags on parts** to display compact tags beside part codes in the library and My Collection. This browser preference defaults to off. The project backup includes installation settings.

- Digital layouts default to #30352. The [Black Box](https://www.slotcar-union.com/en/power-supplies-controllers/779-carrera-digital-30344-black-box-4007486303447.html) occupies 345 mm. The [#30342 manual](https://www.myracer.de/media/30342_lapcounter.pdf#page=2) specifies an adjacent counter straight and a standard approach straight. The combined control module spans 690 mm and the approach uses a separate #20509. Remove incompatible attachments before switching.
- [#30361](https://www.carreraslots.com/slot-car/30361.html) replaces the pit sensor on #30356 without extending the pit. [#20603](https://carrera-toys.com/en-uk/products/20020603-shoulders-for-digital-narrow-section-6) uses two entries, two exits and two ends. Its schematic envelope uses the nominal 100 mm shoulder width on both transitions. Check physical clearance.
- [Set #30130](https://slotcardatenbank.de/set/30130_937.html) supplies a two-piece bridge. The [comparison with #20587](https://www.myracer.de/EVOLUTION/EVO-Schienen/EVO-Gerade-Schienen/Carrera-UeBERFAHRT-4-teilig%3A%3A693.html) puts the old two-section overpass one standard straight shorter. The estimated default is 3 × 345 mm. An entered horizontal span takes precedence. Its middle half is the assumed crossing zone. Eight generation requires a matching opposite run. Slot lengths on inclines use the hypotenuse of projected path and rise. Height ranges are compared per module. Check car clearance and actual support heights separately.
- Scenery uses rectangular footprints from the linked product dimensions in src/scenery.json. Enter the measured clear width to pass under #21145. Generation retains scenery coordinates, equipment assignments and fastener rates. It replaces piece-specific heights, supports and cables. Cable overlays show minimum straight-line reach to a feed. Controller and decoder assignments track inventory. They do not validate wiring or physical fit.
- Modern red track locks on both digital lines use [#85245](https://www.lebhobbies.com/slot-car-track-c-517/carrera-analog-124-132-track-c-517_518/carrera-85245-track-connectors-for-3tab-track-x20-p-1144.html), distinct from the older U-shaped #85204. The [Carrera catalog](https://slot32.de/media/files/pdf/carrera/car-cat/car-kat-2014.pdf) identifies the red clip. The [#30353 diagram](https://slotnerd.de/wp-content/uploads/2015/02/Carrera-Driver-Display-30353-Anleitung.pdf#page=3) shows its shape. The [#10109](https://downloads.revell.com/Manuals-Carrera/IM_20010109_1.pdf#page=3) and [#30358](https://downloads.revell.de/Manuals-Carrera/IM_20030358_0.pdf#page=4) manuals list the same type of track lock for modern digital track. Identification by shape and track generation is high confidence. Legacy `trava-10109` counts merge into #85245.
- The [#10109 contents](https://amandas-hobbies.com/products/carrera-digital-124-132-controller-set-wireless-duo-10109-1-24-1-32-slot-car-accessories) and [#30021 contents](https://www.owl-modellbau.de/30021-carrera-digital-132-mix-n-race-mix-and-race-edition-one.html) explicitly list one #30359 Shoulder Complement each. Both match the spacer in the [#10109 manual](https://downloads.revell.com/Manuals-Carrera/IM_20010109_1.pdf#page=3) and [#30021 manual](https://slotcardatenbank.de/set/30021_1001/846762973.pdf#page=2). Legacy spacer quantities and attachments migrate to #30359. The outline is schematic.
- The [#20518 specification](https://carrera-toys.com/en/products/20020518-evolution-connecting-section) lists #26715 and #26716 as regional alternatives. The [#26715 listing](https://carrera-toys.com/en/products/20026715-evolution-transformer-eu) instead references #20515. The attachment is for planning only. Confirm the specific hardware with Carrera.
- The [Carrera manual](https://slotcardatenbank.de/set/25123_773/529038325.pdf#page=20) lists the Evolution WIRELESS Set #10101 and the separate four-lane connecting section #10102. The set’s connecting section has no confirmed standalone code. Previously saved Digital Duo sets retain their original contents.
- In Evolution, the hidden **Installation → System** panel supports independent measurements for the analog #10102 connecting section and the [#10118 end track](https://carrera-toys.com/en-at/products/20010118-wireless-set-for-multilane-extension-evolution). The [catalog distinguishes three kit components](https://www.ruedislotracing.ch/Carrera%202018.pdf#page=152). Only enter a span after confirming two straight through slots with standard Evolution connectors at both ends. Blank measurements disable placement and generation. Saved steps retain the measured length. The analog extension is a single roadbed in the planner. Verify the parallel roadbed and electrical setup separately.

### Nürburgring variants

The Gran Turismo 7 group keeps the existing Nürburgring key for GP and offers three additional [map-only configurations](src/nurburgring.json). Nordschleife starts near T13. Tourist starts on Döttinger Höhe and measures a full closed lap without the car park or point-to-point timing. The 24h course joins the GP loop to the Nordschleife using the 24h bypass. The green dot marks the approximate start. If no fitted option meets the constraints, the planner returns no suggestion for that variant.

These 22 fits use the same part encoding and normalized outline comparison as the other multi-radius circuits. Derived from © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), directly for the GP connections and via [OpenTrackData](https://github.com/chendo/opentrackdata) for Nordschleife and the GP hairpin. The dataset is available under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/).
