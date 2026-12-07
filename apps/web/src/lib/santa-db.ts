import postgres from 'postgres';
// The Secret Santa database, shared by the API, the group link page and its preview image.

const url = process.env.DATABASE_URL;
// prepare: false keeps it compatible with Neon's pooled (PgBouncer) connection string.
export const sql = url ? postgres(url, { prepare: false, max: 1, idle_timeout: 20 }) : null;
// Tables are created on first use, so a fresh database needs no manual migration.
let ready: Promise<unknown> | undefined;
export const schema = (db: postgres.Sql) => ready ??= db.unsafe(`
  create table if not exists santa_groups (
    id text primary key, admin_hash text not null unique,
    name text not null default '', budget text not null default '', exchange_date text, message text not null default '',
    exclusions jsonb not null default '[]', drawn_at timestamptz not null default now(),
    created_at timestamptz not null default now(), expires_at timestamptz not null);
  create table if not exists santa_people (
    id text primary key, group_id text not null references santa_groups(id) on delete cascade,
    name text not null, position int not null, receiver_id text,
    claim_hash text unique, claimed_at timestamptz, wishes jsonb not null default '[]');
  create index if not exists santa_people_group on santa_people (group_id);
  create unique index if not exists santa_people_name on santa_people (group_id, lower(name));
  alter table santa_people add column if not exists previews jsonb not null default '{}';
  -- A 4-digit PIN opens a claimed name on another device. Stored as is: its owner can see it, and anyone reading this
  -- table already sees the draw. Five wrong tries lock it until the organizer frees the name.
  alter table santa_people add column if not exists pin text;
  alter table santa_people add column if not exists pin_attempts int not null default 0;
  -- Extra devices: each recovery with the PIN adds an access token here; the first device's stays in claim_hash.
  create table if not exists santa_access (hash text primary key, person_id text not null references santa_people(id) on delete cascade, created_at timestamptz not null default now());
  -- Each extra device belongs to one claim of the name: freeing or re-picking the name changes claim_hash, so older
  -- devices stop working even if one was added while the name was being freed.
  alter table santa_access add column if not exists claim text;
  update santa_access a set claim = p.claim_hash from santa_people p where a.person_id = p.id and a.claim is null;
  -- The organizer can give a temporary PIN. It works once: coming in with it swaps it for a random one.
  alter table santa_people add column if not exists pin_temporary boolean not null default false;
`).catch(error => { ready = undefined; throw error; });

/** What a group link shows before anyone opens it: the event, never the people or the draw. */
export async function groupCard(id: string) {
  if (!sql || !/^[\w-]{8,64}$/.test(id)) return null;
  try {
    await schema(sql);
    const [row] = await sql`select g.name, g.budget, g.exchange_date, count(p.id)::int as people from santa_groups g left join santa_people p on p.group_id = g.id
      where g.id = ${id} and g.expires_at > now() group by g.id`;
    return row ? { name: String(row.name), budget: String(row.budget), date: row.exchange_date ? String(row.exchange_date) : '', people: Number(row.people) } : null;
  } catch (error) { console.error('secret-santa card', error); return null; }
}
