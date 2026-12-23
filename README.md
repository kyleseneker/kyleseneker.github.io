# kyle.seneker.io

Source for [kyle.seneker.io](https://kyle.seneker.io), built with [Astro](https://astro.build) and hosted on GitHub Pages. Local builds use the custom domain. The deploy workflow reads the host from Pages so [the GitHub address](https://kyleseneker.github.io/) works before the switch.

After deployment, `npm run check:live` checks the public site from a fresh browser.

```bash
npm install
npm run dev
npm test
npm run build
npm run test:browser
```

The build uses headless Chrome to print `/resume/` to `dist/resume.pdf` and capture the social preview at `dist/og.png`. Set `CHROME_PATH` if Chrome isn't installed in the usual place. Run `npm run preview` after building to check the PDF download. `npm run test:browser` uses Playwright Core and the same Chrome installation to check the production build in isolated profiles. Requests outside the local server are blocked. Both test suites run before deployment.

## About, writing, projects and résumé

- [About](https://kyle.seneker.io/about/) has its own page in `src/pages/about.astro`. The office monitor, site search and terminal command `kyle` lead there.

- Write site-only essays in `src/writing/<slug>.md` with `title`, `subtitle` and a quoted `date` (YYYY-MM-DD) in the frontmatter. See [A syntax error on CPU 6](src/writing/cpu-6.md). `src/lib/writing.ts` combines these with the Substack archive for both readers. Use a distinct slug for each piece.
- The Substack archive builds from `src/data/writing.json` without a network request. Run `npm run sync:writing` to refresh the snapshot from the public Substack feed. The daily deployment also syncs and caches the merged archive between CI runs. Include the refreshed snapshot in source control when adding essays so a CI cache eviction can’t lose older posts. An unavailable or invalid feed leaves the archive intact. Sync updates posts by slug and keeps posts that leave the feed. To retire a post deliberately, remove it from the snapshot and invalidate the workflow’s writing cache after it leaves the feed.
- `src/lib/essay.ts` keeps prose and citations for the text editions at `/writing/<slug>/`. The illustrated originals on Substack remain canonical. `Passages.astro` shows selected lines only while they match an archived essay.
- The notebook at `/#writing` fetches each local essay on demand. The notebook and Writing archive share a paragraph bookmark for unfinished essays until reload. `src/scripts/reading.ts` handles changing line lengths. The previews in `src/lib/essay.ts` set the suggested reading order and supply short titles and descriptions for the listings. New posts enter the sequence automatically with their original titles and subtitles.
- Edit `src/data/projects.ts` for the MacBook’s short interactive previews and the longer project stories. Each project has a pixel illustration in `ProjectArt.astro` and a demo in `ProjectDemo.astro`. The build, service wiring and power controls are simulations. The same demo moves between views, keeping its state and any unfinished edits until reload. Try `/projects/#sunroof` or `/#projects/sunroof`.
- The dated “On my desk” entry on About links to `/projects/#this-site`. `RoomDrafts.astro` shows the original draft and the SVG guide from `src/art/` alongside the base illustration. The measured slope comes from the same geometry as the room. Update the month and story together when changing the entry.
- `src/data/resume.ts` supplies the career summary in the office and the full résumé. The print layout in `src/pages/resume.astro` also includes projects flagged with `onResume` and two selected essays.

## How the site works

Astro’s ClientRouter handles navigation between the static pages. After the first visit to the office, `src/scripts/visit.ts` uses `transition:persist` to keep its controls and state until the tab reloads. The office stays out of the initial download for visitors who arrive directly on an essay or résumé. The same room radio plays across the site, with a smaller tuner on the reading pages. The search palette always links to the full projects and essays. The laptop and notebook still offer quick views in the office.

The homepage opens in the shared office. The first Tab stop skips to the radio. Each scene has a single Tab stop. Left and right arrows cycle through the objects, Home and End go to the first and last, and Enter or Space activates an object. The room switch takes visitors to the [homelab](https://kyle.seneker.io/#homelab), an imagined workshop around the real server closet. `src/components/home/Scene.astro` and `Homelab.astro` place controls on the 1536 × 1024 illustrations in `public/office/office-ortho.webp` and `public/office/lab-ortho.webp`.

`Panels.astro` assembles the dialogs. `src/scripts/office.ts` connects objects, shares state between rooms and handles links such as `/#work`, `/#terminal`, `/#window`, `/#records`, `/#wires` and `/#stickers`. Work uses the company summaries in `src/data/resume.ts`. The office’s second monitor runs a simulated terminal. `status` reports the state of the rack and `rack` opens its controls. All commands in `terminal.ts` run locally.

The taped papers in the office (`/#notes`) and lab (`/#bench-notes`) open illustrated notes. Edit the stories and destinations in `Notes.astro` and the drawings in `Sketch.astro`. Each stack starts on a different page each Kansas City day and keeps its place during a visit. Following a note adds a return button to the activity that restores the exact sheet and keyboard focus. You can link to a specific drawing, such as `/#notes/trail` or `/#bench-notes/ports`. The latter links to `/#ms01/rj45` with Ethernet selected. The cat sketch opens `/#printer/cat` without replacing a saved print.

The view looks north across Union Station toward downtown Kansas City, using [Visit KC’s skyline](https://www.visitkc.com/nlc-city-summit/) as a visual reference. [The SVG](src/art/kansas-city.svg) contains the entire drawing. Astro builds it with three color palettes at `/office/kc-{day,dusk,night}.svg`. The room, full-screen window and postcards share the same 1672 × 941 artwork. If a tower moves, update its beacon coordinates in `src/scripts/window-seat.ts`.

- `/#homelab` opens the workshop. `/#lab` opens its rack controls. The room and close-up share the 15U layout in `src/data/home-rack.ts`. The controls in `rack.ts` simulate the effects of disconnecting the uplink, MS-01, NAS or wall power on the radio and film. The battery runs down in five seconds and the switch stays on a little longer than the host and NAS. No commands reach real hardware.
- `/#ms01` opens the interactive drawing of the server. `/#log` opens the letter to core 12, where flipping bit 11 in a Perl scalar’s flags illustrates one possible cause of the bad reference. The [November measurements](https://github.com/kyleseneker/homelab/blob/bdfc1b18d27fa76e40f13422c029901fe8570bde/docs/reference/hardware.md#L78-L98) distinguish the 5.2 GHz cap from the observed 5.1 GHz peak.
- [House rules](https://kyle.seneker.io/#rules) connects five office interactions to lighting, radio and weather controls or a burst of pixel hearts. Use the Automate button or type `rules` in the terminal. Tap a trigger and effect or drag between them. Each jack takes one cable. In `/#rules/32500` each digit corresponds to a trigger in `house-rules.ts`, with 0 for unplugged and 1–5 for the effect. Links preview the board until you save. The radio stays paused if it was paused before a rule ran.
- The rocket drawing in the office and `/#film` play *One Small Box*. `Film.astro` contains the SVG artwork. `film.ts` computes each frame from the playback position. The short starts paused for visitors who prefer reduced motion. Visitors can make their own soundtrack in the loop editor.
- The office keyboard starts a typing race at `/#keys`. The record sleeves open the loop editor, the speaker changes stations and the headphones toggle playback.
- `/#printer` or the terminal command `print` opens the P1S simulator. Choose a design and filament to put a souvenir beside the parts drawers. The SVG figures and downloadable models at `/prints/{cat,rocket,heart}.stl` come from the same patterns in `src/data/prints.ts`. The simulator shows them standing up. The STL files lie flat on their backs for slicing in millimeters. The site never connects to a printer.
- The lab laptop sends an animated ping to the cat through the simulated rack. The meter shows UPS readings. The toolbox, plant and screwdrivers have smaller interactions in `lab-extras.ts`.
- `Toys.astro` and `toys.ts` implement the typing race, the circuit board puzzle (`/#lights`), the parts drawers (`/#pairs`) and the soldering game (`/#solder`). Soldering a badge puts it on the toolbox until reload. The manual heat control starts enabled for reduced motion.
- `/#scope` opens Match the signal. `scope.ts` draws the wave on both the oscilloscope and the workbench. The first three signals are fixed and replays randomize the rate and gain.
- `outside.ts` uses Kansas City time and polls Open-Meteo for weather and sunset at fixed city coordinates. When the request fails, the clock still drives the lighting. The site never asks for the visitor’s location.
- `window-seat.ts` layers weather, birds, stars and fireworks on a 1672 × 941 canvas. The camera uses the same renderer for postcards. `postcards.ts` unlocks one sealed note on the next Kansas City calendar day.
- [Room radio](https://kyle.seneker.io/#radio) plays eight original Kansas City tracks in sequence. Select a preset to start or use **Repeat track** to stay there. Rainfall and the eight-step recording from `records.ts` loop separately. `src/data/stations.ts` defines the dial. `radio.ts` streams the selected MP3 through the workbench after a user gesture. `broadcast.ts` generates the rain locally.
- The radio workbench at `/#bench` lets visitors remove the backplate and switch on bass boost, echo and a lo-fi filter. `bench.ts` applies the effects to the station during playback. Reassembling the case or reloading the page clears them. Saved loops and shared links keep the original sound.
- The five hearts inside the radio and the family link in About open the same five-note melody. `familyLoop` in `share.ts` uses the normal shared-loop preview so visitors can remix it without losing their saved track.
- `/#gameday` opens the wall pennants. KU stays up. By default each KC team gets one day of the week in Central time. The team colors and rotation live in `src/data/pennants.ts`. The terminal also accepts `ku`.
- `/#shelf` opens the books above the desk. Link directly to a book with `/#shelf/road`, `/#shelf/orbit`, `/#shelf/camp` or `/#shelf/play`. Each scene in `src/data/shelf.ts` uses a 32 × 18 grid of palette indices in hexadecimal. Importing a scene into Pixel pad can be undone and leaves the monitor alone until you set the wallpaper.
- `/#goodbye` starts A Midwestern goodbye. `goodbye.ts` holds the dialogue, travel times and endings. The keys hanging from the desk drawer, bookshelf, About page and terminal command `welp` all open the game.
- The search button, `/`, ⌘K and Ctrl+K open the site search. The office also accepts `/#explore` as a direct link. Add room destinations and search terms in `Explore.astro`. “Surprise me” picks an in-room activity.
- `share.ts` encodes the instrument, tempo and eight rows of notes into a URL fragment. A window link such as `/#window/dusk-rain-1` combines the current scene with a permanent station key or loop. Keep keys stable when reordering the dial. The original keys 1, 2 and 3 still select West Bottoms, River Market and rain. New tracks use names such as `/#window/dusk-rain-crossroads`. A shared loop stays separate until the listener explicitly saves it.
- `wires.ts` generates the Power lines board from the Kansas City date. `power-lines.ts` saves the most recent seven Kansas City puzzles separately from free play. A check mark records a solve even if the visitor restarts that board. `stickers.ts` tracks nine discoveries and unlocks fireworks when the book is complete.

The wallpaper, pennant choice, printed souvenir, house rules, week of puzzles, sticker collection, saved loop and sealed postcard live in browser local storage. Sharing a view or loop never includes the postcard message. Run `npm test` with the Node version in `.node-version` to check the rack, games, film and shared links.

## Music around KC

The eight original instrumentals run about 22½ minutes together. The [scores and mix](scripts/music/README.md) use sampled instruments from [GeneralUser GS](https://www.schristiancollins.com/generaluser) alongside custom synthesis. The site serves the finished MP3s from `public/radio/` on demand.

The little scenes on the tuner are fictional. The swing on 18th & Vine takes its cue from the [Blue Room’s Monday jams](https://www.visitkc.com/articles/jazz-clubs-in-kansas-city/). The East Bottoms shuffle draws on [KC’s blues circuit](https://www.visitkc.com/articles/kcs-live-music-scene/) and [the former repair shop at Knuckleheads](https://knuckleheadskc.com/history). The other new tracks imagine a walk through [First Fridays](https://kccrossroads.org/first-fridays/), porch lights on [Strawberry Hill](https://strawberryhillmuseum.org/), a record hunt in [Westport](https://www.visitkc.com/explore/neighborhoods/westport/) and the [Plaza fountains](https://www.visitkc.com/explore/neighborhoods/country-club-plaza/).
