import { useEffect, useMemo, useRef } from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import MapView, { Marker, Polyline } from 'react-native-maps';
import type { RiderOrder } from '../types';
import { estimateRoute, formatDistance } from '../lib/routePreview';

interface RiderMapProps {
  coords: { latitude: number; longitude: number } | null;
  orders: RiderOrder[];
}

export default function RiderMap({ coords, orders }: RiderMapProps) {
  const mapRef = useRef<MapView>(null);
  const lastFitKey = useRef('');
  const order = orders.find((candidate) => !candidate.offer_expires_at);
  const rider = coords;
  const shop = order?.shop_latitude != null && order.shop_longitude != null
    ? { latitude: order.shop_latitude, longitude: order.shop_longitude }
    : null;
  const customer = order?.delivery_latitude != null && order.delivery_longitude != null
    ? { latitude: order.delivery_latitude, longitude: order.delivery_longitude }
    : null;
  const pickedUp = order?.status === 'picked_up';
  const shopEstimate = useMemo(() => rider && shop ? estimateRoute(rider, shop) : null, [rider?.latitude, rider?.longitude, shop?.latitude, shop?.longitude]);
  const customerEstimate = useMemo(() => shop && customer ? estimateRoute(shop, customer) : null, [shop?.latitude, shop?.longitude, customer?.latitude, customer?.longitude]);
  const remainingEstimate = pickedUp && rider && customer
    ? estimateRoute(rider, customer)
    : shopEstimate && customerEstimate
      ? { distanceKm: shopEstimate.distanceKm + customerEstimate.distanceKm, minutes: shopEstimate.minutes + customerEstimate.minutes }
      : shopEstimate;

  useEffect(() => {
    const fitKey = `${order?.id || ''}:${order?.status || ''}`;
    if (!rider || !order || lastFitKey.current === fitKey) return;
    const points = [rider, ...(!pickedUp && shop ? [shop] : []), ...(customer ? [customer] : [])];
    if (points.length > 1) {
      mapRef.current?.fitToCoordinates(points, {
        edgePadding: { top: 130, right: 55, bottom: 260, left: 55 },
        animated: true,
      });
      lastFitKey.current = fitKey;
    }
  }, [order?.id, order?.status, rider?.latitude, rider?.longitude, shop?.latitude, shop?.longitude, customer?.latitude, customer?.longitude]);

  const openNavigation = () => {
    const destination = pickedUp ? customer : shop;
    if (!destination) return;
    const url = `https://www.google.com/maps/dir/?api=1&destination=${destination.latitude},${destination.longitude}&travelmode=driving`;
    void Linking.openURL(url);
  };

  return (
    <View style={styles.container}>
      <MapView
        ref={mapRef}
        style={StyleSheet.absoluteFill}
        initialRegion={rider
          ? { ...rider, latitudeDelta: 0.035, longitudeDelta: 0.035 }
          : { latitude: -1.9441, longitude: 30.0619, latitudeDelta: 0.16, longitudeDelta: 0.16 }}
        showsUserLocation
        showsMyLocationButton
      >
        {shop && order ? <Marker coordinate={shop} title={`${order.order_number} · Shop pickup`} pinColor="#DC2626" /> : null}
        {customer && order ? <Marker coordinate={customer} title={`${order.order_number} · Customer`} pinColor="#16A34A" /> : null}
        {rider && shop && !pickedUp ? <Polyline coordinates={[rider, shop]} strokeColor="#DC2626" strokeWidth={5} /> : null}
        {shop && customer ? <Polyline coordinates={[shop, customer]} strokeColor="#16A34A" strokeWidth={5} /> : null}
        {pickedUp && rider && customer ? <Polyline coordinates={[rider, customer]} strokeColor="#16A34A" strokeWidth={5} /> : null}
      </MapView>

      {order ? (
        <View style={styles.routeCard}>
          <View style={styles.routeHeader}>
            <View style={styles.routeTitleWrap}>
              <Text style={styles.routeTitle}>{pickedUp ? 'To customer' : 'Delivery route'}</Text>
              <Text style={styles.routeSub}>{order.order_number} · approximate preview</Text>
            </View>
            <Pressable accessibilityRole="button" accessibilityLabel="Open destination in Google Maps" onPress={openNavigation} style={styles.navigateButton}>
              <Text style={styles.navigateText}>Navigate</Text>
            </Pressable>
          </View>
          <View style={styles.routeStats}>
            <View style={styles.statBlock}>
              <Text style={styles.statValue}>{remainingEstimate ? formatDistance(remainingEstimate.distanceKm) : '—'}</Text>
              <Text style={styles.statLabel}>LEFT</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statBlock}>
              <Text style={styles.statValue}>{remainingEstimate ? `~${remainingEstimate.minutes} min` : '—'}</Text>
              <Text style={styles.statLabel}>EST. TIME</Text>
            </View>
            {!pickedUp && shopEstimate && customerEstimate ? (
              <View style={styles.legs}>
                <Text style={styles.legRed}>● To shop {formatDistance(shopEstimate.distanceKm)} · ~{shopEstimate.minutes} min</Text>
                <Text style={styles.legGreen}>● Shop to customer {formatDistance(customerEstimate.distanceKm)} · ~{customerEstimate.minutes} min</Text>
              </View>
            ) : null}
          </View>
          {!shop || !customer ? <Text style={styles.locationNotice}>Shop or customer GPS is missing. Open navigation when the destination is available.</Text> : null}
        </View>
      ) : (
        <View style={styles.idleCard}>
          <Text style={styles.idleTitle}>Map</Text>
          <Text style={styles.idleText}>{rider ? 'Accept a delivery to see its pickup and dropoff route.' : 'Your live location appears when you go online.'}</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#E7F0EC' },
  routeCard: { position: 'absolute', top: 12, left: 12, right: 12, borderRadius: 16, padding: 12, backgroundColor: 'rgba(255,255,255,0.96)', elevation: 5, shadowColor: '#0F172A', shadowOpacity: 0.12, shadowRadius: 10 },
  routeHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  routeTitleWrap: { flex: 1 },
  routeTitle: { color: '#0F172A', fontSize: 14, fontWeight: '800' },
  routeSub: { color: '#64748B', fontSize: 10, marginTop: 2 },
  navigateButton: { borderRadius: 10, backgroundColor: '#056B4E', paddingHorizontal: 13, paddingVertical: 9 },
  navigateText: { color: '#FFFFFF', fontSize: 11, fontWeight: '800' },
  routeStats: { flexDirection: 'row', alignItems: 'center', marginTop: 10, gap: 14 },
  statBlock: { minWidth: 65 },
  statValue: { color: '#0F172A', fontSize: 15, fontWeight: '900' },
  statLabel: { color: '#64748B', fontSize: 8, fontWeight: '800', letterSpacing: 0.7, marginTop: 2 },
  statDivider: { height: 30, width: 1, backgroundColor: '#E2E8F0' },
  legs: { flex: 1, gap: 4 },
  legRed: { color: '#B91C1C', fontSize: 9, fontWeight: '700' },
  legGreen: { color: '#15803D', fontSize: 9, fontWeight: '700' },
  locationNotice: { color: '#92400E', fontSize: 10, marginTop: 8 },
  idleCard: { position: 'absolute', top: 12, left: 12, right: 12, borderRadius: 14, padding: 14, backgroundColor: 'rgba(255,255,255,0.95)' },
  idleTitle: { color: '#0F172A', fontSize: 14, fontWeight: '800' },
  idleText: { color: '#64748B', fontSize: 11, marginTop: 4 },
});
