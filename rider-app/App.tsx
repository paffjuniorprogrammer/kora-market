import { Component, useCallback, useEffect, useRef, useState } from 'react';
import type { ComponentProps, ErrorInfo, ReactNode } from 'react';
import {
  AppState,
  ActivityIndicator,
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Linking,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
  Vibration,
} from 'react-native';
import * as Location from 'expo-location';
import * as Notifications from 'expo-notifications';
import * as Updates from 'expo-updates';
import { Ionicons } from '@expo/vector-icons';
import { supabase } from './lib/supabase';
import RiderMap from './components/RiderMap';
import type { RiderOrder } from './types';

type LedgerRow = { id: string; direction: string; amount_rwf: number; description: string; created_at: string };
type WithdrawalRow = {
  id: string;
  amount_rwf: number;
  commission_percent: number;
  commission_amount_rwf: number;
  payout_amount_rwf: number;
  status: string;
  requested_at: string;
  admin_note: string | null;
  transaction_reference: string | null;
};

const BRAND = '#056B4E';
const BRAND_DARK = '#0A2E23';
const BRAND_SOFT = '#EAF8F2';
const ACCENT = '#F06522';
const BG = '#F8FAF9';
const BORDER = '#E2E8F0';
const INK = '#0F172A';
const MUTED = '#64748B';
const RIDER_EXPO_PROJECT_ID = '89694ddc-3f27-4c07-96ea-7c4f2f32e3b1';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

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

const formatCountdown = (expiresAt: string | null | undefined, nowMs: number): string | null => {
  if (!expiresAt) return null;
  const remainingSec = Math.max(0, Math.ceil((new Date(expiresAt).getTime() - nowMs) / 1000));
  if (!Number.isFinite(remainingSec)) return null;
  if (remainingSec === 0) return 'Expiring…';
  const mins = Math.floor(remainingSec / 60);
  const secs = remainingSec % 60;
  return mins > 0 ? `${mins}:${String(secs).padStart(2, '0')} left` : `${secs}s left`;
};

function RiderIcon({ ready, ...props }: ComponentProps<typeof Ionicons> & { ready: boolean }) {
  return ready ? <Ionicons {...props} /> : null;
}

export default function App() {
  return (
    <RiderErrorBoundary>
      <RiderApp />
    </RiderErrorBoundary>
  );
}

function RiderApp() {
  const [iconsReady, setIconsReady] = useState(false);
  const [sessionUser, setSessionUser] = useState<{ id: string; email?: string } | null>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(true);
  const [signingIn, setSigningIn] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [busyOrderId, setBusyOrderId] = useState<string | null>(null);
  const [withdrawing, setWithdrawing] = useState(false);
  const [message, setMessage] = useState('');
  const [active, setActive] = useState(false);
  const [tab, setTab] = useState<'deliveries' | 'wallet' | 'profile'>('deliveries');
  const [orders, setOrders] = useState<RiderOrder[]>([]);
  const [earnings, setEarnings] = useState(0);
  const [withdrawalCommissionPercent, setWithdrawalCommissionPercent] = useState(2);
  const [walletReadyFor, setWalletReadyFor] = useState<string | null>(null);
  const lastWalletBalance = useRef<{ userId: string; value: number } | null>(null);
  const [ledger, setLedger] = useState<LedgerRow[]>([]);
  const [withdrawals, setWithdrawals] = useState<WithdrawalRow[]>([]);
  const [completedCount, setCompletedCount] = useState(0);
  const [rating, setRating] = useState<number | null>(null);
  const [withdrawAmount, setWithdrawAmount] = useState('');
  const [coords, setCoords] = useState<{ latitude: number; longitude: number } | null>(null);
  const [locationSettingsNeeded, setLocationSettingsNeeded] = useState(false);
  const [changingAvailability, setChangingAvailability] = useState(false);
  const [checkingForUpdate, setCheckingForUpdate] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [offerDialogId, setOfferDialogId] = useState<string | null>(null);
  const [expandedOfferItems, setExpandedOfferItems] = useState(false);
  const refreshInFlight = useRef(false);

  useEffect(() => {
    if (Platform.OS !== 'android') return;
    void Notifications.setNotificationChannelAsync('rider-orders', {
      name: 'Delivery offers',
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 250, 160, 250],
      sound: 'default',
      lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
    });
  }, []);

  useEffect(() => {
    if (!sessionUser) return;
    let cancelled = false;
    void (async () => {
      try {
        let permission = await Notifications.getPermissionsAsync();
        if (!permission.granted) permission = await Notifications.requestPermissionsAsync();
        if (!permission.granted || Platform.OS === 'web') return;
        const pushToken = await Notifications.getExpoPushTokenAsync({ projectId: RIDER_EXPO_PROJECT_ID });
        if (cancelled || !pushToken.data) return;
        const { error } = await supabase.rpc('register_rider_push_token', { p_token: pushToken.data });
        if (error && !cancelled) setMessage(`Push alerts could not be registered: ${error.message}`);
      } catch (error) {
        if (!cancelled) setMessage(`Push alerts could not be enabled: ${readableError(error)}`);
      }
    })();
    return () => { cancelled = true; };
  }, [sessionUser?.id]);

  useEffect(() => {
    let mounted = true;
    Ionicons.loadFont().then(() => { if (mounted) setIconsReady(true); }).catch(() => {});
    return () => { mounted = false; };
  }, []);

  // Tick every second only when an incoming offer with an expiry timestamp is visible
  const hasTimedOffer = orders.some((order) => Boolean(order.offer_expires_at));
  useEffect(() => {
    if (!hasTimedOffer) return;
    const interval = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(interval);
  }, [hasTimedOffer]);

  const visibleOrders = orders.filter((order) => !order.offer_expires_at || new Date(order.offer_expires_at).getTime() > nowMs);
  const incomingOffers = visibleOrders.filter((order) => Boolean(order.offer_expires_at) && ['received', 'accepted', 'preparing'].includes(order.status));
  const incomingOffer = incomingOffers[0];
  useEffect(() => {
    if (offerDialogId && !orders.some((order) => order.id === offerDialogId)) {
      setOfferDialogId(null);
    }
  }, [offerDialogId, orders]);
  useEffect(() => {
    if (!incomingOffer) return;
    setOfferDialogId(incomingOffer.id);
    setExpandedOfferItems(false);
    Vibration.vibrate([0, 250, 160, 250]);
  }, [incomingOffer?.id]);

  const load = useCallback(async (userId: string) => {
    const [presenceResult, assignedResult, offerResult] = await Promise.all([
      supabase.from('rider_profiles').select('is_active,latitude,longitude,location_updated_at').eq('user_id', userId).maybeSingle(),
      supabase
        .from('orders')
        .select('id,order_number,status,customer_name,customer_phone,delivery_address,delivery_fee_rwf,shop_id,delivery_latitude,delivery_longitude,order_items(product_name,quantity)')
        .eq('rider_id', userId)
        // rider_id is the source of truth for an assignment. Older/admin-created
        // rows can have an earlier status while still being assigned to this rider.
        .not('status', 'in', '(delivered,cancelled)')
        .order('created_at', { ascending: false }),
      supabase
        .from('rider_order_offers')
        .select('order_id,expires_at,orders(id,order_number,status,customer_name,customer_phone,delivery_address,delivery_fee_rwf,shop_id,delivery_latitude,delivery_longitude,order_items(product_name,quantity))')
        .eq('rider_id', userId)
        .eq('state', 'offered')
        .gt('expires_at', new Date().toISOString()),
    ]);
    const dispatchError = presenceResult.error || assignedResult.error || offerResult.error;
    if (dispatchError) {
      throw new Error(`Rider deliveries could not load: ${dispatchError.message}. Confirm the rider database migration is applied.`);
    }
    const presence = presenceResult.data;
    const assigned = (assignedResult.data || []).map((order: any) => ({ ...order, offer_expires_at: null }));
    const offers = offerResult.data;
    if (presence) {
      const locationIsFresh = Boolean(
        presence.location_updated_at &&
        Date.now() - new Date(presence.location_updated_at).getTime() <= 120_000
      );
      setActive(presence.is_active && locationIsFresh);
      if (presence.is_active && !locationIsFresh) {
        setMessage('Your saved GPS location expired. Tap Online to refresh your location and receive nearby offers.');
      }
      if (presence.latitude != null && presence.longitude != null) {
        setCoords({ latitude: presence.latitude, longitude: presence.longitude });
      }
    }
    const incoming = (offers || []).flatMap((offer: any) =>
      offer.orders ? [{ ...offer.orders, offer_expires_at: offer.expires_at ?? null }] : []
    );
    const merged = [...assigned, ...incoming].filter(
      (order, index, all) => all.findIndex((v) => v.id === order.id) === index
    );
    if (merged.length) {
      const shopIds = [...new Set(merged.map((o: any) => o.shop_id))];
      const { data: shops, error: shopError } = await supabase.from('shops').select('id,name,phone,street,cell,sector,district,province,landmark,latitude,longitude').in('id', shopIds);
      if (shopError) throw shopError;
      setOrders(
        merged.map((order: any) => {
          const shop = (shops || []).find((value: any) => value.id === order.shop_id);
          const shopAddress = [shop?.street, shop?.landmark, shop?.cell, shop?.sector, shop?.district, shop?.province]
            .filter((part) => typeof part === 'string' && part.trim())
            .join(', ');
          return { ...order, shop_name: shop?.name || 'Shop', shop_phone: shop?.phone || '', shop_address: shopAddress,
            shop_latitude: shop?.latitude == null ? null : Number(shop.latitude),
            shop_longitude: shop?.longitude == null ? null : Number(shop.longitude) };
        })
      );
    } else {
      setOrders([]);
    }

    const [ledgerResult, withdrawalResult, completedResult, reviewResult, settingsResult] = await Promise.all([
      supabase.from('rider_wallet_transactions').select('id,amount_rwf,direction,description,created_at').eq('rider_id', userId).order('created_at', { ascending: false }),
      supabase.from('rider_withdrawal_requests').select('id,amount_rwf,commission_percent,commission_amount_rwf,payout_amount_rwf,status,requested_at,admin_note,transaction_reference').eq('rider_id', userId).order('requested_at', { ascending: false }),
      supabase.from('orders').select('id', { count: 'exact', head: true }).eq('rider_id', userId).eq('status', 'delivered'),
      supabase.from('orders').select('rider_rating').eq('rider_id', userId).not('rider_rating', 'is', null),
      supabase.from('platform_settings').select('rider_commission_percent').eq('singleton', true).single(),
    ]);
    const accountError = ledgerResult.error || withdrawalResult.error || completedResult.error || reviewResult.error || settingsResult.error;
    if (accountError) {
      throw new Error(`Rider account data could not load: ${accountError.message}. Confirm the rider database migration is applied.`);
    }
    const ledgerRows = ledgerResult.data;
    const withdrawalRows = withdrawalResult.data;
    const reviews = reviewResult.data;
    setLedger((ledgerRows || []) as LedgerRow[]);
    setWithdrawals((withdrawalRows || []) as WithdrawalRow[]);
    setWithdrawalCommissionPercent(Number(settingsResult.data.rider_commission_percent));
    const earned = (ledgerRows || []).reduce(
      (sum, row) => sum + (row.direction === 'credit' ? Number(row.amount_rwf) : -Number(row.amount_rwf)),
      0
    );
    const reserved = (withdrawalRows || [])
      .filter((row) => row.status === 'pending')
      .reduce((sum, row) => sum + Number(row.amount_rwf), 0);
    setEarnings(earned - reserved);
    setWalletReadyFor(userId);
    setCompletedCount(completedResult.count || 0);
    setRating(
      reviews?.length
        ? reviews.reduce((sum, row) => sum + Number(row.rider_rating), 0) / reviews.length
        : null
    );
  }, []);

  useEffect(() => {
    if (!sessionUser || walletReadyFor !== sessionUser.id) return;
    const previous = lastWalletBalance.current;
    if (previous?.userId === sessionUser.id && earnings > previous.value) {
      void Notifications.scheduleNotificationAsync({
        content: {
          title: 'Wallet payment received',
          body: `${(earnings - previous.value).toLocaleString()} RWF has been added to your rider earnings.`,
          sound: 'default',
          data: { type: 'wallet-credit' },
        },
        trigger: null,
      });
    }
    lastWalletBalance.current = { userId: sessionUser.id, value: earnings };
  }, [earnings, sessionUser?.id, walletReadyFor]);

  const verifyRiderSession = useCallback(async (user: { id: string; email?: string }) => {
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
  }, []);

  useEffect(() => {
    let mounted = true;
    supabase.auth
      .getSession()
      .then(async ({ data, error }) => {
        if (error) throw error;
        if (data.session?.user) {
          await verifyRiderSession({ id: data.session.user.id, email: data.session.user.email });
        }
      })
      .catch((error: unknown) => {
        if (mounted) setMessage(error instanceof Error ? error.message : 'Could not restore the rider session.');
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      queueMicrotask(() => {
        if (!mounted) return;
        if (session?.user) void verifyRiderSession({ id: session.user.id, email: session.user.email });
        else setSessionUser(null);
      });
    });
    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, [verifyRiderSession]);

  const refreshData = useCallback(
    async (userId: string, showSpinner = false) => {
      if (refreshInFlight.current) return;
      refreshInFlight.current = true;
      if (showSpinner) setRefreshing(true);
      try {
        const { error } = await supabase.rpc('refresh_rider_order_offers');
        if (error) throw error;
        await load(userId);
      } catch (error) {
        setMessage(error instanceof Error ? error.message : 'Unable to refresh rider orders.');
      } finally {
        refreshInFlight.current = false;
        if (showSpinner) setRefreshing(false);
      }
    },
    [load]
  );

  const expiredOfferKey = orders
    .filter((order) => order.offer_expires_at && new Date(order.offer_expires_at).getTime() <= nowMs)
    .map((order) => `${order.id}:${order.offer_expires_at}`)
    .join('|');
  const lastExpiredOfferKey = useRef('');
  useEffect(() => {
    if (!sessionUser || !expiredOfferKey || expiredOfferKey === lastExpiredOfferKey.current) return;
    lastExpiredOfferKey.current = expiredOfferKey;
    void refreshData(sessionUser.id);
  }, [expiredOfferKey, sessionUser?.id, refreshData]);

  useEffect(() => {
    if (!sessionUser) return;
    let alive = true;
    const refresh = () => {
      if (alive) void refreshData(sessionUser.id, false);
    };
    refresh();
    const channel = supabase
      .channel(`rider-${sessionUser.id}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'rider_order_offers', filter: `rider_id=eq.${sessionUser.id}` }, refresh)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'orders', filter: `rider_id=eq.${sessionUser.id}` }, refresh)
      .subscribe((status) => {
        if (!alive) return;
        if (status === 'SUBSCRIBED') {
          setMessage((current) => current.startsWith('Live order connection interrupted') ? '' : current);
          void refreshData(sessionUser.id, false);
        } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
          setMessage('Live order connection interrupted. Orders will keep refreshing while it reconnects…');
        }
      });
    const timer = setInterval(refresh, 5000);
    const appState = AppState.addEventListener('change', (state) => {
      if (state === 'active') refresh();
    });
    return () => {
      alive = false;
      clearInterval(timer);
      appState.remove();
      void supabase.removeChannel(channel);
    };
  }, [sessionUser, refreshData]);

  useEffect(() => {
    if (!sessionUser || !active) return;
    let stopped = false;
    let subscription: Location.LocationSubscription | undefined;
    const startTracking = async () => {
      const permission = await Location.getForegroundPermissionsAsync();
      if (!permission.granted) {
        throw new Error('Location permission was removed. Allow it again to stay visible for nearby offers.');
      }
      subscription = await Location.watchPositionAsync(
        { accuracy: Location.Accuracy.High, timeInterval: 15000, distanceInterval: 0 },
        async (result) => {
          if (stopped) return;
          const next = { latitude: result.coords.latitude, longitude: result.coords.longitude };
          setCoords(next);
          const { error } = await supabase.rpc('set_rider_availability', {
            p_active: true,
            p_latitude: next.latitude,
            p_longitude: next.longitude,
          });
          if (error && !stopped) setMessage(`Location update failed: ${error.message}`);
        }
      );
    };
    startTracking().catch((error) => {
      if (!stopped) setMessage(`GPS tracking could not start: ${readableError(error)}`);
    });
    return () => {
      stopped = true;
      subscription?.remove();
    };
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

  const confirmSignOut = () => {
    if (Platform.OS === 'web') {
      void supabase.auth.signOut();
      return;
    }
    Alert.alert('Sign out', 'Are you sure you want to sign out of Kora Rider?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign out', style: 'destructive', onPress: () => void supabase.auth.signOut() },
    ]);
  };

  const checkForAppUpdate = async () => {
    if (!Updates.isEnabled) {
      setMessage('App updates are available in an installed Kora Rider release. This build cannot check for updates.');
      return;
    }
    setCheckingForUpdate(true);
    try {
      const update = await Updates.checkForUpdateAsync();
      if (!update.isAvailable) {
        Alert.alert('You’re up to date', 'Kora Rider already has the latest version.');
        return;
      }
      await Updates.fetchUpdateAsync();
      Alert.alert('Update ready', 'Restart Kora Rider now to install the update?', [
        { text: 'Later', style: 'cancel' },
        { text: 'Restart and update', onPress: () => { void Updates.reloadAsync(); } },
      ]);
    } catch (error) {
      setMessage(`Could not check for app updates: ${readableError(error)}`);
    } finally {
      setCheckingForUpdate(false);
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
          setMessage(
            Platform.OS === 'web'
              ? 'Your browser blocked GPS. Allow Location for this site, reload, then try Online again.'
              : permission.canAskAgain
                ? 'Allow location access so we can find nearby delivery offers.'
                : 'Location access is blocked for Kora Rider. Open phone app settings and allow location, then try again.'
          );
          setLocationSettingsNeeded(true);
          return;
        }
        let location: Location.LocationObject;
        try {
          location = await Location.getCurrentPositionAsync({
            accuracy: Location.Accuracy.High,
            mayShowUserSettingsDialog: true,
          });
        } catch (error) {
          const details = readableError(error);
          if (Platform.OS === 'web' && /denied|permission/i.test(details)) {
            setLocationSettingsNeeded(true);
            throw new Error('The browser denied GPS. Allow Location in browser site settings and reload.');
          }
          throw new Error(`GPS permission is allowed, but the phone could not get a location fix: ${details}`);
        }
        const point = { latitude: location.coords.latitude, longitude: location.coords.longitude };
        const { error } = await supabase.rpc('set_rider_availability', {
          p_active: true,
          p_latitude: point.latitude,
          p_longitude: point.longitude,
        });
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
        setMessage('You are online. Your location refreshes while Kora Rider is open.');
      } else {
        const { error } = await supabase.rpc('set_rider_availability', {
          p_active: false,
          p_latitude: coords?.latitude ?? null,
          p_longitude: coords?.longitude ?? null,
        });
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
    if (!sessionUser || busyOrderId) return;
    setBusyOrderId(order.id);
    try {
      const { error } = await supabase.rpc(
        accept ? 'accept_rider_order_offer' : 'decline_rider_order_offer',
        { p_order_id: order.id }
      );
      if (error) {
        const expired = /expired|no longer available|already been assigned/i.test(error.message);
        setMessage(expired ? 'That offer is no longer available. Checking for the next delivery…' : error.message);
        await refreshData(sessionUser.id);
      }
      else {
        if (accept) setOfferDialogId(null);
        await load(sessionUser.id);
        if (accept) Alert.alert('Delivery accepted', 'This order is now assigned to you.');
      }
    } catch (error) {
      setMessage(`Could not ${accept ? 'accept' : 'decline'} this delivery: ${readableError(error)}`);
    } finally {
      setBusyOrderId(null);
    }
  };

  const requestWithdrawal = async () => {
    if (!sessionUser || withdrawing) return;
    const amount = Number(withdrawAmount);
    if (!Number.isSafeInteger(amount) || amount <= 0) {
      return setMessage('Enter a whole amount greater than zero.');
    }
    setWithdrawing(true);
    try {
      const { error } = await supabase.rpc('request_rider_withdrawal', { p_amount_rwf: amount });
      if (error) setMessage(error.message);
      else {
        setWithdrawAmount('');
        setMessage('Withdrawal request sent to the admin for review.');
        await load(sessionUser.id);
      }
    } catch (error) {
      setMessage(`Could not request a withdrawal: ${readableError(error)}`);
    } finally {
      setWithdrawing(false);
    }
  };

  const requestedGrossAmount = Number(withdrawAmount) || 0;
  const requestedCommissionAmount = Math.round(requestedGrossAmount * withdrawalCommissionPercent / 100);
  const requestedPayoutAmount = Math.max(0, requestedGrossAmount - requestedCommissionAmount);

  const advanceOrder = async (order: RiderOrder, status: 'picked_up' | 'delivered') => {
    if (!sessionUser || busyOrderId) return;
    setBusyOrderId(order.id);
    try {
      const { error } = await supabase.rpc('advance_rider_order', {
        p_order_id: order.id,
        p_next_status: status,
      });
      if (error) setMessage(error.message);
      else await load(sessionUser.id);
    } catch (error) {
      setMessage(`Could not update delivery progress: ${readableError(error)}`);
    } finally {
      setBusyOrderId(null);
    }
  };

  const confirmDelivery = (order: RiderOrder) => {
    Alert.alert(
      'Confirm delivery',
      'Have you handed this order to the customer? Confirming will complete the delivery and release the delivery fee to your rider wallet.',
      [
        { text: 'Not yet', style: 'cancel' },
        { text: 'Yes, delivered', onPress: () => void advanceOrder(order, 'delivered') },
      ]
    );
  };

  const callPhone = async (phone: string | undefined, label: string) => {
    const cleaned = (phone || '').trim();
    if (!cleaned) {
      setMessage(`No phone number provided for ${label}.`);
      return;
    }
    try {
      await Linking.openURL(`tel:${cleaned}`);
    } catch {
      setMessage(`Could not open phone dialer for ${cleaned}.`);
    }
  };

  const navigateTo = async (order: RiderOrder) => {
    try {
      const target = order.status === 'rider_assigned' ? 'pickup' : 'delivery';
      if (target === 'delivery' && order.delivery_latitude != null && order.delivery_longitude != null) {
        await Linking.openURL(
          `https://www.google.com/maps/dir/?api=1&destination=${order.delivery_latitude},${order.delivery_longitude}&travelmode=driving`
        );
      } else {
        const shop = await supabase.from('shops').select('latitude,longitude,street,district').eq('id', order.shop_id).maybeSingle();
        if (shop.error) throw shop.error;
        if (shop.data?.latitude != null && shop.data?.longitude != null) {
          await Linking.openURL(
            `https://www.google.com/maps/dir/?api=1&destination=${shop.data.latitude},${shop.data.longitude}&travelmode=driving`
          );
        } else {
          setMessage('The shop has no map coordinates yet. Contact the shop for pickup directions.');
        }
      }
    } catch (error) {
      setMessage(`Could not open directions: ${readableError(error)}`);
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.loadingScreen}>
        <StatusBar barStyle="dark-content" />
        <ActivityIndicator size="large" color={BRAND} />
        <Text style={styles.loadingText}>Checking your rider account…</Text>
      </SafeAreaView>
    );
  }

  if (!sessionUser) {
    return (
      <RiderLogin
        iconsReady={iconsReady}
        email={email}
        password={password}
        message={message}
        signingIn={signingIn}
        setEmail={setEmail}
        setPassword={setPassword}
        onSubmit={signIn}
      />
    );
  }

  return (
    <SafeAreaView style={styles.root}>
      <StatusBar barStyle="dark-content" />

      {/* Top Bar */}
      <View style={styles.top}>
        <View style={styles.topIdentity}>
          <View style={styles.logoMark}>
            <Text style={styles.logoLetter}>K</Text>
          </View>
          <View style={styles.topCopy}>
            <Text style={styles.title}>Kora Rider</Text>
            <View style={styles.statusInline}>
              <View style={[styles.statusDot, active ? styles.statusDotOnline : styles.statusDotOffline]} />
              <Text style={styles.muted}>{active ? 'Online for deliveries' : 'Offline'}</Text>
            </View>
          </View>
        </View>

        <View style={styles.topActions}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${incomingOffers.length} new delivery offers`}
            onPress={() => {
              if (incomingOffer) setOfferDialogId(incomingOffer.id);
              else setMessage('No new delivery offers right now. Assigned deliveries are listed below.');
            }}
            style={styles.notificationButton}
          >
            <RiderIcon ready={iconsReady} name="notifications-outline" size={22} color={BRAND} />
            {incomingOffers.length > 0 ? <View style={styles.notificationBadge}><Text style={styles.notificationBadgeText}>{incomingOffers.length > 9 ? '9+' : incomingOffers.length}</Text></View> : null}
          </Pressable>
          <View style={styles.availability}>
          <Text style={[styles.availabilityText, !active && styles.availabilityTextOff]}>
          {changingAvailability ? 'Updating' : active ? 'ON' : 'OFF'}
          </Text>
          {changingAvailability ? <ActivityIndicator size="small" color={BRAND} /> : <Switch
            disabled={changingAvailability}
            value={active}
            onValueChange={toggleAvailability}
            trackColor={{ false: '#CBD5E1', true: '#34D399' }}
            thumbColor="#FFFFFF"
          />}
          </View>
        </View>
      </View>

      {/* Notice Banner */}
      {message ? (
        <View accessibilityRole="alert" style={styles.notice}>
          <RiderIcon ready={iconsReady} name="information-circle-outline" size={18} color="#92400E" />
          <Text style={styles.noticeText}>{message}</Text>
          {locationSettingsNeeded && Platform.OS === 'web' ? (
            <Text style={styles.noticeAction}>Site settings</Text>
          ) : locationSettingsNeeded ? (
            <Pressable
              onPress={() =>
                Linking.openSettings().catch(() =>
                  setMessage('Open Settings > Apps > Kora Rider > Permissions > Location, then try again.')
                )
              }
            >
              <RiderIcon ready={iconsReady} name="settings-outline" size={20} color="#92400E" />
            </Pressable>
          ) : (
            <Pressable accessibilityLabel="Dismiss message" onPress={() => setMessage('')}>
              <RiderIcon ready={iconsReady} name="close" size={20} color="#92400E" />
            </Pressable>
          )}
        </View>
      ) : null}

      {/* TAB 1: DELIVERIES */}
      {tab === 'deliveries' ? (
        <View style={styles.deliveryScreen}>
          <RiderMap coords={coords} orders={visibleOrders} />
          <FlatList
            style={styles.deliveryListOverlay}
            data={visibleOrders}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.list}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={() => void refreshData(sessionUser.id, true)}
                tintColor={BRAND}
                colors={[BRAND]}
              />
            }
            ListHeaderComponent={
              <View style={styles.listHeading}>
                <Text style={styles.section}>Deliveries</Text>
                <View style={styles.countPill}>
                  <Text style={styles.countPillText}>{visibleOrders.length}</Text>
                </View>
              </View>
            }
            ListEmptyComponent={
              <View style={styles.emptyCard}>
                <View style={styles.emptyIconWrap}>
                  <RiderIcon ready={iconsReady} name={active ? 'radio-outline' : 'bicycle-outline'} size={24} color={BRAND} />
                </View>
                <Text style={styles.emptyTitle}>{active ? 'Waiting for nearby orders' : 'You are offline'}</Text>
                <Text style={styles.empty}>
                  {active
                    ? 'New delivery offers will appear here automatically. Pull down to refresh.'
                    : 'Switch Online above when you are ready to accept deliveries.'}
                </Text>
              </View>
            }
            renderItem={({ item }) => {
              const isOffer = Boolean(item.offer_expires_at);
              const isBusy = busyOrderId === item.id;
              const countdown = isOffer ? formatCountdown(item.offer_expires_at, nowMs) : null;

              return (
                <View style={styles.card}>
                  <View style={styles.orderHeader}>
                    <View style={styles.orderMeta}>
                      <View style={styles.badgeRow}>
                        <Text style={[styles.overline, isOffer && styles.overlineOffer]}>
                          {isOffer ? 'NEW OFFER' : item.status === 'picked_up' ? 'OUT FOR DELIVERY' : 'ASSIGNED'}
                        </Text>
                        {countdown ? (
                          <View style={styles.timerPill}>
                            <RiderIcon ready={iconsReady} name="time-outline" size={12} color={ACCENT} />
                            <Text style={styles.timerText}>{countdown}</Text>
                          </View>
                        ) : null}
                      </View>
                      <Text style={styles.cardTitle}>{item.order_number}</Text>
                    </View>
                    <View style={styles.feePill}>
                      <Text style={styles.fee}>{Number(item.delivery_fee_rwf).toLocaleString()} RWF</Text>
                    </View>
                  </View>

                  <View style={styles.stopBox}>
                    <View style={styles.stopRow}>
                      <View style={styles.stopCopy}>
                        <Text style={styles.detailLabel}>PICKUP</Text>
                        <Text style={styles.detailText}>{item.shop_name}</Text>
                        {item.shop_address ? <Text style={styles.detailSub}>{item.shop_address}</Text> : null}
                        <Text style={styles.detailSub}>{item.shop_phone || 'Shop phone unavailable'}</Text>
                      </View>
                      {item.shop_phone ? (
                        <Pressable
                          accessibilityLabel="Call shop"
                          onPress={() => void callPhone(item.shop_phone, 'shop')}
                          style={styles.callButton}
                        >
                          <RiderIcon ready={iconsReady} name="call-outline" size={16} color={BRAND} />
                        </Pressable>
                      ) : null}
                    </View>

                    <View style={styles.stopDivider} />

                    <View style={styles.stopRow}>
                      <View style={styles.stopCopy}>
                        <Text style={styles.detailLabel}>DROP-OFF</Text>
                        <Text style={styles.detailText}>{item.customer_name}</Text>
                        <Text style={styles.detailSub}>{item.delivery_address}</Text>
                        <Text style={styles.detailSub}>{item.customer_phone}</Text>
                      </View>
                      {item.customer_phone ? (
                        <Pressable
                          accessibilityLabel="Call customer"
                          onPress={() => void callPhone(item.customer_phone, 'customer')}
                          style={styles.callButton}
                        >
                          <RiderIcon ready={iconsReady} name="call-outline" size={16} color={BRAND} />
                        </Pressable>
                      ) : null}
                    </View>
                  </View>

                  {item.order_items?.length ? (
                    <Text style={styles.itemList}>
                      {item.order_items.map((v) => `${v.quantity}× ${v.product_name}`).join('  ·  ')}
                    </Text>
                  ) : null}

                  {isOffer ? (
                    <View style={styles.actionRow}>
                      <Pressable
                        disabled={isBusy}
                        onPress={() => void orderAction(item, false)}
                        style={[styles.secondaryButton, isBusy && styles.buttonDisabled]}
                      >
                        <RiderIcon ready={iconsReady} name="close-circle-outline" size={18} color="#475569" />
                        <Text style={styles.secondaryText}>Decline</Text>
                      </Pressable>
                      <Pressable
                        disabled={isBusy}
                        onPress={() => void orderAction(item, true)}
                        style={[styles.primaryButton, styles.flexButton, isBusy && styles.buttonDisabled]}
                      >
                        {isBusy ? (
                          <ActivityIndicator color="#FFFFFF" size="small" />
                        ) : (
                          <>
                            <RiderIcon ready={iconsReady} name="checkmark-circle-outline" size={18} color="#FFFFFF" />
                            <Text style={styles.primaryText}>Accept</Text>
                          </>
                        )}
                      </Pressable>
                    </View>
                  ) : (
                    <View style={styles.actionRow}>
                      <Pressable onPress={() => void navigateTo(item)} style={styles.secondaryButton}>
                        <RiderIcon ready={iconsReady} name="navigate-outline" size={17} color="#334155" />
                        <Text style={styles.secondaryText}>
                          {item.status === 'rider_assigned' ? 'To shop' : 'To customer'}
                        </Text>
                      </Pressable>
                      <Pressable
                        disabled={isBusy}
                        onPress={() => item.status === 'rider_assigned'
                          ? void advanceOrder(item, 'picked_up')
                          : confirmDelivery(item)}
                        style={[styles.primaryButton, styles.flexButton, isBusy && styles.buttonDisabled]}
                      >
                        {isBusy ? (
                          <ActivityIndicator color="#FFFFFF" size="small" />
                        ) : (
                          <>
                            <RiderIcon ready={iconsReady} name="checkmark-done-outline" size={18} color="#FFFFFF" />
                            <Text style={styles.primaryText}>
                              {item.status === 'rider_assigned' ? 'Picked up' : 'Delivered'}
                            </Text>
                          </>
                        )}
                      </Pressable>
                    </View>
                  )}
                </View>
              );
            }}
          />
        </View>
      ) : null}

      <Modal transparent visible={Boolean(offerDialogId)} animationType="fade" onRequestClose={() => setOfferDialogId(null)}>
        <Pressable style={styles.offerBackdrop} onPress={() => setOfferDialogId(null)}>
          {(() => {
            const offer = visibleOrders.find((order) => order.id === offerDialogId);
            if (!offer) return <View />;
            const isIncoming = Boolean(offer.offer_expires_at);
            const countdown = formatCountdown(offer.offer_expires_at, nowMs);
            return (
              <Pressable style={styles.offerDialog} onPress={(event) => event.stopPropagation()}>
                <View style={styles.offerDialogHeading}>
                  <View style={styles.offerBell}><RiderIcon ready={iconsReady} name="notifications" size={20} color={BRAND} /></View>
                  <Pressable accessibilityLabel="Close notification" onPress={() => setOfferDialogId(null)} style={styles.offerClose}>
                    <RiderIcon ready={iconsReady} name="close" size={20} color={MUTED} />
                  </Pressable>
                </View>
                <Text style={styles.offerDialogEyebrow}>{isIncoming ? 'NEW DELIVERY OFFER' : 'DELIVERY DETAILS'}</Text>
                <Text style={styles.offerDialogTitle}>{offer.order_number}</Text>
                {countdown ? <Text style={styles.offerCountdown}>Please respond within {countdown}</Text> : null}
                <View style={styles.offerFacts}>
                  <Text style={styles.offerFactLabel}>PICKUP</Text><Text style={styles.offerFactValue}>{offer.shop_name}</Text>
                  {offer.shop_address ? <Text style={styles.offerFactSub}>{offer.shop_address}</Text> : null}
                  <Text style={styles.offerFactSub}>{offer.shop_phone || 'Shop phone unavailable'}</Text>
                  <Text style={styles.offerFactLabel}>CUSTOMER</Text><Text style={styles.offerFactValue}>{offer.customer_name}</Text>
                  <Text style={styles.offerFactSub}>{offer.delivery_address}</Text>
                  <Text style={styles.offerFactSub}>{offer.customer_phone || 'Customer phone unavailable'}</Text>
                </View>
                <Pressable onPress={() => setExpandedOfferItems((value) => !value)} style={styles.offerItemsToggle}>
                  <Text style={styles.offerItemsToggleText}>{expandedOfferItems ? 'Hide items' : `Show items (${offer.order_items?.length || 0})`}</Text>
                  <RiderIcon ready={iconsReady} name={expandedOfferItems ? 'chevron-up' : 'chevron-down'} size={18} color={BRAND} />
                </Pressable>
                {expandedOfferItems && <View style={styles.offerItemsList}>{offer.order_items?.map((item, index) => <Text key={`${offer.id}-item-${index}`} style={styles.offerFactSub}>{item.quantity} × {item.product_name}</Text>)}</View>}
                <View style={styles.offerFeeRow}><Text style={styles.offerFeeLabel}>Delivery fee</Text><Text style={styles.offerFeeValue}>{Number(offer.delivery_fee_rwf).toLocaleString()} RWF</Text></View>
                {isIncoming ? <View style={styles.actionRow}>
                  <Pressable disabled={busyOrderId === offer.id} onPress={() => void orderAction(offer, false)} style={styles.secondaryButton}><Text style={styles.secondaryText}>Decline</Text></Pressable>
                  <Pressable disabled={busyOrderId === offer.id} onPress={() => void orderAction(offer, true)} style={[styles.primaryButton, styles.flexButton]}>{busyOrderId === offer.id ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.primaryText}>Accept delivery</Text>}</Pressable>
                </View> : <Pressable onPress={() => setOfferDialogId(null)} style={styles.primaryButton}><Text style={styles.primaryText}>View delivery</Text></Pressable>}
              </Pressable>
            );
          })()}
        </Pressable>
      </Modal>

      {/* TAB 2: WALLET */}
      {tab === 'wallet' ? (
        <ScrollView
          contentContainerStyle={styles.list}
          keyboardShouldPersistTaps="handled"
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => void refreshData(sessionUser.id, true)}
              tintColor={BRAND}
              colors={[BRAND]}
            />
          }
        >
          <Text style={styles.section}>Wallet</Text>
          <View style={styles.walletCard}>
            <View style={styles.walletTitleRow}>
              <RiderIcon ready={iconsReady} name="wallet-outline" size={16} color="#A7F3D0" />
              <Text style={styles.walletLabel}>AVAILABLE BALANCE</Text>
            </View>
            <Text style={styles.balance}>
              {earnings.toLocaleString()} <Text style={styles.currency}>RWF</Text>
            </Text>
            <TextInput
              style={styles.input}
              keyboardType="number-pad"
              placeholder="Amount to withdraw (RWF)"
              placeholderTextColor="#94A3B8"
              value={withdrawAmount}
              onChangeText={setWithdrawAmount}
              editable={!withdrawing}
            />
            {requestedGrossAmount > 0 ? (
              <View style={styles.withdrawalBreakdown}>
                <Text style={styles.withdrawalBreakdownText}>Requested: {requestedGrossAmount.toLocaleString()} RWF</Text>
                <Text style={styles.withdrawalBreakdownText}>Commission ({withdrawalCommissionPercent}%): −{requestedCommissionAmount.toLocaleString()} RWF</Text>
                <Text style={styles.withdrawalNet}>You receive: {requestedPayoutAmount.toLocaleString()} RWF</Text>
              </View>
            ) : (
              <Text style={styles.walletHint}>Withdrawal commission: {withdrawalCommissionPercent}%</Text>
            )}
            <Pressable
              disabled={withdrawing || !withdrawAmount.trim()}
              style={[styles.primaryButton, styles.walletButton, (withdrawing || !withdrawAmount.trim()) && styles.buttonDisabled]}
              onPress={() => void requestWithdrawal()}
            >
              {withdrawing ? (
                <ActivityIndicator color={BRAND_DARK} size="small" />
              ) : (
                <>
                  <RiderIcon ready={iconsReady} name="arrow-up-circle-outline" size={19} color={BRAND_DARK} />
                  <Text style={[styles.primaryText, { color: BRAND_DARK }]}>Request withdrawal</Text>
                </>
              )}
            </Pressable>
          </View>

          <Text style={styles.section}>Withdrawal history</Text>
          {withdrawals.length ? (
            withdrawals.map((row) => (
              <View key={row.id} style={styles.historyCard}>
                <View style={styles.orderHeader}>
                  <Text style={styles.cardTitle}>{Number(row.payout_amount_rwf ?? row.amount_rwf).toLocaleString()} RWF payout</Text>
                  <Text
                    style={[
                      styles.statusPill,
                      row.status === 'approved'
                        ? styles.statusApproved
                        : row.status === 'rejected'
                          ? styles.statusRejected
                          : styles.statusPending,
                    ]}
                  >
                    {row.status}
                  </Text>
                </View>
                <Text style={styles.detailSub}>{new Date(row.requested_at).toLocaleString()}</Text>
                <Text style={styles.detailSub}>Gross: {Number(row.amount_rwf).toLocaleString()} RWF · Commission ({Number(row.commission_percent || 0)}%): {Number(row.commission_amount_rwf || 0).toLocaleString()} RWF</Text>
                {row.admin_note ? <Text style={styles.detailSub}>Note: {row.admin_note}</Text> : null}
                {row.transaction_reference ? <Text style={styles.detailSub}>Ref: {row.transaction_reference}</Text> : null}
              </View>
            ))
          ) : (
            <View style={styles.emptyCard}>
              <Text style={styles.empty}>No withdrawal requests yet.</Text>
            </View>
          )}

          <Text style={styles.section}>Earnings history</Text>
          {ledger.length ? (
            ledger.map((row) => (
              <View key={row.id} style={styles.historyCard}>
                <Text style={[styles.cardTitle, row.direction === 'credit' ? styles.creditText : styles.debitText]}>
                  {row.direction === 'credit' ? '+' : '-'}{Number(row.amount_rwf).toLocaleString()} RWF
                </Text>
                <Text style={styles.detailSub}>{row.description}</Text>
                <Text style={styles.detailSub}>{new Date(row.created_at).toLocaleString()}</Text>
              </View>
            ))
          ) : (
            <View style={styles.emptyCard}>
              <Text style={styles.empty}>Completed delivery earnings will appear here.</Text>
            </View>
          )}
        </ScrollView>
      ) : null}

      {/* TAB 3: PROFILE */}
      {tab === 'profile' ? (
        <ScrollView
          contentContainerStyle={styles.profileContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => void refreshData(sessionUser.id, true)}
              tintColor={BRAND}
              colors={[BRAND]}
            />
          }
        >
          <View style={styles.profileCard}>
            <View style={styles.profileAvatar}>
              <Text style={styles.profileInitial}>{(sessionUser.email || 'R').charAt(0).toUpperCase()}</Text>
            </View>
            <Text style={styles.profileTitle}>Approved Rider</Text>
            <Text style={styles.profileEmail}>{sessionUser.email}</Text>
            <View style={styles.statsRow}>
              <View style={styles.stat}>
                <Text style={styles.statValue}>{completedCount}</Text>
                <Text style={styles.statLabel}>DELIVERIES</Text>
              </View>
              <View style={styles.statDivider} />
              <View style={styles.stat}>
                <Text style={styles.statValue}>{rating === null ? '—' : rating.toFixed(1)}</Text>
                <Text style={styles.statLabel}>RATING</Text>
              </View>
            </View>
          </View>

          <View style={styles.historyCard}>
            <Text style={styles.cardTitle}>App updates</Text>
            <Text style={styles.detailSub}>Check for the latest Kora Rider improvements and install them on this phone.</Text>
            <Pressable
              accessibilityRole="button"
              disabled={checkingForUpdate}
              style={[styles.primaryButton, checkingForUpdate && styles.buttonDisabled]}
              onPress={() => void checkForAppUpdate()}
            >
              {checkingForUpdate ? <ActivityIndicator color="#FFFFFF" size="small" /> : <Text style={styles.primaryText}>Check for updates</Text>}
            </Pressable>
          </View>

          <Pressable style={styles.signOutButton} onPress={confirmSignOut}>
            <RiderIcon ready={iconsReady} name="log-out-outline" size={18} color="#BE123C" />
            <Text style={styles.signOutText}>Sign out</Text>
          </Pressable>
        </ScrollView>
      ) : null}

      {/* Bottom Tab Navigation */}
      <View style={styles.nav}>
        {(['deliveries', 'wallet', 'profile'] as const).map((item) => {
          const isActive = tab === item;
          return (
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ selected: isActive }}
              key={item}
              onPress={() => setTab(item)}
              style={styles.navItem}
            >
              <View style={[styles.navIndicator, isActive && styles.navIndicatorActive]} />
              <RiderIcon
                ready={iconsReady}
                name={
                  item === 'deliveries'
                    ? isActive ? 'bicycle' : 'bicycle-outline'
                    : item === 'wallet'
                      ? isActive ? 'wallet' : 'wallet-outline'
                      : isActive ? 'person-circle' : 'person-circle-outline'
                }
                size={22}
                color={isActive ? BRAND : '#94A3B8'}
              />
              <Text style={[styles.navText, isActive && styles.navActive]}>
                {item === 'deliveries' ? 'Deliveries' : item[0].toUpperCase() + item.slice(1)}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </SafeAreaView>
  );
}

interface RiderLoginProps {
  iconsReady: boolean;
  email: string;
  password: string;
  message: string;
  signingIn: boolean;
  setEmail: (value: string) => void;
  setPassword: (value: string) => void;
  onSubmit: () => void;
}

function RiderLogin({ iconsReady, email, password, message, signingIn, setEmail, setPassword, onSubmit }: RiderLoginProps) {
  const [showPassword, setShowPassword] = useState(false);

  return (
    <SafeAreaView style={styles.authRoot}>
      <StatusBar barStyle="dark-content" />
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.authScroll} keyboardShouldPersistTaps="handled">
          <View style={styles.authHero}>
            <View style={styles.authLogo}>
              <Text style={styles.authLogoText}>K</Text>
            </View>
            <Text style={styles.authBrand}>Kora Rider</Text>
            <Text style={styles.authTagline}>Accept nearby orders and track earnings.</Text>
          </View>

          <View style={styles.loginCard}>
            <Text style={styles.loginTitle}>Sign in</Text>
            <Text style={styles.loginCopy}>Use the email approved for your rider account.</Text>
            {message ? (
              <View style={styles.errorBox}>
                <Text style={styles.errorText}>{message}</Text>
              </View>
            ) : null}

            <Text style={styles.fieldLabel}>EMAIL ADDRESS</Text>
            <TextInput
              style={styles.input}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="email-address"
              autoComplete="email"
              textContentType="emailAddress"
              placeholder="you@example.com"
              placeholderTextColor="#94A3B8"
              value={email}
              onChangeText={setEmail}
              returnKeyType="next"
              editable={!signingIn}
            />

            <Text style={styles.fieldLabel}>PASSWORD</Text>
            <View style={styles.passwordWrap}>
              <TextInput
                style={styles.passwordInput}
                secureTextEntry={!showPassword}
                autoComplete="current-password"
                textContentType="password"
                placeholder="Enter your password"
                placeholderTextColor="#94A3B8"
                value={password}
                onChangeText={setPassword}
                onSubmitEditing={onSubmit}
                returnKeyType="go"
                editable={!signingIn}
              />
              <Pressable
                accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}
                onPress={() => setShowPassword((prev) => !prev)}
                style={styles.eyeButton}
              >
                <RiderIcon ready={iconsReady} name={showPassword ? 'eye-off-outline' : 'eye-outline'} size={20} color="#64748B" />
              </Pressable>
            </View>

            <Pressable
              accessibilityRole="button"
              disabled={signingIn || !email.trim() || !password}
              style={[styles.primaryButton, styles.loginButton, (signingIn || !email.trim() || !password) && styles.buttonDisabled]}
              onPress={onSubmit}
            >
              {signingIn ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.primaryText}>Sign in</Text>}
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
  root: { flex: 1, paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight || 0 : 0, backgroundColor: BG },
  loadingScreen: { flex: 1, backgroundColor: BG, alignItems: 'center', justifyContent: 'center', gap: 12 },
  loadingText: { color: MUTED, fontSize: 14, fontWeight: '500' },

  authRoot: { flex: 1, paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight || 0 : 0, backgroundColor: BG },
  authScroll: { flexGrow: 1, justifyContent: 'center', paddingHorizontal: 16, paddingVertical: 24 },
  authHero: { paddingHorizontal: 22, paddingTop: 34, paddingBottom: 48, borderTopLeftRadius: 26, borderTopRightRadius: 26, backgroundColor: BRAND_DARK },
  authLogo: { width: 58, height: 58, borderRadius: 18, backgroundColor: BRAND, alignItems: 'center', justifyContent: 'center', marginBottom: 16, borderWidth: 1, borderColor: '#62C89E' },
  authLogoText: { color: '#FFFFFF', fontSize: 24, fontWeight: '800' },
  authBrand: { color: '#FFFFFF', fontSize: 30, fontWeight: '800', letterSpacing: -0.5 },
  authTagline: { color: '#A7F3D0', marginTop: 6, fontSize: 14 },
  loginCard: { backgroundColor: '#FFFFFF', marginTop: -24, borderRadius: 24, paddingHorizontal: 22, paddingTop: 26, paddingBottom: 26, borderWidth: 1, borderColor: '#E5EEE9', shadowColor: '#0A2E23', shadowOpacity: 0.12, shadowRadius: 18, shadowOffset: { width: 0, height: 8 }, elevation: 5, gap: 10 },
  loginTitle: { color: INK, fontSize: 22, fontWeight: '700' },
  loginCopy: { color: MUTED, fontSize: 14, lineHeight: 20, marginBottom: 6 },
  fieldLabel: { color: '#475569', fontSize: 11, fontWeight: '700', letterSpacing: 0.6, marginTop: 4 },
  input: { minHeight: 52, backgroundColor: '#F8FAF9', borderColor: '#DCE8E1', borderWidth: 1, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 12, color: INK, fontSize: 15 },
  passwordWrap: { minHeight: 52, flexDirection: 'row', alignItems: 'center', backgroundColor: '#F8FAF9', borderColor: '#DCE8E1', borderWidth: 1, borderRadius: 14, paddingLeft: 14, paddingRight: 6 },
  passwordInput: { flex: 1, paddingVertical: 12, color: INK, fontSize: 15 },
  eyeButton: { padding: 8 },
  primaryButton: { minHeight: 48, backgroundColor: BRAND, borderRadius: 12, paddingHorizontal: 16, paddingVertical: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7 },
  flexButton: { flex: 1 },
  loginButton: { marginTop: 8 },
  walletButton: { backgroundColor: '#FFFFFF' },
  walletHint: { color: '#A7F3D0', fontSize: 11 },
  withdrawalBreakdown: { borderRadius: 10, padding: 10, backgroundColor: 'rgba(255,255,255,0.1)', gap: 4 },
  withdrawalBreakdownText: { color: '#D1FAE5', fontSize: 11 },
  withdrawalNet: { color: '#FFFFFF', fontSize: 12, fontWeight: '800', marginTop: 2 },
  buttonDisabled: { opacity: 0.55 },
  primaryText: { color: '#FFFFFF', fontWeight: '700', fontSize: 14 },
  approvalHint: { color: MUTED, textAlign: 'center', fontSize: 12, lineHeight: 18, marginTop: 6 },
  errorBox: { padding: 12, borderRadius: 10, backgroundColor: '#FFF1F2', borderWidth: 1, borderColor: '#FECDD3' },
  errorText: { color: '#BE123C', fontSize: 13, lineHeight: 18 },

  top: { minHeight: 74, paddingHorizontal: 16, paddingVertical: 10, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#FFFFFFE8', borderBottomColor: '#FFFFFF80', borderBottomWidth: 1 },
  topIdentity: { flexDirection: 'row', alignItems: 'center', flex: 1, gap: 11 },
  logoMark: { width: 38, height: 38, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: BRAND },
  logoLetter: { color: '#FFFFFF', fontSize: 18, fontWeight: '800' },
  topCopy: { gap: 2 },
  title: { color: INK, fontSize: 16, fontWeight: '700' },
  statusInline: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  statusDot: { width: 7, height: 7, borderRadius: 4 },
  statusDotOnline: { backgroundColor: '#10B981' },
  statusDotOffline: { backgroundColor: '#94A3B8' },
  muted: { color: MUTED, fontSize: 12 },
  topActions: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  notificationButton: { width: 42, height: 42, alignItems: 'center', justifyContent: 'center', borderRadius: 14, backgroundColor: BRAND_SOFT },
  notificationBadge: { position: 'absolute', right: -2, top: -2, minWidth: 18, height: 18, borderRadius: 9, alignItems: 'center', justifyContent: 'center', backgroundColor: ACCENT, paddingHorizontal: 4 },
  notificationBadgeText: { color: '#FFFFFF', fontSize: 10, fontWeight: '800' },
  availability: { minHeight: 48, paddingLeft: 10, paddingRight: 4, flexDirection: 'row', alignItems: 'center', gap: 4, borderRadius: 16, backgroundColor: '#FFFFFFCC', borderColor: '#DCE8E1', borderWidth: 1 },
  availabilityText: { color: BRAND, fontSize: 12, fontWeight: '800', letterSpacing: 0.5 },
  availabilityTextOff: { color: MUTED },

  notice: { marginHorizontal: 12, marginTop: 8, padding: 11, borderRadius: 10, backgroundColor: '#FFFBEB', borderWidth: 1, borderColor: '#FDE68A', flexDirection: 'row', alignItems: 'center', gap: 8 },
  noticeText: { color: '#92400E', fontSize: 12, flex: 1, lineHeight: 17 },
  noticeAction: { color: '#92400E', fontSize: 11, fontWeight: '700' },

  deliveryScreen: { flex: 1, backgroundColor: '#E7F0EC' },
  deliveryListOverlay: { position: 'absolute', left: 0, right: 0, bottom: 0, maxHeight: '50%', backgroundColor: 'transparent' },
  list: { padding: 14, gap: 12, paddingBottom: 104 },
  listHeading: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 2 },
  section: { fontSize: 17, fontWeight: '700', color: INK, marginVertical: 2 },
  countPill: { backgroundColor: BRAND_SOFT, borderRadius: 999, paddingHorizontal: 9, paddingVertical: 2 },
  countPillText: { color: BRAND, fontSize: 12, fontWeight: '700' },

  emptyCard: { backgroundColor: '#FFFFFF', borderRadius: 16, padding: 24, alignItems: 'center', gap: 8, borderWidth: 1, borderColor: BORDER },
  emptyIconWrap: { width: 46, height: 46, borderRadius: 12, backgroundColor: BRAND_SOFT, alignItems: 'center', justifyContent: 'center' },
  emptyTitle: { color: INK, fontSize: 15, fontWeight: '700' },
  empty: { color: MUTED, textAlign: 'center', fontSize: 13, lineHeight: 19 },

  offerBackdrop: { flex: 1, justifyContent: 'center', padding: 20, backgroundColor: '#071A13B8' },
  offerDialog: { maxHeight: '92%', backgroundColor: '#FFFFFF', borderRadius: 24, padding: 20, gap: 10, borderWidth: 1, borderColor: '#DCE8E1', elevation: 12 },
  offerDialogHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  offerBell: { width: 42, height: 42, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: BRAND_SOFT },
  offerClose: { width: 38, height: 38, alignItems: 'center', justifyContent: 'center', borderRadius: 12, backgroundColor: '#F1F5F3' },
  offerDialogEyebrow: { marginTop: 4, color: BRAND, fontSize: 10, fontWeight: '800', letterSpacing: 1 },
  offerDialogTitle: { color: INK, fontSize: 22, fontWeight: '800' },
  offerCountdown: { color: '#B45309', fontSize: 13, fontWeight: '700' },
  offerFacts: { padding: 13, gap: 3, borderRadius: 14, backgroundColor: '#F8FAF9', borderWidth: 1, borderColor: '#E7EEEA' },
  offerFactLabel: { marginTop: 5, color: '#789086', fontSize: 9, fontWeight: '800', letterSpacing: 0.8 },
  offerFactValue: { color: INK, fontSize: 14, fontWeight: '700' },
  offerFactSub: { color: MUTED, fontSize: 12, lineHeight: 17 },
  offerItemsToggle: { minHeight: 42, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 12, borderRadius: 11, backgroundColor: BRAND_SOFT },
  offerItemsToggleText: { color: BRAND, fontSize: 13, fontWeight: '700' },
  offerItemsList: { gap: 3, paddingHorizontal: 12, paddingVertical: 6 },
  offerFeeRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 8, borderTopWidth: 1, borderTopColor: BORDER },
  offerFeeLabel: { color: MUTED, fontSize: 13, fontWeight: '600' },
  offerFeeValue: { color: BRAND, fontSize: 17, fontWeight: '800' },

  card: { backgroundColor: '#FFFFFF', borderRadius: 16, padding: 15, gap: 12, borderColor: BORDER, borderWidth: 1 },
  orderHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10 },
  orderMeta: { flex: 1, gap: 2 },
  badgeRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  overline: { color: BRAND, fontSize: 10, fontWeight: '700', letterSpacing: 0.7 },
  overlineOffer: { color: ACCENT },
  timerPill: { flexDirection: 'row', alignItems: 'center', gap: 3, backgroundColor: '#FFF7ED', borderColor: '#FED7AA', borderWidth: 1, borderRadius: 6, paddingHorizontal: 6, paddingVertical: 2 },
  timerText: { color: ACCENT, fontSize: 10, fontWeight: '700' },
  cardTitle: { fontWeight: '700', fontSize: 15, color: INK },
  feePill: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8, backgroundColor: BRAND_SOFT },
  fee: { fontWeight: '700', color: BRAND, fontSize: 13 },

  stopBox: { backgroundColor: '#F8FAFC', borderRadius: 12, borderWidth: 1, borderColor: BORDER, padding: 12, gap: 10 },
  stopRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  stopCopy: { flex: 1, gap: 2 },
  stopDivider: { height: 1, backgroundColor: BORDER },
  callButton: { width: 36, height: 36, borderRadius: 10, backgroundColor: BRAND_SOFT, borderWidth: 1, borderColor: '#BBF7D0', alignItems: 'center', justifyContent: 'center' },
  detailLabel: { color: '#94A3B8', fontSize: 10, fontWeight: '700', letterSpacing: 0.6 },
  detailText: { color: INK, fontSize: 14, fontWeight: '600' },
  detailSub: { color: MUTED, fontSize: 12, lineHeight: 17 },
  itemList: { color: '#475569', fontSize: 12, lineHeight: 18 },
  actionRow: { flexDirection: 'row', gap: 8, marginTop: 2 },
  secondaryButton: { minHeight: 46, flex: 1, borderColor: BORDER, borderWidth: 1, backgroundColor: '#FFFFFF', borderRadius: 12, paddingHorizontal: 12, flexDirection: 'row', gap: 6, alignItems: 'center', justifyContent: 'center' },
  secondaryText: { color: '#334155', fontWeight: '600', fontSize: 14 },

  walletCard: { backgroundColor: BRAND_DARK, borderRadius: 16, padding: 18, gap: 12, marginBottom: 4 },
  walletTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  walletLabel: { color: '#A7F3D0', fontSize: 10, fontWeight: '700', letterSpacing: 0.8 },
  balance: { fontSize: 30, fontWeight: '800', color: '#FFFFFF' },
  currency: { fontSize: 14, color: '#A7F3D0', fontWeight: '600' },
  historyCard: { backgroundColor: '#FFFFFF', borderRadius: 12, padding: 14, gap: 4, borderWidth: 1, borderColor: BORDER },
  creditText: { color: BRAND },
  debitText: { color: '#BE123C' },
  statusPill: { overflow: 'hidden', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6, fontSize: 11, fontWeight: '700', textTransform: 'capitalize' },
  statusApproved: { backgroundColor: '#ECFDF5', color: BRAND },
  statusRejected: { backgroundColor: '#FFF1F2', color: '#BE123C' },
  statusPending: { backgroundColor: '#FFFBEB', color: '#92400E' },

  profileContent: { padding: 16, gap: 14, paddingBottom: 104 },
  profileCard: { alignItems: 'center', backgroundColor: '#FFFFFF', borderRadius: 16, padding: 24, borderWidth: 1, borderColor: BORDER },
  profileAvatar: { width: 64, height: 64, borderRadius: 18, backgroundColor: BRAND_SOFT, alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  profileInitial: { color: BRAND, fontSize: 26, fontWeight: '800' },
  profileTitle: { color: INK, fontSize: 18, fontWeight: '700' },
  profileEmail: { color: MUTED, fontSize: 13, marginTop: 4 },
  statsRow: { flexDirection: 'row', alignItems: 'center', marginTop: 20, width: '100%', justifyContent: 'space-evenly' },
  stat: { alignItems: 'center', gap: 4, minWidth: 100 },
  statValue: { fontSize: 22, color: BRAND, fontWeight: '800' },
  statLabel: { color: '#94A3B8', fontSize: 10, fontWeight: '700', letterSpacing: 0.6 },
  statDivider: { width: 1, height: 34, backgroundColor: BORDER },
  signOutButton: { minHeight: 48, borderColor: '#FECDD3', borderWidth: 1, borderRadius: 12, backgroundColor: '#FFFFFF', flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center' },
  signOutText: { color: '#BE123C', fontSize: 14, fontWeight: '600' },

  nav: { position: 'absolute', bottom: 0, left: 0, right: 0, minHeight: 68, backgroundColor: '#FFFFFF', borderTopColor: BORDER, borderTopWidth: 1, paddingHorizontal: 14, paddingTop: 6, paddingBottom: Platform.OS === 'android' ? 8 : 16, flexDirection: 'row', justifyContent: 'space-around' },
  navItem: { minWidth: 86, alignItems: 'center', justifyContent: 'center', gap: 3 },
  navIndicator: { width: 22, height: 3, borderRadius: 2, backgroundColor: 'transparent', marginBottom: 2 },
  navIndicatorActive: { backgroundColor: BRAND },
  navText: { color: '#94A3B8', fontSize: 11, fontWeight: '600' },
  navActive: { color: BRAND, fontWeight: '700' },

  crashRoot: { flex: 1, padding: 24, justifyContent: 'center', backgroundColor: BG },
  crashCard: { backgroundColor: '#FFFFFF', borderRadius: 16, padding: 20, gap: 12, borderWidth: 1, borderColor: '#FECDD3' },
  crashTitle: { color: '#BE123C', fontSize: 18, fontWeight: '700' },
  crashText: { color: '#475569', fontSize: 14, lineHeight: 20 },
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
      return (
        <SafeAreaView style={styles.crashRoot}>
          <StatusBar barStyle="dark-content" />
          <View style={styles.crashCard}>
            <Text style={styles.crashTitle}>The app could not open this screen</Text>
            <Text style={styles.crashText}>{this.state.error}</Text>
            <Text style={styles.crashText}>
              Close Expo Go, then reopen the rider app. If this keeps happening, send this error text to support.
            </Text>
          </View>
        </SafeAreaView>
      );
    }
    return this.props.children;
  }
}
