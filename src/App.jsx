import React, { useEffect, useMemo, useState } from "react";
import { AuthScreen } from "./components/AuthScreen.jsx";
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
  const [products, setProducts] = useState([]);
  const [tab, setTab] = useState("dashboard");
  const [loading, setLoading] = useState(true);
  const [savingAction, setSavingAction] = useState("");
  const [notice, setNotice] = useState("");
  const [memberForm, setMemberForm] = useState(initialMemberForm);
  const [bookingForm, setBookingForm] = useState(initialBookingForm);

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
      setProducts([]);
      setLoading(false);
      return;
    }

    loadAll();
  }, [session]);

  async function loadAll() {
    setLoading(true);
    setNotice("");

    try {
      await Promise.all([loadProfile(), loadMembers(), loadMembershipHistory(), loadBookings(), loadProducts()]);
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
      const { error } = await supabase.from("bookings").insert({
        member_id: Number(bookingForm.member_id),
        booking_date: bookingForm.booking_date,
        booking_time: bookingForm.booking_time,
        lane: Number(bookingForm.lane),
        duration: Number(bookingForm.duration),
        type: bookingForm.type,
        status: "Booked",
        booked_by: session.user.id,
      });

      if (error) throw error;
      await loadBookings();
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

  async function updateBookingStatus(id, status) {
    setNotice("");
    setSavingAction(`booking-${id}`);

    try {
      const { error } = await supabase.from("bookings").update({ status }).eq("id", id);

      if (error) throw error;
      await loadBookings();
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
      await loadBookings();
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
      {tab === "dashboard" && (
        <Dashboard
          bookings={bookings}
          isStaff={isStaff}
          lanes={lanes}
          membershipHistory={membershipHistory}
          members={members}
          products={products}
          today={today}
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
          bookings={bookings}
          isStaff={isStaff}
          members={members}
          onCreateBooking={createBooking}
          onDeleteBooking={deleteBooking}
          onEditBooking={updateBooking}
          onUpdateStatus={updateBookingStatus}
          savingAction={savingAction}
          setBookingForm={setBookingForm}
        />
      )}

      {tab === "store" && isStaff && <StoreSection products={products} />}
    </Shell>
  );
}
