import { useEffect, useMemo, useRef, useState } from "react";
import { LocateFixed, MapPin, Minus, Plus } from "lucide-react";

export interface ShopLocation {
  latitude: number;
  longitude: number;
}

interface ShopLocationPickerProps {
  value?: ShopLocation | null;
  onChange: (location: ShopLocation) => void;
}

const TILE_SIZE = 256;
const START_CENTER = { latitude: 20.5937, longitude: 78.9629 };

function toWorld(location: ShopLocation, zoom: number) {
  const scale = TILE_SIZE * 2 ** zoom;
  const latitude = Math.max(-85.0511, Math.min(85.0511, location.latitude));
  const sin = Math.sin((latitude * Math.PI) / 180);
  return {
    x: ((location.longitude + 180) / 360) * scale,
    y: (0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI)) * scale,
  };
}

function fromWorld(x: number, y: number, zoom: number): ShopLocation {
  const scale = TILE_SIZE * 2 ** zoom;
  return {
    latitude: (Math.atan(Math.sinh(Math.PI * (1 - (2 * y) / scale))) * 180) / Math.PI,
    longitude: (x / scale) * 360 - 180,
  };
}

export function ShopLocationPicker({ value, onChange }: ShopLocationPickerProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{ x: number; y: number; center: ShopLocation; moved: boolean } | null>(null);
  const [size, setSize] = useState({ width: 640, height: 320 });
  const [center, setCenter] = useState<ShopLocation>(value ?? START_CENTER);
  const [zoom, setZoom] = useState(value ? 14 : 5);

  useEffect(() => {
    const element = mapRef.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => {
      setSize({ width: entry.contentRect.width, height: entry.contentRect.height });
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const mapTiles = useMemo(() => {
    const world = toWorld(center, zoom);
    const left = world.x - size.width / 2;
    const top = world.y - size.height / 2;
    const firstX = Math.floor(left / TILE_SIZE);
    const lastX = Math.floor((left + size.width) / TILE_SIZE);
    const firstY = Math.floor(top / TILE_SIZE);
    const lastY = Math.floor((top + size.height) / TILE_SIZE);
    const count = 2 ** zoom;
    const tiles = [];

    for (let tileY = firstY; tileY <= lastY; tileY += 1) {
      for (let tileX = firstX; tileX <= lastX; tileX += 1) {
        if (tileY < 0 || tileY >= count) continue;
        const wrappedX = ((tileX % count) + count) % count;
        tiles.push({
          key: `${zoom}-${tileX}-${tileY}`,
          src: `https://tile.openstreetmap.org/${zoom}/${wrappedX}/${tileY}.png`,
          left: tileX * TILE_SIZE - left,
          top: tileY * TILE_SIZE - top,
        });
      }
    }
    return { tiles, world, left, top };
  }, [center, size, zoom]);

  function selectAt(clientX: number, clientY: number) {
    const rect = mapRef.current?.getBoundingClientRect();
    if (!rect) return;
    const location = fromWorld(
      mapTiles.left + clientX - rect.left,
      mapTiles.top + clientY - rect.top,
      zoom,
    );
    onChange(location);
  }

  function zoomBy(amount: number) {
    setZoom((currentZoom) => Math.max(3, Math.min(18, currentZoom + amount)));
  }

  function locateMe() {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        const location = { latitude: coords.latitude, longitude: coords.longitude };
        setCenter(location);
        setZoom(15);
        onChange(location);
      },
      () => undefined,
      { enableHighAccuracy: true, timeout: 10000 },
    );
  }

  const marker = value ? toWorld(value, zoom) : null;
  const markerPosition = marker
    ? { left: marker.x - mapTiles.left, top: marker.y - mapTiles.top }
    : null;

  return (
    <div className="space-y-2 md:col-span-2">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-[#321044]">Shop location on map</p>
          <p className="text-xs text-[#74647b]">Click the map to drop a pin, or use your current location.</p>
        </div>
        <button
          type="button"
          onClick={locateMe}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-[5px] border border-purple-200 bg-white px-3 py-2 text-xs font-semibold text-[#81249c] hover:bg-purple-50"
        >
          <LocateFixed size={15} /> Locate me
        </button>
      </div>

      <div
        ref={mapRef}
        role="application"
        aria-label="Map for selecting the shop location"
        className="relative h-[260px] touch-none cursor-crosshair overflow-hidden rounded-[5px] border border-purple-200 bg-[#eee9ef] sm:h-[320px]"
        onPointerDown={(event) => {
          if ((event.target as HTMLElement).closest("button")) return;
          event.currentTarget.setPointerCapture(event.pointerId);
          dragRef.current = { x: event.clientX, y: event.clientY, center, moved: false };
        }}
        onPointerMove={(event) => {
          const drag = dragRef.current;
          if (!drag) return;
          const dx = event.clientX - drag.x;
          const dy = event.clientY - drag.y;
          if (Math.abs(dx) + Math.abs(dy) > 4) drag.moved = true;
          if (drag.moved) {
            const startWorld = toWorld(drag.center, zoom);
            setCenter(fromWorld(startWorld.x - dx, startWorld.y - dy, zoom));
          }
        }}
        onPointerUp={(event) => {
          const drag = dragRef.current;
          dragRef.current = null;
          if (drag && !drag.moved) selectAt(event.clientX, event.clientY);
        }}
        onPointerCancel={() => { dragRef.current = null; }}
      >
        {mapTiles.tiles.map((tile) => (
          <img
            key={tile.key}
            src={tile.src}
            alt=""
            draggable={false}
            className="pointer-events-none absolute h-64 w-64 max-w-none select-none"
            style={{ left: tile.left, top: tile.top, width: TILE_SIZE, height: TILE_SIZE }}
          />
        ))}
        {markerPosition && (
          <MapPin
            aria-label="Selected shop location"
            className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full fill-[#d82f9d] text-white drop-shadow-md"
            size={34}
            style={{ left: markerPosition.left, top: markerPosition.top }}
          />
        )}
        <div className="absolute right-2 top-2 z-20 flex flex-col overflow-hidden rounded-[5px] border border-purple-200 bg-white shadow-sm">
          <button type="button" aria-label="Zoom in" onClick={() => zoomBy(1)} className="p-2 text-[#682d82] hover:bg-purple-50"><Plus size={16} /></button>
          <button type="button" aria-label="Zoom out" onClick={() => zoomBy(-1)} className="border-t border-purple-100 p-2 text-[#682d82] hover:bg-purple-50"><Minus size={16} /></button>
        </div>
        <a
          href="https://www.openstreetmap.org/copyright"
          target="_blank"
          rel="noreferrer"
          className="absolute bottom-1 left-1 z-10 rounded-sm bg-white/90 px-1.5 py-0.5 text-[10px] text-slate-700 underline"
        >
          © OpenStreetMap contributors
        </a>
      </div>
      {value ? (
        <p className="text-xs text-[#74647b]">
          Selected coordinates: {value.latitude.toFixed(6)}, {value.longitude.toFixed(6)}
        </p>
      ) : (
        <p className="text-xs text-[#74647b]">No map location selected (optional).</p>
      )}
    </div>
  );
}
