/**
 * The page's root. For now it only shows the empty trip list placeholder;
 * the trip list itself (create, rename, delete) comes with "Create trips and add the group".
 */
export function App() {
  return (
    <main className="page">
      <header className="page-header">
        <h1>Trips</h1>
      </header>

      <section className="card empty-state" aria-labelledby="trips-empty-title">
        <h2 id="trips-empty-title">No trips yet</h2>
        <p className="muted">Your trips will show up here.</p>
      </section>

      <p className="muted note">Saved on this phone only.</p>
    </main>
  );
}
