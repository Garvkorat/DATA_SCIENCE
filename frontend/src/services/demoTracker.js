import { submitWebsiteActivity } from "./activityService.js";

function makeId() {
 if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID();
 return `demo_${Date.now()}_${Math.random().toString(16).slice(2)}`;
}

function getOrCreate(storage, key) {
 try {
  let value = storage.getItem(key);
  if (!value) { value = makeId(); storage.setItem(key, value); }
  return value;
 } catch {
  return makeId();
 }
}

export async function trackDemoEvent(eventType, page, companyId = "") {
 const visitorId = getOrCreate(window.localStorage, "marketpulse_demo_visitor");
 const sessionId = getOrCreate(window.sessionStorage, "marketpulse_demo_session");
 const payload = {
  visitorId,
  sessionId,
  eventType,
  page,
  idempotencyKey: makeId(),
  occurredAt: new Date().toISOString()
 };
 if (companyId.trim()) payload.companyId = companyId.trim();
 return submitWebsiteActivity(payload);
}
