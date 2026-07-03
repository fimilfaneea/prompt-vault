/**
 * Copy the exact raw string to the clipboard.
 *
 * Fidelity is the whole point of this app: we always write `text` verbatim,
 * never anything read back from the DOM. Primary path is the async Clipboard
 * API (requires a secure context — https or localhost). Falls back to a hidden
 * textarea + execCommand for the rare non-secure context.
 */
export async function copyText(text: string): Promise<boolean> {
  if (navigator.clipboard && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // fall through to the legacy path
    }
  }
  return legacyCopy(text);
}

function legacyCopy(text: string): boolean {
  const ta = document.createElement('textarea');
  ta.value = text;
  // Keep it out of view and prevent scroll/zoom jumps.
  ta.style.position = 'fixed';
  ta.style.top = '-9999px';
  ta.style.left = '-9999px';
  ta.setAttribute('readonly', '');
  document.body.appendChild(ta);
  ta.select();
  ta.setSelectionRange(0, text.length);
  let ok = false;
  try {
    ok = document.execCommand('copy');
  } catch {
    ok = false;
  }
  document.body.removeChild(ta);
  return ok;
}
