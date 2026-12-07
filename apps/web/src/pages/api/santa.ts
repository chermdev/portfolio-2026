import type { APIRoute } from 'astro';
import type postgres from 'postgres';
import { createHash, randomBytes, randomInt, timingSafeEqual } from 'node:crypto';
import { sql, schema } from '../../lib/santa-db';
import { lookup as dnsLookup, type LookupAddress, type LookupOptions } from 'node:dns';
import { get as httpGet, type IncomingMessage } from 'node:http';
import { get as httpsGet } from 'node:https';
import { BlockList, isIP, isIPv6, type LookupFunction } from 'node:net';
import { drawNames, duplicateNames, parsePreview, sameRoster, santaLimits, wishLink, type LinkPreview } from '@portfolio/calculators';

// Secret Santa API. No accounts: access is by unguessable tokens kept in each person's browser.
// - The group id lets anyone with the group link see the names and claim an unclaimed one.
// - A claim token opens that person's own assignment and wish list. The organizer's token manages the group.
// - Only hashes of tokens are stored. No endpoint returns the whole draw, not even to the organizer.
// ponytail: no rate limiting; ids and tokens are 96+ random bits. Add per-IP limits if it is abused.
export const prerender = false;

const token = (bytes: number) => randomBytes(bytes).toString('base64url');
const hash = (value: string) => createHash('sha256').update(value).digest('hex');
const newPin = () => String(randomInt(0, 10_000)).padStart(4, '0');
const pinAttempts = 5;
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
class Problem extends Error { constructor(public code: string, public status = 400) { super(code); } }
const text = (value: unknown, max: number) => { if (typeof value !== 'string' || value.trim().length > max) throw new Problem('invalid'); return value.trim(); };
const id = (value: unknown) => { if (typeof value !== 'string' || !/^[\w-]{8,64}$/.test(value)) throw new Problem('not_found', 404); return value; };

// Link previews, like a chat app's: the server reads the page's Open Graph tags when a wish with a link is saved.
// Only public addresses are fetched (no localhost, private networks or cloud metadata), with a time and size cap.
// The address is checked inside the socket's own DNS lookup, so the address checked is the one connected to (no DNS rebinding).
const internal = new BlockList();
for (const [net, bits] of [['0.0.0.0', 8], ['10.0.0.0', 8], ['100.64.0.0', 10], ['127.0.0.0', 8], ['169.254.0.0', 16], ['172.16.0.0', 12], ['192.0.0.0', 24], ['192.168.0.0', 16], ['198.18.0.0', 15], ['224.0.0.0', 3]] as const) internal.addSubnet(net, bits, 'ipv4');
// IPv4-mapped IPv6 (::ffff:10.0.0.1) is checked against the IPv4 rules by BlockList itself.
for (const [net, bits] of [['::', 127], ['64:ff9b::', 96], ['fc00::', 7], ['fe80::', 10], ['ff00::', 8]] as const) internal.addSubnet(net, bits, 'ipv6');
const blocked = (address: string) => internal.check(address, isIPv6(address) ? 'ipv6' : 'ipv4');
const publicLookup = ((host: string, options: LookupOptions, callback: (error: Error | null, address: string | LookupAddress[], family?: number) => void) =>
  dnsLookup(host, { ...options, all: true }, (error, addresses) => {
    if (error) return callback(error, '');
    if (!addresses.length || addresses.some(({ address }) => blocked(address))) return callback(new Error('blocked address'), '');
    if (options.all) callback(null, addresses); else callback(null, addresses[0].address, addresses[0].family);
  })) as unknown as LookupFunction;
function open(url: URL, signal: AbortSignal, accept: string) {
  return new Promise<IncomingMessage>((resolve, reject) => {
    // agent: false, so no pooled socket skips the lookup above.
    (url.protocol === 'https:' ? httpsGet : httpGet)(url, { lookup: publicLookup, agent: false, signal, headers: { 'user-agent': 'Mozilla/5.0 (compatible; SecretSantaLinkPreview/1.0)', accept, 'accept-encoding': 'identity', 'accept-language': 'es-MX,es;q=0.9,en;q=0.8' } }, resolve).on('error', reject);
  });
}
/** A public page's 2xx response, following up to 5 redirects, or null. */
async function fetchPublic(raw: string, signal: AbortSignal, accept: string) {
  let url = new URL(raw);
  for (let hop = 0; hop < 5; hop++) {
    const host = url.hostname.replace(/^\[|\]$/g, '');
    // Sockets skip the lookup for an IP address, so a literal one is checked here.
    if (!/^https?:$/.test(url.protocol) || url.username || url.password || (url.port && url.port !== '80' && url.port !== '443') || (isIP(host) && blocked(host))) return null;
    const response = await open(url, signal, accept);
    const status = response.statusCode ?? 0, next = response.headers.location;
    if (status >= 300 && status < 400 && next) { response.destroy(); url = new URL(next, url); continue; }
    if (status < 200 || status >= 300) { response.destroy(); return null; }
    return { response, url };
  }
  return null;
}
/**
 * The preview image, downloaded here and kept as a data: URL. The browser never loads it from the linked site,
 * so whoever posted the link can't learn the IP (and so the identity) of the person who drew them.
 */
async function inlineImage(src: string, signal: AbortSignal) {
  const found = await fetchPublic(src, signal, 'image/*');
  if (!found) return '';
  const type = String(found.response.headers['content-type'] ?? '').split(';')[0].trim().toLowerCase();
  if (!/^image\/(jpeg|png|webp|gif|avif)$/.test(type)) { found.response.destroy(); return ''; }
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of found.response) { size += (chunk as Buffer).length; if (size > 150_000) { found.response.destroy(); return ''; } chunks.push(chunk as Buffer); }
  return `data:${type};base64,${Buffer.concat(chunks).toString('base64')}`;
}
async function preview(raw: string): Promise<LinkPreview | null> {
  try {
    const signal = AbortSignal.timeout(8000);
    const found = await fetchPublic(raw, signal, 'text/html');
    if (!found) return null;
    const { response, url } = found;
    if (!String(response.headers['content-type'] ?? '').includes('text/html')) { response.destroy(); return null; }
    // Read until <head> ends with an image tag in it, or Amazon's product photo shows up; at most about 1.5 MB.
    const enough = (html: string) => { const head = html.indexOf('</head>'), photo = html.indexOf('id="landingImage"');
      return (head >= 0 && /og:image|twitter:image/i.test(html.slice(0, head))) || (photo >= 0 && html.indexOf('>', photo) >= 0); };
    const decoder = new TextDecoder();
    let html = '';
    for await (const chunk of response) { html += decoder.decode(chunk as Buffer, { stream: true }); if (html.length >= 1_500_000 || enough(html)) break; }
    response.destroy();
    const card = parsePreview(html, url.href);
    // An image that is too big, slow or not a photo just leaves the card without one.
    if (card?.image) card.image = await inlineImage(card.image, signal).catch(() => '');
    return card;
  } catch { /* unreachable, slow or blocked: the wish shows as a plain link */ }
  return null;
}

type Details = { name: string; budget: string; date: string | null; message: string };
function details(body: Record<string, unknown>): Details {
  const date = body.date === '' || body.date == null ? null : text(body.date, 10);
  // Round-trip check rejects impossible dates such as 2026-13-45.
  const time = date && /^\d{4}-\d{2}-\d{2}$/.test(date) ? Date.parse(`${date}T00:00:00Z`) : NaN;
  if (date && (Number.isNaN(time) || new Date(time).toISOString().slice(0, 10) !== date)) throw new Problem('invalid');
  // The form sends a budget as "500 MXN"; formatBudget prints it the same way everywhere. Older free text is kept as written.
  return { name: text(body.name ?? '', santaLimits.group), budget: text(body.budget ?? '', santaLimits.budget), date, message: text(body.message ?? '', santaLimits.message) };
}
function roster(body: Record<string, unknown>) {
  if (!Array.isArray(body.people) || !Array.isArray(body.exclusions)) throw new Problem('invalid');
  const people = body.people.map(name => text(name, santaLimits.name)).filter(Boolean);
  if (people.length < 3 || people.length > santaLimits.people || duplicateNames(people).length) throw new Problem('invalid');
  // Exclusion groups: 2 or more people (a couple, a family) who never draw each other. Older clients send pairs, which are groups of 2.
  const known = new Set(people.map(name => name.toLocaleLowerCase()));
  const exclusions = body.exclusions.slice(0, 200).map(group => {
    if (!Array.isArray(group) || group.length < 2 || group.length > people.length) throw new Problem('invalid');
    const members = group.map(name => text(name, santaLimits.name)).filter(name => known.has(name.toLocaleLowerCase()));
    return members.filter((name, i) => members.findIndex(other => other.toLocaleLowerCase() === name.toLocaleLowerCase()) === i);
  }).filter(group => group.length >= 2);
  return { people, exclusions };
}
function draw(people: string[], exclusions: string[][]) {
  const receivers = drawNames(people, exclusions);
  if (!receivers) throw new Problem('impossible');
  return receivers;
}
// Groups are deleted 30 days after the exchange, or 30 days after the last draw when there is no date.
// A past exchange date still gets 30 days from now, so the group isn't created already expired.
const expiry = (date: string | null, drawnAt = Date.now()) => date ? new Date(Math.max(Date.parse(`${date}T00:00:00Z`), Date.now()) + 30 * 864e5) : new Date(drawnAt + 30 * 864e5);
const groupInfo = (g: Record<string, unknown>) => ({ name: g.name, budget: g.budget, date: g.exchange_date ?? '', message: g.message, drawnAt: g.drawn_at });

async function handle(db: postgres.Sql, body: Record<string, unknown>) {
  const action = body.action;
  if (action === 'create') {
    const info = details(body), { people, exclusions } = roster(body), receivers = draw(people, exclusions);
    const group = token(12), admin = token(24), ids = people.map(() => token(9));
    await db.begin(async tx => {
      await tx`delete from santa_groups where expires_at < now()`;
      await tx`insert into santa_groups ${tx({ id: group, admin_hash: hash(admin), name: info.name, budget: info.budget, exchange_date: info.date, message: info.message, exclusions: tx.json(exclusions), expires_at: expiry(info.date) })}`;
      await tx`insert into santa_people ${tx(people.map((name, i) => ({ id: ids[i], group_id: group, name, position: i, receiver_id: ids[people.indexOf(receivers[i])] })))}`;
    });
    return { group, admin };
  }
  if (action === 'group') {
    const [g] = await db`select * from santa_groups where id = ${id(body.group)} and expires_at > now()`;
    if (!g) throw new Problem('not_found', 404);
    const people = await db`select id, name, claim_hash is not null as claimed from santa_people where group_id = ${g.id} order by position`;
    return { ...groupInfo(g), people };
  }
  if (action === 'claim') {
    const claim = token(24);
    const [row] = await db`update santa_people p set claim_hash = ${hash(claim)}, claimed_at = now(), pin = ${newPin()}, pin_attempts = 0 from santa_groups g
      where p.id = ${id(body.person)} and p.group_id = ${id(body.group)} and g.id = p.group_id and g.expires_at > now() and p.claim_hash is null returning p.id`;
    if (!row) throw new Problem('claimed', 409);
    return { token: claim };
  }
  if (action === 'recover') {
    // A taken name, opened on another device with its PIN. Each try is counted before checking, in one statement,
    // so parallel guesses can't get past the limit.
    if (typeof body.pin !== 'string' || !/^\d{4}$/.test(body.pin)) throw new Problem('invalid');
    const [row] = await db`update santa_people p set pin_attempts = pin_attempts + 1 from santa_groups g
      where p.id = ${id(body.person)} and p.group_id = ${id(body.group)} and g.id = p.group_id and g.expires_at > now()
        and p.claim_hash is not null and p.pin is not null and p.pin_attempts < ${pinAttempts} returning p.id, p.pin, p.pin_attempts, p.claim_hash, p.pin_temporary`;
    if (!row) throw new Problem('locked', 423);
    if (!timingSafeEqual(Buffer.from(String(row.pin)), Buffer.from(body.pin))) {
      const left = pinAttempts - Number(row.pin_attempts);
      throw new Problem(left > 0 ? `wrong_pin:${left}` : 'locked', left > 0 ? 403 : 423);
    }
    const access = token(24);
    await db.begin(async tx => {
      // A temporary PIN from the organizer works once: it is swapped for a random one, as when a name is first picked.
      // Only while the PIN and claim are still the ones just checked, so two uses at once can't both get in,
      // and a PIN changed in the meantime isn't overwritten.
      const [still] = await tx`update santa_people set pin_attempts = 0, pin = case when pin_temporary then ${newPin()} else pin end, pin_temporary = false
        where id = ${row.id} and pin = ${row.pin} and claim_hash = ${row.claim_hash} returning id`;
      if (!still) throw new Problem('invalid', 409);
      await tx`insert into santa_access ${tx({ hash: hash(access), person_id: row.id, claim: row.claim_hash })}`;
    });
    return { token: access };
  }
  if (action === 'me' || action === 'wishes' || action === 'pin') {
    const key = hash(text(body.token, 64));
    const [me] = await db`select p.*, g.name as group_name, g.budget, g.exchange_date, g.message, g.drawn_at from santa_people p join santa_groups g on g.id = p.group_id
      where (p.claim_hash = ${key} or exists (select 1 from santa_access a where a.hash = ${key} and a.person_id = p.id and a.claim = p.claim_hash)) and g.expires_at > now()`;
    if (!me) throw new Problem('not_found', 404);
    if (action === 'pin') {
      // A new PIN: the one typed (4 digits), or a random one. The failed tries start over, which also unlocks it,
      // and other devices that came in with the old PIN are signed out (the first device and this one stay).
      const pin = body.pin === undefined ? newPin() : typeof body.pin === 'string' && /^\d{4}$/.test(body.pin) ? body.pin : null;
      if (!pin) throw new Problem('invalid');
      await db.begin(async tx => {
        await tx`update santa_people set pin = ${pin}, pin_attempts = 0, pin_temporary = false where id = ${me.id}`;
        await tx`delete from santa_access where person_id = ${me.id} and hash <> ${key}`;
      });
      return { pin };
    }
    // Names claimed before PINs existed get one the first time their owner opens the gift.
    if (!me.pin) { me.pin = newPin(); await db`update santa_people set pin = ${me.pin} where id = ${me.id}`; }
    if (action === 'wishes') {
      if (!Array.isArray(body.wishes) || body.wishes.length > santaLimits.wishes) throw new Problem('invalid');
      const wishes = body.wishes.map(wish => text(wish, santaLimits.wish)).filter(Boolean);
      // Links already looked up keep their result (even a failed one); only new links are fetched.
      const known: Record<string, LinkPreview | null> = me.previews ?? {};
      const links = [...new Set(wishes.map(wishLink).filter(link => link !== null))];
      const previews = Object.fromEntries(await Promise.all(links.map(async link => [link, link in known ? known[link] : await preview(link)] as const)));
      await db`update santa_people set wishes = ${db.json(wishes)}, previews = ${db.json(previews)} where id = ${me.id}`;
      return { wishes, previews };
    }
    const [receiver] = await db`select name, wishes, previews from santa_people where id = ${me.receiver_id}`;
    return { ...groupInfo({ ...me, name: me.group_name }), group: me.group_id, me: { name: me.name, wishes: me.wishes, previews: me.previews, pin: me.pin }, receiver: receiver ?? null };
  }
  // Everything below needs the organizer's token.
  const [g] = await db`select * from santa_groups where admin_hash = ${hash(text(body.admin, 64))} and expires_at > now()`;
  if (!g) throw new Problem('not_found', 404);
  if (action === 'admin') {
    const people = await db`select id, name, claim_hash is not null as claimed, jsonb_array_length(wishes) as wishes, pin_attempts >= ${pinAttempts} as locked from santa_people where group_id = ${g.id} order by position`;
    return { ...groupInfo(g), group: g.id, exclusions: g.exclusions, people };
  }
  // PIN help for a person who lost access: unlock after too many wrong tries, or make a temporary PIN to send them.
  if (action === 'unlock' || action === 'temp_pin') {
    const pin = action === 'temp_pin' ? newPin() : null;
    const [row] = pin
      ? await db`update santa_people set pin = ${pin}, pin_temporary = true, pin_attempts = 0 where id = ${id(body.person)} and group_id = ${g.id} and claim_hash is not null returning id`
      : await db`update santa_people set pin_attempts = 0 where id = ${id(body.person)} and group_id = ${g.id} and claim_hash is not null returning id`;
    // ponytail: unlocks aren't capped; a gift exchange isn't worth slowing the organizer down. Cap them if guessing ever matters.
    if (!row) throw new Problem('not_found', 404);
    return pin ? { pin } : { ok: true };
  }
  if (action === 'unclaim') {
    // Every device loses access, and the PIN goes too: whoever picks the name next gets a new one.
    await db.begin(async tx => {
      await tx`update santa_people set claim_hash = null, claimed_at = null, pin = null, pin_attempts = 0, pin_temporary = false where id = ${id(body.person)} and group_id = ${g.id}`;
      await tx`delete from santa_access where person_id in (select id from santa_people where id = ${id(body.person)} and group_id = ${g.id})`;
    });
    return { ok: true };
  }
  if (action === 'update') {
    // Same names keep their claim and wish list; new names are added; missing names are removed.
    // Everyone is drawn again only when the people or exclusions change; detail edits keep the draw.
    const info = details(body), { people, exclusions } = roster(body);
    let redrawn = false;
    await db.begin(async tx => {
      // Lock the group so two saves at once (a double click) can't interleave.
      const [locked] = await tx`select exclusions, drawn_at from santa_groups where id = ${g.id} for update`;
      const existing = await tx`select id, name from santa_people where group_id = ${g.id}`;
      const byName = new Map(existing.map(row => [String(row.name).toLocaleLowerCase(), String(row.id)]));
      const ids = people.map(name => byName.get(name.toLocaleLowerCase()) ?? token(9));
      redrawn = !sameRoster(people, exclusions, existing.map(row => String(row.name)), locked.exclusions);
      if (redrawn) {
        const receivers = draw(people, exclusions);
        await tx`delete from santa_people where group_id = ${g.id} and id not in ${tx(ids)}`;
        for (const [i, name] of people.entries()) {
          const row = { id: ids[i], group_id: g.id, name, position: i, receiver_id: ids[people.indexOf(receivers[i])] };
          await tx`insert into santa_people ${tx(row)} on conflict (id) do update set name = excluded.name, position = excluded.position, receiver_id = excluded.receiver_id`;
        }
      } else for (const [i, name] of people.entries()) await tx`update santa_people set name = ${name}, position = ${i} where id = ${ids[i]}`;
      const drawnAt = redrawn ? new Date() : new Date(locked.drawn_at);
      await tx`update santa_groups set name = ${info.name}, budget = ${info.budget}, exchange_date = ${info.date}, message = ${info.message}, exclusions = ${tx.json(exclusions)}, drawn_at = ${drawnAt}, expires_at = ${expiry(info.date, drawnAt.getTime())} where id = ${g.id}`;
    });
    return { ok: true, redrawn };
  }
  if (action === 'delete') {
    await db`delete from santa_groups where id = ${g.id}`;
    return { ok: true };
  }
  throw new Problem('invalid');
}

export const POST: APIRoute = async ({ request }) => {
  if (!sql) return json({ error: 'unavailable' }, 503);
  try {
    if (Number(request.headers.get('content-length')) > 64_000) throw new Problem('invalid', 413);
    const raw = await request.text();
    if (Buffer.byteLength(raw) > 64_000) throw new Problem('invalid', 413);
    const body: unknown = JSON.parse(raw);
    if (!body || typeof body !== 'object' || Array.isArray(body)) throw new Problem('invalid');
    await schema(sql);
    return json(await handle(sql, body as Record<string, unknown>));
  } catch (error) {
    if (error instanceof Problem) return json({ error: error.code }, error.status);
    if (error instanceof SyntaxError) return json({ error: 'invalid' }, 400);
    console.error('secret-santa', error);
    return json({ error: 'server' }, 500);
  }
};
