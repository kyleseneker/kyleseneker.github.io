import { models, type PrintModel } from '../../data/prints';
import { stl } from '../../lib/print-stl';

export function getStaticPaths() {
  return models.map(model => ({ params: { model: model.id }, props: { model } }));
}

export function GET({ props }: { props: { model: PrintModel } }) {
  return new Response(stl(props.model), { headers: { 'Content-Type': 'model/stl' } });
}
