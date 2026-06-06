/**
 * Qibla geometry — shared by the full Qibla screen and the home-screen mini compass.
 * Pure math, offline, no dependencies.
 */

export const KAABA = { lat: 21.4225, lng: 39.8262 };

/** Great-circle initial bearing from the user to the Kaaba, in degrees from true north. */
export function calculateQibla(userLat: number, userLng: number): number {
  const dLng = (KAABA.lng - userLng) * (Math.PI / 180);
  const lat1 = userLat * (Math.PI / 180);
  const lat2 = KAABA.lat * (Math.PI / 180);
  const x = Math.sin(dLng) * Math.cos(lat2);
  const y = Math.cos(lat1) * Math.sin(lat2) - Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLng);
  return (Math.atan2(x, y) * (180 / Math.PI) + 360) % 360;
}

/** Distance from the user to the Kaaba in kilometres (haversine). */
export function distanceToKaabaKm(lat: number, lng: number): number {
  const R = 6371;
  const dLat = (KAABA.lat - lat) * (Math.PI / 180);
  const dLng = (KAABA.lng - lng) * (Math.PI / 180);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat * (Math.PI / 180)) * Math.cos(KAABA.lat * (Math.PI / 180)) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}
