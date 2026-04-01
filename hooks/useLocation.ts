'use client';

import { useState, useCallback } from 'react';

interface LocationData {
  city: string;
  latitude: number;
  longitude: number;
}

export function useLocation() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const getLocation = useCallback((): Promise<LocationData> => {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        reject(new Error('Geolocation is not supported by your browser'));
        return;
      }

      setLoading(true);
      setError(null);

      navigator.geolocation.getCurrentPosition(
        async (position) => {
          try {
            const { latitude, longitude } = position.coords;

            // Reverse geocode using Nominatim (free, no API key needed)
            const res = await fetch(
              `https://nominatim.openstreetmap.org/reverse?lat=${latitude}&lon=${longitude}&format=json&accept-language=en`,
              {
                headers: {
                  'User-Agent': 'MovieMate/1.0',
                },
              }
            );

            if (!res.ok) throw new Error('Geocoding failed');

            const data = await res.json();
            const city =
              data.address?.city ||
              data.address?.town ||
              data.address?.village ||
              data.address?.county ||
              'Unknown City';

            setLoading(false);
            resolve({ city, latitude, longitude });
          } catch (err) {
            setLoading(false);
            // Fallback: use coordinates without city name
            resolve({
              city: 'Unknown City',
              latitude: position.coords.latitude,
              longitude: position.coords.longitude,
            });
          }
        },
        (err) => {
          setLoading(false);
          const errorMsg =
            err.code === err.PERMISSION_DENIED
              ? 'Location permission denied. Please allow location access or select your city manually.'
              : err.code === err.POSITION_UNAVAILABLE
              ? 'Location unavailable. Please try again or select your city manually.'
              : 'Location request timed out. Please try again.';
          setError(errorMsg);
          reject(new Error(errorMsg));
        },
        {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 0,
        }
      );
    });
  }, []);

  return { getLocation, loading, error };
}
