import { useEffect, useState } from "react";
import { Link, Route, Routes } from "react-router-dom";
import { getApiHealth } from "./services/apiClient.js";
function HomePage() {
 const [health, setHealth] = useState({ loading: true, data: null, error: "" });
 useEffect(() => { getApiHealth().then(data => setHealth({ loading: false, data, error: "" })).catch(() => setHealth({ loading: false, data: null, error: "Cannot reach backend. Check API and MongoDB." })); }, []);
 return <main className="container"><p className="eyebrow">B2B SALES & MARKETING INTELLIGENCE</p><h1>MarketPulse</h1><p className="intro">A foundation for company accounts, leads, buying signals and sales performance.</p><section className="status-card" aria-live="polite"><h2>Phase 1 connection check</h2>{health.loading && <p>Checking API...</p>}{health.error && <p className="error">{health.error}</p>}{health.data && <><p className="success">{health.data.message}</p><p>API: {health.data.data.status}</p><p>Database: {health.data.data.database}</p></>}</section><p className="note">This is the project foundation. Business modules will be added in later phases.</p><Link to="/about">About this foundation</Link></main>;
}
function AboutPage() { return <main className="container"><p className="eyebrow">PROJECT FOUNDATION</p><h1>About Phase 1</h1><p className="intro">React routing and backend API communication are configured.</p><Link to="/">Back home</Link></main>; }
export default function App() { return <Routes><Route path="/" element={<HomePage />} /><Route path="/about" element={<AboutPage />} /><Route path="*" element={<main className="container"><h1>Page not found</h1><Link to="/">Go home</Link></main>} /></Routes>; }
