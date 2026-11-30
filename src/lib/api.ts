import type { Group, Member, PairingOption, Unplaced } from './pairing';

export interface Profile {
  id: string;
  email: string;
  name: string;
  is_driver: boolean;
  updated_at?: string;
}

export interface AvailabilityRow {
  user_id: string;
  slots: number[];
  updated_at: string;
}

export interface SavedPairingData {
  groups: Group[];
  unplaced: Unplaced[];
  placedCount: number;
  lessonCount: number;
  score: number;
  names: Record<string, string>;
  emails: Record<string, string>;
}

export interface SavedPairing {
  id: number;
  created_at: string;
  created_by: string | null;
  label: string | null;
  is_selected: boolean;
  data: SavedPairingData;
}

export interface CoachRow {
  slots: number[];
  updated_at: string;
  updated_by: string | null;
}

export interface RosterEntry extends Profile {
  slots: number[];
  availability_updated_at: string | null;
}

// ---------------- Google Script Configuration ----------------

const STORAGE_URL_KEY = 'cal_equestrian_script_url';
const LOCAL_DATA_KEY = 'cal_equestrian_local_data';

export function getGoogleScriptUrl(): string {
  const custom = localStorage.getItem(STORAGE_URL_KEY);
  if (custom && custom.trim()) return custom.trim();
  const envUrl = (import.meta.env.VITE_GOOGLE_SCRIPT_URL as string | undefined)?.trim();
  return envUrl || '';
}

export function setGoogleScriptUrl(url: string) {
  if (!url || !url.trim()) {
    localStorage.removeItem(STORAGE_URL_KEY);
  } else {
    localStorage.setItem(STORAGE_URL_KEY, url.trim());
  }
}

export const isConfigured = Boolean(getGoogleScriptUrl());

// ---------------- Local Fallback Storage ----------------

interface LocalStore {
  roster: RosterEntry[];
  coach: CoachRow;
  pairings: SavedPairing[];
}

function getLocalStore(): LocalStore {
  try {
    const raw = localStorage.getItem(LOCAL_DATA_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // fallback
  }
  return {
    roster: [],
    coach: { slots: [], updated_at: '', updated_by: null },
    pairings: [],
  };
}

function saveLocalStore(store: LocalStore) {
  localStorage.setItem(LOCAL_DATA_KEY, JSON.stringify(store));
}

// ---------------- Transport ----------------

async function postToScript(body: Record<string, unknown>): Promise<{ ok: boolean; [key: string]: unknown }> {
  const url = getGoogleScriptUrl();
  if (!url) {
    return handleLocalPost(body);
  }

  // Use text/plain body without Content-Type header to bypass CORS preflight
  const res = await fetch(url, {
    method: 'POST',
    body: JSON.stringify(body),
  });
  const data = await res.json();
  if (!data.ok) throw new Error(data.error || 'Server error occurred');
  return data;
}

async function getFromScript(action = 'all'): Promise<{ ok: boolean; [key: string]: unknown }> {
  const url = getGoogleScriptUrl();
  if (!url) {
    return handleLocalGet(action);
  }

  const u = new URL(url);
  u.searchParams.set('action', action);
  u.searchParams.set('_t', Date.now().toString()); // Cache busting

  const res = await fetch(u.toString());
  const data = await res.json();
  if (!data.ok) throw new Error(data.error || 'Failed to fetch data');
  return data;
}

function handleLocalGet(_action: string) {
  const store = getLocalStore();
  return {
    ok: true,
    roster: store.roster,
    coach: store.coach,
    pairings: store.pairings,
  };
}

function handleLocalPost(body: Record<string, unknown>) {
  const store = getLocalStore();
  const action = body.action as string;

  if (action === 'saveAvailability') {
    const email = String(body.email || '').trim().toLowerCase();
    const name = String(body.name || '').trim();
    const isDriver = Boolean(body.is_driver);
    const slots = (body.slots as number[]) || [];
    const now = new Date().toISOString();

    const idx = store.roster.findIndex((r) => r.email.toLowerCase() === email);
    if (idx >= 0) {
      store.roster[idx] = {
        ...store.roster[idx],
        name: name || store.roster[idx].name,
        is_driver: body.is_driver !== undefined ? isDriver : store.roster[idx].is_driver,
        slots,
        updated_at: now,
        availability_updated_at: now,
      };
    } else {
      store.roster.push({
        id: 'm_' + Date.now(),
        name,
        email,
        is_driver: isDriver,
        slots,
        updated_at: now,
        availability_updated_at: now,
      });
    }
    saveLocalStore(store);
    return { ok: true };
  }

  if (action === 'saveCoach') {
    store.coach = {
      slots: (body.slots as number[]) || [],
      updated_at: new Date().toISOString(),
      updated_by: String(body.updated_by || 'admin'),
    };
    saveLocalStore(store);
    return { ok: true };
  }

  if (action === 'toggleDriver') {
    const email = String(body.email || '').toLowerCase();
    const id = String(body.id || '');
    const idx = store.roster.findIndex((r) => r.email.toLowerCase() === email || r.id === id);
    if (idx >= 0) {
      store.roster[idx].is_driver = Boolean(body.is_driver);
      saveLocalStore(store);
      return { ok: true };
    }
  }

  if (action === 'deleteMember') {
    const email = String(body.email || '').toLowerCase();
    const id = String(body.id || '');
    store.roster = store.roster.filter((r) => r.email.toLowerCase() !== email && r.id !== id);
    saveLocalStore(store);
    return { ok: true };
  }

  if (action === 'savePairing') {
    const id = Date.now();
    const select = Boolean(body.select);
    if (select) {
      store.pairings.forEach((p) => (p.is_selected = false));
    }
    store.pairings.unshift({
      id,
      created_at: new Date().toISOString(),
      created_by: String(body.email || 'admin'),
      label: String(body.label || 'Saved Pairing'),
      is_selected: select,
      data: body.data as SavedPairingData,
    });
    saveLocalStore(store);
    return { ok: true };
  }

  if (action === 'selectPairing') {
    const id = Number(body.id);
    store.pairings.forEach((p) => {
      p.is_selected = p.id === id;
    });
    saveLocalStore(store);
    return { ok: true };
  }

  if (action === 'deletePairing') {
    const id = Number(body.id);
    store.pairings = store.pairings.filter((p) => p.id !== id);
    saveLocalStore(store);
    return { ok: true };
  }

  if (action === 'resetSemester') {
    store.roster.forEach((r) => {
      r.slots = [];
      r.availability_updated_at = null;
    });
    store.coach = { slots: [], updated_at: new Date().toISOString(), updated_by: null };
    store.pairings.forEach((p) => (p.is_selected = false));
    saveLocalStore(store);
    return { ok: true };
  }

  return { ok: true };
}

// ---------------- Public Application API ----------------

export async function getRoster(): Promise<RosterEntry[]> {
  const data = await getFromScript('roster');
  return (data.roster as RosterEntry[]) || [];
}

export async function getCoach(): Promise<CoachRow> {
  const data = await getFromScript('coach');
  return (data.coach as CoachRow) || { slots: [], updated_at: '', updated_by: null };
}

export async function saveCoach(slots: number[], email = 'admin') {
  await postToScript({ action: 'saveCoach', slots, updated_by: email });
}

export async function saveMyAvailability(data: {
  name: string;
  email: string;
  is_driver: boolean;
  slots: number[];
}): Promise<{ slots: number[]; updated_at: string }> {
  await postToScript({
    action: 'saveAvailability',
    name: data.name,
    email: data.email,
    is_driver: data.is_driver,
    slots: data.slots,
  });
  return { slots: data.slots, updated_at: new Date().toISOString() };
}

export async function getMyAvailability(email: string): Promise<AvailabilityRow | null> {
  const roster = await getRoster();
  const entry = roster.find((r) => r.email.toLowerCase() === email.trim().toLowerCase());
  if (!entry) return null;
  return {
    user_id: entry.id,
    slots: entry.slots,
    updated_at: entry.availability_updated_at || entry.updated_at || new Date().toISOString(),
  };
}

export async function adminUpdateProfile(idOrEmail: string, patch: Partial<Pick<Profile, 'name' | 'is_driver'>>) {
  if (patch.is_driver !== undefined) {
    await postToScript({ action: 'toggleDriver', email: idOrEmail, id: idOrEmail, is_driver: patch.is_driver });
  }
}

export async function adminDeleteProfile(idOrEmail: string) {
  await postToScript({ action: 'deleteMember', email: idOrEmail, id: idOrEmail });
}

export async function listPairings(): Promise<SavedPairing[]> {
  const data = await getFromScript('pairings');
  return (data.pairings as SavedPairing[]) || [];
}

export async function savePairing(label: string, data: SavedPairingData, email: string, select: boolean) {
  await postToScript({ action: 'savePairing', label, data, email, select });
}

export async function selectPairing(id: number) {
  await postToScript({ action: 'selectPairing', id });
}

export async function deletePairing(id: number) {
  await postToScript({ action: 'deletePairing', id });
}

export async function resetSemester() {
  await postToScript({ action: 'resetSemester' });
}

export function rosterToMembers(roster: RosterEntry[]): Member[] {
  return roster.map((r) => ({ id: r.id || r.email, name: r.name, isDriver: r.is_driver, slots: r.slots }));
}

export function toSavedData(
  option: Pick<PairingOption, 'groups' | 'unplaced' | 'placedCount' | 'lessonCount' | 'score'>,
  roster: RosterEntry[],
): SavedPairingData {
  const names: Record<string, string> = {};
  const emails: Record<string, string> = {};
  roster.forEach((r) => {
    const key = r.id || r.email;
    names[key] = r.name;
    emails[key] = r.email;
  });
  return {
    groups: option.groups,
    unplaced: option.unplaced,
    placedCount: option.placedCount,
    lessonCount: option.lessonCount,
    score: option.score,
    names,
    emails,
  };
}
