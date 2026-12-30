// Online payment through Stripe Checkout. Riders enter their card on Stripe's page, never on ours.
// Off until STRIPE_SECRET_KEY is set in Netlify; until then /agreement says the first week is paid at pick-up.
//
//   GET  /api/payment                 is online payment on, and is the launch offer still available?
//   POST /api/payment                 start a payment; returns the Stripe page to open
//   GET  /api/payment?session_id=...  has this payment gone through?
//   POST /api/stripe-webhook          Stripe calls this after each payment (event: checkout.session.completed)

const DAY = 24 * 60 * 60;
const HIRE_WEEKS = 16; // clause 1.2 of the agreement
const WEEKLY = 4900; // cents. Keep in step with the packages in site/agreement.html.
const LAUNCH = { id: 'melita-launch-offer', off: 2000, places: 5 };
const PACKAGES = { standard: {}, launch: { coupon: LAUNCH.id } };

export const config = {
  path: ['/api/payment', '/api/stripe-webhook'],
  rateLimit: { windowLimit: 40, windowSize: 60, aggregateBy: ['ip', 'domain'] }
};

async function stripe(method, path, params) {
  const res = await fetch('https://api.stripe.com/v1/' + path, {
    method,
    headers: {
      Authorization: 'Bearer ' + process.env.STRIPE_SECRET_KEY,
      'Stripe-Version': '2026-12-16.endive'
    },
    body: params && new URLSearchParams(params)
  });
  const data = await res.json();
  if (!res.ok) throw Object.assign(new Error(data.error?.message || 'Stripe error'), { code: data.error?.code });
  return data;
}

// Create a product or coupon the first time it is needed, so nothing has to be set up by hand in Stripe.
async function ensure(type, params) {
  try {
    return await stripe('GET', type + '/' + params.id);
  } catch (error) {
    if (error.code !== 'resource_missing') throw error;
  }
  try {
    return await stripe('POST', type, params);
  } catch (error) {
    if (error.code !== 'resource_already_exists') throw error; // two riders at the same moment
    return stripe('GET', type + '/' + params.id);
  }
}

const launchCoupon = () => ensure('coupons', {
  id: LAUNCH.id, name: 'Launch offer', amount_off: LAUNCH.off, currency: 'aud', duration: 'once', max_redemptions: LAUNCH.places
});

const sydneyToday = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Australia/Sydney' });

async function start(req) {
  const { package: name, pickUpDate, email, riderName, reference } = await req.json().catch(() => ({}));
  const chosen = Object.hasOwn(PACKAGES, name) && PACKAGES[name];
  // 01:00 UTC is late morning in Sydney all year, so the charge always lands on the right day.
  const pickUp = Date.parse(pickUpDate + 'T01:00:00Z') / 1000;
  const valid = chosen && /^\d{4}-\d\d-\d\d$/.test(pickUpDate) && pickUp && pickUpDate >= sydneyToday()
    && [email, riderName, reference].every((value) => typeof value === 'string' && value && value.length <= 200);
  if (!valid) return Response.json({ error: 'invalid' }, { status: 400 });

  if (chosen.coupon && !(await launchCoupon()).valid) return Response.json({ error: 'launch-full' }, { status: 409 });
  await ensure('products', { id: 'melita-first-week', name: 'E-bike hire: first week' });
  await ensure('products', { id: 'melita-weekly-hire', name: 'E-bike hire: weekly fee' });

  const secondWeek = pickUp + 7 * DAY;
  const chargeDay = new Date(secondWeek * 1000).toLocaleDateString('en-AU', { dateStyle: 'full', timeZone: 'UTC' });
  const site = new URL(req.url).origin;
  const details = { reference, rider: riderName, package: name, pick_up_date: pickUpDate };
  const params = {
    mode: 'subscription',
    submit_type: 'pay',
    locale: 'en-GB',
    'allowed_payment_method_types[0]': 'card',
    customer_email: email,
    client_reference_id: reference,
    success_url: site + '/payment?session_id={CHECKOUT_SESSION_ID}',
    cancel_url: site + '/payment',
    // Charged now.
    'line_items[0][quantity]': 1,
    'line_items[0][price_data][currency]': 'aud',
    'line_items[0][price_data][product]': 'melita-first-week',
    'line_items[0][price_data][unit_amount]': WEEKLY,
    // Charged weekly from 7 days after pick-up. Stripe calls the wait before that a trial.
    'line_items[1][quantity]': 1,
    'line_items[1][price_data][currency]': 'aud',
    'line_items[1][price_data][product]': 'melita-weekly-hire',
    'line_items[1][price_data][unit_amount]': WEEKLY,
    'line_items[1][price_data][recurring][interval]': 'week',
    'subscription_data[trial_end]': secondWeek,
    'subscription_data[description]': 'E-bike hire, agreement ' + reference,
    'custom_text[submit][message]': `Today you pay for your first week of hire only. Your card is then charged $${WEEKLY / 100} each week from ${chargeDay} until your hire ends.`
  };
  if (chosen.coupon) params['discounts[0][coupon]'] = chosen.coupon;
  for (const [key, value] of Object.entries(details)) {
    params[`metadata[${key}]`] = value;
    params[`subscription_data[metadata][${key}]`] = value;
  }
  return Response.json({ url: (await stripe('POST', 'checkout/sessions', params)).url });
}

// Look the payment up in Stripe and make sure weekly charges stop at the End Date. Safe to run twice.
// Checkout cannot set an end date itself, which is why the webhook is needed.
async function confirm(sessionId) {
  if (!/^cs_\w+$/.test(sessionId)) return false;
  const session = await stripe('GET', `checkout/sessions/${sessionId}?expand[]=subscription`);
  if (session.status !== 'complete' || session.payment_status !== 'paid') return false;
  const sub = session.subscription;
  if (sub && sub.status !== 'canceled' && !sub.cancel_at && !sub.metadata.end_date_set) {
    await stripe('POST', 'subscriptions/' + sub.id, {
      cancel_at: sub.trial_end + (HIRE_WEEKS - 1) * 7 * DAY,
      'metadata[end_date_set]': 'yes' // so a later change made by hand in Stripe is never overwritten
    });
  }
  return true;
}

export default async (req) => {
  const url = new URL(req.url);
  const ready = Boolean(process.env.STRIPE_SECRET_KEY);
  try {
    if (url.pathname === '/api/stripe-webhook') {
      if (req.method !== 'POST' || !ready) return new Response(null, { status: 404 });
      // Only the id is used, and everything else is read back from Stripe, so a forged call can do nothing.
      const event = await req.json().catch(() => ({}));
      if (event?.type === 'checkout.session.completed') await confirm(String(event.data?.object?.id));
      return new Response('ok');
    }
    if (req.method === 'POST') return ready ? await start(req) : Response.json({ error: 'off' }, { status: 503 });
    const sessionId = url.searchParams.get('session_id');
    if (sessionId) return Response.json({ paid: ready && await confirm(sessionId) });
    return Response.json({ ready, launchAvailable: !ready || (await launchCoupon()).valid });
  } catch (error) {
    console.error('Payment error:', error.code || '', error.message);
    return Response.json({ error: 'failed' }, { status: 502 }); // Stripe retries the webhook after an error
  }
};
