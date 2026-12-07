// The link preview card for a Secret Santa group: event name, date, budget and size, drawn per request.
// Same canvas, font and palette as the static cards from scripts/generate-og.mjs; the art is the app's own gift.
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import sharp from 'sharp';
import * as fontkit from 'fontkit';
import { translate, type Locale } from '@portfolio/i18n';
import { formatBudget } from '@portfolio/calculators';
import manrope from '@fontsource/manrope/files/manrope-latin-500-normal.woff?inline';
import css from '@portfolio/ui/styles.css?raw';
import { Crown } from 'lucide-react';
import { Gift } from '../components/santa/Art';

const font = fontkit.create(Buffer.from(manrope.slice(manrope.indexOf(',') + 1), 'base64')) as fontkit.Font;
const token = (name: string) => css.match(new RegExp(`--${name}: (#[0-9a-fA-F]+);`))?.[1] ?? '#000000';
const paper = token('background'), ink = token('foreground'), muted = token('muted-foreground'), rule = token('border');
const festive = Object.fromEntries(['red', 'green', 'gold', 'snow', 'skin', 'ink'].map(name => [name, token(`festive-${name}`)]));

const width = (text: string, size: number, tracking: number) => font.layout(text).positions.reduce((sum, p) => sum + p.xAdvance, 0) * size / font.unitsPerEm + tracking * text.length;
function text(value: string, x: number, y: number, size: number, color: string, tracking = 0) {
  const run = font.layout(value), scale = size / font.unitsPerEm;
  let cursor = 0;
  return run.glyphs.map((glyph, i) => {
    const p = run.positions[i];
    const path = `<path fill="${color}" transform="translate(${x + cursor + p.xOffset * scale} ${y - p.yOffset * scale}) scale(${scale} ${-scale})" d="${glyph.path.toSVG()}"/>`;
    cursor += p.xAdvance * scale + tracking;
    return path;
  }).join('');
}
/** Up to `lines` lines that fit `max` pixels; the last one ends in "…" if the text doesn't fit. */
function wrap(value: string, size: number, tracking: number, max: number, lines: number) {
  const out: string[] = [];
  let line = '';
  for (const word of value.split(/\s+/).filter(Boolean)) {
    const next = line ? `${line} ${word}` : word;
    if (width(next, size, tracking) <= max || !line) { line = next; continue; }
    out.push(line); line = word;
  }
  if (line) out.push(line);
  if (out.length > lines) out.splice(lines - 1, out.length, out.slice(lines - 1).join(' '));
  // Too long: drop whole words (letters only for a single long word) and end in "…".
  return out.map(item => {
    let fit = item;
    while (width(fit, size, tracking) > max && fit.length > 1) fit = `${fit.includes(' ') ? fit.replace(/\s+\S+$/, '') : fit.slice(0, -2)}…`.replace(/……$/, '…');
    return fit;
  });
}

// The gift as it looks opened in the app: CSS lifts the lid there (.gift-open .gift-lid), so the same move is written out here.
const gift = renderToStaticMarkup(createElement(Gift, {}))
  .replace('class="gift-lid"', 'transform="translate(0 -8.4) rotate(-14 10 46)"')
  .replace(/color-mix\([^)]*\)/g, 'rgba(58,42,36,0.25)')
  .replace(/var\(--festive-(\w+)\)/g, (_, name: string) => festive[name] ?? '#000000')
  .replace(/^<svg /, '<svg x="760" y="140" width="380" height="380" ');
// The organizer's crown (the same Lucide icon as in the app), gold on a dark badge by the lid.
const crown = `<circle cx="1110" cy="122" r="50" fill="${ink}"/>` + renderToStaticMarkup(createElement(Crown, { size: 56, color: festive.gold, strokeWidth: 1.75 })).replace(/^<svg /, '<svg x="1082" y="94" ');
// The trees-and-snowflakes tile behind the festive pages, tinted green.
const motif = decodeURIComponent(css.match(/--festive-motif: url\("data:image\/svg\+xml,([^"]+)"\)/)?.[1] ?? '').replace(/^<svg[^>]*>|<\/svg>$/g, '').replaceAll('black', festive.green);

export type GroupCard = { name: string; budget: string; date: string; people: number };
type Card = { eyebrow: string; headline: string; sub: string; details?: string; badge?: boolean };

function draw({ eyebrow, headline, sub, details = '', badge = false }: Card, locale: Locale) {
  // Big for a short headline, smaller for a long one; never more than 2 lines.
  const size = [76, 64, 54, 46].find(candidate => wrap(headline, candidate, -3, 600, 2).every(line => !line.endsWith('…'))) ?? 46;
  const lines = wrap(headline, size, -3, 600, 2);
  const top = 300 - (lines.length - 1) * size * 0.55;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
<defs><pattern id="motif" width="120" height="120" patternUnits="userSpaceOnUse"><g opacity="0.16">${motif}</g></pattern></defs>
<rect width="1200" height="630" fill="${paper}"/>
<rect x="716" y="56" width="560" height="640" rx="36" fill="${festive.green}" fill-opacity="0.1"/><rect x="716" y="56" width="560" height="640" rx="36" fill="url(#motif)"/>
${gift}
${badge ? crown : ''}
${text('chermdev.', 64, 84, 30, ink, -1)}
${text(eyebrow, 66, top - size - 18, 24, festive.red, -0.3)}
${lines.map((line, i) => text(line, 64, top + i * size * 1.1, size, ink, -3)).join('')}
${text(wrap(sub, 24, -0.3, 600, 1)[0], 66, top + (lines.length - 1) * size * 1.1 + 62, 24, muted, -0.3)}
${details ? text(wrap(details, 22, 0, 600, 1)[0], 66, 500, 22, ink) : ''}
<path d="M64 548H660" stroke="${rule}"/>
${text(locale === 'es' ? 'Charlie · herramientas, proyectos y automatización.' : 'Charlie · tools, projects, and automation.', 68, 588, 18, muted)}
</svg>`;
  return sharp(Buffer.from(svg)).png().toBuffer();
}

/** The invite link's card: this group's event, date, budget and size. A missing group gets the generic card. */
export function inviteCardPng(group: GroupCard | null, locale: Locale) {
  const t = (key: string, values?: Record<string, string | number>) => translate(key, locale, values);
  const date = group?.date ? new Intl.DateTimeFormat(locale === 'es' ? 'es-MX' : 'en-US', { dateStyle: 'long', timeZone: 'UTC' }).format(Date.parse(`${group.date}T00:00:00Z`)) : '';
  const details = group ? [date, group.budget && formatBudget(group.budget, locale), group.people ? t('{n} people', { n: group.people }) : ''].filter(Boolean).join('  ·  ') : '';
  return draw({ eyebrow: group ? t('You’re invited to a Secret Santa') : t('Secret Santa with wish lists'), headline: group?.name.trim() || 'Secret Santa', sub: t('Pick your name and see who you give to.'), details }, locale);
}

/**
 * The organizer link's card. The organizer's token stays after the #, so the server can't tell which group it is:
 * the card is the same for everyone, marked with the crown the app uses for the organizer.
 */
export function organizerCardPng(locale: Locale) {
  const t = (key: string) => translate(key, locale);
  return draw({ eyebrow: t('Organizer link · Keep it private'), headline: t('Your Secret Santa'), sub: t('Share the invite, see who joined, and edit the group.'), badge: true }, locale);
}
