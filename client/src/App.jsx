import { useEffect, useState } from 'react';
import { api } from './api.js';
import ProfileSetup from './components/ProfileSetup.jsx';
import Dashboard from './components/Dashboard.jsx';

const STORAGE_KEY = 'calories-tracker:userId';

export default function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // On load, try to restore the saved profile.
  useEffect(() => {
    const id = localStorage.getItem(STORAGE_KEY);
    if (!id) {
      setLoading(false);
      return;
    }
    api
      .getProfile(id)
      .then(setUser)
      .catch(() => localStorage.removeItem(STORAGE_KEY))
      .finally(() => setLoading(false));
  }, []);

  function handleProfileSaved(savedUser) {
    localStorage.setItem(STORAGE_KEY, savedUser.id);
    setUser(savedUser);
    setError(null);
  }

  function handleEditProfile() {
    setUser((u) => ({ ...u, _editing: true }));
  }

  function handleSignOut() {
    localStorage.removeItem(STORAGE_KEY);
    setUser(null);
  }

  if (loading) {
    return (
      <div className="centered">
        <div className="spinner" />
      </div>
    );
  }

  const showSetup = !user || user._editing;

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <span className="brand-mark">🔥</span>
          <span className="brand-text">Calories Tracker</span>
        </div>
        {user && !user._editing && (
          <div className="topbar-actions">
            <span className="greeting">Hi, {user.name}</span>
            <button className="btn-ghost" onClick={handleEditProfile}>
              Edit goal
            </button>
            <button className="btn-ghost" onClick={handleSignOut}>
              Switch profile
            </button>
          </div>
        )}
      </header>

      <main className="main">
        {error && <div className="banner error">{error}</div>}
        {showSetup ? (
          <ProfileSetup
            existing={user && user._editing ? user : null}
            onSaved={handleProfileSaved}
            onError={setError}
          />
        ) : (
          <Dashboard user={user} />
        )}
      </main>

      <footer className="footer">
        Estimates use the Mifflin-St Jeor equation. ~7,700 kcal ≈ 1 kg of fat.
        For motivation, not medical advice.
      </footer>
    </div>
  );
}
