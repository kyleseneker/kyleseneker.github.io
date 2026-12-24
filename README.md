# kyle.seneker.io

[![A miniature home office at dusk. Two desks, two dogs, two cats and the Kansas City skyline through the window.](.github/office.webp)](https://kyle.seneker.io)

This is the source for [my website](https://kyle.seneker.io). The homepage is a drawing of the office my wife and I share, and most of what's in it does something. There's a homelab next door with a server rack you're welcome to unplug.

If you're just here to read, there's also [About](https://kyle.seneker.io/about/), [Writing](https://kyle.seneker.io/writing/), [Projects](https://kyle.seneker.io/projects/) and a [résumé](https://kyle.seneker.io/resume/).

It's a static [Astro](https://astro.build) site on GitHub Pages, with plain TypeScript for the interactive parts. The rack, terminal and printer are simulations. Nothing here can reach my real hardware.

## A few places to start

| Link | What's there |
| --- | --- |
| [`/#window`](https://kyle.seneker.io/#window) | The view over Union Station, with Kansas City's current weather |
| [`/#radio`](https://kyle.seneker.io/#radio) | Eight original songs about parts of Kansas City |
| [`/#lab`](https://kyle.seneker.io/#lab) | The rack. Pull the plug and see how long the battery lasts |
| [`/#log`](https://kyle.seneker.io/#log) | A letter to the CPU core that kept crashing my server |
| [`/#rules`](https://kyle.seneker.io/#rules) | Home automation. Pet the dog, change the weather |
| [`/#wires`](https://kyle.seneker.io/#wires) | A daily puzzle |
| [`/#goodbye`](https://kyle.seneker.io/#goodbye) | Leaving a Midwesterner's house in under ten minutes |

Press `/` to search for the rest.

## Running it

You'll need the Node version in [`.node-version`](.node-version). The build also needs Chrome, which prints the résumé PDF and takes the social preview image. Set `CHROME_PATH` if Chrome isn't in the usual place.

```bash
npm install
npm run dev
```

| Command | What it does |
| --- | --- |
| `npm test` | Checks the games, links, feed and music without a browser |
| `npm run build` | Builds the site, `resume.pdf` and `og.png` into `dist/` |
| `npm run test:browser` | Tests that build in Chrome. Run `npm run build` first |
| `npm run preview` | Serves the build locally |
| `npm run sync:writing` | Pulls new essays from Substack |
| `npm run check:live` | Checks the public site |

## Changing things

| To change | Edit |
| --- | --- |
| Name, title and links | [`src/data/profile.ts`](src/data/profile.ts) |
| Work history and résumé | [`src/data/resume.ts`](src/data/resume.ts) |
| Projects | [`src/data/projects.ts`](src/data/projects.ts), with art in `ProjectArt.astro` and demos in `ProjectDemo.astro` |
| Songs and the dial | [`src/data/stations.ts`](src/data/stations.ts). The [music notes](scripts/music/README.md) cover the scores and mix |
| Rack layout | [`src/data/home-rack.ts`](src/data/home-rack.ts) |
| Books, pennants and 3D prints | `shelf.ts`, `pennants.ts` and `prints.ts` in [`src/data`](src/data) |
| Notes taped up in each room | [`Notes.astro`](src/components/home/Notes.astro) and [`Sketch.astro`](src/components/home/Sketch.astro) |
| Search results | [`Explore.astro`](src/components/home/Explore.astro) |
| Colors and fonts | [`palette.css`](src/styles/palette.css). The docs sites use them too |

### Essays

Most essays come from [my Substack](https://kseneker.substack.com). `npm run sync:writing` saves them to `src/data/writing.json`, and the site builds from that file, so an outage at Substack can't break a deploy. Substack stays the canonical copy.

To publish something only here, add `src/writing/<slug>.md` with a `title`, `subtitle` and quoted `date` in the frontmatter. [A syntax error on CPU 6](src/writing/cpu-6.md) is one of those.

Reading order, short titles and summaries are in [`src/lib/essay.ts`](src/lib/essay.ts). Syncing never deletes an essay. To retire one, take it out of `writing.json` and clear the `writing-v1` cache in GitHub Actions once it has left the feed.

## How it fits together

- **The rooms** are `Scene.astro` and `Homelab.astro` in [`src/components/home`](src/components/home). Each is a 1536 × 1024 illustration with buttons and SVG placed over it. The illustrations were generated from a [scale layout](src/art/office-guide.svg), and [`room.ts`](src/data/room.ts) has the same geometry for lining things up.
- **The dialogs** are collected in `Panels.astro`. [`office.ts`](src/scripts/office.ts) opens them, handles the `/#` links and connects the two rooms. Each activity has its own script in [`src/scripts`](src/scripts).
- **The skyline** is [one SVG](src/art/kansas-city.svg) with day, dusk and night palettes. If a tower moves, move its beacon in `window-seat.ts` too.
- **Moving between pages** keeps the office and radio running, using Astro's client router. Someone who lands on an essay doesn't download the office.
- **The other sites** on this domain, [homelab](https://kyle.seneker.io/homelab/), [apt](https://kyle.seneker.io/apt/), [Arrchitect](https://kyle.seneker.io/arrchitect/), [tinybpf](https://kyle.seneker.io/tinybpf/) and [goedit](https://kyle.seneker.io/goedit/), live in their own repos and load their look from `/shared/`. That's `palette.css`, [`shared.css`](src/styles/shared.css) and a [MkDocs theme](public/shared/mkdocs.css). A change there shows up on all of them.
- **Weather** comes from [Open-Meteo](https://open-meteo.com) for a fixed point in Kansas City. If it's down, the clock sets the light.
- **Anything a visitor makes** stays in their browser's local storage. Shared songs and views travel in the link.

Some links are meant to last. Don't reuse or reorder the station keys in `stations.ts`, the triggers and effects in `house-rules.ts`, or the loop format in `share.ts`.

## Deploying

A push to `main` runs [the workflow](.github/workflows/deploy.yml), which tests the site, publishes it and then checks the public copy. It also runs once a day to pick up new essays. Pull requests build and test without publishing.

The site address comes from the repo's Pages settings. Local builds use `kyle.seneker.io`.

Visitor counts go to [GoatCounter](https://www.goatcounter.com) while the `GOATCOUNTER_CODE` Actions variable is set, and the About page says so. Clear it and nothing is counted.

## Credits

The music uses sampled instruments from [GeneralUser GS](https://www.schristiancollins.com/generaluser) by S. Christian Collins, along with some synthesis. The skyline was drawn with [Visit KC's photo](https://www.visitkc.com/nlc-city-summit/) as a reference.
