import { Button, Card } from "./ui.jsx";

const baseTabs = ["dashboard", "range"];
const staffTabs = ["members", "store"];
const customerTabs = ["portal", "range"];

function titleCase(value) {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

export function Shell({
  children,
  isStaff,
  loading,
  notice,
  onRefresh,
  onSignOut,
  profile,
  session,
  stats,
  tab,
  setTab,
}) {
  const tabs = isStaff ? [...baseTabs, ...staffTabs] : customerTabs;

  return (
    <main className="app-shell">
      <div className="app-container">
        <header className="topbar">
          <div className="topbar__title">
            <div className="eyebrow">Front Line TC</div>
            <h1>Range Management System</h1>
            <p className="muted">
              Signed in as <strong>{profile?.full_name || session.user.email}</strong> with{" "}
              <strong>{profile?.role || "customer"}</strong> access
            </p>
          </div>

          <nav className="nav-actions" aria-label="Primary navigation">
            {tabs.map((item) => (
              <Button active={tab === item} key={item} onClick={() => setTab(item)}>
                {titleCase(item)}
              </Button>
            ))}
            <Button disabled={loading} onClick={onRefresh}>
              {loading ? "Refreshing..." : "Refresh"}
            </Button>
            <Button onClick={onSignOut}>Sign Out</Button>
          </nav>
        </header>

        {notice && <div className="notice notice--error">{notice}</div>}

        <section className="stats-grid" aria-label="Range overview">
          {stats.map((stat) => (
            <Card className="stat-card" key={stat.label}>
              <span>{stat.label}</span>
              <strong>{stat.value}</strong>
            </Card>
          ))}
        </section>

        {loading ? (
          <Card className="loading-card">
            <div className="spinner" aria-hidden="true" />
            <div>
              <strong>Loading range data</strong>
              <span>Members, bookings, products, and role permissions are syncing.</span>
            </div>
          </Card>
        ) : (
          children
        )}
      </div>
    </main>
  );
}
