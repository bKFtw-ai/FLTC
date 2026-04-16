import { Card, EmptyState, StatusBadge } from "./ui.jsx";

function daysUntil(date, today) {
  if (!date) return null;

  const renewal = new Date(`${date}T00:00:00`);
  const base = new Date(`${today}T00:00:00`);
  return Math.ceil((renewal - base) / (1000 * 60 * 60 * 24));
}

function renewalTone(daysLeft) {
  if (daysLeft === null) return "neutral";
  if (daysLeft < 0) return "danger";
  if (daysLeft <= 30) return "warning";
  return "success";
}

function renewalText(daysLeft, fallback) {
  if (daysLeft === null) return "No renewal date";
  if (daysLeft < 0) return `${Math.abs(daysLeft)} days overdue`;
  if (daysLeft === 0) return "Renews today";
  if (daysLeft <= 30) return `${daysLeft} days left`;
  return fallback;
}

export function Dashboard({
  bookings,
  isStaff,
  lanes,
  membershipHistory,
  members,
  notificationLogs,
  paymentRequests,
  products,
  today,
  waiverSignatures,
}) {
  const upcomingBookings = bookings.slice(0, 8);
  const renewalWarnings = members
    .map((member) => ({ ...member, daysLeft: daysUntil(member.renewal_date, today) }))
    .filter((member) => member.daysLeft !== null && member.daysLeft <= 30)
    .sort((a, b) => a.daysLeft - b.daysLeft);
  const missingWaivers = members.filter((member) => !member.waiver_signed);
  const lowStock = products.filter((product) => product.stock <= 8);
  const pendingPayments = paymentRequests.filter((payment) => payment.status === "Pending");
  const queuedConfirmations = notificationLogs.filter((log) => log.status === "Queued");

  return (
    <div className="dashboard-layout">
      <Card className="dashboard-layout__wide">
        <div className="section-heading">
          <h2>Today At The Range</h2>
          <p className="muted">Lane availability and scheduled activity.</p>
        </div>

        <div className="lane-grid">
          {lanes.map((lane) => (
            <div className="lane-row" key={lane.lane}>
              <span>Lane {lane.lane}</span>
              <StatusBadge tone={lane.occupied ? "warning" : "success"}>
                {lane.occupied ? "Occupied" : "Open"}
              </StatusBadge>
            </div>
          ))}
        </div>
      </Card>

      {isStaff && (
        <Card>
          <div className="section-heading">
            <h2>Staff Priorities</h2>
            <p className="muted">Memberships and inventory that need attention.</p>
          </div>

          <div className="priority-list">
            <PriorityRow label="Renewals due" value={renewalWarnings.length} tone={renewalWarnings.length ? "warning" : "success"} />
            <PriorityRow label="Missing waivers" value={missingWaivers.length} tone={missingWaivers.length ? "warning" : "success"} />
            <PriorityRow label="Pending payments" value={pendingPayments.length} tone={pendingPayments.length ? "warning" : "success"} />
            <PriorityRow label="Queued confirmations" value={queuedConfirmations.length} tone={queuedConfirmations.length ? "warning" : "success"} />
            <PriorityRow label="Low stock items" value={lowStock.length} tone={lowStock.length ? "warning" : "success"} />
          </div>
        </Card>
      )}

      <Card>
        <div className="section-heading">
          <h2>Upcoming Bookings</h2>
          <p className="muted">Next scheduled range sessions.</p>
        </div>

        {upcomingBookings.length === 0 ? (
          <EmptyState>No bookings yet.</EmptyState>
        ) : (
          <div className="compact-list">
            {upcomingBookings.map((booking) => (
              <div className="compact-row" key={booking.id}>
                <div>
                  <strong>{booking.members?.name || "Unknown"}</strong>
                  <span>
                    {booking.booking_date} at {String(booking.booking_time).slice(0, 5)}
                  </span>
                </div>
                <StatusBadge>{`Lane ${booking.lane}`}</StatusBadge>
              </div>
            ))}
          </div>
        )}
      </Card>

      {isStaff && (
        <>
          <Card>
            <div className="section-heading">
              <h2>Renewal Warnings</h2>
              <p className="muted">Due within 30 days or overdue.</p>
            </div>

            {renewalWarnings.length === 0 ? (
              <EmptyState>No renewal warnings.</EmptyState>
            ) : (
              <div className="compact-list">
                {renewalWarnings.slice(0, 6).map((member) => (
                  <div className="compact-row" key={member.id}>
                    <div>
                      <strong>{member.name}</strong>
                      <span>{member.plan}</span>
                    </div>
                    <StatusBadge tone={renewalTone(member.daysLeft)}>
                      {renewalText(member.daysLeft, member.renewal_date)}
                    </StatusBadge>
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card>
            <div className="section-heading">
              <h2>Recent Membership History</h2>
              <p className="muted">Latest staff membership changes.</p>
            </div>

            {membershipHistory.length === 0 ? (
              <EmptyState>No membership history yet.</EmptyState>
            ) : (
              <div className="compact-list">
                {membershipHistory.slice(0, 6).map((history) => (
                  <div className="compact-row" key={history.id}>
                    <div>
                      <strong>{history.members?.name || "Unknown"}</strong>
                      <span>{history.action}</span>
                    </div>
                    <span className="muted">{new Date(history.created_at).toLocaleDateString()}</span>
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card>
            <div className="section-heading">
              <h2>Payments And Waivers</h2>
              <p className="muted">Online checkout requests and signed waiver records.</p>
            </div>

            <div className="priority-list">
              <PriorityRow label="Payment requests" value={paymentRequests.length} tone={pendingPayments.length ? "warning" : "success"} />
              <PriorityRow label="Waivers signed" value={waiverSignatures.length} tone="success" />
            </div>
          </Card>

          <Card>
            <div className="section-heading">
              <h2>Confirmation Queue</h2>
              <p className="muted">Email and text records ready for provider delivery.</p>
            </div>

            {notificationLogs.length === 0 ? (
              <EmptyState>No confirmations queued.</EmptyState>
            ) : (
              <div className="compact-list">
                {notificationLogs.slice(0, 6).map((log) => (
                  <div className="compact-row" key={log.id}>
                    <div>
                      <strong>{log.subject}</strong>
                      <span>{log.channel} to {log.recipient || "unknown"}</span>
                    </div>
                    <StatusBadge tone={log.status === "Sent" ? "success" : "warning"}>{log.status}</StatusBadge>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </>
      )}
    </div>
  );
}

function PriorityRow({ label, value, tone }) {
  return (
    <div className="priority-row">
      <span>{label}</span>
      <StatusBadge tone={tone}>{value}</StatusBadge>
    </div>
  );
}
