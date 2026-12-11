import { StyleSheet, Text, View } from 'react-native';
import type { RiderOrder } from '../types';

interface RiderMapProps {
  coords: { latitude: number; longitude: number } | null;
  orders: RiderOrder[];
}

export default function RiderMap({ coords, orders }: RiderMapProps) {
  return (
    <View style={styles.panel}>
      <Text style={styles.heading}>Rider map preview</Text>
      <Text style={styles.label}>
        {coords ? `${coords.latitude.toFixed(4)}, ${coords.longitude.toFixed(4)}` : 'Location appears after you go active.'}
      </Text>
      <Text style={styles.label}>{orders.length} {orders.length === 1 ? 'delivery' : 'deliveries'} on your list</Text>
      <Text style={styles.caption}>Open the Android app for the interactive map.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  panel: { height: 220, padding: 22, justifyContent: 'center', gap: 8, backgroundColor: '#e6f5f1' },
  heading: { color: '#086b58', fontSize: 18, fontWeight: '800' },
  label: { color: '#34524b' },
  caption: { color: '#6b7875', marginTop: 8 }
});
