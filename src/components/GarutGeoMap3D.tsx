import { useEffect, useState } from 'react';
import { APIProvider, Map, AdvancedMarker, useMap } from '@vis.gl/react-google-maps';
import { Compass, Map as MapIcon } from 'lucide-react';
import { DbdCase } from '../types/dbd';
import { GARUT_GEO_BOUNDS } from '../data/garutGeoMap';

export interface GarutPuskesmasMapItem {
  id: string;
  kodeKemenkes: string;
  name: string;
  kecamatanId: string;
  kecamatanName: string;
  kategori: string;
  address: string;
  kelurahanCount: number;
  lon: number;
  lat: number;
  worldX: number;
  worldZ: number;
  totalKasus: number;
  dbdCount: number;
  ddCount: number;
  ssdCount: number;
  suspekCount: number;
  dirawatCount: number;
  sembuhCount: number;
  meninggalCount: number;
  peDoneCount: number;
  avgAbj: number;
  klbCount: number;
  alertLevel: 'Aman' | 'Waspada' | 'Prioritas Tinggi';
  cases: DbdCase[];
}

interface GarutGeoMap3DProps {
  items: GarutPuskesmasMapItem[];
  selectedId: string | null;
  focusTrigger: number;
  onSelect: (id: string) => void;
}

function getDotColorHex(item: GarutPuskesmasMapItem): string {
  if (item.alertLevel === 'Prioritas Tinggi') return '#ef4444';
  if (item.alertLevel === 'Waspada') return '#f59e0b';
  return '#16a34a';
}

function MapFocusController({
  items,
  selectedId,
  focusTrigger,
}: {
  items: GarutPuskesmasMapItem[];
  selectedId: string | null;
  focusTrigger: number;
}) {
  const map = useMap();

  useEffect(() => {
    if (!map || !selectedId || focusTrigger === 0) return;
    const target = items.find((i) => i.id === selectedId);
    if (!target) return;
    map.panTo({ lat: target.lat, lng: target.lon });
    const currentZoom = map.getZoom();
    if (!currentZoom || currentZoom < 13) {
      map.setZoom(13);
    }
  }, [map, items, selectedId, focusTrigger]);

  return null;
}

export function GarutGeoMap3D({
  items,
  selectedId,
  focusTrigger,
  onSelect,
}: GarutGeoMap3DProps) {
  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '';
  const [hoveredItem, setHoveredItem] = useState<GarutPuskesmasMapItem | null>(null);

  // If Google Maps API key is configured, render official Google Maps SDK (@vis.gl/react-google-maps)
  if (apiKey) {
    return (
      <div className="relative w-full h-[500px] lg:h-[580px] rounded-2xl border border-slate-300 shadow-lg overflow-hidden">
        <APIProvider apiKey={apiKey}>
          <Map
            mapId="DEMO_MAP_ID"
            defaultCenter={{ lat: GARUT_GEO_BOUNDS.centerLat, lng: GARUT_GEO_BOUNDS.centerLon }}
            defaultZoom={11}
            internalUsageAttributionIds={["gmp_mcp_codeassist_v1_aistudio"]}
            className="w-full h-full"
            gestureHandling="greedy"
            disableDefaultUI={false}
          >
            <MapFocusController
              items={items}
              selectedId={selectedId}
              focusTrigger={focusTrigger}
            />
            {items.map((item) => {
              const active = item.id === selectedId;
              const color = getDotColorHex(item);
              return (
                <AdvancedMarker
                  key={item.id}
                  position={{ lat: item.lat, lng: item.lon }}
                  onClick={() => onSelect(item.id)}
                  title={`${item.name} - ${item.totalKasus} Kasus`}
                >
                  <div
                    onMouseEnter={() => setHoveredItem(item)}
                    onMouseLeave={() => setHoveredItem(null)}
                    style={{
                      width: active ? '22px' : '14px',
                      height: active ? '22px' : '14px',
                      backgroundColor: color,
                      border: active ? '3px solid #0f172a' : '2px solid #ffffff',
                      borderRadius: '50%',
                      boxShadow: '0 2px 6px rgba(0,0,0,0.3)',
                      cursor: 'pointer',
                      transition: 'transform 150ms ease',
                    }}
                    className="hover:scale-125"
                  />
                </AdvancedMarker>
              );
            })}
          </Map>
        </APIProvider>

        {/* Top Info Badge */}
        <div className="absolute top-3 left-3 z-10 bg-white px-4 py-2 rounded-full shadow-md border border-slate-300 text-xs font-semibold text-slate-900 flex items-center gap-2">
          <Compass className="w-4 h-4 text-emerald-700" />
          <span>Google Maps · Kab. Garut ({items.length} Puskesmas)</span>
        </div>

        {/* Legend */}
        <div className="absolute bottom-3 left-3 right-3 z-10 bg-white px-3 py-2 rounded-xl shadow-md border border-slate-300 text-xs font-semibold text-slate-900 flex items-center justify-end gap-3">
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-600 inline-block" /> Aman
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-500 inline-block" /> Waspada
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-red-500 inline-block" /> Prioritas
            </span>
          </div>
        </div>

        {/* Hover Tooltip */}
        {hoveredItem && (
          <div className="absolute top-16 left-1/2 -translate-x-1/2 z-20 pointer-events-none bg-slate-950 text-white px-3 py-1.5 rounded-xl text-xs shadow-xl border border-slate-700">
            <div className="font-bold">{hoveredItem.name}</div>
            <div className="text-[11px] text-emerald-300 font-mono">
              Kec. {hoveredItem.kecamatanName} · {hoveredItem.totalKasus} Kasus
            </div>
          </div>
        )}
      </div>
    );
  }

  // Fallback interactive SVG map if API key is not available
  return (
    <div className="relative w-full h-[500px] lg:h-[580px] rounded-2xl border border-slate-300 shadow-lg bg-[#e6f4ea] overflow-hidden flex items-center justify-center">
      <div className="text-center p-6 bg-white rounded-2xl shadow-md border border-slate-200">
        <MapIcon className="w-10 h-10 text-emerald-600 mx-auto mb-2" />
        <h3 className="font-bold text-slate-900 text-sm">Google Maps API Key Diperlukan</h3>
        <p className="text-xs text-slate-600 mt-1">Konfigurasikan API key untuk memuat peta satelit & roadmap Google Maps secara langsung.</p>
      </div>
    </div>
  );
}
