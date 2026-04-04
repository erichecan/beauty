"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";

interface HomeSearchBarProps {
  stores: { id: string; name: string; slug: string }[];
}

export function HomeSearchBar({ stores }: HomeSearchBarProps) {
  const router = useRouter();
  const [selectedStore, setSelectedStore] = useState("");

  function handleSearch() {
    if (selectedStore) {
      router.push(`/${selectedStore}/book`);
    }
  }

  return (
    <div className="bg-white rounded-2xl shadow-lg shadow-rose-100/50 border border-white/80 p-2 flex flex-col sm:flex-row gap-2">
      <select
        value={selectedStore}
        onChange={(e) => setSelectedStore(e.target.value)}
        className="flex-1 px-4 py-3 rounded-xl text-sm text-neutral-700 bg-neutral-50 border-0 focus:outline-none focus:ring-2 focus:ring-rose-400 appearance-none"
      >
        <option value="">Select a location...</option>
        {stores.map((s) => (
          <option key={s.id} value={s.slug}>{s.name}</option>
        ))}
      </select>
      <button
        onClick={handleSearch}
        disabled={!selectedStore}
        className="px-6 py-3 bg-rose-500 text-white rounded-xl text-sm font-medium hover:bg-rose-600 transition-colors disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2"
      >
        <Search className="w-4 h-4" />
        Book Now
      </button>
    </div>
  );
}
