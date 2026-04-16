import { useMemo, useState } from "react";
import { Button, Card, EmptyState, Field, StatusBadge } from "./ui.jsx";

const lanes = [1, 2, 3, 4, 5, 6];
const durations = [30, 60, 90, 120];
const bookingTypes = ["Member Range Time", "Lane Rental", "Class Reservation"];
const bookingStatuses = ["Booked", "Checked In", "Cancelled"];

const emptyFilters = {
  date: "",
  lane: "",
  status: "",
};

function bookingTone(status) {
  if (status === "Cancelled") return "danger";
  if (status === "Checked In") return "success";
  return "neutral";
}

function bookingToForm(booking) {
  return {
    member_id: booking.member_id ? String(booking.member_id) : "",
    booking_date: booking.booking_date || "",
    booking_time: String(booking.booking_time || "").slice(0, 5),
    lane: booking.lane || 1,
    duration: booking.duration || 60,
    type: booking.type || "Member Range Time",
    status: booking.status || "Booked",
  };
}

export function RangeSection({
  bookingForm,
  bookings,
  customerMemberForm,
  customerMembers,
  frontlineSiteUrl,
  isStaff,
  members,
  onCreateBooking,
  onCreateCustomerMember,
  onCreatePaymentRequest,
  onDeleteBooking,
  onEditBooking,
  onSignWaiver,
  onUpdateStatus,
  savingAction,
  setBookingForm,
  setCustomerMemberForm,
  stripeEnabled,
}) {
  const [filters, setFilters] = useState(emptyFilters);
  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState(null);
  const [waiverTypedName, setWaiverTypedName] = useState("");
  const primaryCustomerMember = customerMembers[0] || null;
  const canCustomerBook = isStaff || Boolean(primaryCustomerMember?.waiver_signed);
  const customerMemberIds = new Set(customerMembers.map((member) => member.id));
  const visibleBookings = isStaff ? bookings : bookings.filter((booking) => customerMemberIds.has(booking.member_id));

  const filteredBookings = useMemo(
    () =>
      visibleBookings.filter((booking) => {
        const matchesDate = !filters.date || booking.booking_date === filters.date;
        const matchesLane = !filters.lane || Number(booking.lane) === Number(filters.lane);
        const matchesStatus = !filters.status || booking.status === filters.status;

        return matchesDate && matchesLane && matchesStatus;
      }),
    [filters, visibleBookings],
  );

  function updateForm(key, value) {
    setBookingForm((prev) => ({ ...prev, [key]: value }));
  }

  function updateFilter(key, value) {
    setFilters((prev) => ({ ...prev, [key]: value }));
  }

  function startEdit(booking) {
    setEditingId(booking.id);
    setEditForm(bookingToForm(booking));
  }

  function cancelEdit() {
    setEditingId(null);
    setEditForm(null);
  }

  function updateEditForm(key, value) {
    setEditForm((prev) => ({ ...prev, [key]: value }));
  }

  function updateCustomerMemberForm(key, value) {
    setCustomerMemberForm((prev) => ({ ...prev, [key]: value }));
  }

  async function submitEdit(event) {
    event.preventDefault();
    const saved = await onEditBooking(editingId, editForm);

    if (saved) {
      cancelEdit();
    }
  }

  function confirmDelete(booking) {
    const label = `${booking.members?.name || "Unknown"} on ${booking.booking_date} at ${String(booking.booking_time).slice(0, 5)}`;

    if (window.confirm(`Delete booking for ${label}?`)) {
      onDeleteBooking(booking.id);
    }
  }

  return (
    <div className="content-grid content-grid--form-table">
      <Card>
        <div className="section-heading">
          <h2>{isStaff ? "Create Booking" : "Book A Lane"}</h2>
          <p className="muted">
            {isStaff ? "Reserve lanes for members, rentals, or classes." : "Choose a date, time, and lane for your range visit."}
          </p>
        </div>

        {!isStaff && customerMembers.length === 0 ? (
          <form className="form-stack" onSubmit={onCreateCustomerMember}>
            <Field label="Full name">
              <input
                required
                value={customerMemberForm.name}
                onChange={(event) => updateCustomerMemberForm("name", event.target.value)}
              />
            </Field>
            <Field label="Email">
              <input
                type="email"
                value={customerMemberForm.email}
                onChange={(event) => updateCustomerMemberForm("email", event.target.value)}
              />
            </Field>
            <Field label="Phone">
              <input value={customerMemberForm.phone} onChange={(event) => updateCustomerMemberForm("phone", event.target.value)} />
            </Field>
            <Button active disabled={savingAction === "customer-profile"} type="submit">
              {savingAction === "customer-profile" ? "Saving..." : "Save Booking Profile"}
            </Button>
          </form>
        ) : (
          <form className="form-stack" onSubmit={onCreateBooking}>
            {!canCustomerBook && (
              <div className="notice notice--error">Complete and sign your waiver before booking a lane.</div>
            )}
            <BookingFields form={bookingForm} members={members} onChange={updateForm} />
            <Button active disabled={!bookingForm.member_id || !canCustomerBook || savingAction === "booking"} type="submit">
              {savingAction === "booking" ? "Saving..." : "Save Booking"}
            </Button>
          </form>
        )}
      </Card>

      {!isStaff && primaryCustomerMember && (
        <Card>
          <div className="section-heading">
            <h2>Waiver And Payment</h2>
            <p className="muted">Sign your waiver and handle online payment before arrival.</p>
          </div>

          <div className="customer-actions">
            <div className="customer-actions__block">
              <StatusBadge tone={primaryCustomerMember.waiver_signed ? "success" : "warning"}>
                {primaryCustomerMember.waiver_signed ? "Waiver signed" : "Waiver needed"}
              </StatusBadge>
              {!primaryCustomerMember.waiver_signed && (
                <form className="form-stack" onSubmit={(event) => {
                  event.preventDefault();
                  onSignWaiver(primaryCustomerMember, waiverTypedName);
                  setWaiverTypedName("");
                }}>
                  <Field label="Type your full legal name">
                    <input required value={waiverTypedName} onChange={(event) => setWaiverTypedName(event.target.value)} />
                  </Field>
                  <p className="muted">
                    I acknowledge Front Line Training Center range rules, safety requirements, and liability waiver terms.
                  </p>
                  <Button active disabled={savingAction === `sign-waiver-${primaryCustomerMember.id}`} type="submit">
                    {savingAction === `sign-waiver-${primaryCustomerMember.id}` ? "Signing..." : "Sign Waiver"}
                  </Button>
                </form>
              )}
            </div>

            <div className="customer-actions__block">
              <StatusBadge tone={stripeEnabled ? "success" : "warning"}>
                {stripeEnabled ? "Stripe ready" : "Stripe link needed"}
              </StatusBadge>
              <p className="muted">Create a payment request for range time and open Stripe checkout when configured.</p>
              <Button disabled={savingAction === `payment-${primaryCustomerMember.id}`} onClick={() => onCreatePaymentRequest(primaryCustomerMember)}>
                {savingAction === `payment-${primaryCustomerMember.id}` ? "Preparing..." : "Pay Online"}
              </Button>
            </div>

            <a className="site-link" href={frontlineSiteUrl} rel="noreferrer" target="_blank">
              Visit FrontLineTC.com
            </a>
          </div>
      </Card>
      )}

      <Card>
        <div className="section-heading">
          <h2>{isStaff ? "Booking Management" : "Your Bookings"}</h2>
          <p className="muted">
            {isStaff
              ? "Filter bookings, edit lane reservations, and remove cancelled records."
              : "Track your range reservations and confirmation status."}
          </p>
        </div>

        <div className="filters-grid" aria-label="Booking filters">
          <Field label="Date">
            <input type="date" value={filters.date} onChange={(event) => updateFilter("date", event.target.value)} />
          </Field>
          <Field label="Lane">
            <select value={filters.lane} onChange={(event) => updateFilter("lane", event.target.value)}>
              <option value="">All lanes</option>
              {lanes.map((lane) => (
                <option key={lane} value={lane}>
                  Lane {lane}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Status">
            <select value={filters.status} onChange={(event) => updateFilter("status", event.target.value)}>
              <option value="">All statuses</option>
              {bookingStatuses.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
          </Field>
          <Button className="filters-grid__button" onClick={() => setFilters(emptyFilters)}>
            Clear Filters
          </Button>
        </div>

        {filteredBookings.length === 0 ? (
          <EmptyState>No bookings match those filters.</EmptyState>
        ) : (
          <div className="booking-list">
            {filteredBookings.map((booking) => {
              const isEditing = editingId === booking.id;
              const isSavingEdit = savingAction === `edit-booking-${booking.id}`;
              const isDeleting = savingAction === `delete-booking-${booking.id}`;
              const isSavingStatus = savingAction === `booking-${booking.id}`;

              return (
                <article className="booking-card" key={booking.id}>
                  {isEditing ? (
                    <form className="form-stack" onSubmit={submitEdit}>
                      <BookingFields form={editForm} includeStatus members={members} onChange={updateEditForm} />
                      <div className="row-actions">
                        <Button active disabled={isSavingEdit || !editForm.member_id} type="submit">
                          {isSavingEdit ? "Saving..." : "Save Changes"}
                        </Button>
                        <Button disabled={isSavingEdit} onClick={cancelEdit}>
                          Cancel Edit
                        </Button>
                      </div>
                    </form>
                  ) : (
                    <>
                      <div className="booking-card__summary">
                        <div>
                          <strong>{booking.members?.name || "Unknown"}</strong>
                          <span>
                            {booking.booking_date} at {String(booking.booking_time).slice(0, 5)}
                          </span>
                        </div>
                        <StatusBadge tone={bookingTone(booking.status)}>{booking.status}</StatusBadge>
                      </div>

                      <div className="booking-card__details">
                        <span>Lane {booking.lane}</span>
                        <span>{booking.duration} minutes</span>
                        <span>{booking.type}</span>
                      </div>

                      <div className="row-actions">
                        {isStaff ? (
                          <>
                            <Button disabled={isSavingStatus} onClick={() => onUpdateStatus(booking.id, "Checked In")}>
                              Check In
                            </Button>
                            <Button disabled={isSavingStatus} onClick={() => onUpdateStatus(booking.id, "Cancelled")}>
                              Cancel
                            </Button>
                            <Button disabled={Boolean(savingAction)} onClick={() => startEdit(booking)}>
                              Edit
                            </Button>
                            <Button disabled={isDeleting} onClick={() => confirmDelete(booking)}>
                              {isDeleting ? "Deleting..." : "Delete"}
                            </Button>
                          </>
                        ) : booking.status !== "Cancelled" ? (
                          <Button disabled={isSavingStatus} onClick={() => onUpdateStatus(booking.id, "Cancelled")}>
                            {isSavingStatus ? "Cancelling..." : "Cancel Booking"}
                          </Button>
                        ) : (
                          <span className="muted">Cancelled by customer.</span>
                        )}
                      </div>
                    </>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </Card>
    </div>
  );
}

function BookingFields({ form, includeStatus = false, members, onChange }) {
  return (
    <>
      <Field label="Member">
        <select value={form.member_id} onChange={(event) => onChange("member_id", event.target.value)}>
          <option value="">Select member</option>
          {members.map((member) => (
            <option key={member.id} value={member.id}>
              {member.name}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Date">
        <input type="date" value={form.booking_date} onChange={(event) => onChange("booking_date", event.target.value)} />
      </Field>
      <Field label="Time">
        <input type="time" value={form.booking_time} onChange={(event) => onChange("booking_time", event.target.value)} />
      </Field>
      <Field label="Lane">
        <select value={form.lane} onChange={(event) => onChange("lane", event.target.value)}>
          {lanes.map((lane) => (
            <option key={lane} value={lane}>
              Lane {lane}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Duration">
        <select value={form.duration} onChange={(event) => onChange("duration", event.target.value)}>
          {durations.map((duration) => (
            <option key={duration} value={duration}>
              {duration} minutes
            </option>
          ))}
        </select>
      </Field>
      <Field label="Booking type">
        <select value={form.type} onChange={(event) => onChange("type", event.target.value)}>
          {bookingTypes.map((type) => (
            <option key={type} value={type}>
              {type}
            </option>
          ))}
        </select>
      </Field>
      {includeStatus && (
        <Field label="Status">
          <select value={form.status} onChange={(event) => onChange("status", event.target.value)}>
            {bookingStatuses.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>
        </Field>
      )}
    </>
  );
}
