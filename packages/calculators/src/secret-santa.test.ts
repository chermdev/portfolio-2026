import test from 'node:test';
import assert from 'node:assert/strict';
import { drawNames, parseNames, duplicateNames, parseWishes, sameRoster, wishLink, parsePreview, sameName, parseBudget, formatBudget, usefulPreview, linkLabel } from './secret-santa.ts';
const valid = (names: string[], receivers: string[] | null, pairs: [string, string][] = []) => {
  assert.ok(receivers);
  assert.deepEqual([...receivers].sort(), [...names].sort(), 'everyone receives exactly once');
  receivers.forEach((receiver, i) => {
    assert.notEqual(receiver, names[i], 'nobody draws themselves');
    assert.notEqual(receivers[names.indexOf(receiver)], names[i], 'nobody draws the person who drew them');
    for (const [a, b] of pairs) assert.ok(!(names[i] === a && receiver === b) && !(names[i] === b && receiver === a), 'excluded pairs never draw each other');
  });
};
test('draws a valid assignment, with and without exclusions', () => {
  const names = ['Ana', 'Luis', 'Carlos', 'María', 'Sofía', 'Diego'];
  const pairs: [string, string][] = [['Ana', 'Luis'], ['Carlos', 'María']];
  for (let run = 0; run < 300; run++) { valid(names, drawNames(names)); valid(names, drawNames(names, pairs)); }
  for (let run = 0; run < 100; run++) valid(['A', 'B', 'C'], drawNames(['A', 'B', 'C']));
  // Exclusions match names regardless of case and spacing.
  for (let run = 0; run < 100; run++) valid(['Ana', 'Luis', 'Eva', 'Leo'], drawNames(['Ana', 'Luis', 'Eva', 'Leo'], [[' ana', 'LUIS ']]), [['Ana', 'Luis']]);
});
test('falls back to a search when shuffles keep failing, and reports impossible draws', () => {
  // Each person may only give to the next one in a ring: shuffling almost never finds it, the search does.
  const names = Array.from({ length: 12 }, (_, i) => `P${i}`);
  const pairs = names.flatMap((a, i) => names.filter((_, j) => j !== i && j !== (i + 1) % 12 && i !== (j + 1) % 12).map(b => [a, b] as [string, string]));
  valid(names, drawNames(names, pairs), pairs);
  assert.equal(drawNames(['Ana', 'Luis', 'Eva', 'Leo'], [['Ana', 'Luis'], ['Ana', 'Eva']]), null, 'Ana can only give to Leo and receive from Leo');
  assert.equal(drawNames(['Ana', 'Luis']), null, 'two people would draw each other');
  assert.equal(drawNames(['Ana', 'Luis', 'Eva'], [['Ana', 'Luis']]), null);
});
test('every valid draw is reachable and roughly equally likely', () => {
  const counts = new Map<string, number>();
  for (let run = 0; run < 6000; run++) { const draw = drawNames(['A', 'B', 'C', 'D'])!.join(''); counts.set(draw, (counts.get(draw) ?? 0) + 1); }
  assert.equal(counts.size, 6, '4 people have 6 single loops and no other valid draw');
  for (const count of counts.values()) assert.ok(count > 800 && count < 1200, `uneven: ${count}`);
});
test('parses names, duplicates and pasted wish lists', () => {
  assert.deepEqual(parseNames(' Ana \n\nLuis\n  \nana'), ['Ana', 'Luis', 'ana']);
  assert.deepEqual(duplicateNames(['Ana', 'Luis', 'ana']), ['ana']);
  assert.deepEqual(parseWishes('- Audífonos\r\n* Libro de cocina\n• Taza\n1. Calcetines\n2) Bufanda\n[ ] Lego\n[x] Vela\n☐ Termo\n✓ Planta\n\n  Café de olla  \n-1 regalo'), ['Audífonos', 'Libro de cocina', 'Taza', 'Calcetines', 'Bufanda', 'Lego', 'Vela', 'Termo', 'Planta', 'Café de olla', '1 regalo']);
  assert.equal(parseWishes('x'.repeat(500))[0].length, 200);
});

test('an edit keeps the draw only when people and exclusions are unchanged', () => {
  const people = ['Ana', 'Luis', 'Carlos'], pairs: [string, string][] = [['Ana', 'Luis']];
  assert.equal(sameRoster(['carlos', 'ANA', 'Luis'], [['luis', 'ana'], ['Luis', 'Ana']], people, pairs), true);
  assert.equal(sameRoster([...people, 'María'], pairs, people, pairs), false);
  assert.equal(sameRoster(['Ana', 'Luis', 'Carla'], pairs, people, pairs), false);
  assert.equal(sameRoster(people, [], people, pairs), false);
  assert.equal(sameRoster(people, [['Ana', 'Carlos']], people, pairs), false);
});

test('finds links in wishes and keeps long links working', () => {
  assert.equal(wishLink('AirPods https://amzn.to/abc123.'), 'https://amzn.to/abc123');
  assert.equal(wishLink('(https://example.com/a)'), 'https://example.com/a');
  assert.equal(wishLink('A book'), null);
  assert.equal(wishLink('javascript:alert(1)'), null);
  const long = `https://www.amazon.com.mx/Tazas-Navidad/dp/B0TEST1234/ref=sr_1_1?${'crid=x&'.repeat(40)}`;
  assert.deepEqual(parseWishes(long), ['https://www.amazon.com.mx/Tazas-Navidad/dp/B0TEST1234/ref=sr_1_1']);
});

test('reads an Open Graph preview from page HTML', () => {
  const html = `<head><title>Fallback</title><meta content="Taza &amp; plato &#x2014; roja" property="og:title">
    <meta property='og:image' content='/img/taza.jpg'><meta property="og:site_name" content="Tienda"></head>`;
  assert.deepEqual(parsePreview(html, 'https://shop.example/p/1'), { title: 'Taza & plato — roja', image: 'https://shop.example/img/taza.jpg', site: 'Tienda' });
  // Falls back to <title> and the host; drops http images (mixed content).
  assert.deepEqual(parsePreview('<title> Libro </title><meta name="twitter:image" content="http://x.test/a.png">', 'https://www.libros.test/x'), { title: 'Libro', image: '', site: 'libros.test' });
  assert.equal(parsePreview('<p>nothing</p>', 'https://a.test/'), null);
  // Amazon without Open Graph tags: <title> plus the product photo.
  assert.deepEqual(parsePreview('<title>Amazon.com.mx: Echo Dot</title></head><img alt="x" src="https://m.media-amazon.com/images/I/71d.jpg" id="landingImage">', 'https://www.amazon.com.mx/dp/B09B8V1LZ3'),
    { title: 'Amazon.com.mx: Echo Dot', image: 'https://m.media-amazon.com/images/I/71d.jpg', site: 'amazon.com.mx' });
});

test('hostile HTML parses fast (no regex backtracking blowup)', () => {
  const n = 1_500_000; // the server's read cap
  const start = performance.now();
  for (const html of ['<meta'.repeat(n / 5), '<title'.repeat(n / 6), ('<meta ' + 'a'.repeat(1990) + '>').repeat(n / 2000), '<img id="landingImage"'.repeat(n / 22)]) parsePreview(html, 'https://x.test/');
  assert.ok(performance.now() - start < 2000, `took ${Math.round(performance.now() - start)}ms`);
});

test('a typed name confirms only the same name, ignoring case, accents and spaces', () => {
  assert.ok(sameName(' maria  jose ', 'María José'));
  assert.ok(!sameName('Mari', 'María'));
  assert.ok(!sameName('', ''));
});

test('an exclusion group keeps everyone in it apart, like all its pairs', () => {
  const names = ['Ana', 'Beto', 'Caro', 'Dani', 'Eva', 'Fer', 'Gabo'];
  const groups = [['Ana', 'Beto'], ['Eva', 'Fer', 'Gabo']];
  const pairs: [string, string][] = [['Ana', 'Beto'], ['Eva', 'Fer'], ['Eva', 'Gabo'], ['Fer', 'Gabo']];
  for (let run = 0; run < 300; run++) valid(names, drawNames(names, groups), pairs);
  // A group that leaves nobody outside to give to has no valid draw.
  assert.equal(drawNames(['A', 'B', 'C', 'D'], [['A', 'B', 'C']]), null);
  // A group equals its pairs, so switching between them keeps the draw.
  assert.ok(sameRoster(names, groups, names, [['Beto', 'Ana'], ...pairs.slice(1)]));
  assert.ok(!sameRoster(names, groups, names, [['Ana', 'Beto'], ['Eva', 'Fer']]));
});

test('budgets read and print the same everywhere', () => {
  assert.deepEqual(parseBudget('500 MXN'), { amount: 500, currency: 'MXN' });
  assert.deepEqual(parseBudget('$1,500 mxn'), { amount: 1500, currency: 'MXN' });
  assert.deepEqual(parseBudget('30 €'), { amount: 30, currency: 'EUR' });
  assert.equal(parseBudget('$500'), null, 'no currency: not guessed');
  assert.equal(parseBudget('algo bonito'), null);
  assert.equal(formatBudget('500 MXN', 'es'), '$500 MXN');
  assert.equal(formatBudget('1250.5 USD', 'en'), '$1,250.50 USD');
  assert.equal(formatBudget('algo bonito'), 'algo bonito');
});

test('bot-check pages and bare site names are not previews', () => {
  const captcha = '<html><head><title>Amazon.com.mx</title></head><body><form action="/errors/validateCaptcha">Type the characters you see</form></body></html>';
  assert.equal(parsePreview(captcha, 'https://www.amazon.com.mx/dp/B0H6QNJKXN'), null);
  assert.equal(parsePreview('<title>Just a moment...</title><div id="cf-chl-widget"></div>', 'https://shop.test/'), null);
  assert.equal(usefulPreview({ title: 'Amazon.com.mx', image: '', site: 'amazon.com.mx' }), false);
  assert.equal(usefulPreview({ title: 'GitHub', image: '', site: 'GitHub' }), false);
  assert.equal(usefulPreview({ title: 'Pijama de algodón', image: '', site: 'amazon.com.mx' }), true);
  assert.equal(usefulPreview({ title: 'Amazon.com.mx', image: 'data:image/jpeg;base64,x', site: 'amazon.com.mx' }), true);
  assert.equal(usefulPreview(null), false);
});

test('link labels never throw, even on malformed escapes', () => {
  assert.deepEqual(linkLabel('https://www.amazon.com.mx/dp/B0H6QNJKXN/'), { host: 'amazon.com.mx', path: '/dp/B0H6QNJKXN' });
  assert.deepEqual(linkLabel('https://x.test/libros/cocina%20mexicana'), { host: 'x.test', path: '/libros/cocina mexicana' });
  assert.deepEqual(linkLabel('https://x.test/%E0%A4%A'), { host: 'x.test', path: '/%E0%A4%A' });
  assert.deepEqual(linkLabel('not a url'), { host: 'not a url', path: '' });
});
