import { render } from './render.mjs';

await render('/og/', 'og.png', output => [
  '--hide-scrollbars',
  '--window-size=1200,630',
  `--screenshot=${output}`,
]);
