import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { useEffect } from 'react';
import { stripePresets, mxPaymentPresets, employmentSubsidy2026, socialSecurity2026, type Currency, type RadarPlan, type FeeConfig, type MxPaymentPlan } from '@portfolio/calculators';
export type Draft = Record<keyof FeeConfig, string>;
export function feeDefaults(currency: Currency, plan: RadarPlan): Draft {
  const p = stripePresets[currency];
  return { percent: String(p.percent), fixed: String(p.fixed), radar: String(p.radar[plan]), international: String(p.international), conversion: String(p.conversion), tax: String(p.tax), extra: '0' };
}
export const stripeDefaults = () => ({ currency: 'MXN' as Currency, plan: 'lite' as RadarPlan, draft: feeDefaults('MXN', 'lite'), international: false, conversion: false, mode: 'charge', amount: '1000' });
export type PaymentDraft = { percent: string; fixed: string; msi: string; tax: string };
export function paymentDraft(provider: MxPaymentPlan): PaymentDraft {
  const p = mxPaymentPresets[provider];
  return { percent: String(p.percent), fixed: String(p.fixed), msi: '0', tax: '16' };
}
export const paymentDefaults = (provider: MxPaymentPlan) => ({ provider, term: '0', draft: paymentDraft(provider), mode: 'charge', amount: '1000' });
export const loanDefaults = (home: boolean) => ({ mode: 'payment' as 'payment' | 'power', price: home ? '2500000' : '450000', budget: home ? '20000' : '8000', currency: 'MXN', down: '20', downType: 'percent' as 'percent' | 'cash', tradeIn: '0', rate: home ? '10.5' : '12', months: home ? '240' : '60', showSchedule: false, deposits: [] as { id: number; month: string; amount: string }[], strategy: 'term' as 'term' | 'payment' });
export const savingsDefaults = () => ({ currency: 'MXN', initial: '10000', monthly: '2000', rate: '10', years: '10', compounding: '12' as '1' | '12' | '365', showTable: false });
export const isrDefaults = () => ({ salary: '20000', subsidy: String(employmentSubsidy2026.amount), cap: String(employmentSubsidy2026.cap), uma: String(socialSecurity2026.uma), minimumWage: String(socialSecurity2026.minimumWage), integration: String(socialSecurity2026.integration), riskPremium: String(socialSecurity2026.riskPremium) });
export const resicoDefaults = () => ({ income: '40000', companies: '0', retention: '1.25' });
export const imageDefaults = () => ({ imageFormat: 'image/webp', imageQuality: '80', imageMaxSide: '0' });
export const videoDefaults = () => ({ videoFormat: 'mp4', videoQuality: 'medium', videoMaxSide: '0', mute: false });
// Secret Santa keeps the organizer's draft and, per group, the access tokens this browser holds (the draw itself lives on the server).
export type SantaRoom = { group: string; title: string; admin: string; token: string };
export type SantaExclusion = { id: number; people: string[] };
export const santaDefaults = () => ({ names: '', group: '', budgetAmount: '', budgetCurrency: 'MXN', date: '', message: '', exclusions: [] as SantaExclusion[], rooms: [] as SantaRoom[] });
export const upscaleDefaults = () => ({ upscaleModel: 'fast' as 'fast' | 'quality', upscaleScale: '2' as '1' | '2' | '4' });
type Update<T> = T | ((previous: T) => T);
// Persist inputs only. Derived results are recomputed; each tool has its own key.
function calculatorStore<T extends object>(name: string, defaults: () => T) {
  return create(persist<{ values: T; set: <K extends keyof T>(key: K, value: Update<T[K]>) => void; reset: () => void }>((set) => ({
    values: defaults(),
    set: (key, value) => set(state => ({ values: { ...state.values, [key]: typeof value === 'function' ? (value as (previous: T[typeof key]) => T[typeof key])(state.values[key]) : value } })),
    reset: () => set({ values: defaults() }),
  }), {
    name, version: 1, storage: createJSONStorage(() => ({
      getItem: (key: string) => { try { return localStorage.getItem(key); } catch { return null; } },
      setItem: (key: string, value: string) => { try { localStorage.setItem(key, value); } catch { /* Keep the calculator usable when storage is unavailable. */ } },
      removeItem: (key: string) => { try { localStorage.removeItem(key); } catch {} },
    })), skipHydration: true,
    partialize: state => ({ values: state.values }) as typeof state,
    merge: (persisted, current) => {
      const saved = (persisted as { values?: unknown } | null)?.values;
      if (!saved || typeof saved !== 'object' || Array.isArray(saved)) return current;
      const base = defaults();
      // Discard malformed shapes rather than letting storage break a calculator.
      for (const key of Object.keys(base) as (keyof T)[]) {
        // Inputs added after a draft was saved fall back to their defaults.
        if (!(key in saved)) continue;
        const value = (saved as T)[key];
        if (typeof value !== typeof base[key] || Array.isArray(value) !== Array.isArray(base[key])) return current;
        if (typeof base[key] === 'object' && value === null) return current;
        if (value !== null && typeof value === 'object' && !Array.isArray(value)) {
          for (const child of Object.keys(base[key] as object)) if (typeof (value as Record<string, unknown>)[child] !== 'string') return current;
        }
      }
      const selections = saved as Record<string, unknown>;
      const choices: Record<string, string[]> = { currency: ['MXN', 'USD'], plan: ['lite', 'standard', 'plus', 'pro'], mode: ['charge', 'receive'].includes(String((base as Record<string, unknown>).mode)) ? ['charge', 'receive'] : ['payment', 'power'], provider: Object.keys(mxPaymentPresets), term: ['0', '3', '6', '9', '12', '18', '24'], downType: ['percent', 'cash'], strategy: ['term', 'payment'], compounding: ['1', '12', '365'], imageFormat: ['image/webp', 'image/jpeg', 'image/png', 'image/avif'], imageMaxSide: ['0', '3840', '2560', '1920', '1280', '800'], videoFormat: ['mp4', 'webm'], videoQuality: ['low', 'medium', 'high'], videoMaxSide: ['0', '1920', '1280', '854'], budgetCurrency: ['MXN', 'USD', 'EUR'], upscaleModel: ['fast', 'quality'], upscaleScale: ['1', '2', '4'] };
      for (const [key, allowed] of Object.entries(choices)) if (key in base && key in selections && !allowed.includes(String(selections[key]))) return current;
      const deposits = (saved as { deposits?: unknown[] }).deposits;
      if (deposits?.some(item => !item || typeof item !== 'object' || typeof (item as {id?:unknown}).id !== 'number' || typeof (item as {month?:unknown}).month !== 'string' || typeof (item as {amount?:unknown}).amount !== 'string')) return current;
      const lists = saved as { exclusions?: unknown[]; rooms?: unknown[] };
      // Secret Santa exclusions were pairs ({ a, b }); they are groups of 2 or more now.
      if (lists.exclusions) lists.exclusions = lists.exclusions.map(item => item && typeof item === 'object' && 'a' in item && 'b' in item ? { id: (item as { id?: unknown }).id, people: [(item as { a: unknown }).a, (item as { b: unknown }).b] } : item);
      if (lists.exclusions?.some(item => !item || typeof item !== 'object' || typeof (item as {id?:unknown}).id !== 'number' || !Array.isArray((item as {people?:unknown}).people) || (item as {people:unknown[]}).people.some(name => typeof name !== 'string'))) return current;
      if (lists.rooms?.some(item => !item || typeof item !== 'object' || ['group', 'title', 'admin', 'token'].some(field => typeof (item as Record<string, unknown>)[field] !== 'string'))) return current;
      return { ...current, values: Object.fromEntries(Object.keys(base).map(key => [key, key in saved ? (saved as Record<string, unknown>)[key] : base[key as keyof T]])) as T };
    },
  }));
}
export const useStripeStore = calculatorStore('chermdev:calculator:stripe:v1', stripeDefaults);
export const useMercadoPagoStore = calculatorStore('chermdev:calculator:mercadopago:v1', () => paymentDefaults('mp-point'));
export const useClipStore = calculatorStore('chermdev:calculator:clip:v1', () => paymentDefaults('clip'));
export const useAutoStore = calculatorStore('chermdev:calculator:auto:v1', () => loanDefaults(false));
export const useMortgageStore = calculatorStore('chermdev:calculator:mortgage:v1', () => loanDefaults(true));
export const useSavingsStore = calculatorStore('chermdev:calculator:savings:v1', savingsDefaults);
export const useIsrStore = calculatorStore('chermdev:calculator:isr:v1', isrDefaults);
export const useResicoStore = calculatorStore('chermdev:calculator:resico:v1', resicoDefaults);
export const useImageStore = calculatorStore('chermdev:tool:image:v1', imageDefaults);
export const useVideoStore = calculatorStore('chermdev:tool:video:v1', videoDefaults);
export const useSecretSantaStore = calculatorStore('chermdev:tool:secret-santa:v2', santaDefaults);
export const useUpscaleStore = calculatorStore('chermdev:tool:upscale:v1', upscaleDefaults);
export function useHydrateCalculator(store: { persist: { rehydrate: () => unknown } }) {
  useEffect(() => { void store.persist.rehydrate(); }, [store]);
}
