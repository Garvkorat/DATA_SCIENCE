import { submitWebsiteActivity } from "./activityService.js";

function makeId() {
 if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID();
 const bytes = new Uint8Array(16);
 globalThis.crypto?.getRandomValues?.(bytes);
 if (!bytes.some(Boolean)) for (let i = 0; i < bytes.length; i += 1) bytes[i] = Math.floor(Math.random() * 256);
 bytes[6] = (bytes[6] & 0x0f) | 0x40;
 bytes[8] = (bytes[8] & 0x3f) | 0x80;
 const hex = [...bytes].map(value => value.toString(16).padStart(2, "0")).join("");
 return `${hex.slice(0,8)}-${hex.slice(8,12)}-${hex.slice(12,16)}-${hex.slice(16,20)}-${hex.slice(20)}`;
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
