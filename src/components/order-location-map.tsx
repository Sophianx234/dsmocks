"use client";

import "@maptiler/sdk/next-worker";
import "@maptiler/sdk/dist/maptiler-sdk.css";
import * as maptilersdk from "@maptiler/sdk";
import { useEffect, useRef, useState } from "react";
import {
  MdContentCopy,
  MdLocationOn,
  MdMyLocation,
  MdOpenInNew,
} from "react-icons/md";
import type { OrderDeliveryPin } from "@/data/admin-orders";

interface OrderLocationMapProps {
  pin: OrderDeliveryPin;
  buyerName: string;
}

export default function OrderLocationMap({
  pin,
  buyerName,
}: OrderLocationMapProps) {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maptilersdk.Map | null>(null);
  const markerRef = useRef<maptilersdk.Marker | null>(null);

  const apiKey = process.env.NEXT_PUBLIC_MAPTILER_PUBLIC_KEY ?? "";
  const [mapLayer, setMapLayer] = useState<"streets" | "hybrid">("streets");
  const [copiedCoords, setCopiedCoords] = useState(false);

  useEffect(() => {
    if (!mapContainerRef.current || !apiKey) return;

    maptilersdk.config.apiKey = apiKey;

    const mapInstance = new maptilersdk.Map({
      container: mapContainerRef.current,
      style: maptilersdk.MapStyle.STREETS,
      center: [pin.lng, pin.lat],
      zoom: 15,
      geolocateControl: false,
      navigationControl: "bottom-right",
    });

    mapRef.current = mapInstance;

    const markerInstance = new maptilersdk.Marker({
      outerColor: "#0656BE",
      innerColor: "#FFFFFF",
      draggable: false,
    })
      .setLngLat([pin.lng, pin.lat])
      .addTo(mapInstance);

    markerRef.current = markerInstance;

    return () => {
      mapInstance.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
    // Initial mount sets up canvas; subsequent pin changes animate via flyTo below
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [apiKey]);

  // Smoothly fly to updated customer pin if admin switches orders while drawer is open
  useEffect(() => {
    if (!mapRef.current || !markerRef.current) return;
    markerRef.current.setLngLat([pin.lng, pin.lat]);
    mapRef.current.flyTo({
      center: [pin.lng, pin.lat],
      zoom: 15,
      essential: true,
    });
  }, [pin.lat, pin.lng]);

  const handleToggleLayer = (nextLayer: "streets" | "hybrid") => {
    setMapLayer(nextLayer);
    if (!mapRef.current) return;
    mapRef.current.setStyle(
      nextLayer === "hybrid"
        ? maptilersdk.MapStyle.HYBRID
        : maptilersdk.MapStyle.STREETS,
    );
  };

  const handleRecenter = () => {
    if (!mapRef.current) return;
    mapRef.current.flyTo({
      center: [pin.lng, pin.lat],
      zoom: 15.5,
      essential: true,
    });
  };

  const handleCopyCoordinates = () => {
    const formatted = `${pin.lat.toFixed(5)}, ${pin.lng.toFixed(5)}`;
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      void navigator.clipboard.writeText(formatted);
    }
    setCopiedCoords(true);
    window.setTimeout(() => setCopiedCoords(false), 1800);
  };

  const googleMapsUrl = `https://www.google.com/maps/search/?api=1&query=${pin.lat},${pin.lng}`;

  return (
    <div className="overflow-hidden rounded-[4px] border border-[#dfe4ed] bg-surface">
      {/* Top Map Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#eff2f6] bg-[#f7f8fa] px-3.5 py-2.5">
        <div className="flex items-center gap-1.5 text-[12.5px] font-semibold text-[#141820]">
          <MdLocationOn className="size-4 text-primary" />
          <span>Customer Pinned Location</span>
        </div>

        <div className="flex items-center gap-1.5">
          {/* Streets / Satellite Switcher */}
          <div className="inline-flex rounded-[3px] border border-[#dfe4ed] bg-surface p-0.5 text-[11px] font-semibold">
            <button
              type="button"
              onClick={() => handleToggleLayer("streets")}
              className={`cursor-pointer rounded-[2px] px-2 py-0.5 transition-colors ${
                mapLayer === "streets"
                  ? "bg-primary text-primary-foreground"
                  : "text-[#4a5260] hover:text-[#141820]"
              }`}
            >
              Streets
            </button>
            <button
              type="button"
              onClick={() => handleToggleLayer("hybrid")}
              className={`cursor-pointer rounded-[2px] px-2 py-0.5 transition-colors ${
                mapLayer === "hybrid"
                  ? "bg-primary text-primary-foreground"
                  : "text-[#4a5260] hover:text-[#141820]"
              }`}
            >
              Satellite
            </button>
          </div>

          <button
            type="button"
            onClick={handleRecenter}
            disabled={!apiKey}
            title="Recenter on customer pin"
            className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-[3px] border border-[#dfe4ed] bg-surface px-2 text-[11px] font-semibold text-[#141820] transition-colors hover:border-primary hover:text-primary disabled:opacity-50"
          >
            <MdMyLocation className="size-3.5 text-primary" />
            <span>Recenter</span>
          </button>
        </div>
      </div>

      {/* MapTiler Canvas */}
      <div className="relative h-[230px] w-full bg-[#eef1f6] sm:h-[250px]">
        {!apiKey ? (
          <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-surface/95 p-5 text-center">
            <MdLocationOn className="size-7 text-[#d9383a]" />
            <p className="mt-2 text-[12.5px] font-semibold text-[#141820]">
              MapTiler key missing
            </p>
            <p className="mt-1 max-w-xs text-[11.5px] text-muted-foreground">
              Configure{" "}
              <code className="font-mono">NEXT_PUBLIC_MAPTILER_PUBLIC_KEY</code>{" "}
              in <code className="font-mono">.env.local</code> to view customer
              delivery pins.
            </p>
          </div>
        ) : (
          <div className="pointer-events-none absolute top-2.5 left-2.5 z-10 max-w-[82%] rounded-[3px] border border-[#dfe4ed] bg-surface/95 px-2.5 py-1.5 shadow-sm backdrop-blur-xs">
            <p className="truncate text-[11.5px] font-semibold text-[#141820]">
              {buyerName} &middot; {pin.city}, {pin.country}
            </p>
            <p className="truncate text-[11px] text-muted-foreground">
              {pin.address}
            </p>
          </div>
        )}

        <div
          ref={mapContainerRef}
          className="absolute inset-0 h-full w-full outline-none"
        />
      </div>

      {/* Footer: GPS Coordinates + Copy + Dispatch Route Link */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#eff2f6] bg-surface px-3.5 py-2 text-[11.5px]">
        <div className="flex items-center gap-2">
          <span className="font-mono text-[11px] font-semibold text-[#343b46] tabular-nums">
            {pin.lat.toFixed(5)}, {pin.lng.toFixed(5)}
          </span>
          <button
            type="button"
            onClick={handleCopyCoordinates}
            className="inline-flex cursor-pointer items-center gap-1 rounded-[2px] bg-[#f3f5f8] px-1.5 py-0.5 font-mono text-[10.5px] font-semibold text-[#2b313b] transition-colors hover:bg-primary/10 hover:text-primary"
          >
            <MdContentCopy className="size-3" />
            <span>{copiedCoords ? "Copied" : "Copy GPS"}</span>
          </button>
        </div>

        <a
          href={googleMapsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 font-semibold text-primary hover:underline"
        >
          <span>Open Courier Route</span>
          <MdOpenInNew className="size-3.5" />
        </a>
      </div>
    </div>
  );
}
