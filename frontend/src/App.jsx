import React, { useState, useEffect } from "react";
import {
  Users, Stethoscope, Calendar, DollarSign, CheckCircle2,
  Sparkles, FileText, PlusCircle, Send, ShieldAlert, Pill,
  FlaskConical, CreditCard, Search, AlertTriangle, Printer,
  Activity, RefreshCw, LogOut, UserCircle, Briefcase
} from "lucide-react";
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";
import GlassNavigation from "./components/layout/GlassNavigation";
import RoleAuthPortals from "./pages/RoleAuthPortals";
import api from "./services/api";

const REVENUE_CHART_DATA = [
  { day: "Mon", revenue: 14500, patients: 12 },
  { day: "Tue", revenue: 21000, patients: 18 },
  { day: "Wed", revenue: 18500, patients: 15 },
  { day: "Thu", revenue: 29000, patients: 24 },
  { day: "Fri", revenue: 34500, patients: 28 },
  { day: "Sat", revenue: 41000, patients: 33 },
];

const INITIAL_STAFF = [
  {
    id: 1,
    staff_code: "STF-001",
    full_name: "Sana Tariq",
    role: "Receptionist",
    phone: "+92 300 4112233",
    shift: "Morning (09:00 AM - 05:00 PM)",
    attendance: "Present",
    salary: 45000,
  },
  {
    id: 2,
    staff_code: "STF-002",
    full_name: "Bilal Ahmed",
    role: "Pharmacist",
    phone: "+92 321 5566778",
    shift: "Evening (02:00 PM - 10:00 PM)",
    attendance: "Present",
    salary: 65000,
  },
  {
    id: 3,
    staff_code: "STF-003",
    full_name: "Hina Mahmood",
    role: "Lab Technician",
    phone: "+92 333 7788990",
    shift: "Morning (08:30 AM - 04:30 PM)",
    attendance: "On Leave",
    salary: 55000,
  },
];

const getInitials = (name = "") =>
  name
    .replace(/^Dr\.?\s+/i, "")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("") || "MC";

export default function App() {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem("medicore_user");
    return saved ? JSON.parse(saved) : null;
  });
  const [darkMode, setDarkMode] = useState(true);
  const [sidebarExpanded, setSidebarExpanded] = useState(false);
  const [activeTab, setActiveTab] = useState("dashboard");
  const [searchQuery, setSearchQuery] = useState("");

  // Module Data States
  const [adminStats, setAdminStats] = useState(null);
  const [allDoctors, setAllDoctors] = useState([]);
  const [allPatients, setAllPatients] = useState([]);
  const [allAppointments, setAllAppointments] = useState([]);
  const [doctorPatients, setDoctorPatients] = useState([]);
  const [availableDoctors, setAvailableDoctors] = useState([]);
  const [myAppointments, setMyAppointments] = useState([]);
  const [medicines, setMedicines] = useState([]);
  const [labTests, setLabTests] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [staffList, setStaffList] = useState(() => {
    const saved = localStorage.getItem("medicore_staff");
    return saved ? JSON.parse(saved) : INITIAL_STAFF;
  });

  // Modals
  const [bookingDoc, setBookingDoc] = useState(null);
  const [bookingForm, setBookingForm] = useState({ appointment_date: "2026-12-10", appointment_time: "11:00 AM", reason: "" });
  const [emrAppt, setEmrAppt] = useState(null);
  const [emrForm, setEmrForm] = useState({ diagnosis: "", prescription: "", treatment_plan: "", doctor_notes: "" });
  const [showAddMed, setShowAddMed] = useState(false);
  const [newMed, setNewMed] = useState({ name: "", category: "General", stock_quantity: 50, unit_price: 50, expiry_date: "2027-12-31", supplier: "GSK" });
  const [showAddDoc, setShowAddDoc] = useState(false);
  const [newDoc, setNewDoc] = useState({ full_name: "", email: "", password: "doctor123", phone: "", specialization: "General Physician", qualification: "MBBS", consultation_fee: 1500, available_days: "Mon - Sat", available_time: "10:00 AM - 05:00 PM" });
  const [showAddPt, setShowAddPt] = useState(false);
  const [newPt, setNewPt] = useState({ full_name: "", email: "", password: "patient123", phone: "", age: 30, gender: "Male", blood_group: "O+", allergies: "None" });
  const [showAddLab, setShowAddLab] = useState(false);
  const [newLab, setNewLab] = useState({ patient_id: 1, test_name: "Complete Blood Count (CBC)", category: "Hematology" });
  const [showAddStaff, setShowAddStaff] = useState(false);
  const [newStaff, setNewStaff] = useState({
    full_name: "",
    role: "Receptionist",
    phone: "",
    shift: "Morning (09:00 AM - 05:00 PM)",
    attendance: "Present",
    salary: 45000,
  });

  // Profile Modal State
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [profileForm, setProfileForm] = useState({
    full_name: user?.full_name || "",
    phone: user?.phone || "",
    description: user?.description || "",
  });

  // AI Assistant
  const [aiInput, setAiInput] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [aiMessages, setAiMessages] = useState([
    { sender: "ai", text: "Assalam-o-Alaikum! Main MediCore AI Concierge hoon. Aap mujhse doctors ki timings, fees, clinic stats, ya appointment booking ke baare mein pooch sakte hain." },
  ]);

  useEffect(() => {
    localStorage.setItem("medicore_staff", JSON.stringify(staffList));
  }, [staffList]);

  useEffect(() => {
    if (!user) return;
    if (user.role === "admin") {
      setActiveTab("dashboard");
      loadAdminAll();
    } else if (user.role === "doctor") {
      setActiveTab("dashboard");
      loadDoctorAll();
    } else if (user.role === "patient") {
      setActiveTab("doctors");
      loadPatientAll();
    }
  }, [user]);

  const loadAdminAll = async () => {
    try {
      const [stats, docs, pts, appts, meds, labs, invs] = await Promise.all([
        api.get("/api/admin/overview"),
        api.get("/api/admin/doctors"),
        api.get("/api/admin/patients"),
        api.get("/api/admin/appointments"),
        api.get("/api/pharmacy/medicines"),
        api.get("/api/lab/tests"),
        api.get("/api/billing/invoices"),
      ]);
      setAdminStats(stats.data);
      setAllDoctors(docs.data);
      setAllPatients(pts.data);
      setAllAppointments(appts.data);
      setMedicines(meds.data);
      setLabTests(labs.data);
      setInvoices(invs.data);
    } catch (err) { console.error(err); }
  };

  const loadDoctorAll = async () => {
    try {
      const [pts, labs] = await Promise.all([
        api.get("/api/doctor/my-patients"),
        api.get("/api/lab/tests"),
      ]);
      setDoctorPatients(pts.data);
      setLabTests(labs.data);
    } catch (err) { console.error(err); }
  };

  const loadPatientAll = async () => {
    try {
      const [docs, appts, labs, invs] = await Promise.all([
        api.get("/api/patient/doctors"),
        api.get("/api/patient/my-appointments"),
        api.get("/api/lab/tests"),
        api.get("/api/billing/invoices"),
      ]);
      setAvailableDoctors(docs.data);
      setMyAppointments(appts.data);
      setLabTests(labs.data);
      setInvoices(invs.data);
    } catch (err) { console.error(err); }
  };

  const handleOpenProfile = () => {
    setProfileForm({
      full_name: user?.full_name || "",
      phone: user?.phone || "",
      description: user?.description || "",
    });
    setShowProfileModal(true);
  };

  const handleSaveProfile = (e) => {
    e.preventDefault();
    const updatedUser = {
      ...user,
      full_name: profileForm.full_name,
      phone: profileForm.phone,
      description: profileForm.description,
    };
    setUser(updatedUser);
    localStorage.setItem("medicore_user", JSON.stringify(updatedUser));
    setShowProfileModal(false);
  };

  const handleAddStaff = (e) => {
    e.preventDefault();
    const nextNum = String(staffList.length + 1).padStart(3, "0");
    const created = {
      id: Date.now(),
      staff_code: `STF-${nextNum}`,
      ...newStaff,
      salary: Number(newStaff.salary) || 0,
    };
    setStaffList([...staffList, created]);
    setNewStaff({
      full_name: "",
      role: "Receptionist",
      phone: "",
      shift: "Morning (09:00 AM - 05:00 PM)",
      attendance: "Present",
      salary: 45000,
    });
    setShowAddStaff(false);
  };

  const handleToggleAttendance = (staffId) => {
    setStaffList((prev) =>
      prev.map((member) =>
        member.id === staffId
          ? { ...member, attendance: member.attendance === "Present" ? "On Leave" : "Present" }
          : member
      )
    );
  };

  const handleBookAppointment = async (e) => {
    e.preventDefault();
    try {
      await api.post("/api/patient/book-appointment", { doctor_id: bookingDoc.doctor_id, ...bookingForm });
      alert(`Appointment confirmed with ${bookingDoc.full_name}!`);
      setBookingDoc(null);
      loadPatientAll();
    } catch (err) { alert(err.response?.data?.detail || "Booking failed"); }
  };

  const handleSaveEMR = async (e) => {
    e.preventDefault();
    try {
      await api.post("/api/doctor/emr", { appointment_id: emrAppt.appointment_id, ...emrForm });
      alert("EMR & Digital Prescription saved!");
      setEmrAppt(null);
      loadDoctorAll();
    } catch (err) { alert("Error saving EMR"); }
  };

  const handleUpdateApptStatus = async (apptId, status) => {
    try {
      await api.patch(`/api/appointments/${apptId}/status`, { status });
      if (user.role === "admin") loadAdminAll();
      if (user.role === "doctor") loadDoctorAll();
      if (user.role === "patient") loadPatientAll();
    } catch (err) { alert("Failed to update status"); }
  };

  const handleAddMedicine = async (e) => {
    e.preventDefault();
    try {
      await api.post("/api/pharmacy/medicines", { ...newMed, stock_quantity: Number(newMed.stock_quantity), unit_price: Number(newMed.unit_price) });
      setShowAddMed(false);
      loadAdminAll();
    } catch (err) { alert("Failed to add medicine"); }
  };

  const handleRestockMed = async (id) => {
    try {
      await api.patch(`/api/pharmacy/medicines/${id}/restock`);
      loadAdminAll();
    } catch (err) { alert("Restock failed"); }
  };

  const handleAddDoctor = async (e) => {
    e.preventDefault();
    try {
      await api.post("/api/auth/register/doctor", { ...newDoc, consultation_fee: Number(newDoc.consultation_fee), experience_years: 4 });
      setShowAddDoc(false);
      loadAdminAll();
    } catch (err) { alert(err.response?.data?.detail || "Failed to add doctor"); }
  };

  const handleAddPatient = async (e) => {
    e.preventDefault();
    try {
      await api.post("/api/auth/register/patient", { ...newPt, age: Number(newPt.age) });
      setShowAddPt(false);
      loadAdminAll();
    } catch (err) { alert(err.response?.data?.detail || "Failed to add patient"); }
  };

  const handleAddLabTest = async (e) => {
    e.preventDefault();
    try {
      await api.post("/api/lab/tests", { ...newLab, patient_id: Number(newLab.patient_id) });
      setShowAddLab(false);
      if (user.role === "admin") loadAdminAll();
      if (user.role === "doctor") loadDoctorAll();
    } catch (err) { alert("Failed to order lab test"); }
  };

  const handleCompleteLab = async (testId) => {
    const result = prompt("Enter Lab Test Result Summary:", "All parameters within normal range.");
    if (!result) return;
    try {
      await api.patch(`/api/lab/tests/${testId}`, { status: "completed", result_summary: result });
      if (user.role === "admin") loadAdminAll();
      if (user.role === "doctor") loadDoctorAll();
    } catch (err) { alert("Failed to update lab report"); }
  };

  const handleMarkPaid = async (id) => {
    try {
      await api.patch(`/api/billing/invoices/${id}/pay`);
      loadAdminAll();
    } catch (err) { alert("Error updating invoice"); }
  };

  const handleLogout = () => {
    localStorage.removeItem("medicore_token");
    localStorage.removeItem("medicore_user");
    setUser(null);
  };

  const sendAiMessage = async (textToSend) => {
    if (!textToSend.trim()) return;
    const updated = [...aiMessages, { sender: "user", text: textToSend }];
    setAiMessages(updated);
    setAiInput("");
    setAiLoading(true);
    try {
      const res = await api.post("/api/ai/chat", { message: textToSend });
      setAiMessages([...updated, { sender: "ai", text: res.data.reply }]);
    } catch (err) {
      setAiMessages([...updated, { sender: "ai", text: "Connection error with MediCore AI server." }]);
    } finally {
      setAiLoading(false);
    }
  };

  if (!user) {
    return <RoleAuthPortals onAuthSuccess={(u) => setUser(u)} darkMode={darkMode} setDarkMode={setDarkMode} />;
  }

  const q = searchQuery.toLowerCase();

  return (
    <div
      className={`min-h-screen transition-all duration-300 pb-28 md:pb-12 pr-5 pl-5 pt-5 ${
        sidebarExpanded ? "md:pl-72" : "md:pl-28"
      } ${
        darkMode
          ? "bg-[radial-gradient(ellipse_at_top_right,_#132620_0%,_#090b0e_55%,_#050608_100%)] text-zinc-100"
          : "light-mode bg-gradient-to-br from-stone-100 via-emerald-50/40 to-zinc-200 text-zinc-900"
      }`}
    >
      <GlassNavigation
        role={user.role}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        user={user}
        onLogout={handleLogout}
        onOpenProfile={handleOpenProfile}
        darkMode={darkMode}
        setDarkMode={setDarkMode}
        expanded={sidebarExpanded}
        setExpanded={setSidebarExpanded}
      />

      {/* TOP EXECUTIVE HEADER */}
      <header className="glass-panel rounded-[28px] p-5 md:p-6 mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-[11px] uppercase tracking-[0.2em] text-emerald-400 font-semibold">
              MediCore Executive • {user.role} Portal
            </span>
          </div>
          <h1 className="text-xl md:text-2xl font-bold tracking-tight mt-1">Welcome back, {user.full_name}</h1>
          {user.description && (
            <p className="text-xs opacity-75 mt-1 max-w-xl italic">"{user.description}"</p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search size={15} className="absolute left-3.5 top-2.5 text-emerald-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search records..."
              className="pl-9 pr-4 py-2 rounded-2xl bg-white/[0.06] border border-white/10 text-xs outline-none focus:border-emerald-400"
            />
          </div>

          <button
            onClick={handleOpenProfile}
            title="Open & Edit Profile"
            className="px-4 py-2 rounded-2xl glass-icon-box text-xs font-semibold text-amber-300 flex items-center gap-2 cursor-pointer"
          >
            <UserCircle size={16} />
            <span className="hidden sm:inline">{user.email}</span>
          </button>

          <button
            onClick={handleLogout}
            className="px-4 py-2 rounded-2xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-rose-300 text-xs font-bold flex items-center gap-1.5 transition cursor-pointer"
          >
            <LogOut size={14} /> Logout
          </button>
        </div>
      </header>

      {/* ADMIN WORKSPACE */}
      {user.role === "admin" && (
        <>
          {activeTab === "dashboard" && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  { label: "Total Patients", value: adminStats?.total_patients ?? 0, icon: Users, tab: "patients", accent: "text-emerald-400" },
                  { label: "Medical Specialists", value: adminStats?.total_doctors ?? 0, icon: Stethoscope, tab: "doctors", accent: "text-teal-400" },
                  { label: "Scheduled Visits", value: adminStats?.total_appointments ?? 0, icon: Calendar, tab: "appointments", accent: "text-amber-400" },
                  { label: "Collected Revenue", value: `Rs. ${adminStats?.total_revenue ?? 0}`, icon: DollarSign, tab: "billing", accent: "text-emerald-300" },
                ].map((stat, idx) => {
                  const Icon = stat.icon;
                  return (
                    <button
                      key={idx}
                      onClick={() => setActiveTab(stat.tab)}
                      className="glass-panel premium-card rounded-[26px] p-5 flex items-center justify-between text-left cursor-pointer"
                    >
                      <div>
                        <p className="text-xs opacity-65 font-medium">{stat.label}</p>
                        <h3 className="text-2xl font-bold mt-1 tracking-tight">{stat.value}</h3>
                      </div>
                      <div className={`w-12 h-12 rounded-2xl glass-icon-box flex items-center justify-center ${stat.accent}`}>
                        <Icon size={22} />
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="glass-panel rounded-[28px] p-6">
                <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                  <h2 className="font-bold text-lg flex items-center gap-2">
                    <Activity size={19} className="text-emerald-400" /> Weekly Clinic Revenue & Patient Flow
                  </h2>
                  <button
                    onClick={() => setActiveTab("staff")}
                    className="px-4 py-2 rounded-2xl glass-icon-box text-xs font-bold text-amber-300 flex items-center gap-1.5 cursor-pointer"
                  >
                    <Briefcase size={14} /> Manage Staff ({staffList.length})
                  </button>
                </div>
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={REVENUE_CHART_DATA}>
                      <XAxis dataKey="day" stroke="#a1a1aa" fontSize={12} />
                      <YAxis stroke="#a1a1aa" fontSize={12} />
                      <Tooltip contentStyle={{ backgroundColor: "#12161c", borderRadius: "16px", border: "1px solid rgba(16,185,129,0.25)" }} />
                      <Area type="monotone" dataKey="revenue" stroke="#10b981" strokeWidth={2.5} fill="#10b981" fillOpacity={0.22} />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          )}

          {activeTab === "patients" && (
            <div className="glass-panel rounded-[28px] p-6">
              <div className="flex justify-between items-center mb-5">
                <h2 className="font-bold text-lg">All Registered Patients ({allPatients.length})</h2>
                <button onClick={() => setShowAddPt(true)} className="px-4 py-2 rounded-2xl bg-gradient-to-r from-emerald-400 to-teal-500 text-zinc-950 font-bold text-xs cursor-pointer">+ Register Patient</button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {allPatients.filter(p => p.full_name.toLowerCase().includes(q) || p.patient_code.toLowerCase().includes(q)).map((p) => (
                  <div key={p.patient_id} className="premium-card rounded-[26px] p-5 space-y-2.5">
                    <div className="flex justify-between items-center">
                      <span className="text-xs font-mono text-emerald-400">{p.patient_code}</span>
                      <span className="px-2.5 py-0.5 rounded-lg glass-icon-box text-xs text-amber-300 font-semibold">{p.blood_group}</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-2xl glass-icon-box flex items-center justify-center text-xs font-bold text-emerald-300 shrink-0">
                        {getInitials(p.full_name)}
                      </div>
                      <div>
                        <h3 className="font-bold text-base">{p.full_name}</h3>
                        <p className="text-xs opacity-70">{p.gender} • {p.age} yrs • {p.phone}</p>
                      </div>
                    </div>
                    <p className="text-xs text-rose-300">Allergies: {p.allergies}</p>
                    <p className="text-xs opacity-70">History: {p.medical_history}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === "doctors" && (
            <div className="glass-panel rounded-[28px] p-6">
              <div className="flex justify-between items-center mb-5">
                <h2 className="font-bold text-lg">Clinic Specialists & Doctors ({allDoctors.length})</h2>
                <button onClick={() => setShowAddDoc(true)} className="px-4 py-2 rounded-2xl bg-gradient-to-r from-emerald-400 to-teal-500 text-zinc-950 font-bold text-xs cursor-pointer">+ Add Doctor</button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {allDoctors.filter(d => d.full_name.toLowerCase().includes(q) || d.specialization.toLowerCase().includes(q)).map((d) => (
                  <div key={d.doctor_id} className="premium-card rounded-[26px] p-5 space-y-2.5">
                    <div className="flex justify-between items-center">
                      <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-emerald-400/20 to-teal-500/10 border border-emerald-400/30 flex items-center justify-center text-sm font-extrabold text-emerald-300">
                        {getInitials(d.full_name)}
                      </div>
                      <span className="px-3 py-1 rounded-xl glass-icon-box text-xs font-bold text-amber-300">Rs. {d.consultation_fee}</span>
                    </div>
                    <h3 className="font-bold text-base pt-1">{d.full_name}</h3>
                    <p className="text-xs text-emerald-400 font-semibold">{d.specialization}</p>
                    <p className="text-xs opacity-70">{d.qualification}</p>
                    <p className="text-xs opacity-70">{d.available_days} ({d.available_time})</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === "staff" && (
            <div className="glass-panel rounded-[28px] p-6">
              <div className="flex flex-wrap justify-between items-center gap-3 mb-5">
                <div>
                  <h2 className="font-bold text-lg flex items-center gap-2">
                    <Briefcase size={19} className="text-emerald-400" /> Staff Management ({staffList.length})
                  </h2>
                  <p className="text-xs opacity-70">Roles, shifts, attendance, and monthly salary records.</p>
                </div>
                <button
                  onClick={() => setShowAddStaff(true)}
                  className="px-4 py-2 rounded-2xl bg-gradient-to-r from-emerald-400 to-teal-500 text-zinc-950 font-bold text-xs cursor-pointer"
                >
                  + Add Staff Member
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {staffList
                  .filter(
                    (s) =>
                      s.full_name.toLowerCase().includes(q) ||
                      s.role.toLowerCase().includes(q) ||
                      s.staff_code.toLowerCase().includes(q)
                  )
                  .map((member) => (
                    <div key={member.id} className="premium-card rounded-[26px] p-5 flex flex-col justify-between gap-4">
                      <div className="space-y-2">
                        <div className="flex justify-between items-center">
                          <span className="text-xs font-mono text-emerald-400">{member.staff_code}</span>
                          <span className="px-2.5 py-0.5 rounded-lg glass-icon-box text-xs text-amber-300 font-semibold">
                            Rs. {member.salary}
                          </span>
                        </div>
                        <div className="flex items-center gap-3 pt-1">
                          <div className="w-10 h-10 rounded-2xl glass-icon-box flex items-center justify-center text-xs font-bold text-emerald-300 shrink-0">
                            {getInitials(member.full_name)}
                          </div>
                          <div>
                            <h3 className="font-bold text-base">{member.full_name}</h3>
                            <p className="text-xs text-emerald-400 font-semibold">{member.role}</p>
                          </div>
                        </div>
                        <p className="text-xs opacity-75">Phone: {member.phone || "N/A"}</p>
                        <p className="text-xs opacity-75">Shift: {member.shift}</p>
                      </div>

                      <div className="flex items-center justify-between pt-2 border-t border-white/10">
                        <span
                          className={`text-xs px-3 py-1 rounded-full font-semibold ${
                            member.attendance === "Present"
                              ? "bg-emerald-500/20 text-emerald-300"
                              : "bg-amber-500/20 text-amber-300"
                          }`}
                        >
                          {member.attendance}
                        </span>
                        <button
                          onClick={() => handleToggleAttendance(member.id)}
                          className="px-3 py-1.5 rounded-xl glass-icon-box text-xs font-semibold text-emerald-300 cursor-pointer"
                        >
                          Toggle Attendance
                        </button>
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          )}

          {activeTab === "appointments" && (
            <div className="glass-panel rounded-[28px] p-6">
              <h2 className="font-bold text-lg mb-4">All Clinic Appointments ({allAppointments.length})</h2>
              <div className="space-y-3">
                {allAppointments.filter(a => a.patient_name.toLowerCase().includes(q) || a.doctor_name.toLowerCase().includes(q)).map((a) => (
                  <div key={a.appointment_id} className="premium-card p-4 rounded-2xl flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <p className="font-bold text-sm">{a.patient_name} ({a.patient_code}) → <span className="text-emerald-400">{a.doctor_name}</span></p>
                      <p className="text-xs opacity-75">{a.appointment_date} at {a.appointment_time} • {a.reason}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="px-3 py-1 rounded-full glass-icon-box text-xs uppercase font-semibold text-amber-300">{a.status}</span>
                      {a.status === "pending" && (
                        <button onClick={() => handleUpdateApptStatus(a.appointment_id, "confirmed")} className="px-3 py-1 rounded-xl bg-emerald-400 text-zinc-950 font-bold text-xs cursor-pointer">Confirm</button>
                      )}
                      {a.status !== "cancelled" && a.status !== "completed" && (
                        <button onClick={() => handleUpdateApptStatus(a.appointment_id, "cancelled")} className="px-3 py-1 rounded-xl bg-rose-500/20 text-rose-300 text-xs cursor-pointer">Cancel</button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === "pharmacy" && (
            <div className="glass-panel rounded-[28px] p-6">
              <div className="flex justify-between items-center mb-4">
                <h2 className="font-bold text-lg flex items-center gap-2"><Pill size={19} className="text-emerald-400" /> Pharmacy Inventory ({medicines.length})</h2>
                <button onClick={() => setShowAddMed(true)} className="px-4 py-2 rounded-2xl bg-gradient-to-r from-emerald-400 to-teal-500 text-zinc-950 font-bold text-xs cursor-pointer">+ Add Medicine</button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {medicines.filter(m => m.name.toLowerCase().includes(q)).map((m) => (
                  <div key={m.id} className="premium-card p-4 rounded-[24px] flex flex-col justify-between gap-3">
                    <div className="space-y-1.5">
                      <div className="flex justify-between items-center">
                        <span className="text-xs text-emerald-400">{m.category}</span>
                        {m.stock_quantity < 15 && <span className="text-[10px] px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-300 flex items-center gap-1"><AlertTriangle size={11} /> Low Stock</span>}
                      </div>
                      <h3 className="font-bold text-sm">{m.name}</h3>
                      <p className="text-xs opacity-75">Stock: <strong>{m.stock_quantity}</strong> units • Rs. {m.unit_price}</p>
                      <p className="text-[11px] opacity-60">Exp: {m.expiry_date} • {m.supplier}</p>
                    </div>
                    <button onClick={() => handleRestockMed(m.id)} className="w-full py-2 rounded-xl glass-icon-box text-xs font-semibold text-emerald-300 flex items-center justify-center gap-1 cursor-pointer">
                      <RefreshCw size={12} /> Restock +50
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === "lab" && (
            <div className="glass-panel rounded-[28px] p-6">
              <div className="flex justify-between items-center mb-4">
                <h2 className="font-bold text-lg flex items-center gap-2"><FlaskConical size={19} className="text-emerald-400" /> Laboratory Tests & Reports</h2>
                <button onClick={() => setShowAddLab(true)} className="px-4 py-2 rounded-2xl bg-gradient-to-r from-emerald-400 to-teal-500 text-zinc-950 font-bold text-xs cursor-pointer">+ New Lab Request</button>
              </div>
              <div className="space-y-3">
                {labTests.map((t) => (
                  <div key={t.id} className="premium-card p-4 rounded-2xl flex flex-wrap justify-between items-center gap-3">
                    <div>
                      <span className="text-xs text-emerald-400">{t.category} • {t.patient_name} ({t.patient_code})</span>
                      <h3 className="font-bold text-sm">{t.test_name}</h3>
                      <p className="text-xs opacity-75 mt-1">{t.result_summary}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="px-3 py-1 rounded-full glass-icon-box text-xs uppercase text-emerald-300">{t.status}</span>
                      {t.status !== "completed" && (
                        <button onClick={() => handleCompleteLab(t.id)} className="px-3 py-1.5 rounded-xl bg-emerald-400 text-zinc-950 font-bold text-xs cursor-pointer">Upload Result</button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === "billing" && (
            <div className="glass-panel rounded-[28px] p-6">
              <h2 className="font-bold text-lg mb-4 flex items-center gap-2"><CreditCard size={19} className="text-emerald-400" /> Billing & Invoices</h2>
              <div className="space-y-3">
                {invoices.map((inv) => (
                  <div key={inv.id} className="premium-card p-4 rounded-2xl flex flex-wrap justify-between items-center gap-4">
                    <div>
                      <p className="font-bold text-sm">INV-#{inv.id} — {inv.patient_name} ({inv.patient_code})</p>
                      <p className="text-xs opacity-75">Consultation: Rs. {inv.consultation_fee} | Pharmacy: Rs. {inv.medicine_charges} | Lab: Rs. {inv.lab_charges}</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-bold text-sm text-amber-300">Rs. {inv.total_amount}</span>
                      {inv.payment_status === "pending" ? (
                        <button onClick={() => handleMarkPaid(inv.id)} className="px-3 py-1.5 rounded-xl bg-emerald-400 text-zinc-950 font-bold text-xs cursor-pointer">Mark Paid</button>
                      ) : (
                        <span className="px-3 py-1 rounded-xl bg-emerald-500/20 text-emerald-300 text-xs font-bold">PAID</span>
                      )}
                      <button onClick={() => window.print()} className="p-2 rounded-xl glass-icon-box text-emerald-400 cursor-pointer" title="Print Receipt"><Printer size={14} /></button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}

      {/* DOCTOR WORKSPACE */}
      {user.role === "doctor" && (
        <>
          {(activeTab === "dashboard" || activeTab === "appointments" || activeTab === "emr") && (
            <div className="glass-panel rounded-[28px] p-6">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h2 className="text-lg font-bold">
                    {activeTab === "emr" ? "Electronic Medical Records (EMR & Rx)" : "My Assigned Patients & Schedule"}
                  </h2>
                  <p className="text-xs opacity-70">Strict Privacy Mode: Showing only patients assigned to {user.full_name}.</p>
                </div>
                <span className="px-4 py-2 rounded-2xl glass-icon-box text-xs font-bold text-emerald-400">{doctorPatients.length} Patients</span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {doctorPatients.filter(item => item.patient.full_name.toLowerCase().includes(q)).map((item) => (
                  <div key={item.appointment_id} className="premium-card rounded-[26px] p-5 flex flex-col justify-between gap-4">
                    <div>
                      <div className="flex justify-between items-center">
                        <span className="text-xs font-mono text-emerald-400">{item.patient.patient_code}</span>
                        <span className={`text-[11px] px-3 py-1 rounded-full font-semibold ${item.status === "completed" ? "bg-emerald-500/20 text-emerald-300" : "bg-amber-500/20 text-amber-300"}`}>{item.status.toUpperCase()}</span>
                      </div>
                      <h3 className="text-base font-bold mt-2">{item.patient.full_name}</h3>
                      <p className="text-xs opacity-75">Age: {item.patient.age} • {item.patient.gender} • Blood: {item.patient.blood_group}</p>
                      <p className="text-xs text-rose-300 mt-1">Allergies: {item.patient.allergies}</p>
                      <div className="mt-3 p-3.5 rounded-2xl bg-black/30 border border-white/5 text-xs">
                        <p className="text-amber-300 font-semibold">{item.appointment_date} at {item.appointment_time}</p>
                        <p className="opacity-80 mt-1">Reason: {item.reason}</p>
                        {item.emr && (
                          <div className="mt-2 pt-2 border-t border-white/10 text-emerald-300">
                            <p><strong>Diagnosis:</strong> {item.emr.diagnosis}</p>
                            <p><strong>Rx:</strong> {item.emr.prescription}</p>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex gap-2">
                      {item.status === "pending" && (
                        <button onClick={() => handleUpdateApptStatus(item.appointment_id, "confirmed")} className="px-3 py-2.5 rounded-2xl glass-icon-box text-xs font-semibold text-emerald-300 cursor-pointer">
                          Confirm Visit
                        </button>
                      )}
                      <button
                        onClick={() => {
                          setEmrAppt(item);
                          setEmrForm({ diagnosis: item.emr?.diagnosis || "", prescription: item.emr?.prescription || "", treatment_plan: item.emr?.treatment_plan || "", doctor_notes: "" });
                        }}
                        className="flex-1 py-2.5 rounded-2xl bg-gradient-to-r from-emerald-400 to-teal-500 text-zinc-950 font-bold text-xs flex items-center justify-center gap-2 cursor-pointer"
                      >
                        <FileText size={15} /> {item.emr ? "Update EMR & Rx" : "Write Diagnosis & Rx"}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === "lab" && (
            <div className="glass-panel rounded-[28px] p-6">
              <div className="flex justify-between items-center mb-4">
                <h2 className="font-bold text-lg">Patient Lab Reports</h2>
                <button onClick={() => setShowAddLab(true)} className="px-4 py-2 rounded-2xl bg-gradient-to-r from-emerald-400 to-teal-500 text-zinc-950 font-bold text-xs cursor-pointer">+ Order Lab Test</button>
              </div>
              <div className="space-y-3">
                {labTests.map((t) => (
                  <div key={t.id} className="premium-card p-4 rounded-2xl flex justify-between items-center">
                    <div>
                      <span className="text-xs text-emerald-400">{t.patient_name} ({t.patient_code})</span>
                      <h3 className="font-bold text-sm">{t.test_name}</h3>
                      <p className="text-xs opacity-75">{t.result_summary}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="px-3 py-1 rounded-full glass-icon-box text-xs uppercase text-emerald-300">{t.status}</span>
                      {t.status !== "completed" && (
                        <button onClick={() => handleCompleteLab(t.id)} className="px-3 py-1.5 rounded-xl bg-emerald-400 text-zinc-950 font-bold text-xs cursor-pointer">Add Result</button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}

      {/* PATIENT WORKSPACE */}
      {user.role === "patient" && (
        <>
          {activeTab === "doctors" && (
            <div className="glass-panel rounded-[28px] p-6">
              <h2 className="text-lg font-bold mb-4">Available Specialists ({availableDoctors.length})</h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                {availableDoctors.filter(d => d.full_name.toLowerCase().includes(q) || d.specialization.toLowerCase().includes(q)).map((doc) => (
                  <div key={doc.doctor_id} className="premium-card rounded-[26px] p-5 flex flex-col justify-between gap-4">
                    <div>
                      <div className="flex justify-between items-center">
                        <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-emerald-400/20 to-teal-500/10 border border-emerald-400/30 flex items-center justify-center text-sm font-extrabold text-emerald-300">
                          {getInitials(doc.full_name)}
                        </div>
                        <span className="px-3 py-1 rounded-xl glass-icon-box text-xs font-bold text-amber-300">Rs. {doc.consultation_fee}</span>
                      </div>
                      <h3 className="font-bold text-base mt-3">{doc.full_name}</h3>
                      <p className="text-xs text-emerald-400 font-semibold">{doc.specialization} • {doc.qualification}</p>
                      <p className="text-xs opacity-75 mt-2">{doc.available_days} ({doc.available_time})</p>
                    </div>
                    <button onClick={() => setBookingDoc(doc)} className="w-full py-3 rounded-2xl bg-gradient-to-r from-emerald-400 to-teal-500 text-zinc-950 font-bold text-xs flex items-center justify-center gap-2 cursor-pointer">
                      <PlusCircle size={15} /> Book Appointment
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {(activeTab === "appointments" || activeTab === "records") && (
            <div className="glass-panel rounded-[28px] p-6">
              <h2 className="text-lg font-bold mb-4">My Appointments & Digital Prescriptions</h2>
              <div className="space-y-4">
                {myAppointments.map((a) => (
                  <div key={a.appointment_id} className="premium-card rounded-[26px] p-5">
                    <div className="flex justify-between items-center">
                      <div>
                        <span className="text-xs text-emerald-400">{a.specialization}</span>
                        <h3 className="font-bold text-base">{a.doctor_name}</h3>
                        <p className="text-xs opacity-75">{a.appointment_date} at {a.appointment_time}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="px-3 py-1 rounded-full glass-icon-box text-xs uppercase text-amber-300">{a.status}</span>
                        {a.status === "pending" && (
                          <button onClick={() => handleUpdateApptStatus(a.appointment_id, "cancelled")} className="px-3 py-1 rounded-xl bg-rose-500/20 text-rose-300 text-xs cursor-pointer">Cancel</button>
                        )}
                      </div>
                    </div>
                    {a.diagnosis && (
                      <div className="mt-3 p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-400/30 text-xs space-y-1">
                        <p><strong>Diagnosis:</strong> {a.diagnosis}</p>
                        <p><strong>Prescription (Rx):</strong> {a.prescription}</p>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === "billing" && (
            <div className="glass-panel rounded-[28px] p-6">
              <h2 className="text-lg font-bold mb-4">My Invoices & Receipts</h2>
              <div className="space-y-3">
                {invoices.map((inv) => (
                  <div key={inv.id} className="premium-card p-4 rounded-2xl flex justify-between items-center">
                    <div>
                      <p className="font-bold text-sm">Invoice #{inv.id}</p>
                      <p className="text-xs opacity-75">Total: Rs. {inv.total_amount}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`px-3 py-1 rounded-xl text-xs font-bold ${inv.payment_status === "paid" ? "bg-emerald-500/20 text-emerald-300" : "bg-amber-500/20 text-amber-300"}`}>{inv.payment_status.toUpperCase()}</span>
                      <button onClick={() => window.print()} className="p-2 rounded-xl glass-icon-box text-emerald-400 cursor-pointer" title="Print Receipt"><Printer size={15} /></button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}

      {/* SETTINGS TAB */}
      {activeTab === "settings" && (
        <div className="glass-panel rounded-[28px] p-6 max-w-2xl">
          <div className="flex justify-between items-center mb-4">
            <h2 className="font-bold text-lg">Account & System Settings</h2>
            <button onClick={handleOpenProfile} className="px-4 py-2 rounded-2xl bg-gradient-to-r from-emerald-400 to-teal-500 text-zinc-950 font-bold text-xs cursor-pointer">Edit Profile</button>
          </div>
          <div className="space-y-3 text-xs">
            <p className="p-4 rounded-2xl bg-white/[0.04]"><strong>Name:</strong> {user.full_name}</p>
            <p className="p-4 rounded-2xl bg-white/[0.04]"><strong>Email:</strong> {user.email}</p>
            <p className="p-4 rounded-2xl bg-white/[0.04]"><strong>Phone:</strong> {user.phone || "Not added"}</p>
            <p className="p-4 rounded-2xl bg-white/[0.04]"><strong>About / Bio:</strong> {user.description || "Click 'Edit Profile' to write your description."}</p>
            <p className="p-4 rounded-2xl bg-white/[0.04]"><strong>Role:</strong> {user.role.toUpperCase()}</p>
            <p className="p-4 rounded-2xl bg-white/[0.04]"><strong>Security:</strong> JWT Role-Based Access Control Active</p>
          </div>
        </div>
      )}

      {/* AI ASSISTANT TAB */}
      {activeTab === "ai" && (
        <div className="glass-panel rounded-[28px] p-6 max-w-3xl mx-auto">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-11 h-11 rounded-2xl glass-icon-box flex items-center justify-center text-emerald-400"><Sparkles size={22} /></div>
            <div>
              <h2 className="font-bold text-lg">MediCore AI Concierge</h2>
              <p className="text-xs opacity-70 flex items-center gap-1"><ShieldAlert size={13} className="text-amber-400" /> AI provides scheduling & live analytics; clinical decisions remain under doctor supervision.</p>
            </div>
          </div>

          <div className="h-64 overflow-y-auto space-y-3 p-4 rounded-2xl bg-black/30 mb-3">
            {aiMessages.map((m, i) => (
              <div key={i} className={`p-3.5 rounded-2xl text-xs whitespace-pre-line max-w-[82%] ${m.sender === "user" ? "ml-auto bg-emerald-500/20 border border-emerald-400/35" : "bg-white/[0.07] border border-white/10"}`}>{m.text}</div>
            ))}
            {aiLoading && <div className="text-xs text-emerald-400 animate-pulse">MediCore AI is thinking...</div>}
          </div>

          <div className="flex flex-wrap gap-2 mb-3">
            {["Doctors ki timings kya hain?", "Clinic revenue aur stock report dikhao", "Appointment kaise book hogi?"].map((chip, idx) => (
              <button key={idx} type="button" onClick={() => sendAiMessage(chip)} className="px-3 py-1.5 rounded-xl glass-icon-box text-[11px] text-emerald-300 cursor-pointer">
                {chip}
              </button>
            ))}
          </div>

          <form onSubmit={(e) => { e.preventDefault(); sendAiMessage(aiInput); }} className="flex gap-2">
            <input type="text" value={aiInput} onChange={(e) => setAiInput(e.target.value)} placeholder="Roman Urdu ya English mein poochein..." className="flex-1 px-4 py-3 rounded-2xl bg-white/[0.07] border border-white/15 text-sm outline-none focus:border-emerald-400" />
            <button type="submit" className="px-5 py-3 rounded-2xl bg-gradient-to-r from-emerald-400 to-teal-500 text-zinc-950 font-bold cursor-pointer"><Send size={16} /></button>
          </form>
        </div>
      )}

      {/* MODALS */}
      {showAddStaff && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-md flex items-center justify-center p-4 z-50">
          <form onSubmit={handleAddStaff} className="glass-panel rounded-[28px] p-6 w-full max-w-md space-y-3">
            <h3 className="font-bold text-lg">Add Staff Member</h3>
            <input
              type="text"
              placeholder="Staff Full Name"
              value={newStaff.full_name}
              onChange={(e) => setNewStaff({ ...newStaff, full_name: e.target.value })}
              required
              className="w-full px-4 py-2.5 rounded-xl bg-white/[0.07] border border-white/15 text-sm"
            />
            <select
              value={newStaff.role}
              onChange={(e) => setNewStaff({ ...newStaff, role: e.target.value })}
              className="w-full px-4 py-2.5 rounded-xl bg-zinc-900 border border-white/15 text-sm"
            >
              <option value="Receptionist">Receptionist</option>
              <option value="Pharmacist">Pharmacist</option>
              <option value="Lab Technician">Lab Technician</option>
              <option value="Nurse">Nurse</option>
              <option value="Accountant">Accountant</option>
            </select>
            <input
              type="text"
              placeholder="Phone Number"
              value={newStaff.phone}
              onChange={(e) => setNewStaff({ ...newStaff, phone: e.target.value })}
              className="w-full px-4 py-2.5 rounded-xl bg-white/[0.07] border border-white/15 text-sm"
            />
            <input
              type="text"
              placeholder="Shift (e.g. Morning 09:00 AM - 05:00 PM)"
              value={newStaff.shift}
              onChange={(e) => setNewStaff({ ...newStaff, shift: e.target.value })}
              className="w-full px-4 py-2.5 rounded-xl bg-white/[0.07] border border-white/15 text-sm"
            />
            <input
              type="number"
              placeholder="Monthly Salary (Rs.)"
              value={newStaff.salary}
              onChange={(e) => setNewStaff({ ...newStaff, salary: e.target.value })}
              className="w-full px-4 py-2.5 rounded-xl bg-white/[0.07] border border-white/15 text-sm"
            />
            <div className="flex gap-3 pt-1">
              <button type="button" onClick={() => setShowAddStaff(false)} className="flex-1 py-2.5 rounded-xl glass-icon-box text-xs cursor-pointer">
                Cancel
              </button>
              <button type="submit" className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-emerald-400 to-teal-500 text-zinc-950 font-bold text-xs cursor-pointer">
                Save Staff
              </button>
            </div>
          </form>
        </div>
      )}

      {showProfileModal && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-md flex items-center justify-center p-4 z-50">
          <form onSubmit={handleSaveProfile} className="glass-panel rounded-[28px] p-6 w-full max-w-md space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl glass-icon-box flex items-center justify-center text-amber-400">
                <UserCircle size={26} />
              </div>
              <div>
                <h3 className="font-bold text-lg">Executive Profile</h3>
                <p className="text-xs opacity-70">{user.email} • {user.role.toUpperCase()}</p>
              </div>
            </div>

            <div>
              <label className="text-xs opacity-75 block mb-1">Full Name</label>
              <input
                type="text"
                value={profileForm.full_name}
                onChange={(e) => setProfileForm({ ...profileForm, full_name: e.target.value })}
                required
                className="w-full px-4 py-2.5 rounded-xl bg-white/[0.07] border border-white/15 text-sm outline-none focus:border-emerald-400"
              />
            </div>

            <div>
              <label className="text-xs opacity-75 block mb-1">Phone Number</label>
              <input
                type="text"
                placeholder="+92 300 0000000"
                value={profileForm.phone}
                onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                className="w-full px-4 py-2.5 rounded-xl bg-white/[0.07] border border-white/15 text-sm outline-none focus:border-emerald-400"
              />
            </div>

            <div>
              <label className="text-xs opacity-75 block mb-1">About / Description</label>
              <textarea
                rows={4}
                placeholder="Apne baare mein kuch likhein (e.g. Clinic Admin, Specialization, Availability, ya Personal Bio)..."
                value={profileForm.description}
                onChange={(e) => setProfileForm({ ...profileForm, description: e.target.value })}
                className="w-full px-4 py-2.5 rounded-xl bg-white/[0.07] border border-white/15 text-sm outline-none focus:border-emerald-400"
              />
            </div>

            <div className="flex gap-3 pt-1">
              <button type="button" onClick={() => setShowProfileModal(false)} className="flex-1 py-2.5 rounded-xl glass-icon-box text-xs cursor-pointer">
                Close
              </button>
              <button type="submit" className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-emerald-400 to-teal-500 text-zinc-950 font-bold text-xs cursor-pointer">
                Save Profile
              </button>
            </div>
          </form>
        </div>
      )}

      {bookingDoc && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-md flex items-center justify-center p-4 z-50">
          <form onSubmit={handleBookAppointment} className="glass-panel rounded-[28px] p-6 w-full max-w-md space-y-4">
            <h3 className="font-bold text-lg">Book with {bookingDoc.full_name}</h3>
            <input type="date" value={bookingForm.appointment_date} onChange={(e) => setBookingForm({ ...bookingForm, appointment_date: e.target.value })} required className="w-full px-4 py-3 rounded-xl bg-white/[0.07] border border-white/15 text-sm" />
            <input type="text" value={bookingForm.appointment_time} onChange={(e) => setBookingForm({ ...bookingForm, appointment_time: e.target.value })} required className="w-full px-4 py-3 rounded-xl bg-white/[0.07] border border-white/15 text-sm" />
            <textarea placeholder="Reason for visit" value={bookingForm.reason} onChange={(e) => setBookingForm({ ...bookingForm, reason: e.target.value })} className="w-full px-4 py-3 rounded-xl bg-white/[0.07] border border-white/15 text-sm" />
            <div className="flex gap-3">
              <button type="button" onClick={() => setBookingDoc(null)} className="flex-1 py-2.5 rounded-xl glass-icon-box text-xs cursor-pointer">Cancel</button>
              <button type="submit" className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-emerald-400 to-teal-500 text-zinc-950 font-bold text-xs cursor-pointer">Confirm</button>
            </div>
          </form>
        </div>
      )}

      {emrAppt && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-md flex items-center justify-center p-4 z-50">
          <form onSubmit={handleSaveEMR} className="glass-panel rounded-[28px] p-6 w-full max-w-md space-y-4">
            <h3 className="font-bold text-lg">EMR for {emrAppt.patient.full_name}</h3>
            <input type="text" placeholder="Clinical Diagnosis" value={emrForm.diagnosis} onChange={(e) => setEmrForm({ ...emrForm, diagnosis: e.target.value })} required className="w-full px-4 py-3 rounded-xl bg-white/[0.07] border border-white/15 text-sm" />
            <textarea placeholder="Digital Prescription (Medicines & Dosage)" value={emrForm.prescription} onChange={(e) => setEmrForm({ ...emrForm, prescription: e.target.value })} required rows={3} className="w-full px-4 py-3 rounded-xl bg-white/[0.07] border border-white/15 text-sm" />
            <input type="text" placeholder="Treatment Plan" value={emrForm.treatment_plan} onChange={(e) => setEmrForm({ ...emrForm, treatment_plan: e.target.value })} className="w-full px-4 py-3 rounded-xl bg-white/[0.07] border border-white/15 text-sm" />
            <div className="flex gap-3">
              <button type="button" onClick={() => setEmrAppt(null)} className="flex-1 py-2.5 rounded-xl glass-icon-box text-xs cursor-pointer">Close</button>
              <button type="submit" className="flex-1 py-2.5 rounded-xl bg-emerald-400 text-zinc-950 font-bold text-xs flex items-center justify-center gap-1 cursor-pointer"><CheckCircle2 size={15} /> Save EMR</button>
            </div>
          </form>
        </div>
      )}

      {showAddMed && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-md flex items-center justify-center p-4 z-50">
          <form onSubmit={handleAddMedicine} className="glass-panel rounded-[28px] p-6 w-full max-w-md space-y-4">
            <h3 className="font-bold text-lg">Add New Medicine</h3>
            <input type="text" placeholder="Medicine Name" value={newMed.name} onChange={(e) => setNewMed({ ...newMed, name: e.target.value })} required className="w-full px-4 py-3 rounded-xl bg-white/[0.07] border border-white/15 text-sm" />
            <input type="text" placeholder="Category" value={newMed.category} onChange={(e) => setNewMed({ ...newMed, category: e.target.value })} className="w-full px-4 py-3 rounded-xl bg-white/[0.07] border border-white/15 text-sm" />
            <input type="number" placeholder="Stock Quantity" value={newMed.stock_quantity} onChange={(e) => setNewMed({ ...newMed, stock_quantity: e.target.value })} className="w-full px-4 py-3 rounded-xl bg-white/[0.07] border border-white/15 text-sm" />
            <input type="number" placeholder="Unit Price (Rs.)" value={newMed.unit_price} onChange={(e) => setNewMed({ ...newMed, unit_price: e.target.value })} className="w-full px-4 py-3 rounded-xl bg-white/[0.07] border border-white/15 text-sm" />
            <div className="flex gap-3">
              <button type="button" onClick={() => setShowAddMed(false)} className="flex-1 py-2.5 rounded-xl glass-icon-box text-xs cursor-pointer">Cancel</button>
              <button type="submit" className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-emerald-400 to-teal-500 text-zinc-950 font-bold text-xs cursor-pointer">Save Medicine</button>
            </div>
          </form>
        </div>
      )}

      {showAddDoc && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-md flex items-center justify-center p-4 z-50">
          <form onSubmit={handleAddDoctor} className="glass-panel rounded-[28px] p-6 w-full max-w-md space-y-3">
            <h3 className="font-bold text-lg">Register New Doctor</h3>
            <input type="text" placeholder="Dr. Full Name" value={newDoc.full_name} onChange={(e) => setNewDoc({ ...newDoc, full_name: e.target.value })} required className="w-full px-4 py-2.5 rounded-xl bg-white/[0.07] border border-white/15 text-sm" />
            <input type="email" placeholder="Doctor Email" value={newDoc.email} onChange={(e) => setNewDoc({ ...newDoc, email: e.target.value })} required className="w-full px-4 py-2.5 rounded-xl bg-white/[0.07] border border-white/15 text-sm" />
            <input type="text" placeholder="Specialization" value={newDoc.specialization} onChange={(e) => setNewDoc({ ...newDoc, specialization: e.target.value })} required className="w-full px-4 py-2.5 rounded-xl bg-white/[0.07] border border-white/15 text-sm" />
            <input type="number" placeholder="Consultation Fee (Rs.)" value={newDoc.consultation_fee} onChange={(e) => setNewDoc({ ...newDoc, consultation_fee: e.target.value })} className="w-full px-4 py-2.5 rounded-xl bg-white/[0.07] border border-white/15 text-sm" />
            <div className="flex gap-3">
              <button type="button" onClick={() => setShowAddDoc(false)} className="flex-1 py-2.5 rounded-xl glass-icon-box text-xs cursor-pointer">Cancel</button>
              <button type="submit" className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-emerald-400 to-teal-500 text-zinc-950 font-bold text-xs cursor-pointer">Add Doctor</button>
            </div>
          </form>
        </div>
      )}

      {showAddPt && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-md flex items-center justify-center p-4 z-50">
          <form onSubmit={handleAddPatient} className="glass-panel rounded-[28px] p-6 w-full max-w-md space-y-3">
            <h3 className="font-bold text-lg">Register New Patient</h3>
            <input type="text" placeholder="Patient Full Name" value={newPt.full_name} onChange={(e) => setNewPt({ ...newPt, full_name: e.target.value })} required className="w-full px-4 py-2.5 rounded-xl bg-white/[0.07] border border-white/15 text-sm" />
            <input type="email" placeholder="Patient Email" value={newPt.email} onChange={(e) => setNewPt({ ...newPt, email: e.target.value })} required className="w-full px-4 py-2.5 rounded-xl bg-white/[0.07] border border-white/15 text-sm" />
            <input type="number" placeholder="Age" value={newPt.age} onChange={(e) => setNewPt({ ...newPt, age: e.target.value })} className="w-full px-4 py-2.5 rounded-xl bg-white/[0.07] border border-white/15 text-sm" />
            <input type="text" placeholder="Blood Group" value={newPt.blood_group} onChange={(e) => setNewPt({ ...newPt, blood_group: e.target.value })} className="w-full px-4 py-2.5 rounded-xl bg-white/[0.07] border border-white/15 text-sm" />
            <div className="flex gap-3">
              <button type="button" onClick={() => setShowAddPt(false)} className="flex-1 py-2.5 rounded-xl glass-icon-box text-xs cursor-pointer">Cancel</button>
              <button type="submit" className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-emerald-400 to-teal-500 text-zinc-950 font-bold text-xs cursor-pointer">Add Patient</button>
            </div>
          </form>
        </div>
      )}

      {showAddLab && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-md flex items-center justify-center p-4 z-50">
          <form onSubmit={handleAddLabTest} className="glass-panel rounded-[28px] p-6 w-full max-w-md space-y-3">
            <h3 className="font-bold text-lg">Order New Lab Test</h3>
            <input type="number" placeholder="Patient ID (e.g. 1)" value={newLab.patient_id} onChange={(e) => setNewLab({ ...newLab, patient_id: e.target.value })} required className="w-full px-4 py-2.5 rounded-xl bg-white/[0.07] border border-white/15 text-sm" />
            <input type="text" placeholder="Test Name (e.g. CBC, Lipid Profile)" value={newLab.test_name} onChange={(e) => setNewLab({ ...newLab, test_name: e.target.value })} required className="w-full px-4 py-2.5 rounded-xl bg-white/[0.07] border border-white/15 text-sm" />
            <input type="text" placeholder="Category (e.g. Pathology)" value={newLab.category} onChange={(e) => setNewLab({ ...newLab, category: e.target.value })} className="w-full px-4 py-2.5 rounded-xl bg-white/[0.07] border border-white/15 text-sm" />
            <div className="flex gap-3">
              <button type="button" onClick={() => setShowAddLab(false)} className="flex-1 py-2.5 rounded-xl glass-icon-box text-xs cursor-pointer">Cancel</button>
              <button type="submit" className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-emerald-400 to-teal-500 text-zinc-950 font-bold text-xs cursor-pointer">Create Request</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
