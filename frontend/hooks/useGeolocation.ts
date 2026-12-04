"use client";

import { useCallback, useEffect, useState } from "react";

export type GeolocationStatus =
  | "idle"
  | "requesting"
  | "ready"
  | "unavailable";

export interface GeolocationState {
  status: GeolocationStatus;
  latitude: number | null;
  longitude: number | null;
}

export function useGeolocation() {
  const [state, setState] = useState<GeolocationState>(() => ({
    status:
      typeof navigator !== "undefined" && "geolocation" in navigator
        ? "requesting"
        : "unavailable",
    latitude: null,
    longitude: null,
  }));

  const requestLocation = useCallback(() => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setState({ status: "unavailable", latitude: null, longitude: null });
      return;
    }

    setState((prev) => ({ ...prev, status: "requesting" }));
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setState({
          status: "ready",
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        });
      },
      () => {
        // Gracefully record GPS Unavailable without penalizing the worker
        setState({ status: "unavailable", latitude: null, longitude: null });
      },
      {
        enableHighAccuracy: true,
        timeout: 8000,
        maximumAge: 30000,
      }
    );
  }, []);

  useEffect(() => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      return;
    }

    let cancelled = false;
    navigator.geolocation.getCurrentPosition(
      (position) => {
        if (!cancelled) {
          setState({
            status: "ready",
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
          });
        }
      },
      () => {
        if (!cancelled) {
          setState({
            status: "unavailable",
            latitude: null,
            longitude: null,
          });
        }
      },
      {
        enableHighAccuracy: true,
        timeout: 8000,
        maximumAge: 30000,
      }
    );

    return () => {
      cancelled = true;
    };
  }, []);

  return {
    ...state,
    requestLocation,
  };
}
