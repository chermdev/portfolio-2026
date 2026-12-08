import { LocaleProvider, useTranslation } from '@portfolio/i18n/react';
import { type Locale } from '@portfolio/i18n';
import { useCallback, useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { Check, Copy, Crown, Eye, EyeOff, ExternalLink, Gift as GiftIcon, Globe, GripVertical, KeyRound, Compass, Link2, LockOpen, MonitorSmartphone, Pencil, ScrollText, Plus, RefreshCw, Send, ShieldCheck, Trash2, UserRoundX, X } from 'lucide-react';
import { Button } from '@portfolio/ui/components/button';
import { Sortable, SortableContent, SortableItem, SortableOverlay } from '@portfolio/ui/components/sortable';
import { Input } from '@portfolio/ui/components/input';
import { InputOTP, InputOTPGroup, InputOTPSlot } from '@portfolio/ui/components/input-otp';
import { Textarea } from '@portfolio/ui/components/textarea';
import { Field, FieldGroup, FieldLabel, FieldDescription, FieldError } from '@portfolio/ui/components/field';
import { Alert, AlertTitle, AlertDescription } from '@portfolio/ui/components/alert';
import { AlertDialog, AlertDialogTrigger, AlertDialogContent, AlertDialogHeader, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter, AlertDialogCancel, AlertDialogAction } from '@portfolio/ui/components/alert-dialog';
import { drawNames, parseNames, parseWishes, duplicateNames, sameName, sameRoster, santaLimits, wishLink, usefulPreview, parseBudget, formatBudget, santaCurrencies, type LinkPreview } from '@portfolio/calculators';
import { NumberField, Settings, ResultRow } from '../calculators/Fields';
import { ToggleGroup, ToggleGroupItem } from '@portfolio/ui/components/toggle-group';
import { useSecretSantaStore, type SantaRoom, type SantaExclusion } from '../../stores/calculators';
import 'driver.js/dist/driver.css';
import './tour.css';
import { Gift, Scene, Snowfall, Tree, Santa, Snowman, SantaLoader, celebrate } from './Art';

type Info = { name: string; budget: string; date: string; message: string; drawnAt: string };
type Person = { id: string; name: string; claimed: boolean; wishes?: number; locked?: boolean };
type Previews = Record<string, LinkPreview | null>;
type WishList = { name: string; wishes: string[]; previews?: Previews };
type Me = Info & { group: string; me: WishList & { pin: string }; receiver: WishList | null };
type Admin = Info & { group: string; exclusions: string[][]; people: Person[] };
type Draft = { names: string; group: string; budgetAmount: string; budgetCurrency: string; date: string; message: string; exclusions: SantaExclusion[] };

async function api<T>(body: Record<string, unknown>): Promise<T> {
  let response: Response;
  try { response = await fetch('/api/santa', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }); }
  catch { throw new Error('network'); }
  const data = await response.json().catch(() => ({ error: 'server' }));
  if (!response.ok) throw new Error(data.error ?? 'server');
  return data as T;
}
function useErrors() {
  const { t } = useTranslation();
  return (code: string) => ({
    invalid: t("Check the details and try again."),
    not_found: t("This Secret Santa no longer exists, or the link is incomplete."),
    claimed: t("Someone already chose that name. If it’s you on another device, open your personal link, or ask the organizer to free your name."),
    impossible: t("With these exclusions, no draw works. Remove a group or add more people."),
    unavailable: t("Secret Santa isn’t connected to its database yet. Try again later."),
    locked: t("Too many wrong tries. Ask the organizer to unlock your PIN or send you a temporary one."),
  } as Record<string, string>)[code] ?? t("Something went wrong. Check your connection and try again.");
}
const intl = (locale: Locale) => locale === 'es' ? 'es-MX' : 'en-US';
function day(value: string, locale: Locale) {
  const [y, m, d] = value.split('-').map(Number);
  return y && m && d ? new Intl.DateTimeFormat(intl(locale), { dateStyle: 'long', timeZone: 'UTC' }).format(Date.UTC(y, m - 1, d)) : '';
}
const link = (hash: string) => `${location.origin}${location.pathname}#${hash}`;
// Shared links have their own pages, so chat apps can tell them apart (a #fragment never reaches them):
// the invite shows this group's card; the organizer's token stays after the #, so its card is the same for every group.
const base = () => `${location.origin}${location.pathname.replace(/\/$/, '')}`;
const inviteLink = (group: string) => `${base()}/invite/${group}`;
const organizerLink = (admin: string) => `${base()}/organize#a=${admin}`;
const go = (hash: string) => { location.hash = hash; };
/** What the API stores: "500 MXN", or nothing. */
const budgetOf = (draft: Draft) => draft.budgetAmount !== '' && Number(draft.budgetAmount) > 0 ? `${Number(draft.budgetAmount)} ${draft.budgetCurrency}` : '';
/** Exclusion groups that still have 2 or more people in the list, with names that left dropped. */
function exclusionGroups(draft: Draft, people: string[]) {
  const known = new Set(people.map(name => name.toLocaleLowerCase()));
  return draft.exclusions.map(group => ({ ...group, people: group.people.filter(name => known.has(name.toLocaleLowerCase())) })).filter(group => group.people.length >= 2);
}

function TextField({ label, hint, error, children }: { label: string; hint?: string; error?: string; children: (id: string, describedBy?: string) => ReactNode }) {
  const id = useId();
  return <Field data-invalid={error ? true : undefined}><FieldLabel htmlFor={id}>{label}</FieldLabel>{children(id, error ? `${id}-error` : hint ? `${id}-hint` : undefined)}{hint && <FieldDescription id={`${id}-hint`}>{hint}</FieldDescription>}{error && <FieldError id={`${id}-error`}>{error}</FieldError>}</Field>;
}
const Note = ({ children }: { children: ReactNode }) => <p className="flex items-start gap-2 text-xs leading-5 text-muted-foreground"><ShieldCheck aria-hidden="true" className="mt-0.5 shrink-0" size={16} />{children}</p>;
const Problem = ({ title, children }: { title: string; children: ReactNode }) => <Alert variant="destructive"><AlertTitle>{title}</AlertTitle><AlertDescription>{children}</AlertDescription></Alert>;

/** Copy a link; if the browser blocks the clipboard, show it for manual copying. */
function ShareLink({ url, label, whatsapp, onShare }: { url: string; label: string; whatsapp?: string; onShare?: () => void }) {
  const { t } = useTranslation();
  const [state, setState] = useState<'idle' | 'copied' | 'manual'>('idle');
  async function copy() {
    onShare?.();
    try { await navigator.clipboard.writeText(url); setState('copied'); setTimeout(() => setState('idle'), 2000); } catch { setState('manual'); }
  }
  return <div className="flex flex-col gap-2">
    <div className="flex flex-wrap gap-2"><Button variant="outline" size="sm" className="h-11 sm:h-8" onClick={copy}>{state === 'copied' ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />} {state === 'copied' ? t("Copied") : label}</Button>
      {whatsapp && <Button asChild variant="outline" size="sm" className="h-11 sm:h-8"><a href={`https://wa.me/?text=${encodeURIComponent(`${whatsapp}\n${url}`)}`} target="_blank" rel="noopener noreferrer" onClick={onShare}><Send aria-hidden="true" /> WhatsApp</a></Button>}</div>
    {state === 'manual' && <TextField label={t("Copy this link")} hint={t("Your browser blocked copying. Select the link and copy it.")}>{(id, describedBy) => <Input id={id} readOnly value={url} onFocus={event => event.target.select()} aria-describedby={describedBy} />}</TextField>}
  </div>;
}

function Explainer() {
  const { t } = useTranslation();
  return <div className="flex flex-col gap-8">
    <Scene className="pb-1" />
    <div className="flex flex-col gap-3"><h2 className="meta">{t("How it works")}</h2><ol className="flex list-decimal flex-col gap-2 pl-5 leading-7">
      <li>{t("Write everyone’s names, and group any couples or families who shouldn’t draw each other. Create the Secret Santa: names are drawn right away.")}</li>
      <li>{t("Share one group link in your group chat.")}</li>
      <li>{t("Each person opens it, picks their name, opens their gift to see who they give to, and adds a wish list for their Secret Santa.")}</li>
    </ol></div>
    <div className="flex flex-col gap-3"><h2 className="meta">{t("Keep in mind")}</h2><ul className="flex list-disc flex-col gap-2 pl-5 leading-7 text-muted-foreground">
      <li>{t("Nobody draws themselves, and nobody draws the person who drew them.")}</li>
      <li>{t("Nobody can see the whole draw, not even the organizer. Each person sees only who they give to.")}</li>
      <li>{t("Each person picks their own name. If someone picks a name that isn’t theirs, the real person will find it taken; the organizer can free it.")}</li>
      <li>{t("There are no accounts: access is saved in each browser. To use another device, copy your personal link.")}</li>
      <li>{t("Names and wish lists are stored on this site’s database and deleted 30 days after the exchange, or 30 days after the draw if there is no date.")}</li>
    </ul></div>
  </div>;
}

/** The organizer's form, for a new group or to edit one (which draws everyone again). */
function GroupForm({ draft, set, submitLabel, onSubmit, busy, error, editing, redraw = true }: { draft: Draft; set: <K extends keyof Draft>(key: K, value: Draft[K] | ((previous: Draft[K]) => Draft[K])) => void; submitLabel: string; onSubmit: () => void; busy: boolean; error: string; editing?: boolean; redraw?: boolean }) {
  const { t } = useTranslation();
  const pickId = useId();
  const people = parseNames(draft.names), duplicates = [...new Set(duplicateNames(people))], long = people.find(name => name.length > santaLimits.name);
  const namesError = !draft.names.trim() ? '' : people.length < 3 ? t("Add at least 3 people.") : people.length > santaLimits.people ? t('Up to {n} people.', { n: santaLimits.people })
    : long ? t('Keep each name under {n} characters: {name}', { n: santaLimits.name + 1, name: long }) : duplicates.length ? t('Each name must be different: {names}', { names: duplicates.join(', ') }) : '';
  const groups = exclusionGroups(draft, people);
  const [picked, setPicked] = useState<string[]>([]);
  const chosen = picked.filter(name => people.includes(name));
  const members = (list: string[]) => list.map(name => name.toLocaleLowerCase()).sort().join('\n');
  const taken = groups.some(group => members(group.people) === members(chosen));
  const [confirming, setConfirming] = useState(false), [impossible, setImpossible] = useState(false);
  const budgetValid = draft.budgetAmount === '' || (Number.isFinite(Number(draft.budgetAmount)) && Number(draft.budgetAmount) >= 0 && Number(draft.budgetAmount) <= 1e9);
  const ready = people.length >= 3 && !namesError && budgetValid;
  return <FieldGroup>
    <TextField label={t("Participants")} hint={t("One name per line, the way each person should see it. At least 3.")} error={namesError}>{(id, describedBy) => <Textarea id={id} rows={7} value={draft.names} onChange={event => { set('names', event.target.value); setImpossible(false); }} placeholder={'Ana\nLuis\nCarlos\nMaría'} aria-invalid={!!namesError} aria-describedby={describedBy} />}</TextField>
    <TextField label={t("Event name")} hint={t("Optional. Everyone sees it.")}>{(id, describedBy) => <Input id={id} value={draft.group} maxLength={santaLimits.group} onChange={event => set('group', event.target.value)} placeholder={t("Family Christmas")} aria-describedby={describedBy} />}</TextField>
    <div className="grid grid-cols-1 items-start gap-5 sm:grid-cols-2 lg:grid-cols-1">
      <NumberField label={t("Budget")} hint={t("Optional.")} optional max={1e9} value={draft.budgetAmount} onChange={value => set('budgetAmount', value)}
        addon={<ToggleGroup type="single" variant="outline" value={draft.budgetCurrency} onValueChange={value => { if (value) set('budgetCurrency', value); }} className="self-stretch" aria-label={t("Currency")}>{santaCurrencies.map(code => <ToggleGroupItem key={code} value={code} className="h-full px-2.5 text-xs">{code}</ToggleGroupItem>)}</ToggleGroup>} />
      <TextField label={t("Exchange date")} hint={t("Optional.")}>{(id, describedBy) => <Input id={id} type="date" min="2000-01-01" max="2100-12-31" value={draft.date} onChange={event => set('date', event.target.value)} aria-describedby={describedBy} />}</TextField>
    </div>
    <TextField label={t("Message for everyone")} hint={t('Optional. Up to {n} characters.', { n: santaLimits.message })}>{(id, describedBy) => <Textarea id={id} rows={3} value={draft.message} maxLength={santaLimits.message} onChange={event => set('message', event.target.value)} placeholder={t("Bring your gift wrapped, with the name on it.")} aria-describedby={describedBy} />}</TextField>
    <Settings title={t("Couples and exclusions")} summary={groups.length === 1 ? t("1 group won’t draw each other") : groups.length ? t('{n} groups won’t draw each other', { n: groups.length }) : t("Anyone can draw anyone")}>
      {people.length < 2 ? <p className="text-sm text-muted-foreground">{t("Add names first.")}</p> : <FieldGroup>
        <div className="flex flex-col gap-2"><p id={`${pickId}-label`} className="text-sm font-medium">{t("Who shouldn’t draw each other?")}</p><p className="text-xs leading-5 text-muted-foreground">{t("Pick 2 or more: a couple, a family, roommates.")}</p>
          <div role="group" aria-labelledby={`${pickId}-label`} className="flex flex-wrap gap-2">{people.map(name => { const on = chosen.includes(name); return <Button key={name} type="button" size="sm" variant={on ? 'secondary' : 'outline'} className="h-11 rounded-full sm:h-8" aria-pressed={on} onClick={() => setPicked(on ? chosen.filter(item => item !== name) : [...chosen, name])}>{on && <Check aria-hidden="true" />}{name}</Button>; })}</div></div>
        <Button variant="outline" disabled={chosen.length < 2 || taken} onClick={() => { set('exclusions', previous => [...previous, { id: Date.now(), people: chosen }]); setPicked([]); setImpossible(false); }}><Plus aria-hidden="true" /> {t("Add group")}</Button>
        {groups.length > 0 && <ul className="flex flex-col">{groups.map(group => <li key={group.id} className="flex items-center justify-between gap-3 border-b py-1 text-sm"><span>{group.people.join(' · ')}</span><Button variant="ghost" size="icon" aria-label={t('Remove {names}', { names: group.people.join(', ') })} onClick={() => { set('exclusions', previous => previous.filter(item => item.id !== group.id)); setImpossible(false); }}><X aria-hidden="true" /></Button></li>)}</ul>}
      </FieldGroup>}
    </Settings>
    {(impossible || error) && <Problem title={impossible ? t("No valid draw") : t("Couldn’t save")}>{impossible ? t("With these exclusions, no draw works. Remove a group or add more people.") : error}</Problem>}
    <Button size="lg" disabled={!ready || busy} onClick={() => { if (!redraw) onSubmit(); else if (drawNames(people, groups.map(group => group.people))) setConfirming(true); else setImpossible(true); }}>{redraw ? <GiftIcon aria-hidden="true" /> : <Check aria-hidden="true" />} {busy ? (redraw ? t("Drawing names…") : t("Saving…")) : submitLabel}</Button>
    <AlertDialog open={confirming} onOpenChange={setConfirming}>
      <AlertDialogContent><AlertDialogHeader><AlertDialogTitle>{editing ? t("Draw everyone again?") : t("Before you create it")}</AlertDialogTitle><AlertDialogDescription>{t('Check the names: {n} people.', { n: people.length })}</AlertDialogDescription></AlertDialogHeader>
        <ul className="flex list-disc flex-col gap-2 pl-5 text-sm leading-6 text-muted-foreground">
          {editing ? <><li>{t("Everyone gets a new person to give to, including people who already looked.")}</li><li>{t("People who stay keep their name and wish list. People you removed lose access.")}</li></>
            : <><li>{t("Names are drawn as soon as you create it. You’ll see who joined, never who drew whom.")}</li><li>{t("Changing the people later draws everyone again.")}</li></>}
          <li>{draft.date ? t("Names and wish lists are stored until 30 days after the exchange.") : t("Names and wish lists are stored until 30 days after the draw.")}</li>
        </ul>
        <AlertDialogFooter><AlertDialogCancel>{t("Go back")}</AlertDialogCancel><AlertDialogAction onClick={onSubmit}>{submitLabel}</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog>
  </FieldGroup>;
}

function Home({ draft, set, rooms, addRoom, reset }: { draft: Draft; set: Parameters<typeof GroupForm>[0]['set']; rooms: SantaRoom[]; addRoom: (room: SantaRoom) => void; reset: () => void }) {
  const { t } = useTranslation();
  const message = useErrors();
  const [busy, setBusy] = useState(false), [error, setError] = useState('');
  const button = useRef<HTMLDivElement>(null);
  async function create() {
    setBusy(true); setError('');
    try {
      const people = parseNames(draft.names);
      const { group, admin } = await api<{ group: string; admin: string }>({ action: 'create', name: draft.group, budget: budgetOf(draft), date: draft.date, message: draft.message, people, exclusions: exclusionGroups(draft, people).map(item => item.people) });
      addRoom({ group, title: draft.group.trim(), admin, token: '' });
      celebrate(button.current);
      go(`a=${admin}`);
    } catch (err) { setError(message((err as Error).message)); } finally { setBusy(false); }
  }
  return <div className="tool-workspace">
    <aside className="tool-pane-inputs" aria-label={t("Inputs")}>
      {rooms.length > 0 && <div className="flex flex-col gap-2"><h2 className="meta">{t("Your Secret Santas")}</h2><ul className="flex flex-col">{rooms.map(room => <li key={room.group} className="flex flex-wrap items-center gap-2 border-b py-2"><span className="min-w-0 flex-1 truncate font-medium">{room.title || t("Secret Santa")}</span>
        {room.admin && <Button variant="outline" size="sm" className="h-11 sm:h-8" onClick={() => go(`a=${room.admin}`)}><Crown aria-hidden="true" /> {t("Organize")}</Button>}
        <Button variant="outline" size="sm" className="h-11 sm:h-8" onClick={() => go(`g=${room.group}`)}><GiftIcon aria-hidden="true" /> {room.token ? t("Who I give to") : t("Join")}</Button></li>)}</ul></div>}
      <h2 className="text-xl font-medium tracking-tight">{t("New Secret Santa")}</h2>
      <div ref={button}><GroupForm draft={draft} set={set} submitLabel={t("Create Secret Santa")} onSubmit={create} busy={busy} error={error} /></div>
      <div className="mt-auto flex flex-col items-start gap-3 border-t pt-5"><Note>{t("Names and wish lists are stored on this site’s database, without accounts, until the group is deleted.")}</Note><Button variant="ghost" size="sm" className="-ml-2.5 h-11 sm:h-8" onClick={reset}>{t("Clear form")}</Button></div>
    </aside>
    <section className="tool-pane-result" aria-label={t("How it works")}><Explainer /></section>
  </div>;
}

function Organizer({ admin, addRoom, removeRoom }: { admin: string; addRoom: (room: SantaRoom) => void; removeRoom: (group: string) => void }) {
  const { t, locale } = useTranslation();
  const message = useErrors();
  const [data, setData] = useState<Admin | null>(null), [error, setError] = useState(''), [editing, setEditing] = useState<Draft | null>(null), [busy, setBusy] = useState(false), [saveError, setSaveError] = useState('');
  const [tempPin, setTempPin] = useState<{ name: string; pin: string } | null>(null), [copiedPin, setCopiedPin] = useState(false);
  const load = useCallback(() => api<Admin>({ action: 'admin', admin }).then(result => { setData(result); addRoom({ group: result.group, title: result.name, admin, token: '' }); }).catch(err => setError(message(err.message))), [admin]);
  useEffect(() => { void load(); }, [load]);
  if (error) return <Single><Problem title={t("Can’t open this Secret Santa")}>{error}</Problem></Single>;
  if (!data) return <SantaSkeleton />;
  const joined = data.people.filter(person => person.claimed).length;
  async function save() {
    if (!editing) return;
    setBusy(true); setSaveError('');
    try {
      const people = parseNames(editing.names);
      const { redrawn } = await api<{ redrawn: boolean }>({ action: 'update', admin, name: editing.group, budget: budgetOf(editing), date: editing.date, message: editing.message, people, exclusions: exclusionGroups(editing, people).map(item => item.people) });
      setEditing(null); if (redrawn) celebrate(); await load();
    } catch (err) { setSaveError(message((err as Error).message)); } finally { setBusy(false); }
  }
  // Same check as the server: only changing the people or exclusions draws everyone again.
  const redraw = !!editing && !sameRoster(parseNames(editing.names), editing.exclusions.map(group => group.people), data.people.map(person => person.name), data.exclusions);
  const setEdit: Parameters<typeof GroupForm>[0]['set'] = (key, value) => setEditing(previous => previous && ({ ...previous, [key]: typeof value === 'function' ? (value as (p: unknown) => unknown)(previous[key]) : value }));
  return <div className="tool-workspace">
    <aside className="tool-pane-inputs" aria-label={t("Details")}>
      {editing ? <><div className="flex flex-col gap-2"><h2 className="text-xl font-medium tracking-tight">{t("Edit Secret Santa")}</h2><Note>{redraw ? t("You changed the people or exclusions, so saving draws everyone again.") : t("Everyone keeps who they give to. Changing the people or exclusions draws everyone again.")}</Note></div><GroupForm draft={editing} set={setEdit} submitLabel={redraw ? t("Save and draw again") : t("Save changes")} onSubmit={save} busy={busy} error={saveError} editing redraw={redraw} /><Button variant="ghost" onClick={() => setEditing(null)}>{t("Cancel")}</Button></>
        : <div className="flex flex-col gap-5">
          <div><p className="meta flex items-center gap-1.5"><Crown aria-hidden="true" size={14} /> {t("You organize")}</p><h2 className="mt-1 text-xl font-medium tracking-tight">{data.name || t("Secret Santa")}</h2></div>
          <dl><ResultRow label={t("People")} value={String(data.people.length)} />{data.budget && <ResultRow label={t("Budget")} value={formatBudget(data.budget, locale)} />}{data.date && <ResultRow label={t("Exchange date")} value={day(data.date, locale)} />}<ResultRow label={t("Couples and exclusions")} value={String(data.exclusions.length)} /></dl>
          {data.message && <p className="whitespace-pre-line rounded-xl border p-4 text-sm leading-6">{data.message}</p>}
          <Button variant="outline" onClick={() => { const budget = parseBudget(data.budget); setEditing({ names: data.people.map(person => person.name).join('\n'), group: data.name, budgetAmount: budget ? String(budget.amount) : '', budgetCurrency: budget?.currency ?? 'MXN', date: data.date, message: data.message, exclusions: data.exclusions.map((people, i) => ({ id: i, people })) }); }}><Pencil aria-hidden="true" /> {t("Edit")}</Button>
          <div className="flex flex-col gap-2"><p className="text-sm font-medium">{t("Your organizer link")}</p><p className="text-xs leading-5 text-muted-foreground">{t("Keep it private: it manages the group. It is saved in this browser; copy it to organize from another device.")}</p><ShareLink url={organizerLink(admin)} label={t("Copy organizer link")} /></div>
          <AlertDialog><AlertDialogTrigger asChild><Button variant="ghost" className="justify-start text-destructive"><Trash2 aria-hidden="true" /> {t("Delete Secret Santa")}</Button></AlertDialogTrigger>
            <AlertDialogContent><AlertDialogHeader><AlertDialogTitle>{t("Delete this Secret Santa?")}</AlertDialogTitle><AlertDialogDescription>{t("Everyone loses access, and the names and wish lists are deleted. This can’t be undone.")}</AlertDialogDescription></AlertDialogHeader>
              <AlertDialogFooter><AlertDialogCancel>{t("Keep it")}</AlertDialogCancel><AlertDialogAction variant="destructive" onClick={async () => { try { await api({ action: 'delete', admin }); removeRoom(data.group); go(''); } catch (err) { setError(message((err as Error).message)); } }}>{t("Delete")}</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog>
        </div>}
    </aside>
    <section className="tool-pane-result" aria-label={t("Group")}>
      <div className="flex flex-col gap-6">
        <div className="flex items-end gap-4"><Santa className="h-16 w-auto shrink-0" /><div><h2 className="text-xl font-medium tracking-tight">{t("Share the group link")}</h2><p className="text-sm leading-6 text-muted-foreground">{t("Send this one link to the group chat. Each person picks their name and sees who they give to.")}</p></div></div>
        <ShareLink url={inviteLink(data.group)} label={t("Copy group link")} whatsapp={data.name ? t('Join our Secret Santa, {name}! Pick your name to see who you give to:', { name: data.name }) : t("Join our Secret Santa! Pick your name to see who you give to:")} />
        <div className="flex flex-col gap-2"><div className="flex items-baseline justify-between gap-3"><h3 className="meta">{t('{joined} of {total} joined', { joined, total: data.people.length })}</h3><Button variant="link" size="sm" className="h-11 sm:h-8" onClick={() => go(`g=${data.group}`)}>{t("Join as a participant")}</Button></div>
          <ul className="flex flex-col">{data.people.map(person => <li key={person.id} className="flex flex-wrap items-center gap-3 border-b py-3">
            <span className="min-w-0 flex-1 font-medium">{person.name}</span>
            <span className="meta">{person.claimed ? t('Joined · {n} wishes', { n: person.wishes ?? 0 }) : t("Waiting")}{person.locked && <> · <span className="text-destructive">{t("PIN locked")}</span></>}</span>
            {person.locked && <Button variant="ghost" size="sm" className="h-11 sm:h-8" aria-label={t('Unlock {name}’s PIN', { name: person.name })} onClick={async () => { try { await api({ action: 'unlock', admin, person: person.id }); await load(); } catch (err) { setError(message((err as Error).message)); } }}><LockOpen aria-hidden="true" /> {t("Unlock")}</Button>}
            {person.claimed && <AlertDialog><AlertDialogTrigger asChild><Button variant="ghost" size="sm" className="h-11 sm:h-8" aria-label={t('Temporary PIN for {name}', { name: person.name })}><KeyRound aria-hidden="true" /> {t("Temporary PIN")}</Button></AlertDialogTrigger>
              <AlertDialogContent><AlertDialogHeader><AlertDialogTitle>{t('Make a temporary PIN for {name}?', { name: person.name })}</AlertDialogTitle><AlertDialogDescription>{t("Their current PIN stops working. The new one works once: when they use it, they get a new PIN of their own.")}</AlertDialogDescription></AlertDialogHeader>
                <AlertDialogFooter><AlertDialogCancel>{t("Cancel")}</AlertDialogCancel><AlertDialogAction onClick={async () => { try { const { pin } = await api<{ pin: string }>({ action: 'temp_pin', admin, person: person.id }); setCopiedPin(false); setTempPin({ name: person.name, pin }); await load(); } catch (err) { setError(message((err as Error).message)); } }}>{t("Make PIN")}</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog>}
            {person.claimed && <AlertDialog><AlertDialogTrigger asChild><Button variant="ghost" size="sm" className="h-11 sm:h-8" aria-label={t('Free {name}’s name', { name: person.name })}><UserRoundX aria-hidden="true" /> {t("Free name")}</Button></AlertDialogTrigger>
              <AlertDialogContent><AlertDialogHeader><AlertDialogTitle>{t('Free {name}’s name?', { name: person.name })}</AlertDialogTitle><AlertDialogDescription>{t("Use this if someone picked the wrong name or lost access. Whoever has it now loses access, and the name can be picked again from the group link. The wish list stays.")}</AlertDialogDescription></AlertDialogHeader>
                <AlertDialogFooter><AlertDialogCancel>{t("Cancel")}</AlertDialogCancel><AlertDialogAction onClick={async () => { try { await api({ action: 'unclaim', admin, person: person.id }); await load(); } catch (err) { setError(message((err as Error).message)); } }}>{t("Free name")}</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog>}
          </li>)}</ul></div>
        <AlertDialog open={!!tempPin} onOpenChange={open => !open && setTempPin(null)}>
          {tempPin && <AlertDialogContent><AlertDialogHeader><AlertDialogTitle>{t('Temporary PIN for {name}', { name: tempPin.name })}</AlertDialogTitle><AlertDialogDescription>{t('Send it to {name} privately. It works once: after they use it, they’ll find their new PIN under their wish list.', { name: tempPin.name })}</AlertDialogDescription></AlertDialogHeader>
            <p className="text-center font-mono text-4xl tracking-[0.3em] tabular-nums">{tempPin.pin}</p>
            {(() => { const text = `${t('{name}, this is your temporary Secret Santa PIN: {pin}. Open the invite, tap your name and type it:', { name: tempPin.name, pin: tempPin.pin })}\n${inviteLink(data.group)}`; return <div className="flex flex-wrap justify-center gap-2">
              <Button variant="outline" size="sm" className="h-11 sm:h-8" onClick={async () => { try { await navigator.clipboard.writeText(text); setCopiedPin(true); } catch { /* the PIN stays on screen to copy by hand */ } }}>{copiedPin ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />} {copiedPin ? t("Copied") : t("Copy message")}</Button>
              <Button asChild variant="outline" size="sm" className="h-11 sm:h-8"><a href={`https://wa.me/?text=${encodeURIComponent(text)}`} target="_blank" rel="noopener noreferrer"><Send aria-hidden="true" /> WhatsApp</a></Button>
            </div>; })()}
            <AlertDialogFooter><AlertDialogAction>{t("Done")}</AlertDialogAction></AlertDialogFooter></AlertDialogContent>}
        </AlertDialog>
        <Note>{t("You see who joined, never who drew whom. If you take part too, join with your own name like everyone else.")}</Note>
      </div>
    </section>
  </div>;
}

function Join({ group, addRoom }: { group: string; addRoom: (room: SantaRoom) => void }) {
  const { t, locale } = useTranslation();
  const message = useErrors();
  const [data, setData] = useState<(Info & { people: Person[] }) | null>(null), [error, setError] = useState(''), [claimError, setClaimError] = useState(''), [choice, setChoice] = useState<Person | null>(null), [typed, setTyped] = useState('');
  const [taken, setTaken] = useState<Person | null>(null), [pin, setPin] = useState(''), [pinError, setPinError] = useState(''), [checking, setChecking] = useState(false);
  const load = useCallback(() => api<Info & { people: Person[] }>({ action: 'group', group }).then(setData).catch(err => setError(message(err.message))), [group]);
  useEffect(() => { void load(); }, [load]);
  if (error) return <Single><Problem title={t("Can’t open this Secret Santa")}>{error}</Problem></Single>;
  if (!data) return <SantaSkeleton />;
  async function claim(person: Person) {
    try {
      const { token } = await api<{ token: string }>({ action: 'claim', group, person: person.id });
      addRoom({ group, title: data!.name, admin: '', token });
      celebrate();
    } catch (err) { setChoice(null); setClaimError(message((err as Error).message)); await load(); }
  }
  // A taken name on a new device: its PIN gives this browser its own access, without signing out the other one.
  async function recover(person: Person, value: string) {
    setChecking(true); setPinError('');
    try {
      const { token } = await api<{ token: string }>({ action: 'recover', group, person: person.id, pin: value });
      addRoom({ group, title: data!.name, admin: '', token });
      celebrate();
    } catch (err) {
      const code = (err as Error).message, left = Number(code.split(':')[1]);
      setPin(''); setPinError(code.startsWith('wrong_pin') ? (left === 1 ? t("Wrong PIN. 1 try left.") : t('Wrong PIN. {n} tries left.', { n: left })) : message(code));
    } finally { setChecking(false); }
  }
  return <div className="tool-workspace">
    <aside className="tool-pane-inputs" aria-label={t("Details")}><Details info={data} locale={locale} /></aside>
    <section className="tool-pane-result" aria-label={t("Pick your name")}>
      <div className="flex flex-col gap-6">
        <div className="flex items-end gap-4"><Snowman className="h-16 w-auto shrink-0" /><div><h2 className="text-xl font-medium tracking-tight">{t("Who are you?")}</h2><p className="text-sm leading-6 text-muted-foreground">{t("Pick your own name. Only you will see who you give to.")}</p></div></div>
        <ul className="grid gap-2 @xl:grid-cols-2">{data.people.map(person => <li key={person.id}><Button variant="outline" className="h-auto min-h-12 w-full justify-between whitespace-normal py-2" onClick={() => { if (person.claimed) { setPin(''); setPinError(''); setTaken(person); } else { setTyped(''); setChoice(person); } }}><span className={person.claimed ? 'font-medium text-muted-foreground' : 'font-medium'}>{person.name}</span>{person.claimed && <span className="meta flex items-center gap-1"><KeyRound aria-hidden="true" size={14} />{t("Taken")}</span>}</Button></li>)}</ul>
        {claimError && <Problem title={t("Couldn’t pick that name")}>{claimError}</Problem>}
        <AlertDialog open={!!choice} onOpenChange={open => !open && setChoice(null)}>
          <AlertDialogContent><AlertDialogHeader><AlertDialogTitle>{t('Are you {name}?', { name: choice?.name ?? '' })}</AlertDialogTitle><AlertDialogDescription>{t('If you’re not {name}, go back and pick your own name.', { name: choice?.name ?? '' })}</AlertDialogDescription></AlertDialogHeader>
            {/* Typing the name makes people read which name they picked, instead of tapping through. */}
            <TextField label={t('Type “{name}” to confirm', { name: choice?.name ?? '' })} hint={t("Capital letters and accents don’t matter.")}>{(id, describedBy) => <Input id={id} value={typed} autoComplete="off" autoCapitalize="words" autoFocus onChange={event => setTyped(event.target.value)} onKeyDown={event => { if (event.key === 'Enter' && choice && sameName(typed, choice.name)) void claim(choice); }} aria-describedby={describedBy} />}</TextField>
            <AlertDialogFooter><AlertDialogCancel>{t("Go back")}</AlertDialogCancel><AlertDialogAction disabled={!choice || !sameName(typed, choice.name)} onClick={() => choice && claim(choice)}>{t('Yes, I’m {name}', { name: choice?.name ?? '' })}</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog>
        <AlertDialog open={!!taken} onOpenChange={open => !open && setTaken(null)}>
          <AlertDialogContent><AlertDialogHeader><AlertDialogTitle>{t('Are you {name}?', { name: taken?.name ?? '' })}</AlertDialogTitle><AlertDialogDescription>{t("This name was picked on another device. Type your PIN to open your gift here too.")}</AlertDialogDescription></AlertDialogHeader>
            <div className="flex flex-col items-center gap-2">
              <InputOTP maxLength={4} pattern="^[0-9]*$" inputMode="numeric" autoFocus value={pin} disabled={checking} aria-label={t("PIN")} onChange={value => { setPin(value); setPinError(''); }} onComplete={(value: string) => taken && recover(taken, value)}>
                <InputOTPGroup>{[0, 1, 2, 3].map(i => <InputOTPSlot key={i} index={i} className="size-12 text-lg" aria-invalid={!!pinError} />)}</InputOTPGroup>
              </InputOTP>
              {pinError && <p role="alert" className="text-center text-sm text-destructive">{pinError}</p>}
            </div>
            <PinHelp />
            <AlertDialogFooter><AlertDialogCancel>{t("Go back")}</AlertDialogCancel><Button disabled={pin.length < 4 || checking} onClick={() => taken && recover(taken, pin)}><GiftIcon aria-hidden="true" /> {t("Open my gift")}</Button></AlertDialogFooter></AlertDialogContent></AlertDialog>
        <Note>{t("Is your name taken? Tap it and type your PIN. If you didn’t pick it, ask the organizer to free it.")}</Note>
      </div>
    </section>
  </div>;
}

function Details({ info, locale }: { info: Info; locale: Locale }) {
  const { t } = useTranslation();
  return <div className="flex flex-col gap-5">
    <div className="flex items-end gap-3"><Tree className="festive-sway h-14 w-auto shrink-0" /><div><p className="meta">{t("Secret Santa")}</p>{info.name && <h2 className="mt-1 text-xl font-medium tracking-tight">{info.name}</h2>}</div></div>
    {(info.budget || info.date) && <dl>{info.budget && <ResultRow label={t("Budget")} value={formatBudget(info.budget, locale)} />}{info.date && <ResultRow label={t("Exchange date")} value={day(info.date, locale)} />}</dl>}
    {info.message && <p className="whitespace-pre-line rounded-xl border p-4 text-sm leading-6">{info.message}</p>}
  </div>;
}

/** A wish's text; a link in it opens in a new tab, as a preview card once the server has read the page. */
function WishText({ wish, previews }: { wish: string; previews?: Previews }) {
  const { t } = useTranslation();
  const url = wishLink(wish);
  if (!url) return <>{wish}</>;
  const at = wish.indexOf(url), before = wish.slice(0, at).trim(), after = wish.slice(at + url.length).trim(), preview = previews?.[url];
  const attrs = { href: url, target: '_blank', rel: 'noopener noreferrer nofollow' };
  // Some sites block servers (Amazon answers a captcha to cloud IPs), so a link without a readable preview still gets
  // a card: the site's name and where it goes, with nothing loaded from that site.
  const page = new URL(url), host = page.hostname.replace(/^www\./, '');
  const path = decodeURIComponent(page.pathname).replace(/\/$/, '');
  return <span className="flex min-w-0 flex-col gap-2">
    {(before || after) && <span>{before} {after}</span>}
    <a {...attrs} className="flex items-center gap-3 rounded-xl border p-2 transition-colors hover:bg-muted">
      {usefulPreview(preview) && preview.image.startsWith('data:image/')
        ? <img src={preview.image} alt="" loading="lazy" onError={event => { event.currentTarget.hidden = true; }} className="size-14 shrink-0 rounded-lg bg-muted object-cover" />
        : !usefulPreview(preview) && <span aria-hidden="true" className="flex size-14 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground"><Globe size={22} /></span>}
      <span className="flex min-w-0 flex-1 flex-col">
        {usefulPreview(preview)
          ? <><span className="line-clamp-2 font-medium">{preview.title || preview.site}</span><span className="meta truncate">{preview.site}</span></>
          : <><span className="truncate font-medium">{t('Open on {site}', { site: host })}</span><span className="meta truncate">{path || host}</span></>}
      </span>
      {!usefulPreview(preview) && <ExternalLink aria-hidden="true" size={16} className="mr-1 shrink-0 text-muted-foreground" />}
    </a>
  </span>;
}

function Wishes({ token, initial, initialPreviews, onSaved }: { token: string; initial: string[]; initialPreviews?: Previews; onSaved?: (wishes: string[]) => void }) {
  const { t } = useTranslation();
  const message = useErrors();
  // Each wish gets a local id, so the sortable list and an open editor keep track of it even when two wishes match.
  const nextId = useRef(0);
  const withIds = (texts: string[]) => texts.map(text => ({ id: ++nextId.current, text }));
  const [items, setItems] = useState(() => withIds(initial)), [previews, setPreviews] = useState(initialPreviews ?? {}), [entry, setEntry] = useState(''), [paste, setPaste] = useState(''), [status, setStatus] = useState(''), [error, setError] = useState('');
  const [editing, setEditing] = useState<{ id: number; text: string } | null>(null);
  const wishes = items.map(item => item.text);
  const pasted = parseWishes(paste);
  const room = santaLimits.wishes - wishes.length;
  async function save(next: { id: number; text: string }[]) {
    const previous = items;
    setItems(next); setStatus(t("Saving…")); setError('');
    try {
      const result = await api<{ wishes: string[]; previews: Previews }>({ action: 'wishes', token, wishes: next.map(item => item.text) });
      // The server trims and drops empty wishes; keep the ids when nothing was dropped.
      setItems(result.wishes.length === next.length ? next.map((item, i) => ({ ...item, text: result.wishes[i] })) : withIds(result.wishes));
      setPreviews(result.previews); setStatus(t("Saved")); onSaved?.(result.wishes);
    } catch (err) { setItems(previous); setStatus(''); setError(message((err as Error).message)); }
  }
  const add = (texts: string[]) => save([...items, ...withIds(texts)].slice(0, santaLimits.wishes));
  const saveEdit = () => {
    if (!editing) return;
    const text = parseWishes(editing.text)[0];
    if (!text) return;
    setEditing(null);
    if (text !== items.find(item => item.id === editing.id)?.text) void save(items.map(item => (item.id === editing.id ? { ...item, text } : item)));
  };
  return <div className="flex flex-col gap-4">
    <div className="flex items-baseline justify-between gap-3"><h2 className="font-medium">{t("Your wish list")}</h2><span className="meta" aria-live="polite">{status}</span></div>
    <p className="text-xs leading-5 text-muted-foreground">{t("Your Secret Santa, the person who gives to you, sees this list. You never see who they are.")} {t("Add several ideas within the budget: your Secret Santa picks one, or more than one if they want. You can also add pricier things; it’s their call.")}{items.length > 1 && <> {t("To put the one you want most first, hold a wish and drag it.")}</>}</p>
    {/* Sortable (Dice UI, on dnd-kit): with a finger a wish lifts after a short hold, so a quick swipe still scrolls the
        page; with a mouse it moves after a few pixels; with the keyboard, Space picks it up and the arrows move it. */}
    {items.length > 0 ? <Sortable value={items} getItemValue={item => item.id} getItemLabel={item => item.text} onValueChange={next => void save(next)}>
      <SortableContent asChild><ul className="flex flex-col gap-1">{items.map(item => editing?.id === item.id
        ? <SortableItem key={item.id} value={item.id} asChild><li className="flex items-center gap-1 rounded-lg bg-secondary/60 p-1 text-sm">
          <form className="flex min-w-0 flex-1 items-center gap-1" onSubmit={event => { event.preventDefault(); saveEdit(); }}>
            <Input aria-label={t('Edit {wish}', { wish: item.text })} value={editing.text} maxLength={santaLimits.wish} autoFocus onChange={event => setEditing({ id: item.id, text: event.target.value })} onKeyDown={event => { if (event.key === 'Escape') { event.preventDefault(); setEditing(null); } }} />
            <Button type="submit" variant="ghost" size="icon" aria-label={t("Save")} disabled={!parseWishes(editing.text).length}><Check aria-hidden="true" /></Button>
            <Button type="button" variant="ghost" size="icon" aria-label={t("Cancel")} onClick={() => setEditing(null)}><X aria-hidden="true" /></Button>
          </form>
        </li></SortableItem>
        // Classes go on SortableItem (not the <li>) so they merge with its own: touch-manipulation must replace its
        // touch-none, or a swipe on the list could not scroll the page.
        : <SortableItem key={item.id} value={item.id} asHandle={items.length > 1} asChild className="flex touch-manipulation items-center gap-1 rounded-lg py-1 pl-1 text-sm transition-colors [-webkit-touch-callout:none] hover:bg-secondary/60 data-dragging:opacity-40">
          <li>
            {items.length > 1 ? <GripVertical aria-hidden="true" className="mx-1 shrink-0 text-muted-foreground" size={16} /> : <GiftIcon aria-hidden="true" className="festive-accent mx-1 shrink-0" size={16} />}
            <span className="min-w-0 flex-1 break-words py-1"><WishText wish={item.text} previews={previews} /></span>
            <Button variant="ghost" size="icon" aria-label={t('Edit {wish}', { wish: item.text })} onClick={() => setEditing({ id: item.id, text: item.text })}><Pencil aria-hidden="true" /></Button>
            <Button variant="ghost" size="icon" aria-label={t('Remove {wish}', { wish: item.text })} onClick={() => save(items.filter(other => other.id !== item.id))}><X aria-hidden="true" /></Button>
          </li>
        </SortableItem>)}</ul></SortableContent>
      <SortableOverlay>{({ value }) => { const item = items.find(other => other.id === value); return item && <div className="flex items-center gap-1 rounded-lg bg-background py-1 pl-1 pr-3 text-sm shadow-lg ring-1 ring-border"><GripVertical aria-hidden="true" className="mx-1 shrink-0 text-muted-foreground" size={16} /><span className="min-w-0 flex-1 break-words py-1"><WishText wish={item.text} previews={previews} /></span></div>; }}</SortableOverlay>
    </Sortable>
      : <p className="text-sm text-muted-foreground">{t("No wishes yet.")}</p>}
    <form className="flex gap-2" onSubmit={event => { event.preventDefault(); if (entry.trim() && room > 0) { void add(parseWishes(entry)); setEntry(''); } }}>
      <Input aria-label={t("Add a wish")} value={entry} onChange={event => setEntry(event.target.value)} placeholder={t("A book, a mug, socks…")} disabled={room <= 0} />
      <Button type="submit" variant="outline" disabled={!entry.trim() || room <= 0}><Plus aria-hidden="true" /> {t("Add")}</Button>
    </form>
    <Settings title={t("Paste a list")} summary={t("From your notes: each line becomes a wish")}>
      <FieldGroup>
        <TextField label={t("Your list")} hint={t("Bullets, numbers, and checkboxes are removed.")}>{(id, describedBy) => <Textarea id={id} rows={5} value={paste} onChange={event => setPaste(event.target.value)} placeholder={'- Audífonos\n- Libro de cocina\n- Taza navideña'} aria-describedby={describedBy} />}</TextField>
        <Button variant="outline" disabled={!pasted.length || room <= 0} onClick={() => { void add(pasted); setPaste(''); }}><Plus aria-hidden="true" /> {t('Add {n} wishes', { n: Math.min(pasted.length, Math.max(room, 0)) })}</Button>
        {pasted.length > room && <p className="text-xs text-muted-foreground">{t('Up to {n} wishes; the rest are left out.', { n: santaLimits.wishes })}</p>}
      </FieldGroup>
    </Settings>
    {error && <Problem title={t("Couldn’t save")}>{error}</Problem>}
  </div>;
}

/** Where to find the PIN, with a picture of the "Your PIN" panel (public/santa/pin-help-*.webp; retake it if that panel changes). */
function PinHelp() {
  const { t, locale } = useTranslation();
  return <details className="group rounded-xl border p-3 text-sm">
    <summary className="cursor-pointer font-medium">{t("Where’s my PIN?")}</summary>
    <div className="mt-3 flex flex-col gap-3">
      <p className="text-xs leading-5 text-muted-foreground">{t("On the device where you picked your name, open this Secret Santa, go to “Other device” and tap the eye next to “Your PIN”.")}</p>
      <img src={`/santa/pin-help-${locale}.webp`} width={720} height={818} alt={t("The “Other device” tab, with the eye button next to “Your PIN”.")} className="mx-auto h-auto w-full max-w-60 rounded-lg border" loading="lazy" />
    </div>
  </details>;
}

/** The person's PIN, for opening their gift on another device: hidden until asked for, editable, or replaced by a random one. */
function PinPanel({ token, initial }: { token: string; initial: string }) {
  const { t } = useTranslation();
  const message = useErrors();
  const [pin, setPin] = useState(initial), [shown, setShown] = useState(false), [editing, setEditing] = useState(false), [draft, setDraft] = useState(''), [status, setStatus] = useState(''), [error, setError] = useState('');
  async function save(next?: string) {
    setStatus(t("Saving…")); setError('');
    try { const result = await api<{ pin: string }>({ action: 'pin', token, ...(next ? { pin: next } : {}) }); setPin(result.pin); setShown(true); setEditing(false); setStatus(t("PIN updated")); }
    catch (err) { setStatus(''); setError(message((err as Error).message)); }
  }
  return <div className="flex flex-col gap-2">
    <div className="flex items-baseline justify-between gap-3"><p className="flex items-center gap-1.5 text-sm font-medium"><KeyRound aria-hidden="true" size={16} /> {t("Your PIN")}</p><span className="meta" aria-live="polite">{status}</span></div>
    <p className="text-xs leading-5 text-muted-foreground">{t("Open the invite there, tap your name and type this PIN.")}</p>
    {editing ? <div className="flex flex-wrap items-center gap-2">
      <InputOTP maxLength={4} pattern="^[0-9]*$" inputMode="numeric" autoFocus value={draft} aria-label={t("New 4-digit PIN")} onChange={setDraft} onComplete={(value: string) => save(value)}>
        <InputOTPGroup>{[0, 1, 2, 3].map(i => <InputOTPSlot key={i} index={i} className="size-11 text-base" />)}</InputOTPGroup>
      </InputOTP>
      <Button variant="ghost" size="icon" className="size-11" aria-label={t("Save PIN")} disabled={draft.length < 4} onClick={() => save(draft)}><Check aria-hidden="true" /></Button>
      <Button variant="ghost" size="icon" className="size-11" aria-label={t("Cancel")} onClick={() => setEditing(false)}><X aria-hidden="true" /></Button>
    </div> : <div className="flex items-center gap-1">
      <span className="min-w-[5ch] font-mono text-2xl tracking-[0.3em] tabular-nums" aria-label={shown ? undefined : t("PIN hidden")}>{shown ? pin : '••••'}</span>
      <Button variant="ghost" size="icon" className="size-11" aria-label={shown ? t("Hide PIN") : t("Show PIN")} aria-pressed={shown} onClick={() => setShown(!shown)}>{shown ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}</Button>
      <Button variant="ghost" size="icon" className="size-11" aria-label={t("Edit PIN")} onClick={() => { setDraft(''); setEditing(true); setStatus(''); }}><Pencil aria-hidden="true" /></Button>
      <Button variant="ghost" size="icon" className="size-11" aria-label={t("New random PIN")} onClick={() => save()}><RefreshCw aria-hidden="true" /></Button>
    </div>}
    {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
  </div>;
}

function Participant({ token, forget }: { token: string; forget: () => void }) {
  const { t, locale } = useTranslation();
  const message = useErrors();
  const [data, setData] = useState<Me | null>(null), [error, setError] = useState('');
  // The unwrapping plays once; later visits start hidden, so opening the link in front of others doesn't give it away.
  const seenKey = `santa-seen:${token}`;
  const [view, setView] = useState<'new' | 'shown' | 'hidden'>(() => { try { return localStorage.getItem(seenKey) ? 'hidden' : 'new'; } catch { return 'new'; } });
  const open = view === 'shown';
  const gift = useRef<HTMLDivElement>(null);
  const [section, setSection] = useState<'gift' | 'wishes' | 'devices'>('gift');
  // A short guided tour of the three sections: once per browser on the first visit, and again from "Take the tour".
  const tour = async () => {
    const { driver } = await import('driver.js');
    const go = (id: 'gift' | 'wishes' | 'devices') => () => setSection(id);
    const tab = (id: string) => () => document.getElementById(`santa-tab-${id}`) as Element;
    driver({
      popoverClass: 'santa-tour', showProgress: true, animate: !matchMedia('(prefers-reduced-motion: reduce)').matches, stageRadius: 10,
      progressText: t("{{current}} of {{total}}"), nextBtnText: t("Next"), prevBtnText: t("Back"), doneBtnText: t("Got it"), closeBtnLabel: t("Close tutorial"),
      onDestroyed: () => { try { localStorage.setItem('santa-tour-seen', '1'); } catch { /* private mode: it may show again */ } },
      steps: [
        { element: '#santa-details', popover: { title: t("About the event"), description: t("Its name, budget and exchange date, the same for everyone in the group.") } },
        { element: tab('gift'), onHighlightStarted: go('gift'), popover: { title: t("Who I give to"), description: t("Open your gift here to see who you give to, and their wish list. Do it where nobody can see your screen.") } },
        { element: tab('wishes'), onHighlightStarted: go('wishes'), popover: { title: t("My wishes"), description: t("Add what you’d like, with links if you want. Your Secret Santa sees this list; drag to put your favorite first.") } },
        { element: tab('devices'), onHighlightStarted: go('devices'), popover: { title: t("Other device"), description: t("Your PIN and personal link, to open your gift on another phone or computer.") } },
      ],
      onDestroyStarted: (_element, _step, { driver: tourDriver }) => { setSection('gift'); tourDriver.destroy(); },
    }).drive();
  };
  useEffect(() => { api<Me>({ action: 'me', token }).then(setData).catch(err => setError(err.message)); }, [token]);
  // Leaving the tab hides who you give to, so it isn't on screen when you come back in front of others.
  // Coming back refreshes quietly, so new wishes show without a reload.
  useEffect(() => {
    const onVisibility = () => {
      if (document.hidden) setView(current => (current === 'shown' ? 'hidden' : current));
      else api<Me>({ action: 'me', token }).then(setData).catch(() => { /* keep what is on screen; a reload shows any error */ });
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, [token]);
  // First visit in this browser: start the tour once, after the view is on screen. The ref keeps re-renders
  // (each step switches tabs) from starting a second tour.
  const autoTour = useRef(false);
  useEffect(() => {
    if (!data || autoTour.current) return;
    autoTour.current = true;
    let seen = true;
    try { seen = !!localStorage.getItem('santa-tour-seen'); } catch { /* storage blocked: skip the automatic tour */ }
    if (!seen) setTimeout(() => void tour(), 400);
  });
  if (error) return <Single><Problem title={t("Can’t open your gift")}>{error === 'not_found' ? t("Your access to this Secret Santa ended: the organizer may have freed your name, changed the people, or deleted it.") : message(error)}</Problem>{error === 'not_found' && <Button variant="outline" className="mt-4 self-start" onClick={forget}>{t("Pick my name again")}</Button>}</Single>;
  if (!data) return <SantaSkeleton />;
  // The left column lists the sections (tabs on small screens); the wide column shows the one picked. Every section stays
  // mounted, so a half-typed wish or a PIN being edited survives switching.
  const sections = [
    { id: 'gift', icon: GiftIcon, label: t("Who I give to") },
    { id: 'wishes', icon: ScrollText, label: t("My wishes"), meta: String(data.me.wishes.length) },
    { id: 'devices', icon: MonitorSmartphone, label: t("Other device") },
  ] as const;
  const pick = (id: typeof section) => { setSection(id); requestAnimationFrame(() => document.getElementById(`santa-tab-${id}`)?.focus()); };
  return <div className="tool-workspace">
    <aside className="tool-pane-inputs" aria-label={t("Details")}>
      <div id="santa-details"><Details info={data} locale={locale} /></div>
      <div role="tablist" aria-label={t("Sections")} aria-orientation="vertical" className="grid grid-cols-3 gap-1 lg:flex lg:flex-col"
        onKeyDown={event => { const order = sections.map(item => item.id), at = order.indexOf(section), step = ['ArrowDown', 'ArrowRight'].includes(event.key) ? 1 : ['ArrowUp', 'ArrowLeft'].includes(event.key) ? -1 : 0; if (!step) return; event.preventDefault(); pick(order[(at + step + order.length) % order.length]); }}>
        {sections.map(item => <button key={item.id} id={`santa-tab-${item.id}`} type="button" role="tab" aria-selected={section === item.id} aria-controls={`santa-panel-${item.id}`} tabIndex={section === item.id ? 0 : -1} onClick={() => setSection(item.id)}
          className="flex min-h-14 flex-col items-center justify-center gap-1 rounded-lg px-1 py-2 text-center text-xs font-medium text-muted-foreground outline-none transition-colors hover:bg-background/70 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring aria-selected:bg-background aria-selected:text-foreground aria-selected:shadow-sm lg:min-h-11 lg:w-full lg:flex-row lg:gap-2 lg:px-3 lg:text-left lg:text-sm">
          <item.icon aria-hidden="true" size={16} className="shrink-0" /><span className="lg:flex-1">{item.label}{'meta' in item && <span className="meta ml-1 tabular-nums lg:float-right">{item.meta}</span>}</span>
        </button>)}
      </div>
      <Button variant="ghost" size="sm" className="-ml-2.5 h-11 self-start text-muted-foreground sm:h-8" onClick={() => void tour()}><Compass aria-hidden="true" /> {t("Take the tour")}</Button>
    </aside>
    <section className="tool-pane-result" aria-label={sections.find(item => item.id === section)?.label}>
      <div id="santa-panel-gift" role="tabpanel" aria-labelledby="santa-tab-gift" hidden={section !== 'gift'}>
        {!data.receiver ? <Problem title={t("No assignment yet")}>{t("Ask the organizer to draw again.")}</Problem>
          : <div className="flex flex-col items-center gap-6 text-center">
            <div ref={gift} className="pt-6"><Gift open={open} className="h-40 w-40" /></div>
            {view === 'new' ? <div className="flex max-w-md flex-col items-center gap-4"><h2 className="text-xl font-medium tracking-tight">{t('Hi, {name}', { name: data.me.name })}</h2><p className="leading-7 text-muted-foreground">{t("Your gift is ready. Open it somewhere nobody can see your screen.")}</p><Button size="lg" onClick={() => { setView('shown'); try { localStorage.setItem(seenKey, '1'); } catch { /* private mode: the unwrapping plays again next time */ } celebrate(gift.current); }}><GiftIcon aria-hidden="true" /> {t("See who I give to")}</Button></div>
              : <div className="gift-reveal flex w-full max-w-md flex-col items-center gap-5">
                <Receiver person={open ? data.receiver : decoy(data.receiver.wishes.length)} hidden={!open} />
                <Button variant={open ? 'outline' : 'default'} onClick={() => setView(open ? 'hidden' : 'shown')}>{open ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />} {open ? t("Hide") : t("Show")}</Button>
              </div>}
          </div>}
      </div>
      <div id="santa-panel-wishes" role="tabpanel" aria-labelledby="santa-tab-wishes" hidden={section !== 'wishes'} className="max-w-2xl">
        <Wishes token={token} initial={data.me.wishes} initialPreviews={data.me.previews} onSaved={wishes => setData(current => current && ({ ...current, me: { ...current.me, wishes } }))} />
      </div>
      {/* Two ways in from another device: the PIN (no copying needed) first, then the personal link. */}
      <div id="santa-panel-devices" role="tabpanel" aria-labelledby="santa-tab-devices" hidden={section !== 'devices'} className="max-w-2xl">
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-1"><h2 className="flex items-center gap-1.5 font-medium"><MonitorSmartphone aria-hidden="true" size={16} /> {t("Open it on another device")}</h2>
            <p className="text-sm leading-6 text-muted-foreground">{t('You are {name}. Your access is saved in this browser. On another phone or computer, use either of these:', { name: data.me.name })}</p></div>
          <div className="grid gap-3 @xl:grid-cols-2">
            <div className="rounded-xl border p-4"><PinPanel token={token} initial={data.me.pin} /></div>
            <div className="flex flex-col gap-2 rounded-xl border p-4">
              <p className="flex items-center gap-1.5 text-sm font-medium"><Link2 aria-hidden="true" size={16} /> {t("Your personal link")}</p>
              <p className="text-xs leading-5 text-muted-foreground">{t("Open it on the other device and you’re in. Don’t share it: it shows who you give to.")}</p>
              <ShareLink url={link(`p=${token}`)} label={t("Copy my personal link")} />
            </div>
          </div>
        </div>
      </div>
    </section>
  </div>;
}

// Hidden view: the blur covers made-up content of the same shape, never the real name or wishes.
const decoyWishes = ['A surprise gift', 'Something handmade for the holidays', 'A good book'];
const decoy = (count: number) => ({ name: 'Santa Claus', wishes: Array.from({ length: count }, (_, i) => decoyWishes[i % decoyWishes.length]) });

function Receiver({ person, hidden }: { person: WishList; hidden: boolean }) {
  const { t } = useTranslation();
  const blur = hidden ? 'pointer-events-none select-none blur-md' : '';
  return <>
    <div><p className="meta">{t("You give a gift to")}</p><p className={`result-value mt-1 ${blur}`} aria-hidden={hidden || undefined}>{person.name}</p><p className="text-xs text-muted-foreground">{t("Keep it secret.")}</p></div>
    <div className={`w-full rounded-2xl border p-5 text-left ${blur}`} aria-hidden={hidden || undefined}><h3 className="font-medium">{t('{name}’s wish list', { name: person.name })}</h3>
      {person.wishes.length ? <ul className="mt-3 flex flex-col gap-1">{person.wishes.map((wish, i) => <li key={i} className="flex items-start gap-2 py-2 text-sm"><GiftIcon aria-hidden="true" className="festive-accent mt-0.5 shrink-0" size={16} /><span className="min-w-0 flex-1 break-words"><WishText wish={wish} previews={person.previews} /></span></li>)}</ul>
        : <p className="mt-2 text-sm text-muted-foreground">{t('{name} hasn’t added wishes yet. Check back later.', { name: person.name })}</p>}</div>
  </>;
}

/** Shown while a link's view loads: a Christmas character that keeps changing, and no actions that don't apply yet. */
function SantaSkeleton() {
  const { t } = useTranslation();
  return <div className="tool-workspace" role="status" aria-busy="true">
    <section className="tool-pane-result flex min-h-96 flex-col items-center justify-center gap-3 lg:col-span-full"><SantaLoader className="size-44" /><p className="meta">{t("Loading…")}</p></section>
  </div>;
}

const Single = ({ children }: { children: ReactNode }) => <div className="tool-workspace"><section className="tool-pane-result flex flex-col lg:col-span-full"><div className="flex max-w-prose flex-col">{children}<a className="text-link mt-6 text-sm" href={location.pathname}>{useTranslation().t("Start a new Secret Santa")}</a></div></section></div>;

function SecretSantaContent() {
  const store = useSecretSantaStore;
  const { values, set } = store();
  const [hash, setHash] = useState<string | null>(null);
  // The view is picked only after this browser's saved Secret Santas are read, so someone who already picked a name
  // never sees "Who are you?" first.
  useEffect(() => {
    const read = () => setHash(location.hash.slice(1));
    void Promise.resolve(store.persist.rehydrate()).then(read);
    addEventListener('hashchange', read);
    return () => removeEventListener('hashchange', read);
  }, [store]);
  const addRoom = useCallback((room: SantaRoom) => set('rooms', rooms => {
    const existing = rooms.find(item => item.group === room.group);
    const merged = { group: room.group, title: room.title || existing?.title || '', admin: room.admin || existing?.admin || '', token: room.token || existing?.token || '' };
    return [merged, ...rooms.filter(item => item.group !== room.group)].slice(0, 20);
  }), [set]);
  const [kind, value] = (hash ?? '').split(/=(.*)/s);
  // A personal link (#p=token) is saved, then the address bar shows only the group, so the token isn't left on screen.
  useEffect(() => {
    if (kind !== 'p' || !value) return;
    api<Me>({ action: 'me', token: value }).then(me => { addRoom({ group: me.group, title: me.name, admin: '', token: value }); history.replaceState(null, '', `#g=${me.group}`); setHash(`g=${me.group}`); }).catch(() => setHash('g=missing'));
  }, [kind, value, addRoom]);
  // The server renders the form (the page without a link). With a link, an inline script on the page marks <html>
  // with data-santa-link before anything paints, so a skeleton shows instead until the link's view is ready.
  const home = () => <Home draft={values} set={set as Parameters<typeof GroupForm>[0]['set']} rooms={values.rooms} addRoom={addRoom} reset={() => { set('names', ''); set('group', ''); set('budgetAmount', ''); set('date', ''); set('message', ''); set('exclusions', []); }} />;
  let view: ReactNode;
  if (hash === null) view = <><div className="contents [[data-santa-link]_&]:hidden">{home()}</div><div className="hidden [[data-santa-link]_&]:contents"><SantaSkeleton /></div></>;
  else if (!kind || !value) view = home();
  else if (kind === 'a') view = <Organizer key={value} admin={value} addRoom={addRoom} removeRoom={group => set('rooms', rooms => rooms.filter(item => item.group !== group))} />;
  else if (kind === 'g') {
    const room = values.rooms.find(item => item.group === value);
    view = room?.token ? <Participant key={room.token} token={room.token} forget={() => set('rooms', rooms => rooms.map(item => item.group === value ? { ...item, token: '' } : item))} /> : <Join key={value} group={value} addRoom={addRoom} />;
  } else view = <SantaSkeleton />;
  return <>{hash !== null && <Snowfall />}{view}</>;
}

export default function SecretSanta({ locale = 'en' }: { locale?: Locale }) {
  return <LocaleProvider locale={locale}><SecretSantaContent /></LocaleProvider>;
}
