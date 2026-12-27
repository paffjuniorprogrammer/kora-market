export type MapPoint = { latitude: number; longitude: number };

const toRadians = (degrees: number) => degrees * Math.PI / 180;

export const straightLineKm = (from: MapPoint, to: MapPoint) => {
  const earthRadiusKm = 6371;
  const latitudeDelta = toRadians(to.latitude - from.latitude);
  const longitudeDelta = toRadians(to.longitude - from.longitude);
  const a = Math.sin(latitudeDelta / 2) ** 2
    + Math.cos(toRadians(from.latitude)) * Math.cos(toRadians(to.latitude)) * Math.sin(longitudeDelta / 2) ** 2;
  return 2 * earthRadiusKm * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
};

// Route preview is intentionally an estimate; Google Maps provides the road route.
export const estimateRoute = (from: MapPoint, to: MapPoint) => {
  const distanceKm = straightLineKm(from, to) * 1.25;
  return {
    distanceKm,
    minutes: Math.max(1, Math.round(distanceKm * 3)),
  };
};

export const formatDistance = (distanceKm: number) => distanceKm < 1
  ? `${Math.max(50, Math.round(distanceKm * 1000 / 50) * 50)} m`
  : `${distanceKm.toFixed(1)} km`;
