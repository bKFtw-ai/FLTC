import { Button, Card, EmptyState, Field, StatusBadge } from "./ui.jsx";

function getDaysUntil(date) {
  if (!date) return null;

  const today = new Date();
  const renewal = new Date(`${date}T00:00:00`);
  today.setHours(0, 0, 0, 0);

  return Math.ceil((renewal - today) / (1000 * 60 * 60 * 24));
}

function renewalTone(daysUntilRenewal) {
  if (daysUntilRenewal === null) return "neutral";
  if (daysUntilRenewal < 0) return "danger";
  if (daysUntilRenewal <= 30) return "warning";
  return "success";
}

function renewalLabel(member) {
  const daysUntilRenewal = getDaysUntil(member.renewal_date);

  if (daysUntilRenewal === null) return "No date";
  if (daysUntilRenewal < 0) return `${Math.abs(daysUntilRenewal)} days overdue`;
  if (daysUntilRenewal === 0) return "Renews today";
  if (daysUntilRenewal <= 30) return `${daysUntilRenewal} days left`;
  return member.renewal_date;
}

export function MembersSection({
  memberForm,
  membershipHistory,
  members,
  onAddMember,
  onRenewMember,
  onToggleWaiver,
  onUpdatePlan,
  plans,
  savingAction,
  setMemberForm,
}) {
  const expiringMembers = members.filter((member) => {
    const daysUntilRenewal = getDaysUntil(member.renewal_date);
    return daysUntilRenewal !== null && daysUntilRenewal <= 30;
  });

  function updateForm(key, value) {
    setMemberForm((prev) => ({ ...prev, [key]: value }));
  }

  function adjacentPlan(member, direction) {
    const currentIndex = plans.findIndex((plan) => plan.name === member.plan);
    return plans[currentIndex + direction];
  }

  return (
    <div className="members-layout">
      <Card>
        <div className="section-heading">
          <h2>Add Member</h2>
          <p className="muted">Create memberships with plan hours and waiver tracking.</p>
        </div>

        <form className="form-stack" onSubmit={onAddMember}>
          <Field label="Full name">
            <input required value={memberForm.name} onChange={(event) => updateForm("name", event.target.value)} />
          </Field>
          <Field label="Email">
            <input type="email" value={memberForm.email} onChange={(event) => updateForm("email", event.target.value)} />
          </Field>
          <Field label="Phone">
            <input value={memberForm.phone} onChange={(event) => updateForm("phone", event.target.value)} />
          </Field>
          <Field label="Plan">
            <select value={memberForm.plan} onChange={(event) => updateForm("plan", event.target.value)}>
              {plans.map((plan) => (
                <option key={plan.name} value={plan.name}>
                  {plan.name} - ${plan.price}/yr
                </option>
              ))}
            </select>
          </Field>
          <Button active disabled={savingAction === "member"} type="submit">
            {savingAction === "member" ? "Creating..." : "Create Member"}
          </Button>
        </form>
      </Card>

      <Card>
        <div className="section-heading">
          <h2>Renewal Warnings</h2>
          <p className="muted">Members due within 30 days or already overdue.</p>
        </div>

        {expiringMembers.length === 0 ? (
          <EmptyState>No renewal warnings right now.</EmptyState>
        ) : (
          <div className="warning-list">
            {expiringMembers.map((member) => {
              const daysUntilRenewal = getDaysUntil(member.renewal_date);

              return (
                <div className="warning-row" key={member.id}>
                  <div>
                    <strong>{member.name}</strong>
                    <span>{member.plan} membership</span>
                  </div>
                  <StatusBadge tone={renewalTone(daysUntilRenewal)}>{renewalLabel(member)}</StatusBadge>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      <Card className="members-layout__wide">
        <div className="section-heading">
          <h2>Member Database</h2>
          <p className="muted">Manage plans, renewal dates, included hours, and waivers.</p>
        </div>

        {members.length === 0 ? (
          <EmptyState>No members found.</EmptyState>
        ) : (
          <div className="member-card-list">
            {members.map((member) => {
              const upgradePlan = adjacentPlan(member, 1);
              const downgradePlan = adjacentPlan(member, -1);
              const daysUntilRenewal = getDaysUntil(member.renewal_date);

              return (
                <article className="member-card" key={member.id}>
                  <div className="member-card__main">
                    <div>
                      <strong>{member.name}</strong>
                      <span>{member.email || "No email"} / {member.phone || "No phone"}</span>
                    </div>
                    <div className="member-card__badges">
                      <StatusBadge>{member.plan}</StatusBadge>
                      <StatusBadge tone={member.waiver_signed ? "success" : "warning"}>
                        {member.waiver_signed ? "Waiver signed" : "Waiver missing"}
                      </StatusBadge>
                      <StatusBadge tone={renewalTone(daysUntilRenewal)}>{renewalLabel(member)}</StatusBadge>
                    </div>
                  </div>

                  <div className="member-card__details">
                    <span>{member.included_hours_remaining} included hours left</span>
                    <span>Renewal: {member.renewal_date || "-"}</span>
                    <span>Status: {member.status}</span>
                  </div>

                  <div className="row-actions">
                    <Button disabled={!upgradePlan || savingAction === `plan-${member.id}`} onClick={() => onUpdatePlan(member, upgradePlan?.name)}>
                      {upgradePlan ? `Upgrade to ${upgradePlan.name}` : "Top Plan"}
                    </Button>
                    <Button disabled={!downgradePlan || savingAction === `plan-${member.id}`} onClick={() => onUpdatePlan(member, downgradePlan?.name)}>
                      {downgradePlan ? `Downgrade to ${downgradePlan.name}` : "Base Plan"}
                    </Button>
                    <Button disabled={savingAction === `renew-${member.id}`} onClick={() => onRenewMember(member)}>
                      {savingAction === `renew-${member.id}` ? "Renewing..." : "Renew 1 Year"}
                    </Button>
                    <Button disabled={savingAction === `waiver-${member.id}`} onClick={() => onToggleWaiver(member)}>
                      {savingAction === `waiver-${member.id}`
                        ? "Saving..."
                        : member.waiver_signed
                          ? "Remove Waiver"
                          : "Mark Signed"}
                    </Button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </Card>

      <Card className="members-layout__wide">
        <div className="section-heading">
          <h2>Membership History</h2>
          <p className="muted">Recent staff changes to plans, renewals, waivers, and new members.</p>
        </div>

        {membershipHistory.length === 0 ? (
          <EmptyState>No membership history yet.</EmptyState>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Member</th>
                  <th>Action</th>
                  <th>Plan Change</th>
                  <th>Note</th>
                  <th>Date</th>
                </tr>
              </thead>
              <tbody>
                {membershipHistory.map((history) => (
                  <tr key={history.id}>
                    <td>{history.members?.name || "Unknown"}</td>
                    <td>{history.action}</td>
                    <td>{history.from_plan || "-"} to {history.to_plan || "-"}</td>
                    <td>{history.note || "-"}</td>
                    <td>{new Date(history.created_at).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
