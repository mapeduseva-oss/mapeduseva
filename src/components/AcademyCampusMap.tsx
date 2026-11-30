import React, { useState } from 'react';
import {
  APIProvider,
  Map as GoogleMap,
  AdvancedMarker,
  Pin,
  InfoWindow,
  useAdvancedMarkerRef,
} from '@vis.gl/react-google-maps';
import { MapPin, ExternalLink } from 'lucide-react';

interface AcademyCampusMapProps {
  lat: number;
  lng: number;
  siteName: string;
  address: string;
}

function CampusMarker({
  position,
  siteName,
  address,
}: {
  position: { lat: number; lng: number };
  siteName: string;
  address: string;
}) {
  const [markerRef, marker] = useAdvancedMarkerRef();
  const [infoOpen, setInfoOpen] = useState(true);

  return (
    <>
      <AdvancedMarker
        ref={markerRef}
        position={position}
        onClick={() => setInfoOpen((v) => !v)}
        title={siteName}
      >
        <Pin background="#0B1F3A" borderColor="#1D4ED8" glyphColor="#F59E0B" />
      </AdvancedMarker>
      {infoOpen && marker && (
        <InfoWindow anchor={marker} maxWidth={260} onCloseClick={() => setInfoOpen(false)}>
          <div className="text-slate-900 p-1 space-y-1">
            <p className="font-bold text-sm">{siteName}</p>
            <p className="text-xs text-slate-600 leading-snug">{address}</p>
          </div>
        </InfoWindow>
      )}
    </>
  );
}

export function AcademyCampusMap({ lat, lng, siteName, address }: AcademyCampusMapProps) {
  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined;
  const position = { lat: lat || 12.9784, lng: lng || 77.6408 };

  if (!apiKey) {
    return (
      <div className="h-[340px] w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 flex flex-col items-center justify-center p-6 text-center space-y-3">
        <MapPin className="w-8 h-8 text-[#1D4ED8]" />
        <div className="space-y-1 max-w-sm">
          <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">{siteName}</p>
          <p className="text-xs text-slate-600 dark:text-slate-400">{address}</p>
        </div>
        <a
          href={`https://www.google.com/maps/search/?api=1&query=${position.lat},${position.lng}`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-[#0B1F3A] text-white hover:bg-[#1D4ED8] transition-colors"
        >
          Open in Google Maps
          <ExternalLink className="w-3.5 h-3.5" />
        </a>
      </div>
    );
  }

  return (
    <div className="h-[340px] w-full rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800">
      <APIProvider apiKey={apiKey} libraries={['marker']} language="en" region="IN">
        <GoogleMap
          mapId="DEMO_MAP_ID"
          defaultCenter={position}
          defaultZoom={14}
          gestureHandling="cooperative"
          internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
          style={{ width: '100%', height: '100%' }}
        >
          <CampusMarker position={position} siteName={siteName} address={address} />
        </GoogleMap>
      </APIProvider>
    </div>
  );
}
