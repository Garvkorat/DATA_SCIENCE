import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { trackDemoEvent } from "../services/demoTracker.js";

const trackedPages = { home: "homepage_visit", product: "product_page_visit", pricing: "pricing_page_visit" };

export default function DemoWebsite() {
 const [page, setPage] = useState("home");
 const [companyId, setCompanyId] = useState("");
 const [notice, setNotice] = useState("");
 const [busy, setBusy] = useState(false);
 const initialTracked = useRef(false);

 async function send(eventType, eventPage) {
  setNotice("");
  try {
   const result = await trackDemoEvent(eventType, eventPage, companyId);
   const repeated = result.repeatedVisitRecorded ? " A repeated-visit signal was also recorded." : "";
   setNotice(result.duplicate ? "This event was already processed." : `Event recorded successfully.${repeated}`);
  } catch (error) {
   setNotice(error.response?.data?.message || "The tracker could not submit this event. Check that the API is running.");
  }
 }

 useEffect(() => {
  if (!initialTracked.current) {
   initialTracked.current = true;
   void send("homepage_visit", "home");
  }
 // The initial homepage event is intentionally sent once per mounted demo page.
 // eslint-disable-next-line react-hooks/exhaustive-deps
 }, []);

 function navigate(nextPage) {
  setPage(nextPage);
  const eventType = trackedPages[nextPage];
  if (eventType) void send(eventType, nextPage);
  else setNotice("");
 }

 async function downloadBrochure() {
  setBusy(true);
  await send("brochure_download", "brochure");
  const content = "MarketPulse Demo Brochure\n\nA demonstration B2B sales and marketing intelligence platform.";
  const url = URL.createObjectURL(new Blob([content], { type: "text/plain" }));
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = "marketpulse-demo-brochure.txt";
  anchor.click();
  URL.revokeObjectURL(url);
  setBusy(false);
 }

 async function submitContact(event) {
  event.preventDefault();
  setBusy(true);
  await send("contact_form_submission", "contact");
  setBusy(false);
 }

 return <main className="demo-site">
  <header className="demo-header"><div><p className="eyebrow">DEMO ERP WEBSITE</p><h1>Northstar ERP</h1></div><nav aria-label="Demo website navigation">
   {["home", "product", "pricing", "about", "contact"].map(item => <button key={item} className={page === item ? "demo-nav-active" : "demo-nav"} onClick={() => navigate(item)}>{item[0].toUpperCase() + item.slice(1)}</button>)}
  </nav></header>
  <section className="demo-association">
   <label>Optional demo company ObjectId
    <input value={companyId} onChange={event => setCompanyId(event.target.value)} placeholder="Paste a test company ID (optional)" />
   </label>
   <small>Association is simulated for this educational demo. Do not enter personal data. An ID does not prove the visitor belongs to that company.</small>
  </section>
  {notice && <p className="demo-notice" role="status" aria-live="polite">{notice}</p>}
  <section className="demo-hero">
   {page === "home" && <><p className="eyebrow">BUSINESS OPERATIONS, SIMPLIFIED</p><h2>Run your business from one clear workspace.</h2><p>Explore the demo product, compare plans, or download a brochure. Selected actions are sent to MarketPulse as pseudonymous demo events.</p><button onClick={() => navigate("product")}>Explore product</button></>}
   {page === "product" && <><p className="eyebrow">PRODUCT</p><h2>One workspace for your operations.</h2><p>Manage customer records, sales workflows, reporting and team collaboration in a single demo environment.</p><button onClick={() => navigate("pricing")}>View pricing</button></>}
   {page === "pricing" && <><p className="eyebrow">PRICING</p><h2>Choose a plan that fits your team.</h2><p>Explore the pricing page to generate a pricing_page_visit event. The backend assigns the configured +20 points.</p><button onClick={() => navigate("contact")}>Contact sales</button></>}
   {page === "about" && <><p className="eyebrow">ABOUT NORTHSTAR</p><h2>A demonstration business website.</h2><p>This site is intentionally simulated. It does not identify real visitors or submit data to an actual sales team.</p></>}
   {page === "contact" && <><p className="eyebrow">CONTACT</p><h2>Request a product conversation.</h2><p>This demo form does not collect your name, email address or message. Submitting it records only a contact_form_submission event.</p><form onSubmit={submitContact}><button disabled={busy}>{busy ? "Submitting…" : "Submit demo enquiry"}</button></form></>}
  </section>
  <section className="demo-actions"><article><h3>Product brochure</h3><p>Download a small sample brochure to create a brochure_download event.</p><button className="secondary-button" disabled={busy} onClick={downloadBrochure}>Download brochure</button></article><article><h3>Tracking information</h3><p>Only event type, page, random visitor/session IDs, a deduplication key and an optional simulated company reference are sent.</p><Link to="/activities">View saved activity history</Link></article></section>
  <footer className="demo-footer"><Link to="/">MarketPulse home</Link><span>Demo environment · No real visitor identity verification</span></footer>
 </main>;
}
