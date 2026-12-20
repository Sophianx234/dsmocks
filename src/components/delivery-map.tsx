"use client";

import "@maptiler/sdk/next-worker";
import "@maptiler/sdk/dist/maptiler-sdk.css";
import {
  GeocodingControl,
  type PickEvent,
} from "@maptiler/geocoding-control/maptilersdk";
import * as maptilersdk from "@maptiler/sdk";
import { useCallback, useEffect, useRef, useState } from "react";
import { MdLocationOn, MdMyLocation } from "react-icons/md";

export interface SelectedMapAddress {
  address: string;
  city: string;
  region: string;
  postalCode: string;
  country: string;
  lat: number;
  lng: number;
}

interface DeliveryMapProps {
  onAddressSelect: (selection: SelectedMapAddress) => void;
}

interface GeocodingFeatureLike {
  place_name?: string;
  text?: string;
  place_type?: string[];
  center?: number[];
  context?: Array<{
    id?: string;
    text?: string;
  }>;
}

// Default center: Accra, Ghana
const DEFAULT_CENTER: [number, number] = [-0.187, 5.6037];

function parseGeocodingFeature(
  feature: GeocodingFeatureLike,
  lat: number,
  lng: number,
): SelectedMapAddress {
  const fullPlace = feature.place_name ?? feature.text ?? "";
  let city = "";
  let region = "";
  let postalCode = "";
  let country = "";

  if (Array.isArray(feature.context)) {
    for (const ctx of feature.context) {
      const id = ctx.id ?? "";
      const txt = ctx.text ?? "";
      if (!city && (id.startsWith("place") || id.startsWith("municipality"))) {
        city = txt;
      } else if (!city && id.startsWith("locality")) {
        city = txt;
      } else if (!region && id.startsWith("region")) {
        region = txt;
      } else if (!postalCode && id.startsWith("postcode")) {
        postalCode = txt;
      } else if (!country && id.startsWith("country")) {
        country = txt;
      }
    }
  }

  if (!city && feature.place_type?.includes("place")) {
    city = feature.text ?? "";
  }
  if (!region && feature.place_type?.includes("region")) {
    region = feature.text ?? "";
  }

  // Keep street line concise by trimming trailing country/region duplicates when available
  const parts = fullPlace
    .split(",")
    .map((p) => p.trim())
    .filter(Boolean);
  const streetAddress =
    parts.length > 2 ? parts.slice(0, 2).join(", ") : fullPlace;

  return {
    address: streetAddress,
    city,
    region,
    postalCode,
    country,
    lat,
    lng,
  };
}

export default function DeliveryMap({ onAddressSelect }: DeliveryMapProps) {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maptilersdk.Map | null>(null);
  const markerRef = useRef<maptilersdk.Marker | null>(null);
  const onAddressSelectRef = useRef(onAddressSelect);

  useEffect(() => {
    onAddressSelectRef.current = onAddressSelect;
  }, [onAddressSelect]);

  const apiKey = process.env.NEXT_PUBLIC_MAPTILER_PUBLIC_KEY ?? "";
  const [isLocating, setIsLocating] = useState(Boolean(apiKey));
  const [coords, setCoords] = useState<{ lat: number; lng: number }>({
    lat: DEFAULT_CENTER[1],
    lng: DEFAULT_CENTER[0],
  });
  const [statusMessage, setStatusMessage] = useState<string>(
    "Detecting your current location...",
  );

  const reverseGeocodeCoordinates = useCallback(
    async (lng: number, lat: number) => {
      setCoords({ lat, lng });
      try {
        const result = await maptilersdk.geocoding.reverse([lng, lat]);
        if (result?.features && result.features.length > 0) {
          const parsed = parseGeocodingFeature(
            result.features[0] as unknown as GeocodingFeatureLike,
            lat,
            lng,
          );
          onAddressSelectRef.current(parsed);
          setStatusMessage(
            parsed.address || "Location pinned — drag marker or click map to adjust",
          );
        } else {
          setStatusMessage("Pin placed — click map or drag pin to refine");
        }
      } catch {
        setStatusMessage("Pin placed — enter street details below if needed");
      }
    },
    [],
  );

  const requestUserGeolocation = useCallback(() => {
    if (!("geolocation" in navigator)) {
      setIsLocating(false);
      setStatusMessage(
        "Click anywhere on the map or drag the pin to choose delivery spot",
      );
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { longitude, latitude } = position.coords;
        if (mapRef.current && markerRef.current) {
          mapRef.current.flyTo({
            center: [longitude, latitude],
            zoom: 15,
          });
          markerRef.current.setLngLat([longitude, latitude]);
        }
        void reverseGeocodeCoordinates(longitude, latitude);
        setIsLocating(false);
      },
      () => {
        setIsLocating(false);
        setStatusMessage(
          "Location access unavailable — search, click map, or drag pin to select",
        );
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 },
    );
  }, [reverseGeocodeCoordinates]);

  const handleManualLocate = () => {
    setIsLocating(true);
    setStatusMessage("Detecting your current location...");
    requestUserGeolocation();
  };

  useEffect(() => {
    if (!mapContainerRef.current || !apiKey) return;

    maptilersdk.config.apiKey = apiKey;

    const mapInstance = new maptilersdk.Map({
      container: mapContainerRef.current,
      style: maptilersdk.MapStyle.STREETS,
      center: DEFAULT_CENTER,
      zoom: 13,
      geolocateControl: false,
      navigationControl: "bottom-right",
    });

    mapRef.current = mapInstance;

    const geocoder = new GeocodingControl({
      apiKey,
      flyTo: true,
      marker: false,
      showResultMarkers: false,
      placeholder: "Search street, neighborhood, or landmark...",
    });

    mapInstance.addControl(geocoder, "top-left");

    const markerInstance = new maptilersdk.Marker({
      outerColor: "#0656BE",
      innerColor: "#FFFFFF",
      draggable: true,
    })
      .setLngLat(DEFAULT_CENTER)
      .addTo(mapInstance);

    markerRef.current = markerInstance;

    markerInstance.on("dragend", () => {
      const lngLat = markerInstance.getLngLat();
      if (lngLat) {
        void reverseGeocodeCoordinates(lngLat.lng, lngLat.lat);
      }
    });

    mapInstance.on("click", (event) => {
      const { lng, lat } = event.lngLat;
      markerInstance.setLngLat([lng, lat]);
      void reverseGeocodeCoordinates(lng, lat);
    });

    geocoder.on("pick", (event: PickEvent) => {
      const feature = event.feature as unknown as
        | GeocodingFeatureLike
        | undefined;
      if (feature?.center && feature.center.length >= 2) {
        const [lng, lat] = feature.center;
        markerInstance.setLngLat([lng, lat]);
        setCoords({ lat, lng });
        const parsed = parseGeocodingFeature(feature, lat, lng);
        onAddressSelectRef.current(parsed);
        setStatusMessage(parsed.address || "Selected from search");
      }
    });

    // Automatically fetch user's live location on initial load (async callbacks only)
    if ("geolocation" in navigator) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const { longitude, latitude } = position.coords;
          mapInstance.flyTo({
            center: [longitude, latitude],
            zoom: 15,
          });
          markerInstance.setLngLat([longitude, latitude]);
          void reverseGeocodeCoordinates(longitude, latitude);
          setIsLocating(false);
        },
        () => {
          setIsLocating(false);
          setStatusMessage(
            "Click map, drag pin, or search above to choose your delivery spot",
          );
        },
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 },
      );
    }

    return () => {
      mapInstance.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
  }, [apiKey, reverseGeocodeCoordinates]);

  return (
    <div className="mb-3.5 overflow-hidden rounded-[4px] border border-[#d6dce6] bg-surface">
      {/* Top Bar: Label + "Use my location" button */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e5e9f0] bg-background/65 px-3.5 py-2.5">
        <div className="flex items-center gap-1.5 text-[12.5px] font-medium text-[#141820]">
          <MdLocationOn className="size-4 text-primary" />
          <span>Pin delivery location</span>
        </div>

        <button
          type="button"
          onClick={handleManualLocate}
          disabled={!apiKey || isLocating}
          className="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[3px] border border-[#d6dce6] bg-surface px-2.5 text-[11.5px] font-medium text-[#141820] transition-[transform,border-color,color] duration-150 ease-[var(--ease-out)] active:scale-95 disabled:cursor-not-allowed disabled:opacity-50 [@media(hover:hover)_and_(pointer:fine)]:hover:border-primary [@media(hover:hover)_and_(pointer:fine)]:hover:text-primary"
        >
          <MdMyLocation
            className={`size-3.5 text-primary ${isLocating ? "animate-spin" : ""}`}
          />
          <span>{isLocating ? "Locating..." : "Use my location"}</span>
        </button>
      </div>

      {/* Map Canvas */}
      <div className="relative h-[265px] w-full bg-[#eef1f6] sm:h-[290px]">
        {!apiKey ? (
          <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-surface/90 p-5 text-center">
            <MdLocationOn className="size-7 text-[#d9383a]" />
            <p className="mt-2 text-[12.5px] font-semibold text-[#141820]">
              MapTiler key missing
            </p>
            <p className="mt-1 max-w-xs text-[11.5px] text-muted-foreground">
              Add <code className="font-mono">NEXT_PUBLIC_MAPTILER_PUBLIC_KEY</code>{" "}
              to <code className="font-mono">.env.local</code> to load the map.
            </p>
          </div>
        ) : (
          isLocating && (
            <div className="pointer-events-none absolute top-3 right-3 z-10 inline-flex items-center gap-1.5 rounded-[3px] bg-surface/95 px-2.5 py-1 font-mono text-[11px] font-medium text-primary shadow-sm ring-1 ring-black/[0.06]">
              <span>Fetching GPS...</span>
            </div>
          )
        )}

        <div
          ref={mapContainerRef}
          className="absolute inset-0 h-full w-full outline-none"
        />
      </div>

      {/* Bottom Status & Coordinates Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#e5e9f0] bg-surface px-3.5 py-2 text-[11.5px]">
        <span className="truncate text-muted-foreground">{statusMessage}</span>
        <span className="shrink-0 font-mono text-[11px] text-[#5c6574] tabular-nums">
          {coords.lat.toFixed(4)}, {coords.lng.toFixed(4)}
        </span>
      </div>
    </div>
  );
}
