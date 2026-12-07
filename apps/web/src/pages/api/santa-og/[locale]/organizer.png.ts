import type { APIRoute, GetStaticPaths } from 'astro';
import { organizerCardPng } from '../../../../lib/santa-og';

// The organizer link's card is the same for every group, so it is drawn once at build time.
export const prerender = true;
export const getStaticPaths: GetStaticPaths = () => [{ params: { locale: 'en' } }, { params: { locale: 'es' } }];
export const GET: APIRoute = async ({ params }) =>
  new Response(new Uint8Array(await organizerCardPng(params.locale === 'es' ? 'es' : 'en')), { headers: { 'content-type': 'image/png' } });
