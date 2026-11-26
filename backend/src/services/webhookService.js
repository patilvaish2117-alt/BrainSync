import crypto from 'crypto';
import { db } from '../config/db.js';

/**
 * Deliver payload to a single webhook endpoint with retry support
 */
const deliverToWebhook = async (webhook, payload, maxRetries = 3) => {
  const payloadString = JSON.stringify(payload);
  const signature = crypto
    .createHmac('sha256', webhook.secret)
    .update(payloadString)
    .digest('hex');

  let attempt = 1;
  let success = false;
  let responseStatus = null;
  let responseBody = null;
  let errorMessage = null;

  while (attempt <= maxRetries && !success) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 6000);

    try {
      const response = await fetch(webhook.url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'User-Agent': 'BrainSync-Webhook-Dispatcher/1.0',
          'X-BrainSync-Signature': `sha256=${signature}`,
          'X-BrainSync-Event': payload.event,
          'X-BrainSync-Delivery': payload.id,
          'X-BrainSync-Timestamp': payload.timestamp,
        },
        body: payloadString,
        signal: controller.signal,
      });

      clearTimeout(timeoutId);
      responseStatus = response.status;
      const text = await response.text();
      responseBody = text.substring(0, 1000); // Record first 1000 chars

      if (response.ok) {
        success = true;
      } else {
        errorMessage = `HTTP error ${response.status}: ${response.statusText}`;
      }
    } catch (err) {
      clearTimeout(timeoutId);
      errorMessage = err.name === 'AbortError' ? 'Webhook delivery timed out (6s)' : err.message;
    }

    if (!success && attempt < maxRetries) {
      // Exponential backoff: 500ms, 1500ms
      const delayMs = attempt * 500;
      await new Promise((r) => setTimeout(r, delayMs));
      attempt++;
    } else {
      break;
    }
  }

  // Record delivery attempt in audit ledger
  const deliveryRecord = db.table('webhook_deliveries').insert({
    webhook_id: webhook.id,
    event: payload.event,
    payload,
    response_status: responseStatus,
    response_body: responseBody,
    attempt,
    success,
    error_message: errorMessage,
  });

  return deliveryRecord;
};

/**
 * Dispatches an event to all subscribed webhooks
 */
export const dispatchWebhookEvent = async (event, data) => {
  try {
    const webhooks = db.table('webhooks').find((w) => w.is_active);
    const subscribers = webhooks.filter(
      (w) => w.events && (w.events.includes(event) || w.events.includes('*'))
    );

    if (subscribers.length === 0) return [];

    const payload = {
      id: `evt-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`,
      event,
      timestamp: new Date().toISOString(),
      data,
    };

    // Asynchronously dispatch to subscribers without blocking caller
    const deliveryPromises = subscribers.map((webhook) =>
      deliverToWebhook(webhook, payload).catch((err) => {
        console.error(`Failed webhook delivery to ${webhook.url}:`, err.message);
      })
    );

    return await Promise.all(deliveryPromises);
  } catch (err) {
    console.error('Webhook event dispatch error:', err);
    return [];
  }
};

/**
 * Test a specific webhook by sending a ping event
 */
export const testWebhook = async (webhookId) => {
  const webhook = db.table('webhooks').findById(webhookId);
  if (!webhook) {
    throw new Error('Webhook not found.');
  }

  const testPayload = {
    id: `ping-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`,
    event: 'ping',
    timestamp: new Date().toISOString(),
    data: {
      message: 'BrainSync Webhook Test Ping',
      url: webhook.url,
      subscribedEvents: webhook.events,
    },
  };

  return await deliverToWebhook(webhook, testPayload, 1);
};

/**
 * Verifies an incoming HMAC signature
 */
export const verifyWebhookSignature = (payloadString, signatureHeader, secret) => {
  if (!signatureHeader || !secret) return false;
  const expectedSignature = 'sha256=' + crypto.createHmac('sha256', secret).update(payloadString).digest('hex');
  return crypto.timingSafeEqual(Buffer.from(signatureHeader), Buffer.from(expectedSignature));
};

export default {
  dispatchWebhookEvent,
  testWebhook,
  verifyWebhookSignature,
};
