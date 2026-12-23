require("dotenv").config();
const express = require("express");
const cors = require("cors");
const mysql = require("mysql2/promise");

const app = express();
const PORT = Number(process.env.PORT) || 3001;

const allowedOrigins = (
  process.env.CORS_ORIGINS ||
  "http://localhost:3000,http://127.0.0.1:5500,http://localhost:5173"
)
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error("Origin not allowed by CORS"));
    },
  })
);

app.use(express.json());

const pool = mysql.createPool({
  host: process.env.DB_HOST || "localhost",
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "",
  database: process.env.DB_NAME || "cuts_and_kicks",
  allowPublicKeyRetrieval: true,
  waitForConnections: true,
  connectionLimit: 10,
  ssl:
    process.env.DB_SSL === "true"
      ? { rejectUnauthorized: false }
      : undefined,
});

app.get("/api/health", async (_req, res) => {
  try {
    await pool.query("SELECT 1");
    res.json({ ok: true });
  } catch (err) {
    console.error("DB health error:", err);
    res.status(500).json({ ok: false, error: err.message });
  }
});

app.get("/api/chair-bookings/availability", async (req, res) => {
  const { date, barber = "Any Available Barber" } = req.query;
  if (!date) return res.status(400).json({ error: "date is required" });

  try {
    const [rows] = await pool.query(
      `SELECT booking_time FROM chair_bookings
       WHERE booking_date = ?
         AND (barber = ? OR barber = 'Any Available Barber' OR ? = 'Any Available Barber')`,
      [date, barber, barber]
    );
    res.json({ bookedTimes: rows.map((r) => r.booking_time) });
  } catch (err) {
    console.error("Chair availability error:", err);
    res.status(500).json({ error: "Failed to load chair availability" });
  }
});

app.post("/api/chair-bookings", async (req, res) => {
  const { clientName, clientPhone, barber, service, bookingDate, bookingTime } = req.body;
  if (!clientName || !clientPhone || !service || !bookingDate || !bookingTime) {
    return res.status(400).json({ error: "Missing required chair booking fields" });
  }

  try {
    const [result] = await pool.query(
      `INSERT INTO chair_bookings
        (client_name, client_phone, barber, service, booking_date, booking_time)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [clientName, clientPhone, barber || "Any Available Barber", service, bookingDate, bookingTime]
    );
    res.status(201).json({ id: result.insertId, status: "saved" });
  } catch (err) {
    if (err.code === "ER_DUP_ENTRY") {
      return res.status(409).json({ error: "That chair slot is already booked" });
    }
    console.error("Chair booking insert error:", err);
    res.status(500).json({ error: "Failed to save chair booking" });
  }
});

app.get("/api/home-call-bookings/availability", async (req, res) => {
  const { date } = req.query;
  if (!date) return res.status(400).json({ error: "date is required" });

  try {
    const [rows] = await pool.query(
      "SELECT booking_time FROM home_call_bookings WHERE booking_date = ?",
      [date]
    );
    res.json({ bookedTimes: rows.map((r) => r.booking_time) });
  } catch (err) {
    console.error("Home-call availability error:", err);
    res.status(500).json({ error: "Failed to load home-call availability" });
  }
});

app.post("/api/home-call-bookings", async (req, res) => {
  const { clientName, clientPhone, location, service, bookingDate, bookingTime, notes } = req.body;
  if (!clientName || !clientPhone || !location || !service || !bookingDate || !bookingTime) {
    return res.status(400).json({ error: "Missing required home-call fields" });
  }

  try {
    const [result] = await pool.query(
      `INSERT INTO home_call_bookings
        (client_name, client_phone, location_details, service, booking_date, booking_time, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [clientName, clientPhone, location, service, bookingDate, bookingTime, notes || null]
    );
    res.status(201).json({ id: result.insertId, status: "saved" });
  } catch (err) {
    if (err.code === "ER_DUP_ENTRY") {
      return res.status(409).json({ error: "That home-call slot is already booked" });
    }
    console.error("Home-call insert error:", err);
    res.status(500).json({ error: "Failed to save home-call booking" });
  }
});

app.listen(PORT, () => {
  console.log(`API running on port ${PORT}`);
});