# Carrera Track Builder

This static app opens in English by default. Open the three-dot menu and choose **Settings → Language** to switch between English and Brazilian Portuguese. The choice is saved in this browser and stays separate from project backups. The Portuguese labels below match the Brazilian Portuguese interface. After building it, open `dist/CarreraTrackBuilder.html` in Chrome or start the development server. The sample Digital 132 layout starts with an empty inventory.

## Repository hygiene

Git uses LF for text files. Keep application assets in `public/` or `src/`. Save screenshots, previews, comparisons, design experiments and circuit exports under `.verification/`. These files stay local. Check a generated path with `git check-ignore -v -- path/to/file`. Run `git ls-files -ci --exclude-standard` to find tracked files covered by ignore rules. The result should be empty.

## Getting started

- Enter physical quantities in **Minha coleção**. Click the product line name to create another collection. **Outra linha** accepts a custom name.
- Choose **Exportar biblioteca e pistas (JSON)** in **Minha coleção** or the three-dot menu. The file `carrera-biblioteca-e-pistas.json` includes all tracks and each project's separate inventory of loose items, sets and custom packs. Confirming **Importar backup** in the menu replaces all collections and layouts.
- The browser saves automatically. Export before changing browsers, addresses or HTML files. Local file storage varies across browsers.
- Clear the example with the trash button. Click a library piece to append it or drag it within 55 pixels of the red endpoint. Set the turn direction below the library. Select a placed piece to insert after it, reverse a turn or delete it. The rest of the sequence follows.
- Yellow dots flag shortages. Click the piece count for details. **Só minha coleção** limits additions and generation while keeping existing pieces.

## Fitting a layout to a table

1. Open **Gerar pista**. Enter usable width and depth in centimeters after allowing clearance. Leave either blank for an unrestricted dimension. Accepting a layout saves the dimensions and stock setting.
2. **Só minha coleção** includes loose parts, packs and custom sets. It starts enabled if you own turns or already limit stock in the editor. Disable it to explore layouts with missing pieces.
3. **Usar o máximo de peças** enables the stock limit and adds a search favoring short parts. Results prioritize physical piece count within the table bounds, counting both chicane halves. Target lap length breaks ties. Disabling the stock limit clears this preference.
4. **Variado** mixes shapes. **Clássico** turns in one direction, **Técnico** adds reverse turns and **Em 8** requires an overpass. Try **Em 8** with twelve 20571 turns, four 20509 straights, a 180 × 140 cm table and seed 41.
5. **Volta ideal** ranks results by how close the average lane length comes to the target in meters. Enabled size and stock limits are mandatory. The search tests orientations every 15°. The dashed rectangle represents the table.
6. Browse with the arrows or **Outra**. Review measurements and **Ver lista**. Only **Usar pista** replaces the layout. You can undo it. Identical seeds, catalogs, stock and options reproduce the same order. **Nova busca** changes the seed.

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

- Digital 132, Digital 124, Evolution and Exclusiv share basic geometry. See the [Carrera reference track](https://backend.carrera-toys.com/api/cms/download/333684) and [2009–2010 catalog](https://www.slotcar-union.com/img/cms/gallery/catalogues/Anciens/CARRERA%20Catalog%202009-2010.pdf#page=32). Product codes identify kits. Count individual segments except for complete digital modules.
- Planning assumes 198 mm width and [99 mm slot spacing](https://www.freeslotter.de/index.php?thread/941716-adapterschiene-digital132-zu-profi-wie-am-besten-umsetzen/). Estimated center radii of 297, 495, 693 and 891 mm follow from width and the [198 cm R4 outer diameter](https://www.slotcarscheune.de/?cat=c234_Carrera-Evolution-Carrera-Evolution-234.html). Allow extra room for borders and assembly.
- GO!!!, GO!!! Plus and Digital 143 use [catalog codes](https://www.carreraclub.com/fileadmin/user_upload/downloads/Carrera_Catalogue_US_2012.pdf#page=122) and [community measurements](https://www.go143.de/technische-daten-der-go/), with approximately 114 mm width and 60 mm spacing.
- [FIRST](https://www.slotcar-union.com/en/straights/26499-carrera-first-track-pack-4007486670020.html) has initial inventory support. For lines without built-in two-slot geometry, enter a measured straight and turn to replace the project's default list. [HYBRID](https://carrera-hybrid.co.uk/track) is slotless and inventory-only.
- Sequential positions follow piece order. Free placement stores millimeters, heading in radians and the next piece index. Y increases downward and positive angles rotate clockwise. Closure requires less than 0.01 mm error and angular difference cosine above 1 − 10⁻¹⁰. Collision checks approximate arcs with quadrilaterals spanning up to 3°. Lane one is on the left facing forward. Open tracks show partial distances.
- Projects support up to 250 pieces and internal module diversions. Free branching and electrical validation are unavailable. Closure measures geometric continuity only.

## Digital 132 and Digital 124 modules

In Digital 132, **Abrir exemplo digital** creates a separate project with empty stock. Enable **Incluir módulos digitais** in the preview to combine straight modules and curved lane changers according to stock. The generator rechecks geometry after assembly. You can add external accessories and borders manually.

- Click to insert on an open track. On a closed track, select a module and its replacement section. Eligible sections contain contiguous standard straights without accessories or, for curved lane changers, a standard straight and matching 1/60° curve. Replacements cannot cross the start line.
- **Percursos** selects direct or alternate travel per module for every car entering the compatible lane on every lap. The panel shows the arrival lane and distance back to the start, or indicates that return is impossible. The checkered line sets the start independently of the Control Unit.
- Active 30347 swaps both lanes. Parts 30343 and 30345 exit left and right respectively. Directional parts 30362–30365 combine a straight and a 1/60° curve. See the [Carrera catalog](https://www.toy.cz/db/downloads/370_carrera_katalog_2023_original.pdf#page=90), [curve components](https://www.carreraslots.com/slot-car/30362.html) and [assembly direction](https://www.gokarli.de/Carrera-Digital-124-132-Spurwechselkurve-links-innen-nach-aussen-30362).
- [Pit Lane 30356](https://www.slotcar-union.com/en/digital-tracks/778-carrera-digital-30356-pit-lane-4007486303560.html) spans three standard straights. The model branches left along the arrows and rejoins the same lane. One optional [30341 extension](https://www.slotcar-union.com/en/digital-tracks/777-carrera-digital-30341-single-lane-straight-4007486303416.html) uses an additional 20509 straight and adds 345 mm. The pit border approximates the full drawing length.
- Count complete digital modules even when sold in sections. The included 30361 counts once. Record spares separately.
- Estimated alternate paths carry ≈. Drawing and measurement share cubic lateral interpolation. Integration doubles resolution until the difference falls below 0.001 mm or reaches 4096 segments. Physical accuracy may differ.
- Select a library accessory and a compatible piece. Repeat to remove it. The lap counter and AppConnect attach to the Control Unit. Driver Display, Position Tower and Start Light use the Adapter Unit. Symbols omit housing dimensions, port checks and electronic simulation. Check [display requirements](https://carrera-toys.com/en-eu/products/20030353-driver-display) before assembly.
- Nominal 100 mm borders affect collision checks. Straights accept one reversible border. Standard turns accept inner and outer borders. **Inventário** lists unsupported accessories and geometries such as banked curves.

## Figure eights

Choose **Pista em 8** and confirm with **Usar pista**. For a manual bridge, select each upper piece and click **Elevar**. Blue outlines indicate raised pieces. **Baixar** restores ground level.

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
