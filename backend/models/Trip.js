import mongoose from "mongoose";

const activitySchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  time: { type: String, default: "09:00" },
  estimatedCost: { type: Number, min: 0, default: 0 },
  actualCost: { type: Number, min: 0, default: 0 },
  notes: { type: String, default: "" }
}, { timestamps: true });

const destinationSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  address: { type: String, default: "" },
  rating: { type: Number, min: 0, max: 5, default: 0 },
  notes: { type: String, default: "" },
  date: { type: String, default: "" },
  activities: [activitySchema]
}, { timestamps: true });

const tripSchema = new mongoose.Schema({
  title: { type: String, default: "My Adventure" },
  startDate: String,
  endDate: String,
  budgetLimit: { type: Number, min: 0, default: 0 },
  destinations: [destinationSchema]
}, { timestamps: true });

export default mongoose.model("Trip", tripSchema);
