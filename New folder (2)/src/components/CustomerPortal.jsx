import { useEffect, useState } from "react";
import { Button, Card, EmptyState, Field, StatusBadge } from "./ui.jsx";

export function CustomerPortal({
  bookings,
  customerMember,
  customerMemberForm,
  onCancelBooking,
  onSaveProfile,
  onSignWaiver,
  savingAction,
  setCustomerMemberForm,
}) {
  const [typedName, setTypedName] = useState("");

  useEffect(() => {
    if (customerMember) {
      setCustomerMemberForm({
        name: customerMember.name || "",
        email: customerMember.email || "",
        phone: customerMember.phone || "",
      });
    }
  }, [customerMember, setCustomerMemberForm]);

  function updateProfileForm(key, value) {
    setCustomerMemberForm((prev) => ({ ...prev, [key]: value }));
  }

  function submitWaiver(event) {
    event.preventDefault();
    onSignWaiver(customerMember, typedName);
    setTypedName("");
  }

  return (
    <div className="customer-portal">
      <Card>
        <div className="section-heading">
          <h2>Customer Profile</h2>
          <p className="muted">Keep your contact information current for range reservations and confirmations.</p>
        </div>

        <form className="form-stack" onSubmit={onSaveProfile}>
          <Field label="Full name">
            <input required value={customerMemberForm.name} onChange={(event) => updateProfileForm("name", event.target.value)} />
          </Field>
          <Field label="Email">
            <input type="email" value={customerMemberForm.email} onChange={(event) => updateProfileForm("email", event.target.value)} />
          </Field>
          <Field label="Phone">
            <input value={customerMemberForm.phone} onChange={(event) => updateProfileForm("phone", event.target.value)} />
          </Field>
          <Button active disabled={savingAction === "customer-profile"} type="submit">
            {savingAction === "customer-profile" ? "Saving..." : customerMember ? "Update Profile" : "Save Profile"}
          </Button>
        </form>
      </Card>

      <Card>
        <div className="section-heading">
          <h2>Digital Waiver</h2>
          <p className="muted">A signed waiver is required before creating a lane booking.</p>
        </div>

        {!customerMember ? (
          <EmptyState>Save your customer profile before signing the waiver.</EmptyState>
        ) : customerMember.waiver_signed ? (
          <div className="portal-status">
            <StatusBadge tone="success">Waiver signed</StatusBadge>
            <p className="muted">Your waiver status is stored in Supabase and linked to your profile.</p>
          </div>
        ) : (
          <form className="form-stack" onSubmit={submitWaiver}>
            <p className="muted">
              I acknowledge Front Line Training Center range rules, safety requirements, and liability waiver terms.
            </p>
            <Field label="Type your full legal name">
              <input required value={typedName} onChange={(event) => setTypedName(event.target.value)} />
            </Field>
            <Button active disabled={savingAction === `sign-waiver-${customerMember.id}`} type="submit">
              {savingAction === `sign-waiver-${customerMember.id}` ? "Signing..." : "Complete Waiver"}
            </Button>
          </form>
        )}
      </Card>

      <Card className="customer-portal__wide">
        <div className="section-heading">
          <h2>Your Bookings</h2>
          <p className="muted">View upcoming lane reservations and cancel your own bookings.</p>
        </div>

        {bookings.length === 0 ? (
          <EmptyState>No bookings yet. Sign your waiver, then book a lane from the Range tab.</EmptyState>
        ) : (
          <div className="booking-list">
            {bookings.map((booking) => (
              <article className="booking-card" key={booking.id}>
                <div className="booking-card__summary">
                  <div>
                    <strong>Lane {booking.lane}</strong>
                    <span>
                      {booking.booking_date} at {String(booking.booking_time).slice(0, 5)}
                    </span>
                  </div>
                  <StatusBadge tone={booking.status === "Cancelled" ? "danger" : "neutral"}>{booking.status}</StatusBadge>
                </div>
                <div className="booking-card__details">
                  <span>{booking.duration} minutes</span>
                  <span>{booking.type}</span>
                  <span>Confirmation: {booking.confirmation_status || "Pending"}</span>
                </div>
                {booking.status !== "Cancelled" && (
                  <div className="row-actions">
                    <Button disabled={savingAction === `booking-${booking.id}`} onClick={() => onCancelBooking(booking.id)}>
                      {savingAction === `booking-${booking.id}` ? "Cancelling..." : "Cancel Booking"}
                    </Button>
                  </div>
                )}
              </article>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
