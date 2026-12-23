import { render } from './render.mjs';

await render('/resume/', 'resume.pdf', output => [
  '--no-pdf-header-footer',
  `--print-to-pdf=${output}`,
]);
