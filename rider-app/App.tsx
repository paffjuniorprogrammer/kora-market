import { Component, useEffect, useState } from 'react';
import type { ComponentProps, ErrorInfo, ReactNode } from 'react';
import { ActivityIndicator, Alert, FlatList, KeyboardAvoidingView, Linking, Platform, Pressable, SafeAreaView, ScrollView, StatusBar, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import * as Location from 'expo-location';
import { Ionicons } from '@expo/vector-icons';
import { supabase } from './lib/supabase';
import RiderMap from './components/RiderMap';

import type { RiderOrder } from './types';
type LedgerRow = { id: string; direction: string; amount_rwf: number; description: string; created_at: string };
type WithdrawalRow = { id: string; amount_rwf: number; status: string; requested_at: string; admin_note: string | null; transaction_reference: string | null };

const readableError = (error: unknown): string => {
  if (error instanceof Error) return error.message;
  if (error && typeof error === 'object') {
    const details = error as { message?: unknown; details?: unknown; hint?: unknown; code?: unknown };
    const message = [details.message, details.details, details.hint]
      .filter((part): part is string => typeof part === 'string' && part.length > 0)
      .join(' ');
    if (message) return `${message}${typeof details.code === 'string' ? ` (code ${details.code})` : ''}`;
    try { return JSON.stringify(error); } catch { /* fall through */ }
  }
  return String(error || 'Unknown error');
};

function RiderIcon({ ready, ...props }: ComponentProps<typeof Ionicons> & { ready: boolean }) {
  return ready ? <Ionicons {...props} /> : null;
}

export default function App() {
  return <RiderErrorBoundary><RiderApp /></RiderErrorBoundary>;
}

function RiderApp() {
  const [iconsReady, setIconsReady] = useState(false);
  const [sessionUser, setSessionUser] = useState<{ id: string; email?: string } | null>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(true);
  const [signingIn, setSigningIn] = useState(false);
  const [message, setMessage] = useState('');
  const [active, setActive] = useState(false);
  const [tab, setTab] = useState<'deliveries' | 'wallet' | 'profile'>('deliveries');
  const [orders, setOrders] = useState<RiderOrder[]>([]);
  const [earnings, setEarnings] = useState(0);
  const [ledger, setLedger] = useState<LedgerRow[]>([]);
  const [withdrawals, setWithdrawals] = useState<WithdrawalRow[]>([]);
  const [completedCount, setCompletedCount] = useState(0);
  const [rating, setRating] = useState<number | null>(null);
  const [withdrawAmount, setWithdrawAmount] = useState('');
  const [coords, setCoords] = useState<{ latitude: number; longitude: number } | null>(null);
  const [locationSettingsNeeded, setLocationSettingsNeeded] = useState(false);
  const [changingAvailability, setChangingAvailability] = useState(false);

  useEffect(() => {
    let mounted = true;
    Ionicons.loadFont().then(() => { if (mounted) setIconsReady(true); }).catch(() => {});
    return () => { mounted = false; };
  }, []);

  const load = async (userId: string) => {
    const [presenceResult, assignedResult, offerResult] = await Promise.all([
      supabase.from('rider_profiles').select('is_active,latitude,longitude').eq('user_id', userId).maybeSingle(),
      supabase.from('orders').select('id,order_number,status,customer_name,customer_phone,delivery_address,delivery_fee_rwf,shop_id,delivery_latitude,delivery_longitude,order_items(product_name,quantity)').eq('rider_id', userId).in('status', ['rider_assigned', 'picked_up']).order('created_at', { ascending: false }),
      supabase.from('rider_order_offers').select('order_id,expires_at,orders(id,order_number,status,customer_name,customer_phone,delivery_address,delivery_fee_rwf,shop_id,delivery_latitude,delivery_longitude,order_items(product_name,quantity))').eq('rider_id', userId).eq('state', 'offered').gt('expires_at', new Date().toISOString())
    ]);
    const dispatchError = presenceResult.error || assignedResult.error || offerResult.error;
    if (dispatchError) throw new Error(`Rider deliveries could not load: ${dispatchError.message}. Confirm the rider database migration is applied.`);
    const presence = presenceResult.data;
    const assigned = assignedResult.data;
    const offers = offerResult.data;
    if (presence) {
      setActive(presence.is_active);
      if (presence.latitude != null && presence.longitude != null) setCoords({ latitude: presence.latitude, longitude: presence.longitude });
    }
    const incoming = (offers || []).flatMap((offer: any) => offer.orders ? [offer.orders] : []);
    const merged = [...(assigned || []), ...incoming].filter((order, index, all) => all.findIndex((v) => v.id === order.id) === index);
    if (merged.length) {
      const shopIds = [...new Set(merged.map((o: any) => o.shop_id))];
      const { data: shops, error: shopError } = await supabase.from('shops').select('id,name,phone').in('id', shopIds);
      if (shopError) throw shopError;
      setOrders(merged.map((order: any) => {
        const shop = (shops || []).find((value: any) => value.id === order.shop_id);
        return { ...order, shop_name: shop?.name || 'Shop', shop_phone: shop?.phone || '' };
      }));
    } else setOrders([]);
    const [ledgerResult, withdrawalResult, completedResult, reviewResult] = await Promise.all([
      supabase.from('rider_wallet_transactions').select('id,amount_rwf,direction,description,created_at').eq('rider_id', userId).order('created_at', { ascending: false }),
      supabase.from('rider_withdrawal_requests').select('id,amount_rwf,status,requested_at,admin_note,transaction_reference').eq('rider_id', userId).order('requested_at', { ascending: false }),
      supabase.from('orders').select('id', { count: 'exact', head: true }).eq('rider_id', userId).eq('status', 'delivered'),
      supabase.from('orders').select('rider_rating').eq('rider_id', userId).not('rider_rating', 'is', null)
    ]);
    const accountError = ledgerResult.error || withdrawalResult.error || completedResult.error || reviewResult.error;
    if (accountError) throw new Error(`Rider account data could not load: ${accountError.message}. Confirm the rider database migration is applied.`);
    const ledgerRows = ledgerResult.data;
    const withdrawalRows = withdrawalResult.data;
    const completedCount = completedResult.count || 0;
    const reviews = reviewResult.data;
    setLedger((ledgerRows || []) as LedgerRow[]);
    setWithdrawals((withdrawalRows || []) as WithdrawalRow[]);
    const earned = (ledgerRows || []).reduce((sum, row) => sum + (row.direction === 'credit' ? Number(row.amount_rwf) : -Number(row.amount_rwf)), 0);
    const reserved = (withdrawalRows || []).filter((row) => row.status === 'pending').reduce((sum, row) => sum + Number(row.amount_rwf), 0);
    setEarnings(earned - reserved);
    setCompletedCount(completedCount);
    setRating(reviews?.length ? reviews.reduce((sum, row) => sum + Number(row.rider_rating), 0) / reviews.length : null);
  };

  const verifyRiderSession = async (user: { id: string; email?: string }) => {
    const { data: riderRole, error } = await supabase
      .from('user_roles')
      .select('role')
      .eq('user_id', user.id)
      .eq('role', 'rider')
      .maybeSingle();
    if (error) {
      setSessionUser(null);
      setMessage(`Could not verify rider access: ${error.message}`);
      await supabase.auth.signOut();
      return false;
    }
    if (!riderRole) {
      setSessionUser(null);
      setMessage('This account is not approved as a rider yet. Ask the marketplace admin to review your application.');
      await supabase.auth.signOut();
      return false;
    }
    setMessage('');
    setSessionUser(user);
    return true;
  };

  useEffect(() => {
    let mounted = true;
    supabase.auth.getSession().then(async ({ data, error }) => {
      if (error) throw error;
      if (data.session?.user) await verifyRiderSession({ id: data.session.user.id, email: data.session.user.email });
    }).catch((error: unknown) => {
      if (mounted) setMessage(error instanceof Error ? error.message : 'Could not restore the rider session.');
    }).finally(() => { if (mounted) setLoading(false); });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      queueMicrotask(() => {
        if (!mounted) return;
        if (session?.user) void verifyRiderSession({ id: session.user.id, email: session.user.email });
        else setSessionUser(null);
      });
    });
    return () => { mounted = false; listener.subscription.unsubscribe(); };
  }, []);

  useEffect(() => {
    if (!sessionUser) return;
    let alive = true;
    const refresh = async () => {
      try {
        const { error } = await supabase.rpc('refresh_rider_order_offers');
        if (error) throw error;
        await load(sessionUser.id);
      } catch (error) { setMessage(error instanceof Error ? error.message : 'Unable to refresh rider orders.'); }
    };
    refresh();
    const channel = supabase.channel(`rider-${sessionUser.id}`).on('postgres_changes', { event: '*', schema: 'public', table: 'rider_order_offers', filter: `rider_id=eq.${sessionUser.id}` }, refresh).on('postgres_changes', { event: '*', schema: 'public', table: 'orders', filter: `rider_id=eq.${sessionUser.id}` }, refresh).subscribe();
    const timer = setInterval(() => { if (alive) refresh(); }, 12000);
    return () => { alive = false; clearInterval(timer); void supabase.removeChannel(channel); };
  }, [sessionUser]);

  useEffect(() => {
    if (!sessionUser || !active) return;
    let stopped = false;
    let subscription: Location.LocationSubscription | undefined;
    const startTracking = async () => {
      const permission = await Location.getForegroundPermissionsAsync();
      if (!permission.granted) throw new Error('Location permission was removed. Allow it again to stay visible for nearby offers.');
      subscription = await Location.watchPositionAsync(
        { accuracy: Location.Accuracy.High, timeInterval: 15000, distanceInterval: 25 },
        async (result) => {
          if (stopped) return;
          const next = { latitude: result.coords.latitude, longitude: result.coords.longitude };
          setCoords(next);
          const { error } = await supabase.rpc('set_rider_availability', { p_active: true, p_latitude: next.latitude, p_longitude: next.longitude });
          if (error && !stopped) setMessage(`Location update failed: ${error.message}`);
        }
      );
    };
    startTracking().catch((error) => { if (!stopped) setMessage(`GPS tracking could not start: ${readableError(error)}`); });
    return () => { stopped = true; subscription?.remove(); };
  }, [sessionUser, active]);

  const signIn = async () => {
    setMessage('');
    setSigningIn(true);
    try {
      const { data, error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
      if (error) throw error;
      await verifyRiderSession({ id: data.user.id, email: data.user.email });
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Sign in failed. Check your connection and try again.');
    } finally {
      setSigningIn(false);
    }
  };

  const toggleAvailability = async (value: boolean) => {
    setChangingAvailability(true);
    setMessage('');
    setLocationSettingsNeeded(false);
    try {
      if (value) {
        let gpsEnabled: boolean;
        try {
          gpsEnabled = await Location.hasServicesEnabledAsync();
        } catch (error) {
          throw new Error(`Could not check phone GPS: ${readableError(error)}`);
        }
        if (!gpsEnabled) {
          setMessage('Turn on Location/GPS in your phone quick settings, then tap Online again.');
          return;
        }
        let permission: Location.LocationPermissionResponse;
        try {
          permission = await Location.requestForegroundPermissionsAsync();
        } catch (error) {
          throw new Error(`Could not request location permission: ${readableError(error)}`);
        }
        if (!permission.granted) {
          setMessage(Platform.OS === 'web'
            ? 'Your browser blocked GPS. Open the site controls beside the address bar, set Location to Allow for localhost:8081, reload, then try Online again. For the Android app, open the Expo QR link in Expo Go instead of the web page.'
            : permission.canAskAgain
              ? 'Allow location access so we can find nearby delivery offers.'
              : 'Location access is blocked for Kora Rider. Open phone app settings and allow location, then try again.');
          setLocationSettingsNeeded(true);
          return;
        }
        let location: Location.LocationObject;
        try {
          location = await Location.getCurrentPositionAsync({
            accuracy: Location.Accuracy.High,
            mayShowUserSettingsDialog: true
          });
        } catch (error) {
          const details = readableError(error);
          if (Platform.OS === 'web' && /denied|permission/i.test(details)) {
            setLocationSettingsNeeded(true);
            throw new Error('The browser denied GPS. In Chrome, open the site controls beside the address bar > Site settings > Location > Allow for localhost:8081, then reload this page. For Android GPS permissions, open this project in Expo Go from the QR code instead of using Expo Web.');
          }
          throw new Error(`GPS permission is allowed, but the phone could not get a location fix: ${details}`);
        }
        const point = { latitude: location.coords.latitude, longitude: location.coords.longitude };
        const { error } = await supabase.rpc('set_rider_availability', { p_active: true, p_latitude: point.latitude, p_longitude: point.longitude });
        if (error) {
          const setupHint = /function .*set_rider_availability|schema cache|does not exist/i.test(error.message)
            ? ' Apply supabase/migrations/20261206110000_rider_dispatch_wallet.sql in your linked Supabase project.'
            : /only approved riders/i.test(error.message)
              ? ' Confirm the admin approved this account and its rider role is present in Supabase.'
              : '';
          throw new Error(`GPS was found, but Supabase could not set you online: ${error.message}${setupHint}`);
        }
        setCoords(point);
        setActive(true);
        setMessage('You are online. Your location will refresh while Kora Rider is open.');
      } else {
        const { error } = await supabase.rpc('set_rider_availability', { p_active: false, p_latitude: coords?.latitude ?? null, p_longitude: coords?.longitude ?? null });
        if (error) throw new Error(`Could not go offline: ${error.message}`);
        setActive(false);
        setMessage('You are offline and will not receive new offers.');
      }
    } catch (error) {
      setMessage(`Could not update availability: ${readableError(error)}`);
    } finally {
      setChangingAvailability(false);
    }
  };

  const orderAction = async (order: RiderOrder, accept: boolean) => {
    const { error } = await supabase.rpc(accept ? 'accept_rider_order_offer' : 'decline_rider_order_offer', { p_order_id: order.id });
    if (error) setMessage(error.message);
    else { await load(sessionUser!.id); if (accept) Alert.alert('Delivery accepted', 'This order is now assigned to you.'); }
  };

  const requestWithdrawal = async () => {
    const amount = Number(withdrawAmount);
    if (!Number.isSafeInteger(amount) || amount <= 0) return setMessage('Enter a whole amount greater than zero.');
    const { error } = await supabase.rpc('request_rider_withdrawal', { p_amount_rwf: amount });
    if (error) setMessage(error.message); else { setWithdrawAmount(''); setMessage('Withdrawal request sent to the admin for review.'); await load(sessionUser!.id); }
  };

  const advanceOrder = async (order: RiderOrder, status: 'picked_up' | 'delivered') => {
    const { error } = await supabase.rpc('advance_rider_order', { p_order_id: order.id, p_next_status: status });
    if (error) setMessage(error.message);
    else await load(sessionUser!.id);
  };

  const navigateTo = async (order: RiderOrder) => {
    const target = order.status === 'rider_assigned' ? 'pickup' : 'delivery';
    if (target === 'delivery' && order.delivery_latitude != null && order.delivery_longitude != null) {
      await Linking.openURL(`https://www.google.com/maps/dir/?api=1&destination=${order.delivery_latitude},${order.delivery_longitude}&travelmode=driving`);
    } else {
      const shop = await supabase.from('shops').select('latitude,longitude,street,district').eq('id', order.shop_id).maybeSingle();
      if (shop.data?.latitude != null && shop.data?.longitude != null) await Linking.openURL(`https://www.google.com/maps/dir/?api=1&destination=${shop.data.latitude},${shop.data.longitude}&travelmode=driving`);
      else setMessage('The shop has no map coordinates yet. Contact the shop for pickup directions.');
    }
  };

  if (loading) return <SafeAreaView style={styles.loadingScreen}><StatusBar barStyle="dark-content" /><ActivityIndicator size="large" color="#087f68" /><Text style={styles.loadingText}>Checking your rider account...</Text></SafeAreaView>;
  if (!sessionUser) return <RiderLogin email={email} password={password} message={message} signingIn={signingIn} setEmail={setEmail} setPassword={setPassword} onSubmit={signIn} />;

  return (
    <SafeAreaView style={styles.root}>
      <StatusBar barStyle="dark-content" />
      <View style={styles.top}>
        <View style={styles.topIdentity}>
          <View style={styles.logoMark}><Text style={styles.logoLetter}>K</Text></View>
          <View style={styles.topCopy}>
            <Text style={styles.title}>Kora Rider</Text>
            <Text style={styles.muted}>{active ? 'Online and ready for deliveries' : 'You are offline'}</Text>
          </View>
        </View>
        <View style={styles.availability}>
          <RiderIcon ready={iconsReady} name={active ? 'radio-button-on' : 'radio-button-off'} size={17} color={active ? '#087f68' : '#71807a'} />
          <Text style={styles.availabilityText}>{changingAvailability ? '...' : active ? 'ONLINE' : 'OFFLINE'}</Text>
          <Switch disabled={changingAvailability} value={active} onValueChange={toggleAvailability} trackColor={{ false: '#cbd5d2', true: '#1dbb91' }} thumbColor="#ffffff" />
        </View>
      </View>
      {message ? <View accessibilityRole="alert" style={styles.notice}><Text style={styles.noticeText}>{message}</Text>{locationSettingsNeeded && Platform.OS === 'web' ? <Text style={styles.noticeAction}>Browser settings</Text> : locationSettingsNeeded ? <Pressable onPress={() => Linking.openSettings().catch(() => setMessage('Open your phone Settings > Apps > Kora Rider > Permissions > Location, then try again.'))}><RiderIcon ready={iconsReady} name="settings-outline" size={22} color="#73540c" /></Pressable> : <Pressable accessibilityLabel="Dismiss message" onPress={() => setMessage('')}><RiderIcon ready={iconsReady} name="close" size={22} color="#73540c" /></Pressable>}</View> : null}
      {tab === 'deliveries' ? (
        <>
          <RiderMap coords={coords} orders={orders} />
          <FlatList
            style={styles.flexList}
            data={orders}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.list}
            ListHeaderComponent={<View style={styles.listHeading}><Text style={styles.section}>Your deliveries</Text><Text style={styles.countPill}>{orders.length}</Text></View>}
            ListEmptyComponent={<View style={styles.emptyCard}><Text style={styles.emptyTitle}>{active ? 'Looking for nearby orders' : 'You are offline'}</Text><Text style={styles.empty}>{active ? 'We will show the next available delivery here.' : 'Go online when you are ready to receive an offer.'}</Text></View>}
            renderItem={({ item }) => (
              <View style={styles.card}>
                <View style={styles.orderHeader}><View><Text style={styles.overline}>{['accepted', 'preparing'].includes(item.status) ? 'NEW DELIVERY' : 'IN PROGRESS'}</Text><Text style={styles.cardTitle}>{item.order_number}</Text></View><View style={styles.feePill}><Text style={styles.fee}>{Number(item.delivery_fee_rwf).toLocaleString()} RWF</Text></View></View>
                <View style={styles.detailBlock}><Text style={styles.detailLabel}>PICKUP</Text><Text style={styles.detailText}>{item.shop_name}</Text><Text style={styles.detailSub}>{item.shop_phone || 'Shop phone unavailable'}</Text></View>
                <View style={styles.detailBlock}><Text style={styles.detailLabel}>CUSTOMER</Text><Text style={styles.detailText}>{item.customer_name}</Text><Text style={styles.detailSub}>{item.customer_phone}</Text><Text style={styles.detailSub}>{item.delivery_address}</Text></View>
                <Text style={styles.itemList}>{item.order_items?.map((v) => `${v.quantity}x ${v.product_name}`).join('  |  ')}</Text>
                {['accepted', 'preparing'].includes(item.status) ? (
                  <View style={styles.actionRow}><Pressable onPress={() => orderAction(item, false)} style={styles.secondaryButton}><RiderIcon ready={iconsReady} name="close-circle-outline" size={18} color="#475569" /><Text style={styles.secondaryText}>Decline</Text></Pressable><Pressable onPress={() => orderAction(item, true)} style={styles.primaryButton}><RiderIcon ready={iconsReady} name="checkmark-circle-outline" size={18} color="#fff" /><Text style={styles.primaryText}>Accept delivery</Text></Pressable></View>
                ) : (
                  <View style={styles.actionRow}><Pressable onPress={() => navigateTo(item)} style={styles.secondaryButton}><RiderIcon ready={iconsReady} name="navigate-outline" size={17} color="#475569" /><Text style={styles.secondaryText}>{item.status === 'rider_assigned' ? 'Navigate to shop' : 'Navigate to customer'}</Text></Pressable><Pressable onPress={() => advanceOrder(item, item.status === 'rider_assigned' ? 'picked_up' : 'delivered')} style={styles.primaryButton}><RiderIcon ready={iconsReady} name="checkmark-done-outline" size={18} color="#fff" /><Text style={styles.primaryText}>{item.status === 'rider_assigned' ? 'Picked up' : 'Delivered'}</Text></Pressable></View>
                )}
              </View>
            )}
          />
        </>
      ) : null}
      {tab === 'wallet' ? (
        <ScrollView contentContainerStyle={styles.list} keyboardShouldPersistTaps="handled">
          <Text style={styles.section}>Your wallet</Text>
          <View style={styles.walletCard}><View style={styles.walletTitleRow}><RiderIcon ready={iconsReady} name="wallet-outline" size={17} color="#c3e4dc" /><Text style={styles.walletLabel}>AVAILABLE BALANCE</Text></View><Text style={styles.balance}>{earnings.toLocaleString()} <Text style={styles.currency}>RWF</Text></Text><TextInput style={styles.input} keyboardType="number-pad" placeholder="Withdrawal amount" placeholderTextColor="#889591" value={withdrawAmount} onChangeText={setWithdrawAmount} /><Pressable style={styles.primaryButton} onPress={requestWithdrawal}><RiderIcon ready={iconsReady} name="arrow-up-circle-outline" size={19} color="#fff" /><Text style={styles.primaryText}>Request withdrawal</Text></Pressable></View>
          <Text style={styles.section}>Withdrawal history</Text>
          {withdrawals.length ? withdrawals.map((row) => <View key={row.id} style={styles.historyCard}><View style={styles.orderHeader}><Text style={styles.cardTitle}>{Number(row.amount_rwf).toLocaleString()} RWF</Text><Text style={[styles.statusPill, row.status === 'approved' ? styles.statusApproved : row.status === 'rejected' ? styles.statusRejected : styles.statusPending]}>{row.status}</Text></View><Text style={styles.detailSub}>{new Date(row.requested_at).toLocaleString()}</Text>{row.admin_note ? <Text style={styles.detailSub}>Admin: {row.admin_note}</Text> : null}{row.transaction_reference ? <Text style={styles.detailSub}>Reference: {row.transaction_reference}</Text> : null}</View>) : <Text style={styles.empty}>No withdrawal requests yet.</Text>}
          <Text style={styles.section}>Earnings history</Text>
          {ledger.length ? ledger.map((row) => <View key={row.id} style={styles.historyCard}><Text style={styles.cardTitle}>{row.direction === 'credit' ? '+' : '-'}{Number(row.amount_rwf).toLocaleString()} RWF</Text><Text style={styles.detailSub}>{row.description}</Text><Text style={styles.detailSub}>{new Date(row.created_at).toLocaleString()}</Text></View>) : <Text style={styles.empty}>Completed delivery earnings will appear here.</Text>}
        </ScrollView>
      ) : null}
      {tab === 'profile' ? (
        <ScrollView contentContainerStyle={styles.profileContent}><View style={styles.profileCard}><View style={styles.profileAvatar}><Text style={styles.profileInitial}>{(sessionUser.email || 'R').charAt(0).toUpperCase()}</Text></View><Text style={styles.profileTitle}>Rider profile</Text><Text style={styles.profileEmail}>{sessionUser.email}</Text><View style={styles.statsRow}><View style={styles.stat}><Text style={styles.statValue}>{completedCount}</Text><Text style={styles.statLabel}>DELIVERIES</Text></View><View style={styles.statDivider} /><View style={styles.stat}><Text style={styles.statValue}>{rating === null ? '-' : rating.toFixed(1)}</Text><Text style={styles.statLabel}>RATING</Text></View></View></View><Pressable style={styles.signOutButton} onPress={() => supabase.auth.signOut()}><RiderIcon ready={iconsReady} name="log-out-outline" size={19} color="#a4362c" /><Text style={styles.signOutText}>Sign out</Text></Pressable></ScrollView>
      ) : null}
      <View style={styles.nav}>{(['deliveries', 'wallet', 'profile'] as const).map((item) => <Pressable accessibilityRole="button" accessibilityState={{ selected: tab === item }} key={item} onPress={() => setTab(item)} style={styles.navItem}><RiderIcon ready={iconsReady} name={item === 'deliveries' ? 'bicycle-outline' : item === 'wallet' ? 'wallet-outline' : 'person-circle-outline'} size={22} color={tab === item ? '#087f68' : '#84918d'} /><Text style={[styles.navText, tab === item && styles.navActive]}>{item === 'deliveries' ? 'Deliveries' : item[0].toUpperCase() + item.slice(1)}</Text></Pressable>)}</View>
    </SafeAreaView>
  );
}

interface RiderLoginProps {
  email: string;
  password: string;
  message: string;
  signingIn: boolean;
  setEmail: (value: string) => void;
  setPassword: (value: string) => void;
  onSubmit: () => void;
}

function RiderLogin({ email, password, message, signingIn, setEmail, setPassword, onSubmit }: RiderLoginProps) {
  return (
    <SafeAreaView style={styles.authRoot}>
      <StatusBar barStyle="light-content" />
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.authScroll} keyboardShouldPersistTaps="handled">
          <View style={styles.authHero}><View style={styles.authLogo}><Text style={styles.authLogoText}>K</Text></View><Text style={styles.authBrand}>Kora Rider</Text><Text style={styles.authTagline}>Every delivery, made simpler.</Text><View style={styles.heroAccent} /></View>
          <View style={styles.loginCard}>
            <Text style={styles.loginTitle}>Welcome back</Text>
            <Text style={styles.loginCopy}>Sign in with the email approved for your rider account.</Text>
            {message ? <View style={styles.errorBox}><Text style={styles.errorText}>{message}</Text></View> : null}
            <Text style={styles.fieldLabel}>EMAIL ADDRESS</Text>
            <TextInput style={styles.input} autoCapitalize="none" autoCorrect={false} keyboardType="email-address" autoComplete="email" textContentType="emailAddress" placeholder="you@example.com" placeholderTextColor="#889591" value={email} onChangeText={setEmail} returnKeyType="next" editable={!signingIn} />
            <Text style={styles.fieldLabel}>PASSWORD</Text>
            <TextInput style={styles.input} secureTextEntry autoComplete="current-password" textContentType="password" placeholder="Enter your password" placeholderTextColor="#889591" value={password} onChangeText={setPassword} onSubmitEditing={onSubmit} returnKeyType="go" editable={!signingIn} />
            <Pressable accessibilityRole="button" disabled={signingIn || !email.trim() || !password} style={[styles.primaryButton, styles.loginButton, (signingIn || !email.trim() || !password) && styles.buttonDisabled]} onPress={onSubmit}>
              {signingIn ? <ActivityIndicator color="#fff" /> : <Text style={styles.primaryText}>Sign in</Text>}
            </Pressable>
            <Text style={styles.approvalHint}>Rider access is enabled after marketplace admin approval.</Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  root: { flex: 1, backgroundColor: '#f4f7f6' },
  loadingScreen: { flex: 1, backgroundColor: '#f4f7f6', alignItems: 'center', justifyContent: 'center', gap: 12 },
  loadingText: { color: '#63716d', fontSize: 14 },
  authRoot: { flex: 1, backgroundColor: '#075746' },
  authScroll: { flexGrow: 1, justifyContent: 'center', paddingBottom: 24 },
  authHero: { minHeight: 255, paddingHorizontal: 28, paddingTop: 44, paddingBottom: 68, backgroundColor: '#075746', justifyContent: 'center', overflow: 'hidden' },
  authLogo: { width: 54, height: 54, borderRadius: 18, backgroundColor: '#ffffff', alignItems: 'center', justifyContent: 'center', marginBottom: 18 },
  authLogoText: { color: '#087f68', fontSize: 30, fontWeight: '900' },
  authBrand: { color: '#ffffff', fontSize: 34, fontWeight: '900', letterSpacing: -0.7 },
  authTagline: { color: '#c3e4dc', marginTop: 7, fontSize: 15 },
  heroAccent: { position: 'absolute', right: -48, bottom: -98, width: 230, height: 230, borderRadius: 120, borderWidth: 32, borderColor: 'rgba(255,255,255,0.07)' },
  loginCard: { backgroundColor: '#f4f7f6', marginTop: -28, borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingHorizontal: 24, paddingTop: 28, paddingBottom: 32, minHeight: 390, gap: 12 },
  loginTitle: { color: '#142620', fontSize: 25, fontWeight: '800' },
  loginCopy: { color: '#687570', fontSize: 14, lineHeight: 20, marginBottom: 8 },
  fieldLabel: { color: '#53615c', fontSize: 11, fontWeight: '800', letterSpacing: 0.8, marginTop: 4 },
  input: { minHeight: 52, backgroundColor: '#ffffff', borderColor: '#dce5e1', borderWidth: 1, borderRadius: 14, paddingHorizontal: 15, paddingVertical: 13, color: '#15221f', fontSize: 16 },
  primaryButton: { minHeight: 50, backgroundColor: '#087f68', borderRadius: 14, paddingHorizontal: 16, paddingVertical: 13, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  loginButton: { marginTop: 8 },
  buttonDisabled: { opacity: 0.55 },
  primaryText: { color: '#ffffff', fontWeight: '800', fontSize: 15 },
  approvalHint: { color: '#74807c', textAlign: 'center', fontSize: 12, lineHeight: 18, marginTop: 4 },
  errorBox: { padding: 12, borderRadius: 12, backgroundColor: '#fff0ee', borderWidth: 1, borderColor: '#f4c9c4' },
  errorText: { color: '#9d3027', fontSize: 13, lineHeight: 19 },
  top: { minHeight: 74, paddingHorizontal: 16, paddingVertical: 10, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#ffffff', borderBottomColor: '#e8eeeb', borderBottomWidth: 1 },
  topIdentity: { flexDirection: 'row', alignItems: 'center', flex: 1, gap: 10 },
  logoMark: { width: 42, height: 42, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: '#e3f4ef' },
  logoLetter: { color: '#087f68', fontSize: 24, fontWeight: '900' },
  topCopy: { gap: 2 },
  title: { color: '#162522', fontSize: 17, fontWeight: '800' },
  muted: { color: '#71807a', fontSize: 12 },
  availability: { flexDirection: 'row', alignItems: 'center', gap: 5, minWidth: 88, justifyContent: 'flex-end' },
  availabilityText: { color: '#087f68', fontSize: 10, fontWeight: '900', letterSpacing: 0.7 },
  notice: { marginHorizontal: 12, marginTop: 8, padding: 12, borderRadius: 12, backgroundColor: '#fff5d9', flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
  noticeText: { color: '#73540c', fontSize: 13, flex: 1, lineHeight: 18 },
  noticeAction: { color: '#73540c', fontSize: 11, fontWeight: '800', alignSelf: 'center' },
  dismiss: { color: '#73540c', fontSize: 20, lineHeight: 20 },
  flexList: { flex: 1 },
  list: { padding: 14, gap: 12, paddingBottom: 104 },
  listHeading: { flexDirection: 'row', alignItems: 'center', gap: 9, marginBottom: 2 },
  section: { fontSize: 19, fontWeight: '800', color: '#162522', marginVertical: 2 },
  countPill: { color: '#087f68', backgroundColor: '#e3f4ef', borderRadius: 20, paddingHorizontal: 9, paddingVertical: 3, fontSize: 12, fontWeight: '800' },
  emptyCard: { backgroundColor: '#ffffff', borderRadius: 18, padding: 22, alignItems: 'center', gap: 7, borderWidth: 1, borderColor: '#e8eeeb' },
  emptyTitle: { color: '#1c3029', fontSize: 16, fontWeight: '800' },
  empty: { color: '#71807a', textAlign: 'center', paddingVertical: 8, fontSize: 13, lineHeight: 19 },
  card: { backgroundColor: '#ffffff', borderRadius: 18, padding: 15, gap: 13, borderColor: '#e5ece8', borderWidth: 1, shadowColor: '#1d4035', shadowOpacity: 0.04, shadowRadius: 8, shadowOffset: { width: 0, height: 3 }, elevation: 1 },
  orderHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10 },
  overline: { color: '#087f68', fontSize: 10, fontWeight: '900', letterSpacing: 1 },
  cardTitle: { fontWeight: '800', fontSize: 16, color: '#162522', marginTop: 2 },
  feePill: { paddingHorizontal: 10, paddingVertical: 7, borderRadius: 10, backgroundColor: '#e7f6f1' },
  fee: { fontWeight: '800', color: '#087f68', fontSize: 13 },
  detailBlock: { gap: 3 },
  detailLabel: { color: '#87938f', fontSize: 10, fontWeight: '900', letterSpacing: 0.8 },
  detailText: { color: '#263832', fontSize: 14, fontWeight: '700' },
  detailSub: { color: '#71807a', fontSize: 12, lineHeight: 18 },
  itemList: { color: '#56645f', fontSize: 12, lineHeight: 18, paddingTop: 2 },
  actionRow: { flexDirection: 'row', gap: 9, marginTop: 1 },
  secondaryButton: { minHeight: 48, flex: 1, borderColor: '#cbd8d2', borderWidth: 1, borderRadius: 13, padding: 12, flexDirection: 'row', gap: 7, alignItems: 'center', justifyContent: 'center' },
  secondaryText: { color: '#3e514a', fontWeight: '700', fontSize: 14 },
  walletCard: { backgroundColor: '#075746', borderRadius: 20, padding: 20, gap: 13, marginBottom: 5 },
  walletTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  walletLabel: { color: '#bfe3d8', fontSize: 10, fontWeight: '900', letterSpacing: 1 },
  balance: { fontSize: 31, fontWeight: '900', color: '#ffffff', marginBottom: 3 },
  currency: { fontSize: 15, color: '#c5e6dd', fontWeight: '700' },
  historyCard: { backgroundColor: '#ffffff', borderRadius: 15, padding: 14, gap: 5, borderWidth: 1, borderColor: '#e7eeea' },
  statusPill: { overflow: 'hidden', paddingHorizontal: 9, paddingVertical: 5, borderRadius: 20, fontSize: 11, fontWeight: '800', textTransform: 'capitalize' },
  statusApproved: { backgroundColor: '#e3f5ed', color: '#08724f' },
  statusRejected: { backgroundColor: '#fff0ee', color: '#9d3027' },
  statusPending: { backgroundColor: '#fff5d9', color: '#73540c' },
  profileContent: { padding: 16, gap: 14 },
  profileCard: { alignItems: 'center', backgroundColor: '#ffffff', borderRadius: 20, padding: 22, borderWidth: 1, borderColor: '#e7eeea' },
  profileAvatar: { width: 68, height: 68, borderRadius: 24, backgroundColor: '#e3f4ef', alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  profileInitial: { color: '#087f68', fontSize: 30, fontWeight: '900' },
  profileTitle: { color: '#162522', fontSize: 19, fontWeight: '800' },
  profileEmail: { color: '#71807a', fontSize: 13, marginTop: 5 },
  statsRow: { flexDirection: 'row', alignItems: 'center', marginTop: 22, width: '100%', justifyContent: 'space-evenly' },
  stat: { alignItems: 'center', gap: 5, minWidth: 100 },
  statValue: { fontSize: 22, color: '#087f68', fontWeight: '900' },
  statLabel: { color: '#87938f', fontSize: 10, fontWeight: '800', letterSpacing: 0.7 },
  statDivider: { width: 1, height: 38, backgroundColor: '#e5ece8' },
  signOutButton: { minHeight: 50, borderColor: '#e8b9b5', borderWidth: 1, borderRadius: 14, backgroundColor: '#ffffff', flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center' },
  signOutText: { color: '#a4362c', fontSize: 14, fontWeight: '800' },
  nav: { position: 'absolute', bottom: 0, left: 0, right: 0, minHeight: 68, backgroundColor: '#ffffff', borderTopColor: '#e5ece8', borderTopWidth: 1, paddingHorizontal: 14, paddingTop: 8, paddingBottom: Platform.OS === 'android' ? 8 : 15, flexDirection: 'row', justifyContent: 'space-around' },
  navItem: { minWidth: 86, alignItems: 'center', justifyContent: 'center', gap: 4 },
  navIndicator: { width: 18, height: 3, borderRadius: 2, backgroundColor: 'transparent' },
  navIndicatorActive: { backgroundColor: '#087f68' },
  navText: { color: '#85918c', fontSize: 11, fontWeight: '600' },
  navActive: { color: '#087f68', fontWeight: '800' },
  crashRoot: { flex: 1, padding: 24, justifyContent: 'center', backgroundColor: '#f4f7f6' },
  crashCard: { backgroundColor: '#ffffff', borderRadius: 18, padding: 20, gap: 12, borderWidth: 1, borderColor: '#f0d4d0' },
  crashTitle: { color: '#9d3027', fontSize: 19, fontWeight: '800' },
  crashText: { color: '#53615c', fontSize: 14, lineHeight: 20 }
});

class RiderErrorBoundary extends Component<{ children: ReactNode }, { error: string | null }> {
  state = { error: null as string | null };

  static getDerivedStateFromError(error: Error) {
    return { error: error.message || 'Unexpected app error' };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Rider app render error:', error, info.componentStack);
  }

  render() {
    if (this.state.error) {
      return <SafeAreaView style={styles.crashRoot}><StatusBar barStyle="dark-content" /><View style={styles.crashCard}><Text style={styles.crashTitle}>The app could not open this screen</Text><Text style={styles.crashText}>{this.state.error}</Text><Text style={styles.crashText}>Close Expo Go, then reopen the rider app. If this keeps happening, send this error text to support.</Text></View></SafeAreaView>;
    }
    return this.props.children;
  }
}
