import { syncPending } from '../store';

export function SyncIndicator() {
  const pending = syncPending.value;
  return (
    <span
      class={`sync-dot ${pending ? 'pending' : 'synced'}`}
      title={pending ? 'Sync pending' : 'Synced'}
      aria-label={pending ? 'Sync pending' : 'Synced'}
    >
      <span class="sync-dot-inner" />
      <span class="sync-dot-label">{pending ? 'Pending' : 'Synced'}</span>
    </span>
  );
}
