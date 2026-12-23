CREATE DATABASE IF NOT EXISTS cuts_and_kicks;
USE cuts_and_kicks;

CREATE TABLE IF NOT EXISTS chair_bookings (
  id INT AUTO_INCREMENT PRIMARY KEY,
  client_name VARCHAR(120) NOT NULL,
  client_phone VARCHAR(40) NOT NULL,
  barber VARCHAR(100) NOT NULL DEFAULT 'Any Available Barber',
  service VARCHAR(140) NOT NULL,
  booking_date DATE NOT NULL,
  booking_time VARCHAR(20) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_chair_slot (barber, booking_date, booking_time)
);

CREATE TABLE IF NOT EXISTS home_call_bookings (
  id INT AUTO_INCREMENT PRIMARY KEY,
  client_name VARCHAR(120) NOT NULL,
  client_phone VARCHAR(40) NOT NULL,
  location_details VARCHAR(255) NOT NULL,
  service VARCHAR(140) NOT NULL,
  booking_date DATE NOT NULL,
  booking_time VARCHAR(20) NOT NULL,
  notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_home_slot (booking_date, booking_time)
);
