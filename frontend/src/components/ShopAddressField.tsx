import { useRef, useState } from "react";
import { MapPin, MapPinned, Search, X } from "lucide-react";
import { Input } from "./ui";
import { ShopLocationPicker, type ShopLocation } from "./ShopLocationPicker";

interface AddressResult {
  place_id: number;
  display_name: string;
  lat: string;
  lon: string;
}

interface ShopAddressFieldProps {
  value: string;
  location: ShopLocation | null;
  onAddressChange: (address: string) => void;
  onLocationChange: (location: ShopLocation | null) => void;
}

export function ShopAddressField({ value, location, onAddressChange, onLocationChange }: ShopAddressFieldProps) {
  const [results, setResults] = useState<AddressResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState("");
  const [mapOpen, setMapOpen] = useState(false);
  const lastSearchAt = useRef(0);

  async function searchAddress() {
    const query = value.trim();
    if (query.length < 3) {
      setError("Enter at least 3 characters of the shop address.");
      return;
    }
    if (Date.now() - lastSearchAt.current < 1100) {
      setError("Please wait a moment before searching again.");
      return;
    }
    lastSearchAt.current = Date.now();
    setSearching(true);
    setError("");
    setResults([]);
    try {
      const params = new URLSearchParams({ format: "jsonv2", limit: "5", q: query });
      const response = await fetch(`https://nominatim.openstreetmap.org/search?${params}`, {
        headers: { Accept: "application/json" },
      });
      if (!response.ok) throw new Error("Address search is temporarily unavailable.");
      const found = (await response.json()) as AddressResult[];
      if (!found.length) {
        setError("No matching address found. Try adding the city or nearby area.");
      } else {
        setResults(found);
      }
    } catch (searchError) {
      setError(searchError instanceof Error ? searchError.message : "Could not search this address.");
    } finally {
      setSearching(false);
    }
  }

  async function chooseLocation(nextLocation: ShopLocation) {
    onLocationChange(nextLocation);
    setError("");
    try {
      const params = new URLSearchParams({
        format: "jsonv2",
        lat: String(nextLocation.latitude),
        lon: String(nextLocation.longitude),
      });
      const response = await fetch(`https://nominatim.openstreetmap.org/reverse?${params}`, {
        headers: { Accept: "application/json" },
      });
      if (!response.ok) throw new Error("Could not look up this location.");
      const result = (await response.json()) as { display_name?: string };
      if (result.display_name) onAddressChange(result.display_name);
      else setError("No address found for this pin. Search for the address instead.");
    } catch {
      setError("Could not look up this location. Search for the address instead.");
    }
  }

  function chooseResult(result: AddressResult) {
    onAddressChange(result.display_name);
    onLocationChange({ latitude: Number(result.lat), longitude: Number(result.lon) });
    setResults([]);
    setError("");
  }

  return (
    <div className="space-y-2">
      <div className="relative">
        <div className="relative min-w-0">
          <Input
            value={value}
            onChange={(event) => {
              onAddressChange(event.target.value);
              if (location) onLocationChange(null);
              setResults([]);
              setError("");
            }}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                void searchAddress();
              }
            }}
            placeholder="Enter the shop address"
            className="pr-24"
            required
          />
          <button
            type="button"
            onClick={() => void searchAddress()}
            disabled={searching}
            aria-label="Search shop address"
            title="Search this address"
            className="absolute right-[4.5rem] top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center text-[#8735a5] disabled:opacity-50"
          >
            <Search size={17} className={searching ? "animate-pulse" : ""} />
          </button>
        </div>
        <button
          type="button"
          onClick={() => setMapOpen(true)}
          className="absolute right-1 top-1/2 inline-flex h-8 -translate-y-1/2 items-center gap-1 rounded-[4px] border border-purple-200 bg-white px-2 text-xs font-semibold text-[#81249c] hover:bg-purple-50"
        >
          <MapPinned size={14} /> Pin
        </button>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <p className="text-[11px] text-[#74647b]">
          Search the shop’s address or pin its exact location. You can do this from anywhere.
        </p>
        {location && <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700"><MapPin size={12} /> Location selected</span>}
      </div>

      {searching && <p className="text-xs text-[#74647b]">Searching addresses…</p>}
      {error && <p role="status" className="text-xs text-rose-600">{error}</p>}
      {results.length > 0 && (
        <div className="overflow-hidden rounded-[5px] border border-purple-200 bg-white shadow-sm">
          {results.map((result) => (
            <button
              key={result.place_id}
              type="button"
              onClick={() => chooseResult(result)}
              className="flex w-full items-start gap-2 border-b border-purple-100 px-3 py-2.5 text-left text-xs text-[#32183f] last:border-b-0 hover:bg-purple-50"
            >
              <MapPin size={14} className="mt-0.5 shrink-0 text-[#a33c9e]" />
              <span>{result.display_name}</span>
            </button>
          ))}
          <p className="border-t border-purple-100 px-3 py-1 text-[10px] text-[#74647b]">
            Search data © OpenStreetMap contributors
          </p>
        </div>
      )}

      {mapOpen && (
        <div
          className="fixed inset-0 z-[120] flex items-center justify-center bg-[#24132b]/55 p-4"
          role="presentation"
          onMouseDown={(event) => { if (event.target === event.currentTarget) setMapOpen(false); }}
        >
          <section role="dialog" aria-modal="true" aria-labelledby="shop-location-title" className="w-full max-w-2xl rounded-[5px] border border-purple-100 bg-white p-4 shadow-2xl sm:p-5">
            <div className="mb-3 flex items-start justify-between gap-3">
              <div>
                <h2 id="shop-location-title" className="font-bold text-[#321044]">Pin the shop location</h2>
                <p className="mt-1 text-xs text-[#74647b]">Drag the map and tap the shop’s exact spot.</p>
              </div>
              <button type="button" onClick={() => setMapOpen(false)} aria-label="Close map" className="grid h-8 w-8 shrink-0 place-items-center text-[#74647b] hover:bg-purple-50"><X size={18} /></button>
            </div>
            <ShopLocationPicker value={location} onChange={(nextLocation) => { void chooseLocation(nextLocation); }} />
            <button type="button" onClick={() => setMapOpen(false)} className="mt-4 w-full rounded-[5px] bg-gradient-to-r from-[#c04db5] to-[#9139b2] px-4 py-2.5 text-sm font-bold text-white">Use this location</button>
          </section>
        </div>
      )}
    </div>
  );
}
