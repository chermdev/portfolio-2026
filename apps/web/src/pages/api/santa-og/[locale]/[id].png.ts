import type { APIRoute } from 'astro';
import { groupCard } from '../../../../lib/santa-db';
import { inviteCardPng } from '../../../../lib/santa-og';

// The preview image chat apps show for a group link. A missing or expired group gets the generic card.
export const prerender = false;
export const GET: APIRoute = async ({ params }) => {
  const png = await inviteCardPng(await groupCard(params.id ?? ''), params.locale === 'es' ? 'es' : 'en');
  return new Response(new Uint8Array(png), { headers: { 'content-type': 'image/png', 'cache-control': 'public, max-age=600, s-maxage=600' } });
};
