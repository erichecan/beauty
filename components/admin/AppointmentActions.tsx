"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

const TRANSITIONS: Record<string, string[]> = {
  PENDING: ["CONFIRMED", "CANCELLED"],
  CONFIRMED: ["CHECKED_IN", "CANCELLED", "NO_SHOW"],
  CHECKED_IN: ["COMPLETED"],
  COMPLETED: [],
  CANCELLED: [],
  NO_SHOW: [],
};

const ACTION_LABELS: Record<string, string> = {
  CONFIRMED: "Confirm",
  CHECKED_IN: "Check In",
  COMPLETED: "Complete",
  CANCELLED: "Cancel",
  NO_SHOW: "No Show",
};

const ACTION_STYLES: Record<string, string> = {
  CONFIRMED: "text-emerald-600 hover:bg-emerald-50",
  CHECKED_IN: "text-blue-600 hover:bg-blue-50",
  COMPLETED: "text-neutral-600 hover:bg-neutral-100",
  CANCELLED: "text-red-500 hover:bg-red-50",
  NO_SHOW: "text-red-400 hover:bg-red-50",
};

interface Props {
  appointmentId: string;
  currentStatus: string;
}

export function AppointmentActions({ appointmentId, currentStatus }: Props) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const transitions = TRANSITIONS[currentStatus] ?? [];

  async function updateStatus(status: string) {
    setLoading(true);
    await fetch(`/api/appointments/${appointmentId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    router.refresh();
    setLoading(false);
  }

  if (transitions.length === 0) return <span className="text-xs text-neutral-300">—</span>;

  return (
    <div className="flex gap-1">
      {transitions.map((status) => (
        <button
          key={status}
          onClick={() => updateStatus(status)}
          disabled={loading}
          className={`text-xs px-2.5 py-1 rounded-lg font-medium transition-colors disabled:opacity-50 ${ACTION_STYLES[status] ?? ""}`}
        >
          {ACTION_LABELS[status]}
        </button>
      ))}
    </div>
  );
}
