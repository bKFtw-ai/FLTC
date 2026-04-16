import React, { useEffect, useMemo, useState } from "react";
import { AuthScreen } from "./components/AuthScreen.jsx";
import { CustomerPortal } from "./components/CustomerPortal.jsx";
import { Dashboard } from "./components/Dashboard.jsx";
import { MembersSection } from "./components/MembersSection.jsx";
import { RangeSection } from "./components/RangeSection.jsx";
import { Shell } from "./components/Shell.jsx";
import { StoreSection } from "./components/StoreSection.jsx";
import { supabase } from "./supabase";

export const plans = [
  { name: "Basic", price: 199, includedHours: 0 },
  { name: "Gold", price: 499, includedHours: 4 },
  { name: "Elite", price: 899, includedHours: 8 },
];

const initialMemberForm = {
  name: "",
  email: "",
  phone: "",
  plan: "Basic",
};

const initialBookingForm = {
  member_id: "",
  booking_date: new Date().toISOString().slice(0, 10),
  booking_time: "10:00",
  lane: 1,
  duration: 60,
  type: "Member Range Time",
};

const initialCustomerMemberForm = {
  name: "",
  email: "",
  phone: "",
};

const stripePaymentLink = import.meta.env.VITE_STRIPE_PAYMENT_LINK || "";
const frontlineSiteUrl = import.meta.env.VITE_FRONTLINE_SITE_URL || "https://frontlinetc.com";

function addYears(date, years) {
  const nextDate = new Date(date);
  nextDate.setFullYear(nextDate.getFullYear() + years);
  return nextDate.toISOString().slice(0, 10);
}

export default function App() {
  const [session, setSession] = useState(null);
  const [authReady, setAuthReady] = useState(false);
  const [profile, setProfile] = useState(null);
  const [members, setMembers] = useState([]);
  const [membershipHistory, setMembershipHistory] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [notificationLogs, setNotificationLogs] = useState([]);
  const [paymentRequests, setPaymentRequests] = useState([]);
  const [products, setProducts] = useState([]);
  const [waiverSignatures, setWaiverSignatures] = useState([]);
  const [tab, setTab] = useState("dashboard");
  const [loading, setLoading] = useState(true);
  const [savingAction, setSavingAction] = useState("");
  const [notice, setNotice] = useState("");
  const [memberForm, setMemberForm] = useState(initialMemberForm);
  const [bookingForm, setBookingForm] = useState(initialBookingForm);
  const [customerMemberForm, setCustomerMemberForm] = useState(initialCustomerMemberForm);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session ?? null);
      setAuthReady(true);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession ?? null);
      setAuthReady(true);
    });

    return () => listener.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!session?.user) {
      setProfile(null);
      setMembers([]);
      setMembershipHistory([]);
      setBookings([]);
      setNotificationLogs([]);
      setPaymentRequests([]);
      setProducts([]);
      setWaiverSignatures([]);
      setLoading(false);
      return;
    }

    loadAll();
  }, [session]);

  async function loadAll() {
    setLoading(true);
    setNotice("");

    try {
      await Promise.all([
        loadProfile(),
        loadMembers(),
        loadMembershipHistory(),
        loadBookings(),
        loadNotificationLogs(),
        loadPaymentRequests(),
        loadProducts(),
        loadWaiverSignatures(),
      ]);
    } catch (err) {
      setNotice(err.message || "Unable to load range data.");
    } finally {
      setLoading(false);
    }
  }

  async function loadProfile() {
    const { data, error } = await supabase
      .from("profiles")
      .select("id, full_name, role")
      .eq("id", session.user.id)
      .maybeSingle();

    if (error) throw error;
    setProfile(data || { full_name: session.user.email, role: "customer" });
  }

  async function loadMembers() {
    const { data, error } = await supabase
      .from("members")
      .select("*")
      .order("id", { ascending: false });

    if (error) throw error;

    const nextMembers = data || [];
    setMembers(nextMembers);
    setBookingForm((prev) => ({
      ...prev,
      member_id: prev.member_id || nextMembers[0]?.id || "",
    }));
  }

  async function loadBookings() {
    const { data, error } = await supabase
      .from("bookings")
      .select("*, members(name)")
      .order("booking_date", { ascending: true })
      .order("booking_time", { ascending: true });

    if (error) throw error;
    setBookings(data || []);
  }

  async function loadNotificationLogs() {
    const { data, error } = await supabase
      .from("notification_logs")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(75);

    if (error) {
      if (error.message?.includes("notification_logs") || error.message?.includes("relation")) {
        setNotificationLogs([]);
        return;
      }

      throw error;
    }

    setNotificationLogs(data || []);
  }

  async function loadPaymentRequests() {
    const { data, error } = await supabase
      .from("payment_requests")
      .select("*, members(name)")
      .order("created_at", { ascending: false })
      .limit(75);

    if (error) {
      if (error.message?.includes("payment_requests") || error.message?.includes("relation")) {
        setPaymentRequests([]);
        return;
      }

      throw error;
    }

    setPaymentRequests(data || []);
  }

  async function loadMembershipHistory() {
    const { data, error } = await supabase
      .from("membership_history")
      .select("*, members(name)")
      .order("created_at", { ascending: false })
      .limit(50);

    if (error) {
      if (error.message?.includes("membership_history") || error.message?.includes("relation")) {
        setMembershipHistory([]);
        return;
      }

      throw error;
    }

    setMembershipHistory(data || []);
  }

  async function loadProducts() {
    const { data, error } = await supabase
      .from("products")
      .select("*")
      .order("id", { ascending: true });

    if (error) throw error;
    setProducts(data || []);
  }

  async function loadWaiverSignatures() {
    const { data, error } = await supabase
      .from("waiver_signatures")
      .select("*, members(name)")
      .order("created_at", { ascending: false })
      .limit(75);

    if (error) {
      if (error.message?.includes("waiver_signatures") || error.message?.includes("relation")) {
        setWaiverSignatures([]);
        return;
      }

      throw error;
    }

    setWaiverSignatures(data || []);
  }

  async function signOut() {
    await supabase.auth.signOut();
  }

  async function addMember(event) {
    event.preventDefault();
    setNotice("");
    setSavingAction("member");

    try {
      const plan = plans.find((item) => item.name === memberForm.plan);
      const { data, error } = await supabase
        .from("members")
        .insert({
        name: memberForm.name,
        email: memberForm.email || null,
        phone: memberForm.phone || null,
        plan: memberForm.plan,
        waiver_signed: false,
        included_hours_remaining: plan?.includedHours ?? 0,
        renewal_date: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
        created_by: session.user.id,
        })
        .select("id")
        .single();

      if (error) throw error;
      await recordMembershipHistory({
        memberId: data.id,
        action: "Created",
        toPlan: memberForm.plan,
        note: "Member profile created",
      });
      setMemberForm(initialMemberForm);
      await Promise.all([loadMembers(), loadMembershipHistory()]);
    } catch (err) {
      setNotice(err.message || "Unable to create member.");
    } finally {
      setSavingAction("");
    }
  }

  async function createCustomerMember(event) {
    event.preventDefault();
    setNotice("");
    setSavingAction("customer-profile");

    try {
      const existingMember = customerMembers[0];
      const values = {
        name: customerMemberForm.name,
        email: customerMemberForm.email || session.user.email,
        phone: customerMemberForm.phone || null,
      };
      const { error } = existingMember
        ? await supabase.from("members").update(values).eq("id", existingMember.id)
        : await supabase.from("members").insert({
            ...values,
            plan: "Basic",
            waiver_signed: false,
            included_hours_remaining: 0,
            renewal_date: addYears(new Date().toISOString(), 1),
            created_by: session.user.id,
            user_id: session.user.id,
          });

      if (error) throw error;
      await Promise.all([loadMembers(), loadNotificationLogs()]);
    } catch (err) {
      setNotice(err.message || "Unable to save customer profile.");
    } finally {
      setSavingAction("");
    }
  }

  async function toggleWaiver(member) {
    setNotice("");
    setSavingAction(`waiver-${member.id}`);

    try {
      const { error } = await supabase
        .from("members")
        .update({ waiver_signed: !member.waiver_signed })
        .eq("id", member.id);

      if (error) throw error;
      await recordMembershipHistory({
        memberId: member.id,
        action: member.waiver_signed ? "Waiver Removed" : "Waiver Signed",
        note: member.waiver_signed ? "Waiver marked missing" : "Waiver marked signed",
      });
      await Promise.all([loadMembers(), loadBookings(), loadMembershipHistory()]);
    } catch (err) {
      setNotice(err.message || "Unable to update waiver.");
    } finally {
      setSavingAction("");
    }
  }

  async function createBooking(event) {
    event.preventDefault();
    setNotice("");
    setSavingAction("booking");

    try {
      const selectedMember = members.find((member) => member.id === Number(bookingForm.member_id));

      if (!isStaff && !selectedMember?.waiver_signed) {
        throw new Error("Please complete and sign your waiver before booking a lane.");
      }

      const { data, error } = await supabase
        .from("bookings")
        .insert({
        member_id: Number(bookingForm.member_id),
        booking_date: bookingForm.booking_date,
        booking_time: bookingForm.booking_time,
        lane: Number(bookingForm.lane),
        duration: Number(bookingForm.duration),
        type: bookingForm.type,
        status: "Booked",
        booked_by: session.user.id,
        confirmation_status: "Pending",
        })
        .select("id, booking_date, booking_time, lane")
        .single();

      if (error) throw error;
      await recordNotification({
        bookingId: data.id,
        memberId: Number(bookingForm.member_id),
        channel: "email",
        recipient: session.user.email,
        subject: "Booking confirmation",
        body: `Lane ${data.lane} booked for ${data.booking_date} at ${String(data.booking_time).slice(0, 5)}.`,
      });
      await Promise.all([loadBookings(), loadNotificationLogs()]);
    } catch (err) {
      const message = err.message || "Unable to create booking.";
      setNotice(message.includes("unique") ? "That lane and time are already booked." : message);
    } finally {
      setSavingAction("");
    }
  }

  async function updateMemberPlan(member, nextPlanName) {
    const nextPlan = plans.find((plan) => plan.name === nextPlanName);

    if (!nextPlan || nextPlan.name === member.plan) return;

    setNotice("");
    setSavingAction(`plan-${member.id}`);

    try {
      const currentPlanIndex = plans.findIndex((plan) => plan.name === member.plan);
      const nextPlanIndex = plans.findIndex((plan) => plan.name === nextPlan.name);
      const action = nextPlanIndex > currentPlanIndex ? "Plan Upgraded" : "Plan Downgraded";
      const { error } = await supabase
        .from("members")
        .update({
          plan: nextPlan.name,
          included_hours_remaining: nextPlan.includedHours,
        })
        .eq("id", member.id);

      if (error) throw error;
      await recordMembershipHistory({
        memberId: member.id,
        action,
        fromPlan: member.plan,
        toPlan: nextPlan.name,
        note: `${member.name} moved from ${member.plan} to ${nextPlan.name}`,
      });
      await Promise.all([loadMembers(), loadMembershipHistory()]);
    } catch (err) {
      setNotice(err.message || "Unable to update membership plan.");
    } finally {
      setSavingAction("");
    }
  }

  async function renewMember(member) {
    setNotice("");
    setSavingAction(`renew-${member.id}`);

    try {
      const renewalBase = member.renewal_date && member.renewal_date > today ? member.renewal_date : today;
      const renewalDate = addYears(`${renewalBase}T00:00:00`, 1);
      const { error } = await supabase.from("members").update({ renewal_date: renewalDate }).eq("id", member.id);

      if (error) throw error;
      await recordMembershipHistory({
        memberId: member.id,
        action: "Renewed",
        fromPlan: member.plan,
        toPlan: member.plan,
        note: `Renewal extended to ${renewalDate}`,
      });
      await Promise.all([loadMembers(), loadMembershipHistory()]);
    } catch (err) {
      setNotice(err.message || "Unable to renew membership.");
    } finally {
      setSavingAction("");
    }
  }

  async function recordMembershipHistory({ memberId, action, fromPlan = null, toPlan = null, note = null }) {
    const { error } = await supabase.from("membership_history").insert({
      member_id: memberId,
      action,
      from_plan: fromPlan,
      to_plan: toPlan,
      note,
      created_by: session.user.id,
    });

    if (error) throw error;
  }

  async function signWaiver(member, typedName) {
    setNotice("");
    setSavingAction(`sign-waiver-${member.id}`);

    try {
      const { error: signatureError } = await supabase.from("waiver_signatures").insert({
        member_id: member.id,
        signed_by: session.user.id,
        typed_name: typedName,
        waiver_version: "2026-04",
        ip_acknowledgement: "Signed online",
      });

      if (signatureError) throw signatureError;

      const { error: memberError } = await supabase.from("members").update({ waiver_signed: true }).eq("id", member.id);
      if (memberError) throw memberError;

      await recordNotification({
        memberId: member.id,
        channel: "email",
        recipient: member.email || session.user.email,
        subject: "Waiver signed",
        body: `${typedName} signed the Front Line Training Center range waiver online.`,
      });

      await Promise.all([loadMembers(), loadNotificationLogs(), loadWaiverSignatures()]);
    } catch (err) {
      setNotice(err.message || "Unable to sign waiver.");
    } finally {
      setSavingAction("");
    }
  }

  async function createPaymentRequest(member, purpose = "Lane Booking", amountCents = 2500) {
    setNotice("");
    setSavingAction(`payment-${member.id}`);

    try {
      const { data, error } = await supabase
        .from("payment_requests")
        .insert({
          member_id: member.id,
          requested_by: session.user.id,
          amount_cents: amountCents,
          currency: "usd",
          purpose,
          status: "Pending",
          stripe_payment_link: stripePaymentLink || null,
        })
        .select("id")
        .single();

      if (error) throw error;

      await recordNotification({
        memberId: member.id,
        channel: "email",
        recipient: member.email || session.user.email,
        subject: "Payment request created",
        body: `${purpose} payment request created for $${(amountCents / 100).toFixed(2)}.`,
      });

      await Promise.all([loadPaymentRequests(), loadNotificationLogs()]);

      if (stripePaymentLink) {
        const url = new URL(stripePaymentLink);
        url.searchParams.set("client_reference_id", String(data.id));
        url.searchParams.set("prefilled_email", member.email || session.user.email);
        window.open(url.toString(), "_blank", "noopener,noreferrer");
      } else {
        setNotice("Payment request saved. Add VITE_STRIPE_PAYMENT_LINK to open Stripe checkout from the app.");
      }
    } catch (err) {
      setNotice(err.message || "Unable to create payment request.");
    } finally {
      setSavingAction("");
    }
  }

  async function recordNotification({ bookingId = null, memberId = null, channel, recipient, subject, body }) {
    const { error } = await supabase.from("notification_logs").insert({
      booking_id: bookingId,
      member_id: memberId,
      channel,
      recipient,
      subject,
      body,
      status: "Queued",
    });

    if (error) throw error;
  }

  async function updateBookingStatus(id, status) {
    setNotice("");
    setSavingAction(`booking-${id}`);

    try {
      const { error } = await supabase.from("bookings").update({ status }).eq("id", id);

      if (error) throw error;
      await recordNotification({
        bookingId: id,
        channel: "email",
        recipient: session.user.email,
        subject: `Booking ${status}`,
        body: `Booking status changed to ${status}.`,
      });
      await Promise.all([loadBookings(), loadNotificationLogs()]);
    } catch (err) {
      setNotice(err.message || "Unable to update booking.");
    } finally {
      setSavingAction("");
    }
  }

  async function updateBooking(id, bookingValues) {
    setNotice("");
    setSavingAction(`edit-booking-${id}`);

    try {
      const { error } = await supabase
        .from("bookings")
        .update({
          member_id: Number(bookingValues.member_id),
          booking_date: bookingValues.booking_date,
          booking_time: bookingValues.booking_time,
          lane: Number(bookingValues.lane),
          duration: Number(bookingValues.duration),
          type: bookingValues.type,
          status: bookingValues.status,
        })
        .eq("id", id);

      if (error) throw error;
      await recordNotification({
        bookingId: id,
        memberId: Number(bookingValues.member_id),
        channel: "email",
        recipient: session.user.email,
        subject: "Booking updated",
        body: `Booking moved to lane ${bookingValues.lane} on ${bookingValues.booking_date} at ${bookingValues.booking_time}.`,
      });
      await Promise.all([loadBookings(), loadNotificationLogs()]);
      return true;
    } catch (err) {
      const message = err.message || "Unable to update booking.";
      setNotice(message.includes("unique") ? "That lane and time are already booked." : message);
      return false;
    } finally {
      setSavingAction("");
    }
  }

  async function deleteBooking(id) {
    setNotice("");
    setSavingAction(`delete-booking-${id}`);

    try {
      const { error } = await supabase.from("bookings").delete().eq("id", id);

      if (error) throw error;
      await loadBookings();
    } catch (err) {
      setNotice(err.message || "Unable to delete booking.");
    } finally {
      setSavingAction("");
    }
  }

  const today = new Date().toISOString().slice(0, 10);
  const isStaff = profile?.role === "staff";
  const userId = session?.user?.id;
  const customerMembers = useMemo(
    () => members.filter((member) => userId && (member.user_id === userId || member.created_by === userId)),
    [members, userId],
  );
  const bookingMembers = isStaff ? members : customerMembers;
  const customerBookings = useMemo(() => {
    const customerMemberIds = new Set(customerMembers.map((member) => member.id));
    return bookings.filter((booking) => customerMemberIds.has(booking.member_id));
  }, [bookings, customerMembers]);

  useEffect(() => {
    if (!isStaff && customerMembers[0]?.id) {
      setBookingForm((prev) => ({ ...prev, member_id: String(customerMembers[0].id) }));
    }
  }, [customerMembers, isStaff]);

  useEffect(() => {
    if (profile && !isStaff && !["portal", "range"].includes(tab)) {
      setTab("portal");
    }

    if (isStaff && tab === "portal") {
      setTab("dashboard");
    }
  }, [isStaff, profile, tab]);

  const stats = useMemo(
    () => [
      { label: "Active Members", value: members.filter((member) => member.status === "Active").length },
      { label: "Bookings Today", value: bookings.filter((booking) => booking.booking_date === today).length },
      { label: "Missing Waivers", value: members.filter((member) => !member.waiver_signed).length },
      { label: "Low Stock Alerts", value: products.filter((product) => product.stock <= 8).length },
    ],
    [bookings, members, products, today],
  );

  const lanes = useMemo(() => {
    const usedLanes = new Set(
      bookings
        .filter((booking) => booking.booking_date === today && booking.status !== "Cancelled")
        .map((booking) => booking.lane),
    );

    return [1, 2, 3, 4, 5, 6].map((lane) => ({ lane, occupied: usedLanes.has(lane) }));
  }, [bookings, today]);

  if (!authReady) {
    return <div className="page-loader">Checking your session...</div>;
  }

  if (!session) {
    return <AuthScreen />;
  }

  return (
    <Shell
      isStaff={isStaff}
      loading={loading}
      notice={notice}
      onRefresh={loadAll}
      onSignOut={signOut}
      profile={profile}
      session={session}
      stats={stats}
      tab={tab}
      setTab={setTab}
    >
      {!isStaff && (tab === "portal" || tab === "dashboard") && (
        <CustomerPortal
          bookings={customerBookings}
          customerMember={customerMembers[0] || null}
          customerMemberForm={customerMemberForm}
          onCancelBooking={(id) => updateBookingStatus(id, "Cancelled")}
          onSaveProfile={createCustomerMember}
          onSignWaiver={signWaiver}
          savingAction={savingAction}
          setCustomerMemberForm={setCustomerMemberForm}
        />
      )}

      {tab === "dashboard" && isStaff && (
        <Dashboard
          bookings={bookings}
          isStaff={isStaff}
          lanes={lanes}
          membershipHistory={membershipHistory}
          members={members}
          notificationLogs={notificationLogs}
          paymentRequests={paymentRequests}
          products={products}
          today={today}
          waiverSignatures={waiverSignatures}
        />
      )}

      {tab === "members" && isStaff && (
        <MembersSection
          memberForm={memberForm}
          membershipHistory={membershipHistory}
          members={members}
          onAddMember={addMember}
          onRenewMember={renewMember}
          onToggleWaiver={toggleWaiver}
          onUpdatePlan={updateMemberPlan}
          plans={plans}
          savingAction={savingAction}
          setMemberForm={setMemberForm}
        />
      )}

      {tab === "range" && (
        <RangeSection
          bookingForm={bookingForm}
          customerMemberForm={customerMemberForm}
          customerMembers={customerMembers}
          bookings={bookings}
          frontlineSiteUrl={frontlineSiteUrl}
          isStaff={isStaff}
          members={bookingMembers}
          onCreateBooking={createBooking}
          onCreateCustomerMember={createCustomerMember}
          onCreatePaymentRequest={createPaymentRequest}
          onDeleteBooking={deleteBooking}
          onEditBooking={updateBooking}
          onSignWaiver={signWaiver}
          onUpdateStatus={updateBookingStatus}
          savingAction={savingAction}
          setBookingForm={setBookingForm}
          setCustomerMemberForm={setCustomerMemberForm}
          stripeEnabled={Boolean(stripePaymentLink)}
        />
      )}

      {tab === "store" && isStaff && <StoreSection products={products} />}
    </Shell>
  );
}
