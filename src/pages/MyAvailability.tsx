import { useEffect, useMemo, useState } from 'react';
import Grid from '../components/Grid';
import { getCoach, getMyAvailability, saveMyAvailability } from '../lib/api';

const sameSet = (a: Set<number>, b: Set<number>) => a.size === b.size && [...a].every((x) => b.has(x));

const PROFILE_KEY = 'cal_rider_profile';

interface RiderProfile {
  name: string;
  email: string;
  is_driver: boolean;
}

function loadSavedProfile(): RiderProfile {
  try {
    const raw = localStorage.getItem(PROFILE_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // fallback
  }
  return { name: '', email: '', is_driver: false };
}

export default function MyAvailability() {
  const [profile, setProfile] = useState<RiderProfile>(loadSavedProfile);
  const [saved, setSaved] = useState<Set<number>>(new Set());
  const [draft, setDraft] = useState<Set<number>>(new Set());
  const [updatedAt, setUpdatedAt] = useState<string | null>(null);
  const [coach, setCoach] = useState<Set<number>>(new Set());
  const [showCoach, setShowCoach] = useState(false);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  // Load coach hours on mount
  useEffect(() => {
    getCoach()
      .then((c) => setCoach(new Set(c.slots)))
      .catch(() => {});
  }, []);

  // Fetch member's existing slots when email is entered
  const loadMemberData = async (email: string) => {
    if (!email || !email.includes('@')) return;
    setLoading(true);
    try {
      const row = await getMyAvailability(email);
      if (row && row.slots) {
        const s = new Set(row.slots);
        setSaved(s);
        setDraft(new Set(s));
        setUpdatedAt(row.updated_at);
      }
    } catch {
      // not found or offline
    }
    setLoading(false);
  };

  useEffect(() => {
    if (profile.email) {
      void loadMemberData(profile.email);
    }
  }, []);

  const dirty = useMemo(() => !sameSet(saved, draft), [saved, draft]);

  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => {
      if (dirty) e.preventDefault();
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  const save = async () => {
    if (!profile.name.trim() || !profile.email.trim()) {
      setMsg({ ok: false, text: 'Please enter your name and email above before saving.' });
      return;
    }
    setBusy(true);
    setMsg(null);
    try {
      localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
      const res = await saveMyAvailability({
        name: profile.name.trim(),
        email: profile.email.trim().toLowerCase(),
        is_driver: profile.is_driver,
        slots: [...draft].sort((a, b) => a - b),
      });
      setSaved(new Set(res.slots));
      setUpdatedAt(res.updated_at);
      setMsg({ ok: true, text: 'Availability saved successfully! You can come back and update it anytime.' });
    } catch (e) {
      setMsg({ ok: false, text: (e as Error).message });
    }
    setBusy(false);
  };

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>My weekly availability</h1>
          <p className="muted">Enter your details and color in the hours you are free each week.</p>
        </div>
        <div className="status">
          {dirty ? (
            <span className="pill warn">Unsaved changes</span>
          ) : updatedAt ? (
            <span className="pill ok">Saved {new Date(updatedAt).toLocaleString()}</span>
          ) : (
            <span className="pill">Not submitted yet</span>
          )}
        </div>
      </div>

      <div className="card" style={{ marginBottom: '1.2rem' }}>
        <div style={{ display: 'flex', gap: '1.2rem', flexWrap: 'wrap', alignItems: 'center' }}>
          <label style={{ flex: 1, minWidth: '220px' }}>
            Your full name
            <input
              required
              placeholder="e.g. Isabelle Qian"
              value={profile.name}
              onChange={(e) => setProfile({ ...profile, name: e.target.value })}
            />
          </label>
          <label style={{ flex: 1, minWidth: '220px' }}>
            Your email
            <input
              required
              type="email"
              placeholder="you@berkeley.edu"
              value={profile.email}
              onChange={(e) => setProfile({ ...profile, email: e.target.value })}
              onBlur={() => loadMemberData(profile.email)}
            />
          </label>
          <div style={{ minWidth: '200px' }}>
            <span style={{ display: 'block', fontWeight: 600, fontSize: '0.9rem', marginBottom: '0.4rem' }}>
              Driving to lessons
            </span>
            <label className="check" style={{ cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={profile.is_driver}
                onChange={(e) => setProfile({ ...profile, is_driver: e.target.checked })}
              />
              Yes, I am a <b>driver</b> (can drive up to 3 teammates)
            </label>
          </div>
        </div>
      </div>

      <div className="card tip">
        Click or drag to color every time you are free. A lesson is 1 hour, and you need to be free for 1 hour of travel
        before and after it, so a lesson needs a <b>3-hour free block</b>. Lessons run between 8:30 AM and 4:00 PM.
        Click a day name to fill or clear the whole day.
      </div>

      <div className="toolbar">
        <button className="btn primary" onClick={save} disabled={busy || (!dirty && !profile.name)}>
          {busy ? 'Saving...' : 'Save availability'}
        </button>
        <button className="btn" onClick={() => setDraft(new Set(saved))} disabled={!dirty}>
          Undo changes
        </button>
        <button className="btn" onClick={() => setDraft(new Set())} disabled={draft.size === 0}>
          Clear all
        </button>
        <label className="check">
          <input type="checkbox" checked={showCoach} onChange={(e) => setShowCoach(e.target.checked)} />
          Outline coach hours
        </label>
        <span className="muted small">{(draft.size / 2).toFixed(1)} hours selected</span>
      </div>

      {loading && <p className="muted">Loading your schedule...</p>}
      {msg && <div className={`notice ${msg.ok ? 'ok' : 'err'}`}>{msg.text}</div>}

      <Grid selected={draft} onChange={setDraft} outline={showCoach ? coach : undefined} />
      <div className="legend">
        <span className="swatch on" /> Free
        {showCoach && (
          <>
            <span className="swatch outline" /> Coach available
          </>
        )}
      </div>
    </div>
  );
}
