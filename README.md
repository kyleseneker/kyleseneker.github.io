# kyle.seneker.io

Source for [kyle.seneker.io](https://kyle.seneker.io), built with [Astro](https://astro.build).

```bash
npm install
npm run dev
npm run build
```

The build prints the resume to `dist/resume.pdf` with headless Chrome. Set `CHROME_PATH` if Chrome isn't installed in the usual place.

Writing is pulled from the Substack feed at build time, and a daily scheduled deploy picks up new posts.
