import React from "react";
import {
  LayoutDashboard, Users, Stethoscope, Calendar, Pill,
  FlaskConical, CreditCard, Sparkles, Settings, LogOut,
  Sun, Moon, ChevronRight, ChevronLeft, FileText, UserCircle, Activity
} from "lucide-react";

const ROLE_MENUS = {
  admin: [
    { id: "dashboard", label: "Executive Overview", icon: LayoutDashboard },
    { id: "patients", label: "Patients Registry", icon: Users },
    { id: "doctors", label: "Medical Specialists", icon: Stethoscope },
    { id: "appointments", label: "Appointments", icon: Calendar },
    { id: "pharmacy", label: "Pharmacy Stock", icon: Pill },
    { id: "lab", label: "Diagnostics & Lab", icon: FlaskConical },
    { id: "billing", label: "Revenue & Billing", icon: CreditCard },
    { id: "ai", label: "MediCore Concierge", icon: Sparkles },
    { id: "settings", label: "System Settings", icon: Settings },
  ],
  doctor: [
    { id: "dashboard", label: "Assigned Patients", icon: Users },
    { id: "appointments", label: "OPD Schedule", icon: Calendar },
    { id: "emr", label: "EMR & Prescriptions", icon: FileText },
    { id: "lab", label: "Lab Reports", icon: FlaskConical },
    { id: "ai", label: "Clinical AI", icon: Sparkles },
    { id: "settings", label: "Preferences", icon: Settings },
  ],
  patient: [
    { id: "doctors", label: "Find Specialists", icon: Stethoscope },
    { id: "appointments", label: "My Consultations", icon: Calendar },
    { id: "records", label: "Medical Records", icon: FileText },
    { id: "billing", label: "Invoices & Bills", icon: CreditCard },
    { id: "ai", label: "Health Concierge", icon: Sparkles },
    { id: "settings", label: "Preferences", icon: Settings },
  ],
};

export default function GlassNavigation({
  role, activeTab, setActiveTab, user, onLogout, onOpenProfile, darkMode, setDarkMode, expanded, setExpanded
}) {
  const items = ROLE_MENUS[role] || ROLE_MENUS.patient;

  return (
    <>
      {/* DESKTOP EXECUTIVE GLASS ICON-BOX SIDEBAR */}
      <aside
        className={`hidden md:flex flex-col justify-between fixed left-4 top-4 bottom-4 z-40 glass-panel rounded-[28px] p-3 transition-all duration-300 ${
          expanded ? "w-64" : "w-[84px]"
        }`}
      >
        {/* Brand Header & Expand Trigger */}
        <div className="flex items-center justify-between pb-3 border-b border-white/10">
          <div className="flex items-center gap-3 overflow-hidden">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-emerald-400 to-teal-600 text-zinc-950 flex items-center justify-center shrink-0 shadow-lg shadow-emerald-500/20">
              <Activity size={21} strokeWidth={2.5} />
            </div>
            {expanded && (
              <div className="leading-tight">
                <span className="font-bold text-sm tracking-tight block">MediCore<span className="text-emerald-400">.ai</span></span>
                <span className="text-[10px] uppercase tracking-widest text-amber-400/90 font-semibold">Clinical Suite</span>
              </div>
            )}
          </div>

          <button
            onClick={() => setExpanded(!expanded)}
            className="w-8 h-8 rounded-xl glass-icon-box flex items-center justify-center text-zinc-300 hover:text-emerald-400 shrink-0 cursor-pointer"
            title={expanded ? "Collapse Sidebar" : "Expand Sidebar"}
          >
            {expanded ? <ChevronLeft size={16} /> : <ChevronRight size={16} />}
          </button>
        </div>

        {/* Navigation Glass Icon-Boxes */}
        <nav className="flex-1 overflow-y-auto my-3 space-y-2 pr-0.5">
          {items.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                title={item.label}
                className={`group w-full flex items-center gap-3.5 p-1.5 rounded-2xl transition-all duration-200 cursor-pointer ${
                  active
                    ? "bg-emerald-500/15 border border-emerald-400/35 shadow-md"
                    : "hover:bg-white/[0.04] border border-transparent"
                }`}
              >
                {/* Raised Glass Icon Box */}
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-all ${
                    active
                      ? "bg-gradient-to-br from-emerald-400 to-teal-600 text-zinc-950 shadow-lg shadow-emerald-500/30 scale-105"
                      : "glass-icon-box text-zinc-300 group-hover:text-emerald-400"
                  }`}
                >
                  <Icon size={18} strokeWidth={active ? 2.4 : 1.9} />
                </div>

                {expanded && (
                  <span
                    className={`text-xs font-semibold truncate transition-colors ${
                      active ? "text-emerald-300" : "opacity-80 group-hover:opacity-100"
                    }`}
                  >
                    {item.label}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Bottom Profile Card, Theme Switch & Logout */}
        <div className="pt-3 border-t border-white/10 space-y-2">
          <button
            onClick={onOpenProfile}
            title="View & Edit Profile"
            className="group w-full flex items-center gap-3 p-1.5 rounded-2xl hover:bg-white/[0.05] transition cursor-pointer"
          >
            <div className="w-10 h-10 rounded-xl glass-icon-box flex items-center justify-center text-amber-400 shrink-0">
              <UserCircle size={19} />
            </div>
            {expanded && (
              <div className="text-left overflow-hidden">
                <p className="text-xs font-bold truncate">{user?.full_name}</p>
                <p className="text-[10px] text-amber-400/90 uppercase tracking-wider">Edit Bio & Profile</p>
              </div>
            )}
          </button>

          <button
            onClick={() => setDarkMode(!darkMode)}
            title={darkMode ? "Switch to Alabaster Light" : "Switch to Obsidian Dark"}
            className="w-full flex items-center gap-3 p-1.5 rounded-2xl hover:bg-white/[0.05] transition cursor-pointer"
          >
            <div className="w-10 h-10 rounded-xl glass-icon-box flex items-center justify-center text-emerald-400 shrink-0">
              {darkMode ? <Sun size={18} /> : <Moon size={18} />}
            </div>
            {expanded && (
              <span className="text-xs font-semibold opacity-85">
                {darkMode ? "Alabaster Light" : "Obsidian Dark"}
              </span>
            )}
          </button>

          <button
            onClick={onLogout}
            title="Sign Out"
            className="w-full flex items-center gap-3 p-1.5 rounded-2xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/25 transition cursor-pointer"
          >
            <div className="w-10 h-10 rounded-xl bg-rose-500/20 flex items-center justify-center text-rose-400 shrink-0">
              <LogOut size={18} />
            </div>
            {expanded && <span className="text-xs font-bold text-rose-300">Sign Out</span>}
          </button>
        </div>
      </aside>

      {/* MOBILE FLOATING GLASS DOCK */}
      <nav className="md:hidden fixed bottom-3 left-3 right-3 z-40 glass-panel rounded-2xl p-2 flex items-center justify-around gap-1">
        {items.slice(0, 5).map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`w-10 h-10 rounded-xl flex items-center justify-center transition ${
                active ? "bg-gradient-to-br from-emerald-400 to-teal-600 text-zinc-950 shadow-md" : "glass-icon-box opacity-80"
              }`}
            >
              <Icon size={18} />
            </button>
          );
        })}
        <button onClick={onOpenProfile} className="w-10 h-10 rounded-xl glass-icon-box flex items-center justify-center text-amber-400">
          <UserCircle size={18} />
        </button>
        <button onClick={onLogout} className="w-10 h-10 rounded-xl bg-rose-500/20 flex items-center justify-center text-rose-400">
          <LogOut size={18} />
        </button>
      </nav>
    </>
  );
}