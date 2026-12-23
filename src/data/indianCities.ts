import { CityCoords } from "@/lib/types";

export const INDIAN_CITIES: Record<string, CityCoords> = {
  Raipur: { name: "Raipur", state: "Chhattisgarh", lat: 21.2514, lng: 81.6296 },
  Delhi: { name: "Delhi", state: "Delhi NCR", lat: 28.6139, lng: 77.209 },
  Mumbai: { name: "Mumbai", state: "Maharashtra", lat: 19.076, lng: 72.8777 },
  Jaipur: { name: "Jaipur", state: "Rajasthan", lat: 26.9124, lng: 75.7873 },
  Kolkata: { name: "Kolkata", state: "West Bengal", lat: 22.5726, lng: 88.3639 },
  Bengaluru: { name: "Bengaluru", state: "Karnataka", lat: 12.9716, lng: 77.5946 },
  Hyderabad: { name: "Hyderabad", state: "Telangana", lat: 17.385, lng: 78.4867 },
  Pune: { name: "Pune", state: "Maharashtra", lat: 18.5204, lng: 73.8567 },
  Chennai: { name: "Chennai", state: "Tamil Nadu", lat: 13.0827, lng: 80.2707 },
  Varanasi: { name: "Varanasi", state: "Uttar Pradesh", lat: 25.3176, lng: 82.9739 },
};

export const CITY_NAMES = Object.keys(INDIAN_CITIES);

const toRadians = (deg: number) => (deg * Math.PI) / 180;

export function calculateDistanceKm(cityA: string, cityB: string): number {
  const a = INDIAN_CITIES[cityA];
  const b = INDIAN_CITIES[cityB];
  if (!a || !b) return 9999;
  if (cityA === cityB) return 0;

  const earthRadiusKm = 6371;
  const dLat = toRadians(b.lat - a.lat);
  const dLng = toRadians(b.lng - a.lng);

  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRadians(a.lat)) *
      Math.cos(toRadians(b.lat)) *
      Math.sin(dLng / 2) ** 2;

  return Math.round(2 * earthRadiusKm * Math.asin(Math.sqrt(h)));
}

export function getProximityLabel(distanceKm: number): string {
  if (distanceKm <= 50) return "SAME CITY · MEET IRL";
  if (distanceKm <= 500) return `${distanceKm} KM · REGIONAL`;
  return `${distanceKm} KM · INSURED ESCROW`;
}
