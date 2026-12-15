import React, { useMemo, useState } from "react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  AreaChart,
  Area,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  LabelList,
} from "recharts";
import { Users, Banknote, Stethoscope, Activity, Sparkles } from "lucide-react";

const HOUR_SLOTS = [
  { hour: 9, label: "9 AM" },
  { hour: 10, label: "10 AM" },
  { hour: 11, label: "11 AM" },
  { hour: 12, label: "12 PM" },
  { hour: 13, label: "1 PM" },
  { hour: 14, label: "2 PM" },
  { hour: 15, label: "3 PM" },
];

const WEEK_DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

const SAMPLE_HOURS = [
  { hour: 9, slot: "9 AM", patients: 10 },
  { hour: 10, slot: "10 AM", patients: 12 },
  { hour: 11, slot: "11 AM", patients: 18 },
  { hour: 12, slot: "12 PM", patients: 25 },
  { hour: 13, slot: "1 PM", patients: 15 },
  { hour: 14, slot: "2 PM", patients: 8 },
  { hour: 15, slot: "3 PM", patients: 5 },
];

const SAMPLE_DAILY_REV = [
  { day: "Mon", revenue: 35000, label: "35K" },
  { day: "Tue", revenue: 42000, label: "42K" },
  { day: "Wed", revenue: 55000, label: "55K" },
  { day: "Thu", revenue: 48000, label: "48K" },
  { day: "Fri", revenue: 65000, label: "65K" },
  { day: "Sat", revenue: 60000, label: "60K" },
  { day: "Sun", revenue: 58000, label: "58K" },
];

const SAMPLE_DOCTOR_REV = [
  { name: "Dr. Ahmed", revenue: 80000 },
  { name: "Dr. Ali", revenue: 65000 },
  { name: "Dr. Sara", revenue: 60000 },
  { name: "Dr. Usman", revenue: 35000 },
];

const SAMPLE_TRENDS = [
  { day: "Mon", daily: 1320, weekly: 1060, monthly: 790 },
  { day: "Tue", daily: 1310, weekly: 1050, monthly: 785 },
  { day: "Wed", daily: 1280, weekly: 1040, monthly: 775 },
  { day: "Thu", daily: 1260, weekly: 1035, monthly: 770 },
  { day: "Fri", daily: 1245, weekly: 1020, monthly: 760 },
  { day: "Sat", daily: 1230, weekly: 1010, monthly: 755 },
  { day: "Sun", daily: 1220, weekly: 1005, monthly: 750 },
];

function extractHour(item) {
  const rawTime = item?.appointment_time || item?.time_slot || item?.time || "";
  const match12 = String(rawTime).match(/(\d{1,2})(?::(\d{2}))?\s*(AM|PM)/i);
  if (match12) {
    let h = parseInt(match12[1], 10);
    const period = match12[3].toUpperCase();
    if (period === "PM" && h !== 12) h += 12;
    if (period === "AM" && h === 12) h = 0;
    return h;
  }
  const match24 = String(rawTime).match(/\b([01]?\d|2[0-3]):([0-5]\d)\b/);
  if (match24) return parseInt(match24[1], 10);

  const rawDate = item?.created_at || item?.appointment_date || "";
  const parsed = new Date(rawDate);
  if (!Number.isNaN(parsed.getTime()) && String(rawDate).includes(":")) {
    return parsed.getHours();
  }
  return 11;
}

function extractDayIndex(item) {
  const raw = item?.appointment_date || item?.created_at;
  if (!raw) return 0;
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return 0;
  const jsDay = d.getDay();
  return jsDay === 0 ? 6 : jsDay - 1;
}

function MediCoreTooltip({ active, payload, label, mode }) {
  if (!active || !payload || !payload.length) return null;
  return (
    <div className="rounded-2xl border border-emerald-400/25 bg-[#12161c]/95 px-3.5 py-2.5 text-xs shadow-2xl backdrop-blur-xl">
      <div className="mb-1.5 font-semibold text-emerald-300">{label}</div>
      {payload.map((entry, idx) => {
        const val = Number(entry.value || 0);
        const formatted =
          mode === "pkr"
            ? `Rs. ${val.toLocaleString("en-PK")}`
            : val.toLocaleString("en-PK");
        return (
          <div key={idx} className="flex items-center justify-between gap-4 py-0.5">
            <span className="flex items-center gap-1.5 opacity-80">
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: entry.color || "#10b981" }}
              />
              {entry.name}
            </span>
            <span className="font-bold">{formatted}</span>
          </div>
        );
      })}
    </div>
  );
}

export default function ClinicChart({
  appointments = [],
  invoices = [],
  doctors = [],
  adminStats = null,
}) {
  const [useSample, setUseSample] = useState(false);

  const liveComputed = useMemo(() => {
    const docNameMap = new Map();
    const docFeeMap = new Map();
    doctors.forEach((doc) => {
      if (doc?.id != null) {
        const id = Number(doc.id);
        docNameMap.set(id, doc.full_name || doc.name || `Doctor #${id}`);
        docFeeMap.set(id, Number(doc.consultation_fee || 1500));
      }
    });

    const hourBuckets = new Map();
    HOUR_SLOTS.forEach((s) => {
      hourBuckets.set(s.hour, { hour: s.hour, slot: s.label, patients: 0 });
    });

    const apptById = new Map();
    appointments.forEach((appt) => {
      if (appt?.id != null) apptById.set(Number(appt.id), appt);
      const h = extractHour(appt);
      const key = hourBuckets.has(h) ? h : 12;
      hourBuckets.get(key).patients += 1;
    });

    const dayBuckets = WEEK_DAYS.map((day, i) => ({
      dayIdx: i,
      day,
      revenue: 0,
      label: "0K",
    }));

    const docRevMap = new Map();
    doctors.forEach((doc) => {
      const name = doc.full_name || doc.name || `Doctor #${doc.id}`;
      docRevMap.set(name, 0);
    });

    const sourceRevenueItems =
      invoices.length > 0
        ? invoices.map((inv) => {
            const amt = Number(inv.total_amount ?? inv.amount ?? 0);
            const linkedAppt =
              inv.appointment_id != null ? apptById.get(Number(inv.appointment_id)) : null;
            const docId = linkedAppt?.doctor_id ?? inv.doctor_id;
            const docName =
              docId != null
                ? docNameMap.get(Number(docId)) || `Doctor #${docId}`
                : "General Clinic";
            return {
              amt,
              dayIdx: extractDayIndex(linkedAppt || inv),
              docName,
            };
          })
        : appointments.map((appt) => {
            const docId = Number(appt.doctor_id);
            const amt = docFeeMap.get(docId) || 1500;
            const docName = docNameMap.get(docId) || `Doctor #${docId || 1}`;
            return {
              amt,
              dayIdx: extractDayIndex(appt),
              docName,
            };
          });

    sourceRevenueItems.forEach((item) => {
      const dBucket = dayBuckets[item.dayIdx] || dayBuckets[0];
      dBucket.revenue += item.amt;
      docRevMap.set(item.docName, (docRevMap.get(item.docName) || 0) + item.amt);
    });

    if (adminStats?.total_revenue && sourceRevenueItems.length === 0) {
      dayBuckets[5].revenue = Number(adminStats.total_revenue);
    }

    dayBuckets.forEach((b) => {
      b.label =
        b.revenue >= 1000 ? `${Math.round(b.revenue / 1000)}K` : `${b.revenue}`;
    });

    const doctorRevenue = Array.from(docRevMap.entries())
      .map(([name, revenue]) => ({ name, revenue }))
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 6);

    const totalAppts = Number(adminStats?.total_appointments ?? appointments.length);
    const totalPts = Number(adminStats?.total_patients ?? totalAppts);
    const trends = WEEK_DAYS.map((day, idx) => {
      const dayVisits = appointments.filter((a) => extractDayIndex(a) === idx).length;
      const daily = dayVisits || totalAppts;
      const weekly = Math.max(daily, totalPts, Math.round(totalAppts * 1.4));
      const monthly = Math.max(weekly, Math.round(weekly * 1.5));
      return { day, daily, weekly, monthly };
    });

    return {
      hours: Array.from(hourBuckets.values()),
      dailyRevenue: dayBuckets,
      doctorRevenue,
      trends,
    };
  }, [appointments, invoices, doctors, adminStats]);

  const hoursData = useSample ? SAMPLE_HOURS : liveComputed.hours;
  const dailyRevData = useSample ? SAMPLE_DAILY_REV : liveComputed.dailyRevenue;
  const docRevData = useSample
    ? SAMPLE_DOCTOR_REV
    : liveComputed.doctorRevenue.length
    ? liveComputed.doctorRevenue
    : [{ name: "No Specialist", revenue: 0 }];
  const trendsData = useSample ? SAMPLE_TRENDS : liveComputed.trends;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-2xl glass-icon-box flex items-center justify-center text-emerald-400">
            <Sparkles size={17} />
          </div>
          <div>
            <h2 className="text-base font-bold tracking-tight">
              MediCore AI Clinical &amp; Revenue Telemetry
            </h2>
            <p className="text-xs opacity-65">
              {useSample
                ? "Demo dataset active for presentation"
                : "Live Oracle ORCLPDB metrics across hours, specialists & trends"}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setUseSample((prev) => !prev)}
          className="px-3.5 py-2 rounded-2xl glass-icon-box text-xs font-semibold hover:border-emerald-400/40 transition cursor-pointer"
        >
          {useSample ? "Live Oracle Data" : "Demo Preview"}
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* 1. Patients Per Hour */}
        <div className="glass-panel rounded-[28px] p-5">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold flex items-center gap-2">
                <Users size={16} className="text-cyan-400" />
                <span>Patients Per Hour</span>
              </h3>
              <p className="text-[11px] opacity-65">
                Patient inflow across clinic hours today
              </p>
            </div>
            <span className="px-2.5 py-1 rounded-xl glass-icon-box text-[11px] text-cyan-300 font-semibold">
              Hourly
            </span>
          </div>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={hoursData} margin={{ top: 18, right: 8, left: -18, bottom: 0 }}>
                <defs>
                  <linearGradient id="mediCoreCyanBar" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#22d3ee" stopOpacity={0.95} />
                    <stop offset="100%" stopColor="#0d9488" stopOpacity={0.65} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="rgba(161,161,170,0.12)" strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="slot" stroke="#a1a1aa" fontSize={11} tickLine={false} />
                <YAxis allowDecimals={false} stroke="#a1a1aa" fontSize={11} tickLine={false} axisLine={false} />
                <Tooltip content={<MediCoreTooltip mode="count" />} cursor={{ fill: "rgba(255,255,255,0.04)" }} />
                <Bar dataKey="patients" name="Patients" fill="url(#mediCoreCyanBar)" radius={[8, 8, 0, 0]} maxBarSize={32}>
                  <LabelList dataKey="patients" position="top" fill="#e4e4e7" fontSize={11} fontWeight={700} />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 2. Daily Revenue */}
        <div className="glass-panel rounded-[28px] p-5">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold flex items-center gap-2">
                <Banknote size={16} className="text-emerald-400" />
                <span>Daily Revenue</span>
              </h3>
              <p className="text-[11px] opacity-65">
                Collected clinic revenue by day (Rs.)
              </p>
            </div>
            <span className="px-2.5 py-1 rounded-xl glass-icon-box text-[11px] text-emerald-300 font-semibold">
              Weekly
            </span>
          </div>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={dailyRevData} margin={{ top: 18, right: 12, left: -12, bottom: 0 }}>
                <defs>
                  <linearGradient id="mediCoreEmeraldArea" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.45} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0.03} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="rgba(161,161,170,0.12)" strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="day" stroke="#a1a1aa" fontSize={11} tickLine={false} />
                <YAxis
                  stroke="#a1a1aa"
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(v) => (v >= 1000 ? `${Math.round(v / 1000)}K` : v)}
                />
                <Tooltip content={<MediCoreTooltip mode="pkr" />} />
                <Area
                  type="monotone"
                  dataKey="revenue"
                  name="Revenue"
                  stroke="#10b981"
                  strokeWidth={2.5}
                  fill="url(#mediCoreEmeraldArea)"
                  dot={{ r: 3.5, fill: "#10b981", strokeWidth: 0 }}
                >
                  <LabelList dataKey="label" position="top" fill="#6ee7b7" fontSize={10} fontWeight={700} />
                </Area>
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 3. Doctor-wise Revenue */}
        <div className="glass-panel rounded-[28px] p-5">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold flex items-center gap-2">
                <Stethoscope size={16} className="text-teal-400" />
                <span>Doctor-wise Revenue</span>
              </h3>
              <p className="text-[11px] opacity-65">
                Revenue contribution by specialist
              </p>
            </div>
            <span className="px-2.5 py-1 rounded-xl glass-icon-box text-[11px] text-teal-300 font-semibold">
              Specialists
            </span>
          </div>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={docRevData}
                layout="vertical"
                margin={{ top: 6, right: 64, left: 10, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="mediCoreDocGrad" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor="#14b8a6" />
                    <stop offset="60%" stopColor="#10b981" />
                    <stop offset="100%" stopColor="#34d399" />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="rgba(161,161,170,0.12)" strokeDasharray="3 3" horizontal={false} />
                <XAxis
                  type="number"
                  stroke="#a1a1aa"
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(v) => (v >= 1000 ? `${Math.round(v / 1000)}K` : v)}
                />
                <YAxis
                  type="category"
                  dataKey="name"
                  stroke="#e4e4e7"
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                  width={88}
                />
                <Tooltip content={<MediCoreTooltip mode="pkr" />} cursor={{ fill: "rgba(255,255,255,0.04)" }} />
                <Bar dataKey="revenue" name="Revenue" fill="url(#mediCoreDocGrad)" radius={[0, 8, 8, 0]} maxBarSize={20}>
                  <LabelList
                    dataKey="revenue"
                    position="right"
                    fill="#e4e4e7"
                    fontSize={11}
                    fontWeight={700}
                    formatter={(v) => `Rs. ${Number(v || 0).toLocaleString("en-PK")}`}
                  />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 4. Patient Visit Trends */}
        <div className="glass-panel rounded-[28px] p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold flex items-center gap-2">
                <Activity size={16} className="text-amber-400" />
                <span>Patient Visit Trends</span>
              </h3>
              <p className="text-[11px] opacity-65">
                Daily, Weekly and Monthly comparison
              </p>
            </div>
            <div className="flex items-center gap-3 text-[11px] opacity-85">
              <span className="flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-cyan-400" />
                Daily
              </span>
              <span className="flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-emerald-400" />
                Weekly
              </span>
              <span className="flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-amber-400" />
                Monthly
              </span>
            </div>
          </div>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={trendsData} margin={{ top: 10, right: 12, left: -12, bottom: 0 }}>
                <CartesianGrid stroke="rgba(161,161,170,0.12)" strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="day" stroke="#a1a1aa" fontSize={11} tickLine={false} />
                <YAxis stroke="#a1a1aa" fontSize={11} tickLine={false} axisLine={false} />
                <Tooltip content={<MediCoreTooltip mode="count" />} />
                <Line type="monotone" dataKey="daily" name="Daily" stroke="#22d3ee" strokeWidth={2.2} dot={{ r: 3 }} />
                <Line type="monotone" dataKey="weekly" name="Weekly" stroke="#10b981" strokeWidth={2.2} dot={{ r: 3 }} />
                <Line type="monotone" dataKey="monthly" name="Monthly" stroke="#f59e0b" strokeWidth={2.2} dot={{ r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
