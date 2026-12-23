"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { ActionResult } from "@/lib/action-result";
import type { PartyOption } from "../party.types";

const SEARCH_DEBOUNCE_MS = 300;

type Props = {
  /** Harus berupa fungsi yang stabil (mis. Server Action yang diimpor), bukan lambda inline. */
  search: (query: string) => Promise<ActionResult<PartyOption[]>>;
  initialParty: PartyOption | null;
  onSelect: (party: PartyOption | null) => void;
  error?: string;
  searchLabel: string;
  emptyHint: string;
};

export function PartySearchSelect({
  search,
  initialParty,
  onSelect,
  error,
  searchLabel,
  emptyHint,
}: Props) {
  const [selected, setSelected] = useState<PartyOption | null>(initialParty);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<PartyOption[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);

  useEffect(() => {
    let ignore = false;

    const timer = setTimeout(async () => {
      setIsSearching(true);
      const result = await search(query);
      if (ignore) return; // jawaban lama dari pencarian sebelumnya diabaikan

      setIsSearching(false);
      if (result.ok) {
        setResults(result.data);
        setSearchError(null);
      } else {
        setSearchError(result.message);
      }
    }, SEARCH_DEBOUNCE_MS);

    return () => {
      ignore = true;
      clearTimeout(timer);
    };
  }, [query, search]);

  function choose(party: PartyOption | null) {
    setSelected(party);
    onSelect(party);
  }

  if (selected) {
    return (
      <div className="flex items-start justify-between gap-4 rounded-md border bg-muted/40 p-3 text-sm">
        <div>
          <p className="font-medium">{selected.name}</p>
          {selected.address ? <p className="text-muted-foreground">{selected.address}</p> : null}
          <p className="text-muted-foreground">
            {[selected.phone, selected.email].filter(Boolean).join(" · ")}
          </p>
        </div>
        <Button type="button" variant="outline" size="sm" onClick={() => choose(null)}>
          Ganti
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <Input
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="Cari nama, kontak, atau NPWP"
        aria-label={searchLabel}
      />
      {isSearching ? <p className="text-xs text-muted-foreground">Mencari...</p> : null}
      {searchError ? <p className="text-sm text-destructive">{searchError}</p> : null}

      {results.length > 0 ? (
        <ul className="max-h-56 divide-y overflow-auto rounded-md border">
          {results.map((party) => (
            <li key={party.id}>
              <button
                type="button"
                onClick={() => choose(party)}
                className="w-full px-3 py-2 text-left text-sm hover:bg-muted"
              >
                <span className="font-medium">{party.name}</span>
                <span className="block text-xs text-muted-foreground">{party.address ?? "-"}</span>
              </button>
            </li>
          ))}
        </ul>
      ) : (
        !isSearching && <p className="text-sm text-muted-foreground">{emptyHint}</p>
      )}
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
    </div>
  );
}