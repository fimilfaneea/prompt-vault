import { useState, useEffect, useRef } from 'preact/hooks';
import { signOut } from 'firebase/auth';
import { auth } from '../firebase';
import { search, restoreExport } from '../store';
import { SyncIndicator } from './SyncIndicator';
import { downloadExport, pickJsonFile } from '../lib/fileio';
import { showToast } from '../ui';

export function TopBar({
  onNew,
  onImport,
}: {
  onNew: () => void;
  onImport: () => void;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuWrapRef = useRef<HTMLDivElement>(null);

  // Close the menu on any outside click or Escape. (A fixed backdrop div does
  // not work here: the top bar's backdrop-filter creates a stacking/containing
  // context that traps it, so clicks in the page body never reach it.)
  useEffect(() => {
    if (!menuOpen) return;
    function onPointerDown(e: PointerEvent) {
      if (!menuWrapRef.current?.contains(e.target as Node)) setMenuOpen(false);
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setMenuOpen(false);
    }
    document.addEventListener('pointerdown', onPointerDown, true);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown, true);
      document.removeEventListener('keydown', onKey);
    };
  }, [menuOpen]);

  async function doExport() {
    setMenuOpen(false);
    try {
      downloadExport();
      showToast('Exported');
    } catch {
      showToast('Export failed');
    }
  }

  async function doRestore() {
    setMenuOpen(false);
    try {
      const bundle = await pickJsonFile();
      if (!bundle) return;
      if (
        !confirm(
          'Restore will REPLACE all current data with the contents of this file. Continue?',
        )
      )
        return;
      await restoreExport(bundle);
      showToast('Restored');
    } catch (err) {
      showToast((err as Error).message || 'Restore failed');
    }
  }

  return (
    <header class="top-bar">
      <div class="top-row">
        <div class="brand">
          <img src="/favicon.svg" alt="" width="26" height="26" />
          <span class="brand-name">Vault</span>
        </div>

        <div class="search-wrap">
          <input
            class="search-input"
            type="search"
            placeholder="Search all snippets…"
            value={search.value}
            onInput={(e) => (search.value = (e.target as HTMLInputElement).value)}
          />
          {search.value && (
            <button
              class="search-clear icon-btn"
              aria-label="Clear search"
              onClick={() => (search.value = '')}
            >
              ✕
            </button>
          )}
        </div>

        <button class="btn-primary new-btn" onClick={onNew}>
          <span class="new-plus">+</span>
          <span class="new-label">New</span>
        </button>

        <div class="menu-wrap" ref={menuWrapRef}>
          <button
            class="icon-btn menu-btn"
            aria-label="Menu"
            aria-haspopup="true"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((v) => !v)}
          >
            ⋮
          </button>
          {menuOpen && (
              <div class="menu-dropdown" role="menu">
                <button
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    onImport();
                  }}
                >
                  Import (paste)…
                </button>
                <button role="menuitem" onClick={doExport}>
                  Export JSON backup
                </button>
                <button role="menuitem" onClick={doRestore}>
                  Restore from JSON…
                </button>
                <div class="menu-sep" />
                <div class="menu-status">
                  <SyncIndicator />
                </div>
                <button
                  role="menuitem"
                  class="danger-text"
                  onClick={() => {
                    setMenuOpen(false);
                    signOut(auth);
                  }}
                >
                  Sign out
                </button>
              </div>
          )}
        </div>
      </div>
    </header>
  );
}
