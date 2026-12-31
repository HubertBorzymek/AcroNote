import { useEffect, useRef, useState } from 'react';

// A phone browser can bring back a tab from its cache weeks later, together with the old application.
// The server always knows the current version, so the application compares itself with it.

const TRIED_KEY = 'acronote-reloaded-for';
const MIN_GAP_MS = 60_000;

/**
 * Right after opening, before the person touched anything, the old version may simply reload itself, but only
 * once for a given server version (no endless loop). In every other case it asks, so nothing typed is lost.
 */
export function updateStep({ own, server, untouched, triedFor }: { own: string; server: string | null; untouched: boolean; triedFor: string | null }): 'none' | 'reload' | 'ask' {
  if (!server || server === own) return 'none';
  return untouched && triedFor !== server ? 'reload' : 'ask';
}

/** Plain fetch: without internet nothing happens, and the check does not fill the problem report. */
async function serverVersion(): Promise<string | null> {
  try {
    const response = await fetch('/api/health', { cache: 'no-store' });
    const version = response.ok ? (await response.json()).version : null;
    return typeof version === 'string' ? version : null;
  } catch { return null; }
}

/**
 * True when the server already has another version and the person should refresh. Checked on start and on every
 * return to the tab; no timer, because a forgotten tab must not keep the server awake.
 */
export function useNewVersion(): boolean {
  const [outdated, setOutdated] = useState(false);
  const checkedAt = useRef(0);
  useEffect(() => {
    let active = true; let untouched = true;
    const touch = () => { untouched = false; };
    const check = async () => {
      if (document.visibilityState !== 'visible' || Date.now() - checkedAt.current < MIN_GAP_MS) return;
      checkedAt.current = Date.now();
      const server = await serverVersion();
      if (!active) return;
      if (!server) { checkedAt.current = 0; return; }
      const step = updateStep({ own: __APP_VERSION__, server, untouched, triedFor: sessionStorage.getItem(TRIED_KEY) });
      if (step === 'reload') { sessionStorage.setItem(TRIED_KEY, server); location.reload(); return; }
      setOutdated(step === 'ask');
    };
    const returned = () => void check();
    addEventListener('pointerdown', touch, true); addEventListener('keydown', touch, true); addEventListener('input', touch, true);
    document.addEventListener('visibilitychange', returned); addEventListener('pageshow', returned);
    checkedAt.current = 0; void check();
    return () => {
      active = false;
      removeEventListener('pointerdown', touch, true); removeEventListener('keydown', touch, true); removeEventListener('input', touch, true);
      document.removeEventListener('visibilitychange', returned); removeEventListener('pageshow', returned);
    };
  }, []);
  return outdated;
}
