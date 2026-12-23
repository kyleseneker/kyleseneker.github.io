import type { APIRoute } from 'astro';
import palette from '../../styles/palette.css?raw';
import shared from '../../styles/shared.css?raw';

export const GET: APIRoute = () => new Response(palette + shared, { headers: { 'Content-Type': 'text/css' } });
