import MapView, { Marker } from 'react-native-maps';
import type { RiderOrder } from '../types';

interface RiderMapProps {
  coords: { latitude: number; longitude: number } | null;
  orders: RiderOrder[];
}

export default function RiderMap({ coords, orders }: RiderMapProps) {
  return (
    <MapView
      style={{ flex: 1, width: '100%' }}
      region={coords
        ? { ...coords, latitudeDelta: 0.08, longitudeDelta: 0.08 }
        : { latitude: -1.9441, longitude: 30.0619, latitudeDelta: 0.16, longitudeDelta: 0.16 }}
      showsUserLocation
    >
      {orders.map((order) => order.delivery_latitude != null && order.delivery_longitude != null ? (
        <Marker
          key={order.id}
          coordinate={{ latitude: order.delivery_latitude, longitude: order.delivery_longitude }}
          title={`${order.order_number} · Customer`}
        />
      ) : null)}
    </MapView>
  );
}
