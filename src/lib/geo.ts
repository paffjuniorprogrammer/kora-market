import type { Shop } from '../types';

export function shopDistanceKm(shop: Shop, point: { latitude: number; longitude: number }): number | null {
  const coordinates = shop.locationDetails?.gpsCoordinates?.split(',').map(Number);
  if (!coordinates || coordinates.length !== 2 || coordinates.some((value) => !Number.isFinite(value))) return null;
  const [latitude, longitude] = coordinates;
  const toRadians = (degrees: number) => degrees * Math.PI / 180;
  const latDelta = toRadians(latitude - point.latitude);
  const lonDelta = toRadians(longitude - point.longitude);
  const value = Math.sin(latDelta / 2) ** 2
    + Math.cos(toRadians(point.latitude)) * Math.cos(toRadians(latitude)) * Math.sin(lonDelta / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(value), Math.sqrt(1 - value));
}

export function sortShopsByDistance(shops: Shop[], point: { latitude: number; longitude: number } | null, serverOrder: string[] = []): Shop[] {
  if (serverOrder.length) {
    const positions = new Map(serverOrder.map((shopId, index) => [shopId, index]));
    return [...shops].sort((left, right) => (positions.get(left.id) ?? Number.MAX_SAFE_INTEGER) - (positions.get(right.id) ?? Number.MAX_SAFE_INTEGER));
  }
  if (!point) return shops;
  return [...shops].sort((left, right) => {
    const a = shopDistanceKm(left, point);
    const b = shopDistanceKm(right, point);
    if (a === null) return b === null ? 0 : 1;
    if (b === null) return -1;
    return a - b;
  });
}

export function getVisitorId(): string {
  const storageKey = 'kora-market-visitor-id';
  try {
    let visitorId = localStorage.getItem(storageKey);
    if (!visitorId) {
      visitorId = crypto.randomUUID();
      localStorage.setItem(storageKey, visitorId);
    }
    return visitorId;
  } catch {
    return crypto.randomUUID();
  }
}
