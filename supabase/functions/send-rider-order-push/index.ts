import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-rider-push-secret',
};

Deno.serve(async (request) => {
  if (request.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (request.method !== 'POST') return Response.json({ error: 'Method not allowed' }, { status: 405, headers: corsHeaders });

  const expectedSecret = Deno.env.get('RIDER_PUSH_WEBHOOK_SECRET');
  if (!expectedSecret || request.headers.get('x-rider-push-secret') !== expectedSecret) {
    return Response.json({ error: 'Unauthorized' }, { status: 401, headers: corsHeaders });
  }

  try {
    const payload = await request.json();
    const offerId = payload?.record?.id;
    if (typeof offerId !== 'string') return Response.json({ error: 'Missing offer id' }, { status: 400, headers: corsHeaders });

    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    if (!supabaseUrl || !serviceRoleKey) throw new Error('Supabase server credentials are not configured');
    const admin = createClient(supabaseUrl, serviceRoleKey, { auth: { persistSession: false } });
    const { data: offer, error } = await admin
      .from('rider_order_offers')
      .update({ push_sent_at: new Date().toISOString() })
      .eq('id', offerId)
      .eq('state', 'offered')
      .is('push_sent_at', null)
      .gt('expires_at', new Date().toISOString())
      .select('id,rider_id,state,expires_at')
      .maybeSingle();
    if (error) throw error;
    if (!offer) {
      return Response.json({ sent: 0, skipped: true }, { headers: corsHeaders });
    }

    const { data: tokens, error: tokenError } = await admin.from('rider_push_tokens').select('token').eq('rider_id', offer.rider_id);
    if (tokenError) throw tokenError;
    if (!tokens?.length) return Response.json({ sent: 0, reason: 'Rider has no registered push token' }, { headers: corsHeaders });

    const messages = tokens.map(({ token }) => ({
      to: token,
      title: 'New delivery offer',
      body: 'A new delivery is waiting. Open Kora Rider to review it.',
      sound: 'default',
      priority: 'high',
      channelId: 'rider-orders',
      data: { type: 'rider-order-offer' },
    }));
    const pushResponse = await fetch('https://exp.host/--/api/v2/push/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(messages),
    });
    const result = await pushResponse.json();
    if (!pushResponse.ok) throw new Error(`Expo push request failed (${pushResponse.status})`);
    return Response.json({ sent: messages.length, result }, { headers: corsHeaders });
  } catch (error) {
    console.error('Rider offer push failed', error);
    return Response.json({ error: error instanceof Error ? error.message : 'Push delivery failed' }, { status: 500, headers: corsHeaders });
  }
});
