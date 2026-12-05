// Author: @mabae / ahura
"use client";

// Map-pin location picker for delivery addresses (Leaflet + OpenStreetMap,
// no API key required). The chosen coordinates are stored with the address
// and appended to the Tapin parcel notes for the courier.

import { useEffect, useRef, useState } from "react";

type LocationPickerProps = {
  latitude: number | null;
  longitude: number | null;
  onChange: (lat: number | null, lng: number | null) => void;
  height?: number;
};

const TEHRAN: [number, number] = [35.7006, 51.4014];

export default function LocationPicker({ latitude, longitude, onChange, height = 260 }: LocationPickerProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<import("leaflet").Map | null>(null);
  const markerRef = useRef<import("leaflet").Marker | null>(null);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;
  const [locating, setLocating] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let map: import("leaflet").Map | null = null;
    (async () => {
      const L = (await import("leaflet")).default;
      await import("leaflet/dist/leaflet.css");
      if (cancelled || !containerRef.current) return;
      const initial: [number, number] =
        latitude != null && longitude != null ? [latitude, longitude] : TEHRAN;
      map = L.map(containerRef.current, {
        center: initial,
        zoom: latitude != null && longitude != null ? 17 : 12,
        scrollWheelZoom: false,
      });
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      }).addTo(map);
      const icon = L.divIcon({
        className: "shifter-map-pin",
        html: '<div style="width:22px;height:22px;border-radius:50% 50% 50% 0;background:#dc2626;border:2px solid #fff;transform:rotate(-45deg);box-shadow:0 1px 4px rgba(0,0,0,.4)"></div>',
        iconSize: [22, 22],
        iconAnchor: [11, 22],
      });
      const placeMarker = (lat: number, lng: number) => {
        if (!map) return;
        if (markerRef.current) {
          markerRef.current.setLatLng([lat, lng]);
        } else {
          const marker = L.marker([lat, lng], { icon, draggable: true }).addTo(map);
          marker.on("dragend", () => {
            const pos = marker.getLatLng();
            onChangeRef.current(pos.lat, pos.lng);
          });
          markerRef.current = marker;
        }
      };
      if (latitude != null && longitude != null) placeMarker(latitude, longitude);
      map.on("click", (e: import("leaflet").LeafletMouseEvent) => {
        placeMarker(e.latlng.lat, e.latlng.lng);
        onChangeRef.current(e.latlng.lat, e.latlng.lng);
      });
      mapRef.current = map;
      setReady(true);
      // Fix tiles when the container was hidden during init (drawer/tab).
      setTimeout(() => map?.invalidateSize(), 250);
    })();
    return () => {
      cancelled = true;
      map?.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Keep the marker in sync when a saved address is applied externally.
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready) return;
    (async () => {
      const L = (await import("leaflet")).default;
      if (latitude == null || longitude == null) return;
      const icon = L.divIcon({
        className: "shifter-map-pin",
        html: '<div style="width:22px;height:22px;border-radius:50% 50% 50% 0;background:#dc2626;border:2px solid #fff;transform:rotate(-45deg);box-shadow:0 1px 4px rgba(0,0,0,.4)"></div>',
        iconSize: [22, 22],
        iconAnchor: [11, 22],
      });
      if (markerRef.current) {
        markerRef.current.setLatLng([latitude, longitude]);
      } else {
        const marker = L.marker([latitude, longitude], { icon, draggable: true }).addTo(map);
        marker.on("dragend", () => {
          const pos = marker.getLatLng();
          onChangeRef.current(pos.lat, pos.lng);
        });
        markerRef.current = marker;
      }
      map.setView([latitude, longitude], Math.max(map.getZoom(), 16));
    })();
  }, [latitude, longitude, ready]);

  const locateMe = () => {
    if (!navigator.geolocation) return;
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude: lat, longitude: lng } = pos.coords;
        onChangeRef.current(lat, lng);
        mapRef.current?.setView([lat, lng], 17);
        setLocating(false);
      },
      () => setLocating(false),
      { enableHighAccuracy: true, timeout: 10000 },
    );
  };

  return (
    <div style={{ display: "grid", gap: "0.4rem" }}>
      <div
        ref={containerRef}
        style={{ height, borderRadius: 12, overflow: "hidden", border: "1px solid #dfe4d5", zIndex: 0 }}
        aria-label="نقشه انتخاب موقعیت دقیق نشانی"
      />
      <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", flexWrap: "wrap" }}>
        <button
          type="button"
          onClick={locateMe}
          disabled={locating}
          style={{
            padding: "6px 12px",
            borderRadius: 8,
            border: "1px solid #c8d2b6",
            background: "#ebf1df",
            color: "#334420",
            fontSize: 12,
            fontWeight: 700,
            cursor: "pointer",
          }}
        >
          {locating ? "در حال یافتن موقعیت…" : "📍 موقعیت فعلی من"}
        </button>
        <small style={{ color: "#5b6554", fontSize: 11 }}>
          روی نقشه کلیک کنید یا نشانگر را بکشید تا موقعیت دقیق درب منزل ثبت شود.
        </small>
        {latitude != null && longitude != null ? (
          <small style={{ color: "#16a34a", fontSize: 11, fontWeight: 700 }}>
            موقعیت ثبت شد: {latitude.toFixed(5)}, {longitude.toFixed(5)}
          </small>
        ) : null}
      </div>
    </div>
  );
}