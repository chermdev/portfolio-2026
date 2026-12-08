const repo = (name: string) => `https://github.com/chermdev/${name}`;

export type Device = 'desktop' | 'tablet' | 'phone';
export interface Product {
  slug: string; name: string; description: string; kind: string; status: string; platforms: readonly string[]; stack: readonly string[];
  live?: { href: string; domain: string };
  /** `git rev-list --count HEAD` on the main branch when the page was written. */
  commits: number;
  /** Numbers read from the repo (commit count, screens…), never estimates. */
  facts: readonly { value: string; label: string }[];
  problem: string; built: readonly string[]; hard: readonly { title: string; body: string }[];
  /** What the work achieved, in words; only claims the owner has confirmed. */
  outcome?: string;
  /** Files in apps/web/src/assets/projects/<slug>/; `hero.png` is the card and page cover. */
  shots: readonly { file: string; alt: string; device: Device }[];
  /** apps/web/public/projects/<slug>/demo.mp4 and demo-poster.jpg; `phone` videos are portrait and shown narrower. */
  video?: 'wide' | 'phone';
  /** Shown under the cover when the screens need context (an unreleased version, demo data). */
  note?: string;
}

// Products get a case study at /projects/<slug>. All their repos are private, so the page is the link.
export const products: readonly Product[] = [
  {
    slug: 'elbocadito', name: 'El Bocadito', kind: 'Restaurant system', status: 'Live', commits: 433,
    description: 'Everything a boneless and wings restaurant runs on: the website and menu customers order from, a point of sale on tablets, a kitchen display, and a panel for the owner on a phone.',
    live: { href: 'https://www.elbocaditogpe.com/', domain: 'elbocaditogpe.com' },
    platforms: ['Web', 'Point of sale', 'Kitchen display', 'Offline-first'], stack: ['Next.js 16', 'Payload CMS', 'Postgres', 'Neon', 'Server-sent events', 'Playwright', 'Vitest'],
    facts: [{ value: '43', label: 'screens' }, { value: '85', label: 'test files' }, { value: '75', label: 'database migrations' }, { value: '433', label: 'commits' }],
    problem: 'A small restaurant runs on paper tickets, a cash drawer, and a phone full of WhatsApp orders. The menu changes, products sell out, the kitchen loses track of orders, and closing the day means counting by hand.',
    built: [
      'A public site with the menu, promotions, opening hours, seasonal themes, and a cart that turns into a WhatsApp order.',
      'A point of sale on tablets that walks the cashier through every order, down to the exact bills and coins for change.',
      'A kitchen display that receives orders live as receipt-style notes, with a list of everything left to make.',
      'Cash control: shifts, counting the float by denomination, end-of-day closings with differences, and an approval PIN.',
      'A phone panel for the owner: today’s sales, orders, closings, inventory, menu, team roles, devices, and business settings.',
    ],
    hard: [
      { title: 'A register that keeps selling offline', body: 'Every order is a list of events on the server. The tablet shows the confirmed state plus its pending events, resends them in order when the network returns, and the server ignores duplicates. Caja and cocina stay in sync over a live stream.' },
      { title: 'Shared tablets, personal accountability', body: 'Tablets pair once with a code that expires in 10 minutes. People unlock with a PIN and the register relocks when idle. Every page, route, and action checks a permission from a catalog of roles.' },
      { title: 'Change that’s actually in the drawer', body: 'The register computes change from the bills and coins that are really there and waits until the cashier confirms it was handed over. Closings check every piece, and no money moves outside a closing.' },
      { title: 'A menu that loads fast on a slow phone', body: 'On a simulated slow mobile connection, the time to a usable menu went from 7.1 to 3.4 seconds and home images from 265 KB to 87 KB, with a cached catalog and lazy-loaded dialogs.' },
    ],
    note: 'The point of sale, kitchen, and panel are shown with demo data.',
    shots: [
      { file: '02-caja-pos.png', alt: 'The point of sale on a tablet', device: 'tablet' },
      { file: '03-caja-cobro.png', alt: 'Paying in cash: the change, worked out', device: 'tablet' },
      { file: '04-cocina.png', alt: 'The kitchen display, with orders in progress', device: 'tablet' },
      { file: '01-menu-producto.png', alt: 'Choosing salsa, size, and drink on the menu', device: 'desktop' },
      { file: '05-panel-hoy.png', alt: 'The owner’s panel: today', device: 'phone' },
      { file: '06-panel-menu.png', alt: 'Editing the menu from a phone', device: 'phone' },
    ],
    video: 'wide',
  },
  {
    slug: 'rifasamigables', name: 'Rifas Amigables', kind: 'SaaS', status: 'Live', commits: 1432,
    description: 'A platform for running online raffles in Mexico: each organizer gets their own raffle site, buyers pick tickets and pay as guests, and the organizer runs everything from a dashboard.',
    live: { href: 'https://rifasamigables.com/', domain: 'rifasamigables.com' },
    platforms: ['Web', 'Multi-tenant', 'Payments'], stack: ['Next.js 16', 'React 19', 'Supabase', 'Postgres', 'Prisma', 'Inngest', 'Stripe Connect', 'Sentry', 'PostHog'],
    facts: [{ value: '1,400+', label: 'automated tests' }, { value: '150', label: 'database migrations' }, { value: '78', label: 'data models' }, { value: '1,432', label: 'commits' }],
    problem: 'Raffles in Mexico run on Facebook and WhatsApp: a photo of a grid, numbers crossed out by hand, and transfer screenshots in a chat. Tickets get sold twice, payments get lost, and buyers have to trust the organizer blindly.',
    built: [
      'A raffle site for each organizer, on their own subdomain or custom domain, with a countdown to the draw.',
      'A ticket grid with search, random suggestions, an animated “lucky machine”, and bonuses for buying more.',
      'Guest checkout with no account: tickets are held while the buyer pays by bank transfer, card, or OXXO.',
      'A dashboard for the organizer: editions, orders, payment proof review, reports with CSV export, team roles, and plan billing.',
      'Results settled with the Lotería Nacional draw, and winners published only after the payment is confirmed.',
    ],
    hard: [
      { title: 'A ticket can never be sold twice', body: 'Reserving tickets locks the order and claims every ticket in one conditional update. If someone else took even one of them first, the whole reservation fails, and carts can’t outlive the draw.' },
      { title: 'Payments that survive crashes and missing webhooks', body: 'Stripe events are verified, stored in an inbox, and processed by background workers. Reconcilers catch missed events and expired orders, and idempotency keys stop duplicate orders.' },
      { title: 'Rules the database enforces', body: '150 migrations hold the guards: what each plan includes, prizes that lock once published, legal snapshots on every order. 824 database-level assertions check them.' },
      { title: 'Testing that tenants stay apart', body: 'A QA harness spins up disposable stacks, blocks the network, and proves over HTTP that one organizer’s routes, sessions, and actions can’t reach another’s.' },
    ],
    note: 'The dashboard and transfer screens are from the next version, shown with demo data.',
    shots: [
      { file: '02-ticket-selection.png', alt: 'Picking tickets, with the bonus and the lucky machine', device: 'desktop' },
      { file: '03-guest-checkout.png', alt: 'Guest checkout, with tickets held for 60 minutes', device: 'desktop' },
      { file: '04-payment-instructions.png', alt: 'Step-by-step bank transfer instructions', device: 'desktop' },
      { file: '05-dashboard-edition.png', alt: 'The organizer’s dashboard for one raffle', device: 'desktop' },
      { file: '06-dashboard-reports.png', alt: 'Sales reports with CSV export', device: 'desktop' },
      { file: '01-landing.png', alt: 'The landing page for organizers', device: 'desktop' },
      { file: '07-raffle-mobile.png', alt: 'A raffle site on a phone', device: 'phone' },
      { file: '08-checkout-mobile.png', alt: 'Checkout on a phone', device: 'phone' },
    ],
    video: 'wide',
  },
  {
    slug: 'gastavo', name: 'Gastavo', kind: 'Mobile app', status: 'TestFlight', commits: 819,
    description: 'An expense tracker built for Mexico, for iPhone, Android, and the web: record a purchase in seconds, set budgets, and see where your money goes, with an AI assistant that can do it for you.',
    platforms: ['iOS', 'Android', 'Web', 'watchOS'], stack: ['Expo', 'React Native', 'TypeScript', 'Supabase', 'Postgres', 'Vercel AI SDK', 'Next.js 16', 'Swift', 'Maestro'],
    facts: [{ value: '134k', label: 'lines of TypeScript' }, { value: '92', label: 'database migrations' }, { value: '199', label: 'test files' }, { value: '819', label: 'commits' }],
    problem: 'Most budgeting apps are built for other countries. In Mexico, people get paid every two weeks, buy in interest-free monthly installments, and mix pesos and dollars, and most apps don’t understand any of that.',
    built: [
      'One app for iPhone, Android, and the web, from a single Expo codebase, in Spanish and English.',
      'Fast capture for expenses, income, and transfers, with accounts and a searchable category picker.',
      'Budgets by category for daily, weekly, two-week, monthly, or yearly periods.',
      'Reports with period comparisons, a category breakdown, and spending trends.',
      'Gastavo, an AI assistant that proposes transactions and records them once you approve.',
      'Bank statement PDF import, an Apple Watch app, and iOS widgets.',
    ],
    hard: [
      { title: 'One source of truth for money', body: 'Every total, on the phone, the Watch, and in the AI assistant, comes from the same Postgres functions. Amounts are whole centavos everywhere, and “today” is computed in the user’s own timezone.' },
      { title: 'Writes that can’t half-happen', body: 'Every transaction form saves through one database function that checks membership, rejects replays, and keeps account balances consistent in the same transaction.' },
      { title: 'Importing bank statements', body: 'A native PDF module feeds an upload that resumes when the connection comes back. The extracted movements land in a review inbox, are approved exactly once, and can be undone.' },
      { title: 'Changing a production database safely', body: 'Schema changes only ship through reviewed migrations. CI rebuilds the database from scratch and compares it with production every day to catch drift.' },
    ],
    note: 'Shown with a demo account. The web dashboard is in progress.',
    shots: [
      { file: '07-web-dashboard.png', alt: 'The web dashboard, in progress', device: 'desktop' },
      { file: '01-home.png', alt: 'Home: the month’s result and recent activity', device: 'phone' },
      { file: '02-add-expense.png', alt: 'Recording an expense', device: 'phone' },
      { file: '03-budgets.png', alt: 'Budgets by category', device: 'phone' },
      { file: '04-reports.png', alt: 'Reports by category', device: 'phone' },
      { file: '05-activity.png', alt: 'All activity', device: 'phone' },
      { file: '06-ai-assistant.png', alt: 'Gastavo, the AI assistant', device: 'phone' },
    ],
    video: 'phone',
  },
  {
    slug: 'cer', name: 'CER Psicología', kind: 'Website', status: 'Live', commits: 182,
    description: 'The website of a center for child psychology and early stimulation: it explains what the center does, presents its services and classes, and brings new families to the business.',
    live: { href: 'https://cerpsicologia.com/', domain: 'cerpsicologia.com' },
    platforms: ['Web', 'CMS'], stack: ['Next.js', 'Payload CMS', 'Postgres', 'Vercel'],
    facts: [],
    problem: 'CER is a center that supports children and their families: therapy and evaluations for kids and teenagers, and classes by stage for babies up to three years old. Families looking for this kind of help search online first, so the site has to explain it in plain words and make the first conversation easy.',
    built: [
      'A clear home that says what CER does at first glance, with reviews from families on Google.',
      'A section for each area, child psychology and early stimulation, with its services, classes by age, and answers to common questions.',
      'A WhatsApp button on every page and a branch finder, so getting in touch takes one tap.',
      'A content manager, so the center updates its own texts, services, and photos without depending on me.',
    ],
    hard: [],
    outcome: 'The site is now one of the ways new families find CER and reach out to the center.',
    shots: [
      { file: '01-psicologia-infantil.png', alt: 'Child psychology: therapy for kids and teenagers', device: 'desktop' },
      { file: '02-estimulacion-temprana.png', alt: 'Early stimulation: classes for babies up to three years old', device: 'desktop' },
      { file: '03-servicios.png', alt: 'All services, by area', device: 'desktop' },
      { file: '06-home-mobile.png', alt: 'The home page on a phone', device: 'phone' },
      { file: '07-psicologia-mobile.png', alt: 'Child psychology on a phone', device: 'phone' },
    ],
  },
  {
    slug: 'pagoanotado', name: 'Pago Anotado', kind: 'Web app', status: 'MVP', commits: 131,
    description: 'A payments inbox for businesses in Mexico that get paid by bank transfer: one link per order, the receipt attached to it, and the transfer checked with Banxico.',
    platforms: ['Web', 'REST API', 'Webhooks'], stack: ['Next.js 16', 'React 19', 'Drizzle', 'Postgres', 'Better Auth', 'Inngest', 'Vitest', 'Playwright'],
    facts: [{ value: '500+', label: 'unit tests' }, { value: '31', label: 'end-to-end tests' }, { value: '20', label: 'database tables' }, { value: '131', label: 'commits in five days' }],
    problem: 'Small businesses in Mexico get paid by bank transfer and confirm it by looking at a screenshot on WhatsApp. Receipts get lost in chats, fake ones slip through, and nobody knows which order a transfer paid for.',
    built: [
      'A payment link per order that the seller shares on WhatsApp, plus a fixed link where the customer types the amount.',
      'A phone-first page for the buyer: copy the account number, upload the receipt, and watch the status change without reloading.',
      'Automatic checks against Banxico’s public receipt service, comparing the tracking key, amount, account, and bank.',
      'A dashboard with five clearly separate states, filters by reason, search, a daily summary, and CSV export.',
      'A public REST API with keys per business, and signed webhooks for seven events.',
    ],
    hard: [
      { title: 'Checking transfers against a site with no API', body: 'Banxico’s receipt service is a public web form with no guarantees. Every lookup, including timeouts and unexpected pages, becomes one of 13 explicit reasons. The app never rejects a payment on its own; it only verifies or asks the seller to review. A fake Banxico with 16 scenarios drives every branch in tests.' },
      { title: 'Retrying without hammering the bank', body: 'Receipts that can’t be checked yet are retried 11 times over 24 hours with jitter, one chain per receipt and at most two lookups at a time across the app. A retry can verify, but never undo a decision the seller made.' },
      { title: 'One transfer can’t pay two orders', body: 'The database enforces it: a partial unique index on the tracking key, triggers that guard state changes and keep the history append-only, and a check that validates the account number’s check digit.' },
      { title: 'Webhooks that are safe to receive and to send', body: 'Events are written in the same transaction as the change, signed with HMAC, and delivered with leases so two workers never send the same one twice. Outgoing requests block private networks and pin the resolved IP.' },
    ],
    shots: [
      { file: '01-landing.png', alt: 'Landing page, next to the real buyer view of a verified payment', device: 'desktop' },
      { file: '02-create-charge-link.png', alt: 'A payment link, ready to copy or send on WhatsApp', device: 'desktop' },
      { file: '04-dashboard-review.png', alt: 'Payments to review, filtered by reason', device: 'desktop' },
      { file: '05-charge-detail-verified.png', alt: 'An order verified with Banxico, with its receipt', device: 'desktop' },
      { file: '03-buyer-upload-receipt.png', alt: 'The buyer uploads the receipt from a phone', device: 'phone' },
      { file: '06-buyer-verified-receipt.png', alt: 'The buyer sees the payment verified', device: 'phone' },
    ],
    video: 'wide',
  },
  {
    slug: 'car-dealership', name: 'Concesionarios SaaS', kind: 'SaaS', status: 'MVP', commits: 276,
    description: 'A platform where car dealerships sign up, get their own website on a subdomain, manage their inventory, and pay a monthly plan.',
    platforms: ['Web', 'Multi-tenant', 'Payments'], stack: ['Next.js 16', 'React 19', 'Postgres + RLS', 'Drizzle', 'Better Auth', 'Stripe', 'Cloudflare R2', 'Vitest'],
    facts: [{ value: '460+', label: 'automated tests' }, { value: '121', label: 'test files' }, { value: '10', label: 'database migrations' }, { value: '276', label: 'commits' }],
    problem: 'Small dealerships sell through Facebook posts and WhatsApp. A website of their own, with an up-to-date inventory, usually means paying an agency and waiting weeks.',
    built: [
      'Self-serve sign-up: verify your email, pick a name and subdomain, and your dealership is online with a 30-day trial.',
      'A storefront for each dealership with search, filters that become a sheet on phones, and pagination.',
      'Car pages with a photo carousel, specs, and buttons to message on WhatsApp or call.',
      'A dashboard to add, edit, reserve, and sell cars, with photos uploaded straight to private storage.',
      'A monthly plan with Stripe Checkout and the customer portal; dealerships without an active plan are sent to billing.',
    ],
    hard: [
      { title: 'One dealership can never see another’s data', body: 'Every query runs inside the tenant’s context under a database role that can’t bypass row-level security. The tenant is never taken from the browser, and CI runs a test that proves isolation fails closed.' },
      { title: 'Routing by domain without trusting it', body: 'The proxy decides which storefront to show from the host name, strips spoofed headers, and only rewrites validated names. It never authorizes anything: permissions stay in the pages and actions, which avoids a known class of Next.js middleware bypasses.' },
      { title: 'Subscriptions that stay in sync', body: 'Stripe webhooks update the subscription idempotently, customer creation can’t race into duplicates, and a change in how Stripe reports cancellations was caught in an end-to-end check.' },
      { title: 'Private photos uploaded from the browser', body: 'Photos go straight from the browser to a private bucket through signed URLs, with keys scoped to the dealership and checked on the server before they’re saved.' },
    ],
    shots: [
      { file: '01-landing.png', alt: 'The landing page for dealerships', device: 'desktop' },
      { file: '02-onboarding.png', alt: 'Creating a dealership: name and subdomain', device: 'desktop' },
      { file: '04-inventory-dashboard.png', alt: 'The inventory dashboard', device: 'desktop' },
      { file: '03-car-detail.png', alt: 'A car’s page on the dealership’s site', device: 'desktop' },
      { file: '05-billing.png', alt: 'The plan and the free trial', device: 'desktop' },
      { file: '06-tenant-site-mobile.png', alt: 'The dealership’s site on a phone', device: 'phone' },
      { file: '07-car-detail-mobile.png', alt: 'A car’s page on a phone', device: 'phone' },
    ],
    video: 'wide',
  },
  {
    slug: 'thewalkieapp', name: 'The Walkie App', kind: 'iPhone and Apple Watch app', status: 'In development', commits: 45,
    description: 'A walkie-talkie for iPhone and Apple Watch: hold to talk with friends over an encrypted connection, even with the iPhone locked.',
    platforms: ['iOS', 'watchOS', 'Swift server'], stack: ['Swift', 'SwiftUI', 'PushToTalk', 'CallKit', 'WatchConnectivity', 'Network.framework', 'Vapor', 'SwiftNIO'],
    facts: [{ value: '24k', label: 'lines of Swift' }, { value: '217', label: 'automated tests' }, { value: '3', label: 'apps: iPhone, Watch, server' }, { value: '45', label: 'commits' }],
    problem: 'Talking to someone nearby usually means a call or a voice note. A walkie-talkie is faster: press, talk, release. Doing that on an iPhone, without accounts and with the phone locked in your pocket, means working with some of Apple’s strictest system frameworks.',
    built: [
      'Native iPhone and Apple Watch apps in SwiftUI, with shared Swift packages and a relay server, also in Swift.',
      'Private invite links to add friends, with no accounts and no phone numbers.',
      'Hold-to-talk, one voice at a time: the other phone shows who is speaking the moment you press.',
      'Presence modes (Available, Call, Away, Ghost) so friends know when they can talk to you.',
      'Listening with the iPhone locked, through Apple’s PushToTalk framework.',
      'Watch companion: friends sync from the iPhone, and a conversation can move to the Watch.',
    ],
    hard: [
      { title: 'Taming the system’s push-to-talk lifecycle', body: 'Apple’s push-to-talk callbacks, token registration, and channel restore race each other. Ordering them, keeping early tokens, and fencing late cleanup made it reliable; a locked iPhone received voice on real hardware.' },
      { title: 'Encrypted peer-to-peer without accounts', body: 'The invite carries a secret that becomes a TLS session between the two phones. Friends who compare security codes move to pinned device identities with mutual TLS.' },
      { title: 'One voice at a time', body: 'The microphone only opens after you press Talk and the other phone is ready to receive. The receiver grants the turn, so two people can’t talk over each other.' },
      { title: 'Handing a live conversation to the Watch', body: 'The iPhone signs the handoff and only lets go of the audio once the Watch confirms it’s ready, so the conversation never drops in between.' },
    ],
    shots: [
      { file: '05-hold-to-talk-speaking.png', alt: 'Holding to talk: your voice goes to Sam', device: 'phone' },
      { file: '06-receiver-listening.png', alt: 'The same moment on the other phone', device: 'phone' },
      { file: '03-add-friend.png', alt: 'Adding a friend with a private invite', device: 'phone' },
      { file: '04-accept-invitation.png', alt: 'Accepting an invite', device: 'phone' },
      { file: '07-friends-list.png', alt: 'Friends', device: 'phone' },
      { file: '08-presence-modes.png', alt: 'Presence: Available, Call, Away, or Ghost', device: 'phone' },
      { file: '09-settings-presence.png', alt: 'Settings: name, presence, and listening outside the app', device: 'phone' },
      { file: '01-friends-empty.png', alt: 'The first screen', device: 'phone' },
      { file: '11-watch-friends.png', alt: 'Friends on the Apple Watch', device: 'phone' },
      { file: '13-watch-settings.png', alt: 'Settings on the Apple Watch', device: 'phone' },
    ],
    video: 'phone',
  },
];

// Client websites: a screenshot card that links to the live site.
export const sites = [
  { name: 'Northside', description: 'Website for a web design and development studio: identity, websites, and online stores.', kind: 'Website', stack: 'Astro · Tailwind', href: 'https://northside-app.vercel.app/', domain: 'northside-app.vercel.app', image: 'northside' },
  { name: 'DJI Serie Checker', description: 'Check whether a serial number is on the list of stolen equipment before you buy it. Scan it with your camera; everything stays on your device.', kind: 'Web app', stack: 'JavaScript', href: 'https://dji-serie-checker.vercel.app/', domain: 'dji-serie-checker.vercel.app', image: 'dji-serie-checker' },
] as const;

// Work in progress without a public link: listed so visitors see what I'm exploring.
export const lab = [
  { name: 'Amigito', description: 'An AI companion robot with two characters, Ami and Gito, that talk through a local text-to-speech server.', kind: 'Robotics · AI', stack: 'React · Express · WebSocket · Python', status: 'In development' },
  { name: 'Nodora', description: 'A self-hosted visual builder for long-running Playwright bots, with editable page objects.', kind: 'Automation', stack: 'Next.js · React Flow · Playwright · Docker', status: 'In development' },
  { name: 'Movies', description: 'An iOS app to track movies: what’s showing, a wishlist, history, and recommendations.', kind: 'iOS app', stack: 'SwiftUI · SwiftData', status: 'TestFlight' },
  { name: 'Agent HQ', description: 'A control room for my projects: roadmaps, the AI agents running right now, and decisions waiting for me.', kind: 'AI tooling', stack: 'Next.js', status: 'In development' },
] as const;

// Public repositories without an interface.
export const code = [
  { name: 'skills', description: 'Skills for AI agents that I reuse across projects.', kind: 'AI', stack: 'Python', href: repo('skills') },
  { name: 'conventional-commits-setup', description: 'Add conventional commits to any project in three steps.', kind: 'Dev tooling', stack: 'Shell · commitlint', href: repo('conventional-commits-setup') },
  { name: 'crawler-s24-stock-checker', description: 'Checks Samsung Galaxy S24 Ultra stock in Mexico, so I didn’t have to.', kind: 'Crawler', stack: 'TypeScript', href: repo('crawler-s24-stock-checker') },
  { name: 'bot-pixelpage-drawer', description: 'A bot that paints pixel art on pixelpage by sending requests in parallel.', kind: 'Bot', stack: 'Python', href: repo('bot-pixelpage-drawer') },
] as const;
