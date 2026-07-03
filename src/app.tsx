import { useEffect } from 'preact/hooks';
import { onAuthStateChanged } from 'firebase/auth';
import { auth, configPresent } from './firebase';
import { user, authReady, subscribe, unsubscribe } from './store';
import { Login } from './components/Login';
import { Vault } from './components/Vault';
import { Toast } from './components/Toast';

export function App() {
  useEffect(() => {
    if (!configPresent) return;
    const off = onAuthStateChanged(auth, (u) => {
      user.value = u;
      authReady.value = true;
      if (u) subscribe(u.uid);
      else unsubscribe();
    });
    return off;
  }, []);

  if (!configPresent) return <ConfigMissing />;

  return (
    <>
      {!authReady.value ? (
        <div class="center-screen">
          <div class="spinner" />
        </div>
      ) : user.value ? (
        <Vault />
      ) : (
        <Login />
      )}
      <Toast />
    </>
  );
}

function ConfigMissing() {
  return (
    <div class="center-screen config-missing">
      <div class="card-panel">
        <h1>Configuration needed</h1>
        <p>
          Firebase config is missing. Copy <code>.env.example</code> to{' '}
          <code>.env</code> and fill in the values from your Firebase project's
          web app config, then restart the dev server.
        </p>
      </div>
    </div>
  );
}
