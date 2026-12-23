import artwork from '../../art/kansas-city.svg?raw';
import { skyline } from '../../data/skyline';

export function getStaticPaths() {
  return Object.keys(skyline).map(phase => ({ params: { phase } }));
}

export function GET({ params }: { params: { phase: keyof typeof skyline } }) {
  return new Response(artwork.replace('<svg ', `<svg class="${params.phase}" `), {
    headers: { 'Content-Type': 'image/svg+xml' },
  });
}
