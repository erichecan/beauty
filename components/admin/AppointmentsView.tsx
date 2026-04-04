"use client";

import { useState } from "react";
import { Calendar, List } from "lucide-react";
import { StaffCalendar } from "./StaffCalendar";

interface AppointmentsViewProps {
  stores: { id: string; name: string }[];
  defaultStoreId?: string;
  defaultView: "calendar" | "list";
  listContent: React.ReactNode;
}

export function AppointmentsView({ stores, defaultStoreId, defaultView, listContent }: AppointmentsViewProps) {
  const [view, setView] = useState<"calendar" | "list">(defaultView);

  return (
    <div className="flex flex-col h-[calc(100vh)]">
      {/* Tab bar */}
      <div className="flex items-center gap-1 px-6 pt-6 pb-0 flex-shrink-0">
        <button
          onClick={() => setView("calendar")}
          className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
            view === "calendar"
              ? "bg-neutral-900 text-white"
              : "text-neutral-500 hover:bg-neutral-100"
          }`}
        >
          <Calendar className="w-4 h-4" />
          Calendar
        </button>
        <button
          onClick={() => setView("list")}
          className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
            view === "list"
              ? "bg-neutral-900 text-white"
              : "text-neutral-500 hover:bg-neutral-100"
          }`}
        >
          <List className="w-4 h-4" />
          List
        </button>
      </div>

      {/* Content */}
      {view === "calendar" ? (
        <div className="flex-1 min-h-0 p-4">
          <div className="h-full rounded-2xl border border-neutral-200 overflow-hidden bg-white">
            <StaffCalendar stores={stores} defaultStoreId={defaultStoreId} />
          </div>
        </div>
      ) : (
        listContent
      )}
    </div>
  );
}
