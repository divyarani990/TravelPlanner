import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import "./style.css";

const API = "http://localhost:5000/api";
function App() {
  const [trip, setTrip] = useState(null);
  const [error, setError] = useState("");
  const [chat, setChat] = useState("");
  const [chatReply, setChatReply] = useState("");
  const [tripForm, setTripForm] = useState({ title: "My Adventure", startDate: "", endDate: "", budgetLimit: 1000 });
  const [destinationForm, setDestinationForm] = useState({ name: "", address: "", rating: 4, notes: "", date: "" });
  const [activityForm, setActivityForm] = useState({ title: "", time: "09:00", estimatedCost: 0, notes: "" });
  const [selectedDestination, setSelectedDestination] = useState("");

  async function request(url, options = {}) {
    const response = await fetch(API + url, { headers: { "Content-Type": "application/json" }, ...options });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || "Request failed");
    return data;
  }
  async function loadTrip() {
    try { setTrip(await request("/trips")); } catch (e) { setError(e.message); }
  }
  useEffect(() => { loadTrip(); }, []);

  async function createTrip(e) {
    e.preventDefault();
    try { setTrip(await request("/trips", { method: "POST", body: JSON.stringify(tripForm) })); setError(""); }
    catch (e) { setError(e.message); }
  }
  async function addDestination(e) {
    e.preventDefault();
    if (!trip?._id) return;
    try {
      const updated = await request(`/trips/${trip._id}/destinations`, { method: "POST", body: JSON.stringify(destinationForm) });
      setTrip(updated); setDestinationForm({ name: "", address: "", rating: 4, notes: "", date: "" }); setError("");
    } catch (e) { setError(e.message); }
  }
  async function addActivity(e) {
    e.preventDefault();
    if (!trip?._id || !selectedDestination) return;
    try {
      const updated = await request(`/trips/${trip._id}/destinations/${selectedDestination}/activities`, { method: "POST", body: JSON.stringify(activityForm) });
      setTrip(updated); setActivityForm({ title: "", time: "09:00", estimatedCost: 0, notes: "" }); setError("");
    } catch (e) { setError(e.message); }
  }
  async function updateActual(activityId, value) {
    try {
      setTrip(await request(`/trips/${trip._id}/activities/${activityId}/actual`, { method: "PATCH", body: JSON.stringify({ actualCost: Number(value) }) }));
    } catch (e) { setError(e.message); }
  }
  async function askBot(e) {
    e.preventDefault();
    try { const result = await request("/chat", { method: "POST", body: JSON.stringify({ message: chat }) }); setChatReply(result.reply); }
    catch (e) { setError(e.message); }
  }

  const budget = trip?.budget || { estimated: 0, actual: 0, remaining: 0, spentPercent: 0 };
  const mapQuery = encodeURIComponent(trip?.destinations?.map(d => d.name).join(" ") || "travel destination");
  const activities = (trip?.destinations || []).flatMap(d => d.activities.map(a => ({ ...a, destinationName: d.name })))
    .sort((a, b) => (a.time || "").localeCompare(b.time || ""));

  return <main className="app">
    <header className="hero">
      <div><span className="eyebrow">YOUR NEXT ADVENTURE</span><h1>WanderPlan <span>✦</span></h1><p>Plan less. Explore more.</p></div>
      <div className="hero-mark">✈</div>
    </header>

    <section className="budget panel">
      <div className="section-top"><div><h2>Trip budget</h2><p>Budget vs. actual spending</p></div><strong className="currency">₹{budget.actual} <small>/ ₹{trip?.budgetLimit || 0}</small></strong></div>
      <div className="progress"><div style={{ width: `${Math.min(100, budget.spentPercent)}%` }} /></div>
      <div className="budget-stats"><span>Estimated: ₹{budget.estimated}</span><span>Actual: ₹{budget.actual}</span><span className={budget.remaining < 0 ? "danger" : ""}>Remaining: ₹{budget.remaining}</span></div>
    </section>

    {error && <div className="error">{error}</div>}
    <div className="columns">
      <section className="panel">
        <h2>✦ Create your trip</h2>
        <form onSubmit={createTrip} className="form">
          <input placeholder="Trip name" value={tripForm.title} onChange={e=>setTripForm({...tripForm,title:e.target.value})} required/>
          <div className="two"><label>Start date<input type="date" value={tripForm.startDate} onChange={e=>setTripForm({...tripForm,startDate:e.target.value})}/></label><label>End date<input type="date" value={tripForm.endDate} onChange={e=>setTripForm({...tripForm,endDate:e.target.value})}/></label></div>
          <label>Total budget (₹)<input type="number" min="0" value={tripForm.budgetLimit} onChange={e=>setTripForm({...tripForm,budgetLimit:e.target.value})}/></label>
          <button>Create trip</button>
        </form>
      </section>
      <section className="panel">
        <h2>＋ Add a destination</h2>
        <form onSubmit={addDestination} className="form">
          <input placeholder="Place name (e.g. Jaipur)" value={destinationForm.name} onChange={e=>setDestinationForm({...destinationForm,name:e.target.value})} required/>
          <input placeholder="Address / area" value={destinationForm.address} onChange={e=>setDestinationForm({...destinationForm,address:e.target.value})}/>
          <div className="two"><label>Visit date<input type="date" value={destinationForm.date} onChange={e=>setDestinationForm({...destinationForm,date:e.target.value})}/></label><label>Rating (0–5)<input type="number" min="0" max="5" step=".1" value={destinationForm.rating} onChange={e=>setDestinationForm({...destinationForm,rating:e.target.value})}/></label></div>
          <textarea placeholder="Your notes about this place" value={destinationForm.notes} onChange={e=>setDestinationForm({...destinationForm,notes:e.target.value})}/>
          <button disabled={!trip}>Add destination</button>
        </form>
      </section>
    </div>

    <section className="panel">
      <div className="section-top"><div><h2>Destination cards</h2><p>Your saved places and notes</p></div><span className="count">{trip?.destinations?.length || 0} places</span></div>
      <div className="destination-grid">
        {(trip?.destinations || []).map(d=><article className="destination-card" key={d._id}>
          <div className="destination-icon">📍</div><div><h3>{d.name}</h3><p>{d.address}</p><div className="rating">★ {d.rating || "—"}</div>{d.date && <small>{d.date}</small>}<p className="notes">{d.notes}</p></div>
        </article>)}
        {!trip?.destinations?.length && <p className="muted">Create a trip, then add your first destination.</p>}
      </div>
    </section>

    <div className="columns">
      <section className="panel">
        <h2>🗓 Add timeline activity</h2>
        <form onSubmit={addActivity} className="form">
          <select value={selectedDestination} onChange={e=>setSelectedDestination(e.target.value)} required><option value="">Choose destination</option>{(trip?.destinations || []).map(d=><option key={d._id} value={d._id}>{d.name}</option>)}</select>
          <input placeholder="Activity (e.g. Visit Amber Fort)" value={activityForm.title} onChange={e=>setActivityForm({...activityForm,title:e.target.value})} required/>
          <div className="two"><label>Time<input type="time" value={activityForm.time} onChange={e=>setActivityForm({...activityForm,time:e.target.value})}/></label><label>Estimated cost (₹)<input type="number" min="0" value={activityForm.estimatedCost} onChange={e=>setActivityForm({...activityForm,estimatedCost:e.target.value})}/></label></div>
          <textarea placeholder="Activity notes" value={activityForm.notes} onChange={e=>setActivityForm({...activityForm,notes:e.target.value})}/>
          <button disabled={!trip || !selectedDestination}>Add activity</button>
        </form>
      </section>
      <section className="panel">
        <h2>🧭 Map view</h2>
        <p className="muted">View your saved destinations on Google Maps.</p>
        <iframe title="Trip map" className="map" loading="lazy" src={`https://www.google.com/maps?q=${mapQuery}&output=embed`}/>
        <a className="map-link" target="_blank" rel="noreferrer" href={`https://www.google.com/maps/search/?api=1&query=${mapQuery}`}>Open in Google Maps ↗</a>
      </section>
    </div>

    <section className="panel">
      <div className="section-top"><div><h2>Itinerary timeline</h2><p>Activities in chronological order</p></div></div>
      <div className="timeline">
        {activities.map(a=><div className="timeline-item" key={a._id}><div className="time">{a.time}</div><div className="timeline-dot"/><div className="activity"><h3>{a.title}</h3><p>{a.destinationName} {a.notes && `• ${a.notes}`}</p><div className="cost-row"><span>Estimated ₹{a.estimatedCost}</span><label>Actual ₹ <input type="number" min="0" value={a.actualCost} onChange={e=>updateActual(a._id,e.target.value)}/></label></div></div></div>)}
        {!activities.length && <p className="muted">Add activities to build your day-by-day itinerary.</p>}
      </div>
    </section>

    <section className="panel chatbot">
      <div><span className="eyebrow">TRAVEL CHATBOT</span><h2>Need a little travel inspiration?</h2><p>Ask for a day itinerary or a packing checklist.</p></div>
      <form onSubmit={askBot} className="chat-form"><input placeholder="e.g. Plan my day or what should I pack?" value={chat} onChange={e=>setChat(e.target.value)} required/><button>Ask</button></form>
      {chatReply && <div className="chat-reply">✦ {chatReply}</div>}
    </section>
    <footer>WanderPlan • Make memories, not just plans</footer>
  </main>;
}
createRoot(document.getElementById("root")).render(<App />);
