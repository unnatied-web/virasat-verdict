import { CityCoords } from "@/lib/types";

export const INDIAN_CITIES: Record<string, CityCoords> = {
  // 28 State Capitals
  Amaravati: { name: "Amaravati", state: "Andhra Pradesh", lat: 16.5062, lng: 80.648 },
  Itanagar: { name: "Itanagar", state: "Arunachal Pradesh", lat: 27.0844, lng: 93.6053 },
  Dispur: { name: "Dispur", state: "Assam", lat: 26.1433, lng: 91.7898 },
  Patna: { name: "Patna", state: "Bihar", lat: 25.5941, lng: 85.1376 },
  Raipur: { name: "Raipur", state: "Chhattisgarh", lat: 21.2514, lng: 81.6296 },
  Panaji: { name: "Panaji", state: "Goa", lat: 15.4909, lng: 73.8278 },
  Gandhinagar: { name: "Gandhinagar", state: "Gujarat", lat: 23.2156, lng: 72.6369 },
  Chandigarh: {
    name: "Chandigarh",
    state: "Punjab, Haryana & Chandigarh",
    lat: 30.7333,
    lng: 76.7794,
  },
  Shimla: { name: "Shimla", state: "Himachal Pradesh", lat: 31.1048, lng: 77.1734 },
  Ranchi: { name: "Ranchi", state: "Jharkhand", lat: 23.3441, lng: 85.3096 },
  Bengaluru: { name: "Bengaluru", state: "Karnataka", lat: 12.9716, lng: 77.5946 },
  Thiruvananthapuram: {
    name: "Thiruvananthapuram",
    state: "Kerala",
    lat: 8.5241,
    lng: 76.9366,
  },
  Bhopal: { name: "Bhopal", state: "Madhya Pradesh", lat: 23.2599, lng: 77.4126 },
  Mumbai: { name: "Mumbai", state: "Maharashtra", lat: 19.076, lng: 72.8777 },
  Imphal: { name: "Imphal", state: "Manipur", lat: 24.817, lng: 93.9368 },
  Shillong: { name: "Shillong", state: "Meghalaya", lat: 25.5788, lng: 91.8933 },
  Aizawl: { name: "Aizawl", state: "Mizoram", lat: 23.7271, lng: 92.7176 },
  Kohima: { name: "Kohima", state: "Nagaland", lat: 25.6751, lng: 94.1086 },
  Bhubaneswar: { name: "Bhubaneswar", state: "Odisha", lat: 20.2961, lng: 85.8245 },
  Jaipur: { name: "Jaipur", state: "Rajasthan", lat: 26.9124, lng: 75.7873 },
  Gangtok: { name: "Gangtok", state: "Sikkim", lat: 27.3389, lng: 88.6065 },
  Chennai: { name: "Chennai", state: "Tamil Nadu", lat: 13.0827, lng: 80.2707 },
  Hyderabad: { name: "Hyderabad", state: "Telangana", lat: 17.385, lng: 78.4867 },
  Agartala: { name: "Agartala", state: "Tripura", lat: 23.8315, lng: 91.2868 },
  Lucknow: { name: "Lucknow", state: "Uttar Pradesh", lat: 26.8467, lng: 80.9462 },
  Dehradun: { name: "Dehradun", state: "Uttarakhand", lat: 30.3165, lng: 78.0322 },
  Kolkata: { name: "Kolkata", state: "West Bengal", lat: 22.5726, lng: 88.3639 },

  // Union Territory Capitals
  Delhi: { name: "Delhi", state: "Delhi (NCT)", lat: 28.6139, lng: 77.209 },
  "Sri Vijaya Puram": {
    name: "Sri Vijaya Puram",
    state: "Andaman and Nicobar Islands",
    lat: 11.6234,
    lng: 92.7265,
  },
  Daman: {
    name: "Daman",
    state: "Dadra and Nagar Haveli and Daman and Diu",
    lat: 20.3974,
    lng: 72.8328,
  },
  Srinagar: { name: "Srinagar", state: "Jammu and Kashmir", lat: 34.0837, lng: 74.7973 },
  Jammu: { name: "Jammu", state: "Jammu and Kashmir", lat: 32.7266, lng: 74.857 },
  Leh: { name: "Leh", state: "Ladakh", lat: 34.1526, lng: 77.5771 },
  Kavaratti: { name: "Kavaratti", state: "Lakshadweep", lat: 10.5593, lng: 72.6358 },
  Puducherry: { name: "Puducherry", state: "Puducherry", lat: 11.9416, lng: 79.8083 },

  // Heritage Craft Hubs (used by seed lots & regional crafts)
  Varanasi: { name: "Varanasi", state: "Uttar Pradesh", lat: 25.3176, lng: 82.9739 },
  Ahmedabad: { name: "Ahmedabad", state: "Gujarat", lat: 23.0225, lng: 72.5714 },
  Pune: { name: "Pune", state: "Maharashtra", lat: 18.5204, lng: 73.8567 },
  Udaipur: { name: "Udaipur", state: "Rajasthan", lat: 24.5854, lng: 73.7125 },
  Mysuru: { name: "Mysuru", state: "Karnataka", lat: 12.2958, lng: 76.6394 },
  Kochi: { name: "Kochi", state: "Kerala", lat: 9.9312, lng: 76.2673 },
  Amritsar: { name: "Amritsar", state: "Punjab", lat: 31.634, lng: 74.8723 },
};

export const CITY_NAMES = Object.keys(INDIAN_CITIES).sort((a, b) =>
  a.localeCompare(b)
);

export function getStateForCity(cityName: string): string {
  return INDIAN_CITIES[cityName]?.state ?? "India";
}

function toRadians(deg: number): number {
  return (deg * Math.PI) / 180;
}

export function calculateDistanceKm(cityA: string, cityB: string): number {
  if (cityA.toLowerCase() === cityB.toLowerCase()) return 0;

  const coordA = INDIAN_CITIES[cityA];
  const coordB = INDIAN_CITIES[cityB];
  if (!coordA || !coordB) return 9999;

  const earthRadiusKm = 6371;
  const dLat = toRadians(coordB.lat - coordA.lat);
  const dLng = toRadians(coordB.lng - coordA.lng);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRadians(coordA.lat)) *
      Math.cos(toRadians(coordB.lat)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(earthRadiusKm * c);
}

export function getProximityLabel(distanceKm: number): string {
  if (distanceKm === 0) return "SAME CITY · MEET IRL";
  if (distanceKm <= 250) return `${distanceKm} KM · SAME REGION`;
  if (distanceKm <= 800) return `${distanceKm} KM · REGIONAL`;
  return `${distanceKm} KM · OUTSTATION · LAB CHECK ADVISED`;
}
