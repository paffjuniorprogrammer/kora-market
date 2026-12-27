import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import type { RiderOrder } from '../types';
import { estimateRoute, formatDistance } from '../lib/routePreview';

interface RiderMapProps {
  coords: { latitude: number; longitude: number } | null;
  orders: RiderOrder[];
}

export default function RiderMap({ coords, orders }: RiderMapProps) {
  const order = orders.find((candidate) => !candidate.offer_expires_at);
  const shop = order?.shop_latitude != null && order.shop_longitude != null
    ? { latitude: order.shop_latitude, longitude: order.shop_longitude }
    : null;
  const customer = order?.delivery_latitude != null && order.delivery_longitude != null
    ? { latitude: order.delivery_latitude, longitude: order.delivery_longitude }
    : null;
  const pickedUp = order?.status === 'picked_up';
  const shopEstimate = coords && shop ? estimateRoute(coords, shop) : null;
  const customerEstimate = shop && customer ? estimateRoute(shop, customer) : null;
  const remaining = pickedUp && coords && customer
    ? estimateRoute(coords, customer)
    : shopEstimate && customerEstimate
      ? { distanceKm: shopEstimate.distanceKm + customerEstimate.distanceKm, minutes: shopEstimate.minutes + customerEstimate.minutes }
      : shopEstimate;
  const openNavigation = () => {
    const destination = pickedUp ? customer : shop;
    if (destination) void Linking.openURL(`https://www.google.com/maps/dir/?api=1&destination=${destination.latitude},${destination.longitude}&travelmode=driving`);
  };

  return (
    <View style={styles.panel}>
      <Text style={styles.heading}>{order ? (pickedUp ? 'Route to customer' : 'Delivery route') : 'Rider map preview'}</Text>
      {order ? (
        <>
          <Text style={styles.sub}>{order.order_number} · estimated route preview</Text>
          <Text style={styles.distance}>{remaining ? `${formatDistance(remaining.distanceKm)} · ~${remaining.minutes} min left` : 'Waiting for live rider location'}</Text>
          {!pickedUp && shopEstimate ? <Text style={styles.red}>● Rider to shop · {formatDistance(shopEstimate.distanceKm)} · ~{shopEstimate.minutes} min</Text> : null}
          {!pickedUp && customerEstimate ? <Text style={styles.green}>● Shop to customer · {formatDistance(customerEstimate.distanceKm)} · ~{customerEstimate.minutes} min</Text> : null}
          <Pressable onPress={openNavigation} style={styles.button}><Text style={styles.buttonText}>Open in Google Maps</Text></Pressable>
        </>
      ) : (
        <Text style={styles.label}>{coords ? 'Accept a delivery to see its route.' : 'Location appears after you go active.'}</Text>
      )}
      <Text style={styles.caption}>{orders.length} {orders.length === 1 ? 'delivery' : 'deliveries'} on your list. Google Maps gives turn-by-turn road directions.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  panel: { height: 250, padding: 20, justifyContent: 'center', gap: 7, backgroundColor: '#E6F5F1' },
  heading: { color: '#086B58', fontSize: 18, fontWeight: '800' },
  sub: { color: '#64748B', fontSize: 10 },
  label: { color: '#34524B' },
  distance: { color: '#0F172A', fontSize: 15, fontWeight: '800' },
  red: { color: '#B91C1C', fontSize: 11, fontWeight: '700' },
  green: { color: '#15803D', fontSize: 11, fontWeight: '700' },
  button: { alignSelf: 'flex-start', paddingVertical: 8, paddingHorizontal: 12, borderRadius: 9, backgroundColor: '#056B4E', marginTop: 2 },
  buttonText: { color: '#FFFFFF', fontSize: 11, fontWeight: '800' },
  caption: { color: '#6B7875', fontSize: 10, marginTop: 4 }
});
