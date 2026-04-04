"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Tag, Plus, X } from "lucide-react";

const PRESET_TAGS = ["VIP", "New Client", "Loyal", "Nail Art Fan", "Sensitive", "Referred", "Walk-in", "Birthday Month"];

const TAG_COLORS: Record<string, string> = {
  VIP: "bg-purple-100 text-purple-700 border-purple-200",
  "New Client": "bg-emerald-100 text-emerald-700 border-emerald-200",
  "Loyal": "bg-blue-100 text-blue-700 border-blue-200",
  "Nail Art Fan": "bg-pink-100 text-pink-700 border-pink-200",
  "Sensitive": "bg-amber-100 text-amber-700 border-amber-200",
  "Referred": "bg-teal-100 text-teal-700 border-teal-200",
  "Walk-in": "bg-orange-100 text-orange-700 border-orange-200",
  "Birthday Month": "bg-rose-100 text-rose-700 border-rose-200",
  default: "bg-neutral-100 text-neutral-600 border-neutral-200",
};

interface CustomerTagBadgeProps {
  customerId: string;
  tags: string[];
}

export function CustomerTagBadge({ customerId, tags }: CustomerTagBadgeProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  async function toggleTag(tag: string) {
    setSaving(true);
    const newTags = tags.includes(tag) ? tags.filter((t) => t !== tag) : [...tags, tag];
    await fetch(`/api/admin/customers/${customerId}/tags`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ tags: newTags }),
    });
    router.refresh();
    setSaving(false);
  }

  return (
    <div>
      <div className="flex flex-wrap gap-1.5 items-center">
        {tags.map((tag) => (
          <span
            key={tag}
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium border ${TAG_COLORS[tag] ?? TAG_COLORS.default}`}
          >
            <Tag className="w-3 h-3" />
            {tag}
            <button
              onClick={() => toggleTag(tag)}
              className="ml-0.5 opacity-50 hover:opacity-100"
              disabled={saving}
            >
              <X className="w-3 h-3" />
            </button>
          </span>
        ))}
        <button
          onClick={() => setOpen(!open)}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium border border-dashed border-neutral-300 text-neutral-500 hover:border-neutral-400 hover:text-neutral-700 transition-colors"
        >
          <Plus className="w-3 h-3" />
          Add tag
        </button>
      </div>

      {open && (
        <div className="mt-3 p-3 bg-neutral-50 rounded-xl border border-neutral-200">
          <p className="text-[10px] text-neutral-400 uppercase tracking-wider font-semibold mb-2">Quick tags</p>
          <div className="flex flex-wrap gap-1.5">
            {PRESET_TAGS.filter((t) => !tags.includes(t)).map((tag) => (
              <button
                key={tag}
                onClick={() => { toggleTag(tag); setOpen(false); }}
                disabled={saving}
                className={`px-2.5 py-1 rounded-full text-xs font-medium border hover:shadow-sm transition-all disabled:opacity-50 ${TAG_COLORS[tag] ?? TAG_COLORS.default}`}
              >
                + {tag}
              </button>
            ))}
            {PRESET_TAGS.filter((t) => !tags.includes(t)).length === 0 && (
              <p className="text-xs text-neutral-400">All preset tags assigned</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
