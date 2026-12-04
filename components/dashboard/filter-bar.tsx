"use client";

import { useEffect, useState, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";

export type FilterField =
  | { name: string; type: "search"; label: string; placeholder?: string }
  | { name: string; type: "select"; label: string; options: { value: string; label: string }[] }
  | { name: string; type: "date"; label: string };

/** One row of filters that live in the URL (so server pages re-render and links are shareable). */
export function FilterBar({ fields }: { fields: FilterField[] }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [pending, startTransition] = useTransition();
  const searchField = fields.find((f) => f.type === "search");
  const [q, setQ] = useState(searchField ? (params.get(searchField.name) ?? "") : "");

  const update = (name: string, value: string) => {
    const sp = new URLSearchParams(params.toString());
    if (value) sp.set(name, value);
    else sp.delete(name);
    sp.delete("page");
    startTransition(() => router.replace(`${pathname}${sp.size ? `?${sp}` : ""}`, { scroll: false }));
  };

  useEffect(() => {
    if (!searchField || q === (params.get(searchField.name) ?? "")) return;
    const t = setTimeout(() => update(searchField.name, q), 300);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  const active = fields.some((f) => params.get(f.name));

  return (
    <div className="mb-6 flex flex-wrap items-end gap-3" aria-busy={pending}>
      {fields.map((f) =>
        f.type === "search" ? (
          <div key={f.name} className="relative min-w-[220px] flex-1">
            <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden />
            <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder={f.placeholder ?? f.label} aria-label={f.label} className="h-11 rounded-full pl-11" />
          </div>
        ) : f.type === "select" ? (
          <Select
            key={f.name}
            value={params.get(f.name) ?? ""}
            onChange={(e) => update(f.name, e.target.value)}
            aria-label={f.label}
            className="h-11 w-auto min-w-[160px] rounded-full"
          >
            <option value="">{f.label}: All</option>
            {f.options.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </Select>
        ) : (
          <label key={f.name} className="flex flex-col gap-1 text-xs text-muted">
            {f.label}
            <Input type="date" value={params.get(f.name) ?? ""} onChange={(e) => update(f.name, e.target.value)} className="h-11 w-auto rounded-full" />
          </label>
        ),
      )}
      {active && (
        <Button
          variant="ghost"
          size="sm"
          onClick={() => {
            setQ("");
            startTransition(() => router.replace(pathname, { scroll: false }));
          }}
        >
          <X /> Clear
        </Button>
      )}
    </div>
  );
}

/** Simple previous/next pagination driven by ?page=. */
export function Pager({ page, pages }: { page: number; pages: number }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  if (pages <= 1) return null;
  const go = (p: number) => {
    const sp = new URLSearchParams(params.toString());
    sp.set("page", String(p));
    router.push(`${pathname}?${sp}`);
  };
  return (
    <nav className="mt-6 flex items-center justify-between text-sm" aria-label="Pagination">
      <Button variant="secondary" size="sm" disabled={page <= 1} onClick={() => go(page - 1)}>
        Previous
      </Button>
      <span className="text-muted">
        Page {page} of {pages}
      </span>
      <Button variant="secondary" size="sm" disabled={page >= pages} onClick={() => go(page + 1)}>
        Next
      </Button>
    </nav>
  );
}
