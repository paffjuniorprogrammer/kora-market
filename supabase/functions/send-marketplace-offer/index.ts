import { createClient } from 'npm:@supabase/supabase-js@2';
import webpush from 'npm:web-push';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info',
  'Access-Control-Allow-Methods': 'POST, OPTIONS'
};

Deno.serve(async (request) => {
  if (request.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (request.method !== 'POST') return Response.json({ error: 'Method not allowed' }, { status: 405, headers: corsHeaders });

  try {
    const url = Deno.env.get('SUPABASE_URL');
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY');
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    const vapidPublic = Deno.env.get('VAPID_PUBLIC_KEY');
    const vapidPrivate = Deno.env.get('VAPID_PRIVATE_KEY');
    if (!url || !anonKey || !serviceKey || !vapidPublic || !vapidPrivate) {
      throw new Error('Offer push sender is not configured.');
    }

    const authorization = request.headers.get('Authorization');
    if (!authorization) return Response.json({ error: 'Authentication required' }, { status: 401, headers: corsHeaders });
    const userClient = createClient(url, anonKey, { global: { headers: { Authorization: authorization } } });
    const { data: { user }, error: authError } = await userClient.auth.getUser();
    if (authError || !user) return Response.json({ error: 'Authentication required' }, { status: 401, headers: corsHeaders });

    const { event_id: eventId } = await request.json();
    if (typeof eventId !== 'string') return Response.json({ error: 'event_id is required' }, { status: 400, headers: corsHeaders });
    const admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data: event, error: eventError } = await admin.from('offer_push_events').select('*').eq('id', eventId).maybeSingle();
    if (eventError) throw eventError;
    if (!event) return Response.json({ error: 'Offer event not found' }, { status: 404, headers: corsHeaders });
    if (event.state === 'sent' || event.state === 'processing') return Response.json({ state: event.state }, { headers: corsHeaders });

    const { data: canAnnounce, error: permissionError } = await userClient.rpc('can_announce_marketplace_offer', { p_product_id: event.product_id });
    if (permissionError || canAnnounce !== true) return Response.json({ error: 'Not allowed to send this offer' }, { status: 403, headers: corsHeaders });

    const { data: claimed, error: claimError } = await admin.from('offer_push_events')
      .update({ state: 'processing', attempt_count: Number(event.attempt_count || 0) + 1 })
      .eq('id', eventId).in('state', ['pending', 'failed']).select('id').maybeSingle();
    if (claimError) throw claimError;
    if (!claimed) return Response.json({ state: 'processing' }, { headers: corsHeaders });

    const { data: subscriptions, error: subscriptionError } = await admin
      .from('offer_push_subscriptions').select('id,endpoint,p256dh,auth_key');
    if (subscriptionError) throw subscriptionError;
    webpush.setVapidDetails(Deno.env.get('VAPID_SUBJECT') || 'mailto:support@koramarket.rw', vapidPublic, vapidPrivate);
    const payload = JSON.stringify({
      title: 'New deal at Kora Market',
      body: `${event.product_name} at ${event.shop_name} is now ${event.discount_percent}% off.`,
      url: '/'
    });
    let sent = 0;
    for (const subscription of subscriptions || []) {
      try {
        await webpush.sendNotification({ endpoint: subscription.endpoint, keys: { p256dh: subscription.p256dh, auth: subscription.auth_key } }, payload);
        sent += 1;
      } catch (error) {
        const statusCode = (error as { statusCode?: number }).statusCode;
        if (statusCode === 404 || statusCode === 410) {
          await admin.from('offer_push_subscriptions').delete().eq('id', subscription.id);
        } else {
          console.warn('A browser offer notification failed:', statusCode || 'unknown status');
        }
      }
    }
    const { error: updateError } = await admin.from('offer_push_events').update({ state: 'sent', sent_count: sent, processed_at: new Date().toISOString() }).eq('id', eventId);
    if (updateError) throw updateError;
    return Response.json({ state: 'sent', sent_count: sent }, { headers: corsHeaders });
  } catch (error) {
    console.error('Offer push processing failed:', error instanceof Error ? error.message : 'unknown error');
    return Response.json({ error: 'Offer push processing failed' }, { status: 500, headers: corsHeaders });
  }
});
