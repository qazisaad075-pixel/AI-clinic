import React, { useState } from "react";
import {
  Activity, ShieldCheck, Stethoscope, User, Lock, Mail,
  Eye, EyeOff, ArrowRight, Sun, Moon
} from "lucide-react";
import api from "../services/api";

const ROLE_DEFAULT_EMAILS = {
  admin: "admin@medicore.ai",
  doctor: "saad.doctor@medicore.ai",
  patient: "ali@medicore.ai",
};

export default function RoleAuthPortals({ onAuthSuccess, darkMode, setDarkMode }) {
  const [selectedRole, setSelectedRole] = useState("admin");
  const [isRegister, setIsRegister] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Sirf Email filled rahegi; Password hamesha khali ("") rahega
  const [form, setForm] = useState({
    full_name: "",
    email: ROLE_DEFAULT_EMAILS.admin,
    password: "",
    phone: "",
    specialization: "General Physician",
    qualification: "MBBS",
    consultation_fee: 1500,
    age: 28,
    gender: "Male",
    blood_group: "O+",
  });

  const handleRoleSwitch = (role) => {
    setSelectedRole(role);
    setIsRegister(false);
    setError("");
    setForm((prev) => ({
      ...prev,
      email: ROLE_DEFAULT_EMAILS[role] || "",
      password: "",
    }));
  };

  const switchAuthMode = (registerMode) => {
    setIsRegister(registerMode);
    setError("");
    setForm((prev) => ({
      ...prev,
      email: registerMode ? "" : ROLE_DEFAULT_EMAILS[selectedRole],
      password: "",
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      if (!isRegister) {
        const res = await api.post(`/api/auth/login/${selectedRole}`, {
          email: form.email,
          password: form.password,
        });
        const token = res.data.access_token || res.data.token;
        const userObj = res.data.user || {
          full_name: form.email.split("@")[0],
          email: form.email,
          role: selectedRole,
        };
        localStorage.setItem("medicore_token", token);
        localStorage.setItem("medicore_user", JSON.stringify(userObj));
        onAuthSuccess(userObj);
      } else {
        if (selectedRole === "doctor") {
          await api.post("/api/auth/register/doctor", {
            full_name: form.full_name,
            email: form.email,
            password: form.password,
            phone: form.phone || "+92 300 0000000",
            specialization: form.specialization,
            qualification: form.qualification,
            consultation_fee: Number(form.consultation_fee),
            available_days: "Mon - Sat",
            available_time: "10:00 AM - 05:00 PM",
            experience_years: 3,
          });
        } else {
          await api.post("/api/auth/register/patient", {
            full_name: form.full_name,
            email: form.email,
            password: form.password,
            phone: form.phone || "+92 300 0000000",
            age: Number(form.age),
            gender: form.gender,
            blood_group: form.blood_group,
            allergies: "None",
          });
        }

        const loginRes = await api.post(`/api/auth/login/${selectedRole}`, {
          email: form.email,
          password: form.password,
        });
        const token = loginRes.data.access_token || loginRes.data.token;
        const userObj = loginRes.data.user || {
          full_name: form.full_name,
          email: form.email,
          role: selectedRole,
        };
        localStorage.setItem("medicore_token", token);
        localStorage.setItem("medicore_user", JSON.stringify(userObj));
        onAuthSuccess(userObj);
      }
    } catch (err) {
      setError(
        err.response?.data?.detail ||
          "Invalid email/password ya backend server off hai."
      );
    } finally {
      setLoading(false);
    }
  };

  const ROLES = [
    { id: "admin", label: "Admin", icon: ShieldCheck, desc: "Clinic Operations & Analytics" },
    { id: "doctor", label: "Doctor", icon: Stethoscope, desc: "OPD, EMR & Digital Rx" },
    { id: "patient", label: "Patient", icon: User, desc: "Appointments & Records" },
  ];

  const roleTitle = selectedRole.charAt(0).toUpperCase() + selectedRole.slice(1);

  return (
    <div
      className={`min-h-screen flex items-center justify-center p-4 transition-all duration-300 ${
        darkMode
          ? "bg-[radial-gradient(ellipse_at_top,_#11221d_0%,_#090b0e_58%,_#050608_100%)] text-zinc-100"
          : "light-mode bg-gradient-to-br from-stone-100 via-emerald-50/40 to-zinc-200 text-zinc-900"
      }`}
    >
      <button
        onClick={() => setDarkMode(!darkMode)}
        title="Toggle Theme"
        className="fixed top-5 right-5 w-11 h-11 rounded-2xl glass-icon-box flex items-center justify-center text-emerald-400 cursor-pointer"
      >
        {darkMode ? <Sun size={18} /> : <Moon size={18} />}
      </button>

      <div className="w-full max-w-4xl grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        {/* LEFT BRAND & ROLE SELECTOR PANEL */}
        <div className="lg:col-span-5 glass-panel rounded-[32px] p-7 space-y-6">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-emerald-400 to-teal-600 text-zinc-950 flex items-center justify-center shadow-lg shadow-emerald-500/25">
              <Activity size={24} strokeWidth={2.5} />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight">
                MediCore<span className="text-emerald-400">.ai</span>
              </h1>
              <span className="text-[10px] uppercase tracking-[0.2em] text-amber-400 font-semibold">
                Enterprise Clinical SaaS
              </span>
            </div>
          </div>

          <p className="text-xs leading-relaxed opacity-80">
            Unified clinical management suite featuring role-isolated portals, electronic medical records (EMR), pharmacy inventory control, and an intelligent scheduling concierge.
          </p>

          <div className="space-y-3 pt-1">
            {ROLES.map((r) => {
              const Icon = r.icon;
              const active = selectedRole === r.id;
              return (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => handleRoleSwitch(r.id)}
                  className={`w-full p-3.5 rounded-2xl flex items-center gap-3.5 text-left transition cursor-pointer ${
                    active
                      ? "bg-emerald-500/15 border border-emerald-400/40 shadow-md"
                      : "bg-white/[0.03] border border-white/10 hover:bg-white/[0.06]"
                  }`}
                >
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                      active
                        ? "bg-gradient-to-br from-emerald-400 to-teal-600 text-zinc-950"
                        : "glass-icon-box text-zinc-300"
                    }`}
                  >
                    <Icon size={18} />
                  </div>
                  <div>
                    <p className={`text-xs font-bold ${active ? "text-emerald-300" : ""}`}>
                      {r.label} Portal
                    </p>
                    <p className="text-[11px] opacity-65">{r.desc}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* RIGHT LOGIN / SIGN UP CARD */}
        <div className="lg:col-span-7 glass-panel rounded-[32px] p-7 md:p-9">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
            <div>
              <span className="text-[11px] uppercase tracking-widest text-emerald-400 font-semibold">
                {selectedRole} Portal
              </span>
              <h2 className="text-2xl font-bold mt-0.5">
                {isRegister ? `${roleTitle} Sign Up` : `${roleTitle} Login`}
              </h2>
            </div>

            {selectedRole !== "admin" && (
              <div className="flex p-1 rounded-2xl bg-white/[0.05] border border-white/10">
                <button
                  type="button"
                  onClick={() => switchAuthMode(false)}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                    !isRegister
                      ? "bg-gradient-to-r from-emerald-400 to-teal-500 text-zinc-950"
                      : "opacity-75 hover:opacity-100"
                  }`}
                >
                  Login
                </button>
                <button
                  type="button"
                  onClick={() => switchAuthMode(true)}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                    isRegister
                      ? "bg-gradient-to-r from-emerald-400 to-teal-500 text-zinc-950"
                      : "opacity-75 hover:opacity-100"
                  }`}
                >
                  Sign Up
                </button>
              </div>
            )}
          </div>

          {error && (
            <div className="mb-4 p-3.5 rounded-2xl bg-rose-500/15 border border-rose-500/35 text-xs text-rose-300">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} autoComplete="off" className="space-y-4">
            {isRegister && (
              <div>
                <label className="text-xs opacity-75 block mb-1.5">Full Name</label>
                <input
                  type="text"
                  required
                  placeholder={selectedRole === "doctor" ? "Dr. Full Name" : "Your Full Name"}
                  value={form.full_name}
                  onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                  className="w-full px-4 py-3 rounded-2xl bg-white/[0.06] border border-white/15 text-sm outline-none focus:border-emerald-400"
                />
              </div>
            )}

            <div>
              <label className="text-xs opacity-75 block mb-1.5">Email Address</label>
              <div className="relative">
                <Mail size={16} className="absolute left-4 top-3.5 text-emerald-400" />
                <input
                  type="email"
                  required
                  placeholder="Enter email address"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="w-full pl-11 pr-4 py-3 rounded-2xl bg-white/[0.06] border border-white/15 text-sm outline-none focus:border-emerald-400"
                />
              </div>
            </div>

            <div>
              <label className="text-xs opacity-75 block mb-1.5">Password (Enter Manually)</label>
              <div className="relative">
                <Lock size={16} className="absolute left-4 top-3.5 text-emerald-400" />
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  readOnly
                  onFocus={(e) => e.target.removeAttribute("readonly")}
                  placeholder="Click & type your password..."
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  className="w-full pl-11 pr-11 py-3 rounded-2xl bg-white/[0.06] border border-white/15 text-sm outline-none focus:border-emerald-400"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-3 text-zinc-400 hover:text-emerald-400 cursor-pointer"
                >
                  {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </div>

            {isRegister && selectedRole === "doctor" && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  placeholder="Specialization (e.g. Cardiologist)"
                  value={form.specialization}
                  onChange={(e) => setForm({ ...form, specialization: e.target.value })}
                  className="px-4 py-2.5 rounded-2xl bg-white/[0.06] border border-white/15 text-xs outline-none focus:border-emerald-400"
                />
                <input
                  type="number"
                  placeholder="Consultation Fee (Rs.)"
                  value={form.consultation_fee}
                  onChange={(e) => setForm({ ...form, consultation_fee: e.target.value })}
                  className="px-4 py-2.5 rounded-2xl bg-white/[0.06] border border-white/15 text-xs outline-none focus:border-emerald-400"
                />
              </div>
            )}

            {isRegister && selectedRole === "patient" && (
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="number"
                  placeholder="Age"
                  value={form.age}
                  onChange={(e) => setForm({ ...form, age: e.target.value })}
                  className="px-4 py-2.5 rounded-2xl bg-white/[0.06] border border-white/15 text-xs outline-none focus:border-emerald-400"
                />
                <input
                  type="text"
                  placeholder="Blood Group (e.g. B+)"
                  value={form.blood_group}
                  onChange={(e) => setForm({ ...form, blood_group: e.target.value })}
                  className="px-4 py-2.5 rounded-2xl bg-white/[0.06] border border-white/15 text-xs outline-none focus:border-emerald-400"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-emerald-400 to-teal-500 hover:brightness-105 text-zinc-950 font-bold text-sm flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/20 transition cursor-pointer"
            >
              {loading ? "Please wait..." : isRegister ? "Sign Up" : "Login"}
              <ArrowRight size={17} />
            </button>
          </form>

          {selectedRole !== "admin" && (
            <div className="mt-5 pt-4 border-t border-white/10 text-center">
              <button
                type="button"
                onClick={() => switchAuthMode(!isRegister)}
                className="text-xs text-emerald-400 hover:underline font-medium cursor-pointer"
              >
                {isRegister
                  ? "Already have an account? Login"
                  : `Don't have a ${selectedRole} account? Sign Up`}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}