# WanderPlan — Travel Planner

A React + Express + MongoDB travel planner with destinations, itinerary activities, Google Maps search/embed, notes, ratings, budget tracking, and a travel chatbot.

## Run locally

### 1. Start MongoDB
Run MongoDB locally, or use a MongoDB Atlas connection string.

### 2. Backend
```bash
cd backend
npm install
copy .env.example .env
npm run dev
```
Set `MONGODB_URI` in `.env` if using Atlas. API runs at `http://localhost:5000`.

### 3. Frontend (new terminal)
```bash
cd frontend
npm install
npm run dev
```
Open the Vite URL shown in the terminal (usually `http://localhost:5173`).

## Features
- Create a trip with dates and total budget
- Add destinations with address, rating, date and personal notes
- Add timed activities with estimated cost and notes
- Enter actual costs; backend calculates estimated/actual/remaining totals and progress percentage
- Chronological activity timeline
- Google Maps embed and open-in-Maps link
- Chatbot: day itinerary suggestion and packing checklist

## API overview
- `GET /api/health`
- `GET /api/trips`
- `POST /api/trips`
- `POST /api/trips/:tripId/destinations`
- `POST /api/trips/:tripId/destinations/:destinationId/activities`
- `PATCH /api/trips/:tripId/activities/:activityId/actual`
- `POST /api/chat`

## Note about Google Maps
The current map uses Google Maps search/embed URLs and does not require a Maps JavaScript API key. For true draggable markers, Places autocomplete, and coordinates stored from Google Places, enable Maps JavaScript API + Places API in Google Cloud and add a restricted API key.
