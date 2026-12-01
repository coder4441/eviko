"use client";

import { useEffect, useState } from "react";

interface AttendanceWidgetProps {
    token: string | null;
    staffId?: string;
    staffName?: string;
    lang?: string;
    dark?: boolean;
}

export default function AttendanceWidget({
    staffId,
    staffName,
    lang = "uz",
    dark = false,
}: AttendanceWidgetProps) {
    const [clockedIn, setClockedIn] = useState<boolean>(false);
    const [clockInTime, setClockInTime] = useState<string | null>(null);
    const [elapsed, setElapsed] = useState<string>("0:00:00");

    // Load saved state from localStorage
    useEffect(() => {
        if (!staffId) return;
        try {
            const saved = localStorage.getItem(`attendance_${staffId}`);
            if (saved) {
                const data = JSON.parse(saved);
                if (data.clockedIn && data.clockInTime) {
                    setClockedIn(true);
                    setClockInTime(data.clockInTime);
                }
            }
        } catch {
            // ignore parse errors
        }
    }, [staffId]);

    // Live elapsed time counter
    useEffect(() => {
        if (!clockedIn || !clockInTime) return;
        const update = () => {
            const diff = Date.now() - new Date(clockInTime).getTime();
            const h = Math.floor(diff / 3600000);
            const m = Math.floor((diff % 3600000) / 60000);
            const s = Math.floor((diff % 60000) / 1000);
            setElapsed(
                `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`
            );
        };
        update();
        const timer = setInterval(update, 1000);
        return () => clearInterval(timer);
    }, [clockedIn, clockInTime]);

    const handleClockIn = () => {
        if (!staffId) return;
        const now = new Date().toISOString();
        setClockedIn(true);
        setClockInTime(now);
        localStorage.setItem(
            `attendance_${staffId}`,
            JSON.stringify({ clockedIn: true, clockInTime: now })
        );
    };

    const handleClockOut = () => {
        if (!staffId) return;
        setClockedIn(false);
        setClockInTime(null);
        setElapsed("0:00:00");
        localStorage.removeItem(`attendance_${staffId}`);
    };

    const labels: Record<string, Record<string, string>> = {
        uz: {
            clockIn: "Ishga kirish",
            clockOut: "Ishdan chiqish",
            working: "Ish vaqti",
            notStarted: "Smena boshlanmadi",
        },
        ru: {
            clockIn: "Начать смену",
            clockOut: "Завершить смену",
            working: "Рабочее время",
            notStarted: "Смена не начата",
        },
        en: {
            clockIn: "Clock In",
            clockOut: "Clock Out",
            working: "Working time",
            notStarted: "Shift not started",
        },
    };

    const L = labels[lang] || labels["uz"];

    return (
        <div
            className={`rounded-xl p-3 border ${
                dark
                    ? "bg-gray-900/60 border-gray-700"
                    : "bg-slate-50 border-slate-200"
            }`}
        >
            <div className="flex items-center justify-between mb-2">
                <span
                    className={`text-xs font-semibold uppercase tracking-wide ${
                        dark ? "text-gray-400" : "text-slate-500"
                    }`}
                >
                    {clockedIn ? L.working : L.notStarted}
                </span>
                {clockedIn && (
                    <span
                        className={`text-xs font-mono font-bold ${
                            dark ? "text-emerald-400" : "text-emerald-600"
                        }`}
                    >
                        {elapsed}
                    </span>
                )}
            </div>

            {staffName && (
                <p
                    className={`text-xs mb-2 truncate ${
                        dark ? "text-gray-300" : "text-slate-600"
                    }`}
                >
                    {staffName}
                </p>
            )}

            {clockedIn ? (
                <button
                    onClick={handleClockOut}
                    className="w-full py-2 text-xs font-bold rounded-lg bg-red-500 hover:bg-red-600 text-white transition-colors"
                >
                    Ishdan chiqish
                </button>
            ) : (
                <button
                    onClick={handleClockIn}
                    className="w-full py-2 text-xs font-bold rounded-lg bg-emerald-500 hover:bg-emerald-600 text-white transition-colors"
                >
                    {L.clockIn}
                </button>
            )}
        </div>
    );
}
