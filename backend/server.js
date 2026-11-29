import express from "express";
import cors from "cors";
import mongoose from "mongoose";
import dotenv from "dotenv";
import Trip from "./models/Trip.js";

dotenv.config();
const app = express();
app.use(cors());
app.use(express.json());

app.get("/api/health", (_req, res) => res.json({ status: "ok" }));

// Server calculates budget totals from activity costs.
function budgetSummary(trip) {
  const activities = trip.destinations.flatMap(d => d.activities);
  const estimated = activities.reduce((sum, a) => sum + Number(a.estimatedCost || 0), 0);
  const actual = activities.reduce((sum, a) => sum + Number(a.actualCost || 0), 0);
  const spentPercent = estimated > 0 ? Math.min(100, Math.round((actual / estimated) * 100)) : 0;
  return { estimated, actual, remaining: estimated - actual, spentPercent };
}

app.get("/api/trips", async (_req, res) => {
  try {
    const trip = await Trip.findOne().sort({ createdAt: -1 });
    if (!trip) return res.json(null);
    res.json({ ...trip.toObject(), budget: budgetSummary(trip) });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

app.post("/api/trips", async (req, res) => {
  try {
    const trip = await Trip.create({
      title: req.body.title || "My Adventure",
      startDate: req.body.startDate || "",
      endDate: req.body.endDate || "",
      budgetLimit: Number(req.body.budgetLimit || 0),
      destinations: []
    });
    res.status(201).json({ ...trip.toObject(), budget: budgetSummary(trip) });
  } catch (err) { res.status(400).json({ message: err.message }); }
});

app.post("/api/trips/:tripId/destinations", async (req, res) => {
  try {
    const { name, address, rating, notes, date } = req.body;
    if (!name?.trim()) return res.status(400).json({ message: "Destination name is required" });
    const trip = await Trip.findById(req.params.tripId);
    if (!trip) return res.status(404).json({ message: "Trip not found" });
    trip.destinations.push({ name, address: address || name, rating: Number(rating || 0), notes: notes || "", date: date || "", activities: [] });
    await trip.save();
    res.status(201).json({ ...trip.toObject(), budget: budgetSummary(trip) });
  } catch (err) { res.status(400).json({ message: err.message }); }
});

app.post("/api/trips/:tripId/destinations/:destinationId/activities", async (req, res) => {
  try {
    const { title, time, estimatedCost, actualCost, notes } = req.body;
    if (!title?.trim()) return res.status(400).json({ message: "Activity title is required" });
    const trip = await Trip.findById(req.params.tripId);
    if (!trip) return res.status(404).json({ message: "Trip not found" });
    const destination = trip.destinations.id(req.params.destinationId);
    if (!destination) return res.status(404).json({ message: "Destination not found" });
    destination.activities.push({ title, time: time || "09:00", estimatedCost: Math.max(0, Number(estimatedCost || 0)), actualCost: Math.max(0, Number(actualCost || 0)), notes: notes || "" });
    await trip.save();
    res.status(201).json({ ...trip.toObject(), budget: budgetSummary(trip) });
  } catch (err) { res.status(400).json({ message: err.message }); }
});

app.patch("/api/trips/:tripId/activities/:activityId/actual", async (req, res) => {
  try {
    const actual = Number(req.body.actualCost);
    if (!Number.isFinite(actual) || actual < 0) return res.status(400).json({ message: "Actual cost must be a non-negative number" });
    const trip = await Trip.findById(req.params.tripId);
    if (!trip) return res.status(404).json({ message: "Trip not found" });
    let activity = null;
    for (const destination of trip.destinations) {
      activity = destination.activities.id(req.params.activityId);
      if (activity) break;
    }
    if (!activity) return res.status(404).json({ message: "Activity not found" });
    activity.actualCost = actual;
    await trip.save();
    res.json({ ...trip.toObject(), budget: budgetSummary(trip) });
  } catch (err) { res.status(400).json({ message: err.message }); }
});

// Chatbot capability 1: simple itinerary suggestions.
// Capability 2: packing checklist / travel Q&A.
app.post("/api/chat", (req, res) => {
  const message = String(req.body.message || "").toLowerCase();
  let reply;
  if (message.includes("itinerary") || message.includes("plan") || message.includes("day")) {
    reply = "Suggested day: 9:00 AM breakfast, 10:00 AM visit your first attraction, 1:00 PM lunch, 3:00 PM explore a nearby place, 6:00 PM sunset or local market. Keep travel time between activities.";
  } else if (message.includes("pack") || message.includes("packing")) {
    reply = "Packing checklist: ID/passport, tickets, phone and charger, power bank, medicines, comfortable shoes, weather-appropriate clothes, toiletries, water bottle and any required travel documents.";
  } else {
    reply = "I can help with a day itinerary or packing checklist. Try asking: 'Plan my day' or 'What should I pack?'";
  }
  res.json({ reply });
});

const PORT = process.env.PORT || 5000;
mongoose.connect(process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/travelplanner")
  .then(() => app.listen(PORT, () => console.log(`API running at http://localhost:${PORT}`)))
  .catch(err => { console.error("MongoDB connection failed:", err.message); process.exit(1); });
