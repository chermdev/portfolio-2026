// Secret Santa: the draw and the text helpers shared by the page and the API.

export const santaLimits = { people: 100, name: 40, group: 60, budget: 30, message: 280, wishes: 30, wish: 200 } as const;

const cryptoRandom = () => crypto.getRandomValues(new Uint32Array(1))[0] / 2 ** 32;
const key = (name: string) => name.trim().toLocaleLowerCase();

/** One name per line; blank lines dropped. */
export const parseNames = (text: string) => text.split('\n').map(name => name.trim()).filter(Boolean);
/** True when a typed name matches, ignoring case, accents and extra spaces ("maria" matches "María"). */
export const sameName = (typed: string, name: string) => {
  const plain = (value: string) => value.normalize('NFD').replace(/\p{M}/gu, '').replace(/\s+/g, ' ').trim().toLocaleLowerCase();
  return plain(typed) !== '' && plain(typed) === plain(name);
};
/** Names typed twice, ignoring case: two people with the same name couldn't tell their links apart. */
export const duplicateNames = (names: string[]) => names.filter((name, index) => names.findIndex(other => key(other) === key(name)) !== index);

/**
 * A pasted list becomes one wish per line. List markers from notes apps are dropped:
 * "- ", "* ", "• ", "1. ", "2) ", and checkboxes such as "[ ]", "[x]", "☐", "✓".
 */
export function parseWishes(text: string) {
  return text.split(/\r?\n/)
    .map(line => line.trim().replace(/^(?:[-*•·–—]\s*|\d{1,3}[.)]\s+)?(?:\[[ xX✓✔]?\]\s*|[☐☑✅✓✔]\s*)?/u, '').trim())
    .filter(Boolean)
    .map(fitWish);
}

/** A long pasted link loses its query and #fragment (tracking, mostly) before the wish is cut to length, so it still opens. */
function fitWish(wish: string) {
  if (wish.length <= santaLimits.wish) return wish;
  const link = wishLink(wish);
  return (link ? wish.replace(link, link.replace(/[?#].*$/s, '')) : wish).slice(0, santaLimits.wish);
}

/** The first web address in a wish, without trailing punctuation, or null. */
export function wishLink(wish: string) {
  const found = wish.match(/https?:\/\/[^\s<>"]+/i)?.[0].replace(/[.,;:!?)\]]+$/, '');
  if (!found) return null;
  try { return /^https?:$/.test(new URL(found).protocol) ? found : null; } catch { return null; }
}

export type LinkPreview = { title: string; image: string; site: string };
const entities: Record<string, string> = { amp: '&', quot: '"', apos: "'", lt: '<', gt: '>', nbsp: ' ' };
const decode = (value: string) => value.replace(/&(#x[\da-f]+|#\d+|[a-z]+);/gi, (all, code: string) =>
  code[0] === '#' ? String.fromCodePoint(Number.parseInt(code.slice(code[1].toLowerCase() === 'x' ? 2 : 1), code[1].toLowerCase() === 'x' ? 16 : 10) || 32) : entities[code.toLowerCase()] ?? all);
const clean = (value = '') => decode(value).replace(/\s+/g, ' ').trim();

/**
 * The link card WhatsApp-style chats show: Open Graph title, image, and site name, from a page's HTML.
 * Every pattern is bounded (no `[^>]*` that can run to the end of the input), so hostile HTML can't pin the CPU.
 */
export function parsePreview(html: string, pageUrl: string): LinkPreview | null {
  // A bot check (Amazon's captcha for server IPs, Cloudflare's challenge) is not the page: no preview rather than its title.
  if (/validateCaptcha|api-services-support@amazon|cf-chl-|<title>\s*(?:Just a moment|Attention Required)/i.test(html.slice(0, 50_000))) return null;
  const headEnd = html.indexOf('</head>');
  const head = html.slice(0, Math.min(headEnd >= 0 ? headEnd : html.length, 300_000));
  const meta: Record<string, string> = {};
  for (const tag of head.match(/<meta\b[^<>]{0,2000}>/gi) ?? []) {
    const attrs: Record<string, string> = {};
    for (const [, name, a, b, c] of tag.matchAll(/([\w:-]{1,40})\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+))/g)) attrs[name.toLowerCase()] = a ?? b ?? c;
    const key = (attrs.property ?? attrs.name ?? '').toLowerCase();
    if (key && attrs.content && !(key in meta)) meta[key] = clean(attrs.content);
  }
  const page = new URL(pageUrl);
  const title = (meta['og:title'] || meta['twitter:title'] || clean(head.match(/<title\b[^<>]{0,500}>([^<]{0,500})/i)?.[1])).slice(0, 200);
  let image = '';
  try {
    const src = new URL(meta['og:image:secure_url'] || meta['og:image'] || meta['twitter:image'] || meta['twitter:image:src'] || clean(amazonPhoto(html)), page);
    if (src.protocol === 'https:' && src.href !== page.href) image = src.href;
  } catch { /* no usable image */ }
  if (!title && !image) return null;
  return { title, image, site: (meta['og:site_name'] || page.hostname.replace(/^www\./, '')).slice(0, 60) };
}

/**
 * Site and path to show on a link's fallback card. Never throws: a wish can hold a malformed escape such as %E0%A4%A,
 * and it is rendered for both its writer and their Secret Santa.
 */
export function linkLabel(url: string) {
  try {
    const page = new URL(url);
    let path = page.pathname.replace(/\/$/, '');
    try { path = decodeURIComponent(path); } catch { /* keep it encoded */ }
    return { host: page.hostname.replace(/^www\./, ''), path };
  } catch { return { host: url, path: '' }; }
}

/**
 * True when a stored preview has something worth showing: an image, or a title that is more than the site's own name
 * (a blocked page often answers with just "Amazon.com.mx"). Otherwise the wish shows the plain link card.
 */
export const usefulPreview = (preview: LinkPreview | null | undefined): preview is LinkPreview =>
  !!preview && (!!preview.image || (!!preview.title && !/^[\w-]+(\.[\w-]+)+$/.test(preview.title.trim()) && preview.title.trim().toLowerCase() !== preview.site.toLowerCase()));

/** Amazon sends Open Graph tags only to chat apps' crawlers; anyone else gets the product photo as <img id="landingImage">. */
function amazonPhoto(html: string) {
  const at = html.indexOf('id="landingImage"'), start = html.lastIndexOf('<', at), end = html.indexOf('>', at);
  if (at < 0 || start < 0 || end < 0 || end - start > 5000) return undefined;
  return html.slice(start, end).match(/\ssrc=["']([^"']{1,2000})/i)?.[1];
}

/** Every pair inside each exclusion group: a family of 3 is 3 pairs. A pair is just a group of 2. */
const pairsOf = (groups: string[][]) => groups.flatMap(group => group.flatMap((a, i) => group.slice(i + 1).map(b => [a, b] as const)));

/**
 * Who each person gives to: receivers[i] is the person names[i] gives to.
 * - Nobody draws themselves.
 * - Nobody draws the person who drew them (no A→B with B→A), so every gift goes around a loop of 3 or more.
 * - People in the same exclusion group (a couple, a family) never draw each other, in either direction.
 * Returns null when no valid draw exists (or none is found within the search budget).
 */
export function drawNames(names: string[], exclusions: string[][] = [], random: () => number = cryptoRandom): string[] | null {
  const n = names.length;
  if (n < 3) return null;
  const blocked = new Set(pairsOf(exclusions).flatMap(([a, b]) => [`${key(a)}\n${key(b)}`, `${key(b)}\n${key(a)}`]));
  const allowed = (giver: number, receiver: number) => giver !== receiver && !blocked.has(`${key(names[giver])}\n${key(names[receiver])}`);
  const shuffle = (list: number[]) => { for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; } return list; };
  const valid = (order: number[]) => order.every((receiver, giver) => allowed(giver, receiver) && order[receiver] !== giver);
  // Shuffle until the order is valid, so every valid draw is equally likely. Without exclusions about 1 in 5 tries pass.
  for (let attempt = 0; attempt < 5000; attempt++) {
    const order = shuffle([...names.keys()]);
    if (valid(order)) return order.map(index => names[index]);
  }
  // Many exclusions: search for any valid draw, giving the most constrained person a receiver first.
  // ponytail: not uniform, and capped by total work (about n² per step) so a crafted exclusion list can't pin the CPU; only reached when 5000 shuffles fail.
  const receiverOf: number[] = Array(n).fill(-1), taken: boolean[] = Array(n).fill(false);
  const options = [...names.keys()].map(giver => shuffle([...names.keys()].filter(receiver => allowed(giver, receiver))));
  let steps = 0;
  const search = (assigned: number): boolean => {
    if (assigned === n) return true;
    if ((steps += n * n) > 20_000_000) return false;
    let giver = -1, fewest = Infinity;
    for (let g = 0; g < n; g++) if (receiverOf[g] === -1) {
      const count = options[g].filter(r => !taken[r] && receiverOf[r] !== g).length;
      if (count < fewest) { fewest = count; giver = g; }
    }
    if (fewest === 0) return false;
    for (const receiver of options[giver]) {
      if (taken[receiver] || receiverOf[receiver] === giver) continue;
      receiverOf[giver] = receiver; taken[receiver] = true;
      if (search(assigned + 1)) return true;
      receiverOf[giver] = -1; taken[receiver] = false;
    }
    return false;
  };
  return search(0) ? receiverOf.map(index => names[index]) : null;
}

/**
 * True when two rosters have the same people and exclusions, ignoring order and letter case, so an edit can keep the draw.
 * Exclusions compare by the pairs they block, so a family of 3 equals its 3 pairs.
 */
export function sameRoster(people: string[], exclusions: string[][], otherPeople: string[], otherExclusions: string[][]) {
  const names = (list: string[]) => list.map(key).sort().join('\n');
  const pairs = (list: string[][], known: string[]) => {
    const set = new Set(known.map(key));
    return [...new Set(pairsOf(list).filter(([a, b]) => set.has(key(a)) && set.has(key(b)) && key(a) !== key(b)).map(pair => pair.map(key).sort().join('\t')))].sort().join('\n');
  };
  return names(people) === names(otherPeople) && pairs(exclusions, people) === pairs(otherExclusions, otherPeople);
}

/** Budget currencies the form offers. A budget is stored as "500 MXN". */
export const santaCurrencies = ['MXN', 'USD', 'EUR'] as const;

/** Amount and currency from a stored budget ("500 MXN", or older free text like "$1,500 mxn"). Null when either is unclear: no guessing the currency. */
export function parseBudget(text: string) {
  const amount = text.match(/\d[\d,]*(?:\.\d+)?/)?.[0];
  const currency = text.match(/\b(MXN|USD|EUR)\b/i)?.[1].toUpperCase() ?? (/€/.test(text) ? 'EUR' : undefined);
  const value = amount ? Number(amount.replace(/,/g, '')) : NaN;
  return currency && Number.isFinite(value) ? { amount: value, currency } : null;
}

/** A budget the same way everywhere: "$500 MXN", "$1,250.50 USD". Text that isn't a clear amount shows as written. */
export function formatBudget(text: string, locale: 'en' | 'es' = 'en') {
  const budget = parseBudget(text);
  if (!budget) return text;
  const digits = Number.isInteger(budget.amount) ? 0 : 2;
  const number = new Intl.NumberFormat(locale === 'es' ? 'es-MX' : 'en-US', { style: 'currency', currency: budget.currency, currencyDisplay: 'narrowSymbol', minimumFractionDigits: digits, maximumFractionDigits: digits }).format(budget.amount);
  return `${number} ${budget.currency}`;
}
