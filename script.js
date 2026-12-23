const API_BASE = "cuts-kicks-production.up.railway.app";
const WHATSAPP_NUMBER = "254729156827";

const DEFAULT_SLOTS = [
  "08:30 AM", "09:30 AM", "10:30 AM", "11:30 AM",
  "12:30 PM", "02:00 PM", "03:00 PM", "04:00 PM",
  "05:00 PM", "06:00 PM", "07:00 PM"
];

const floatingWhatsApp = document.getElementById("floatingWhatsApp");
if (floatingWhatsApp) {
  floatingWhatsApp.href = `https://wa.me/${254729156827}?text=${encodeURIComponent(
    "Hello Cuts and Kicks! I would like to inquire about your services."
  )}`;
}

const menuToggle = document.getElementById("menuToggle");
const navLinks = document.getElementById("navLinks");
menuToggle?.addEventListener("click", () => navLinks?.classList.toggle("open"));

function formatDateISO(year, month, day) {
  return `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

function setStatus(el, msg, type = "") {
  if (!el) return;
  el.textContent = msg;
  el.className = `form-status${type ? ` is-${type}` : ""}`;
}

function createBookingCalendar(config) {
  const daysEl = document.getElementById(config.daysId);
  const monthLabelEl = document.getElementById(config.monthLabelId);
  const prevBtn = document.getElementById(config.prevBtnId);
  const nextBtn = document.getElementById(config.nextBtnId);
  const dateInput = document.getElementById(config.dateInputId);
  const timeInput = document.getElementById(config.timeInputId);
  const slotsContainer = document.getElementById(config.slotsContainerId);
  const slotsLabel = document.getElementById(config.slotsLabelId);
  const barberSelect = config.barberSelectId ? document.getElementById(config.barberSelectId) : null;

  const now = new Date();
  const todayISO = formatDateISO(now.getFullYear(), now.getMonth(), now.getDate());
  let viewYear = now.getFullYear();
  let viewMonth = now.getMonth();
  let selectedDateISO = todayISO;
  let remoteBookedSet = new Set();

  function getLocalMap() {
    try {
      return JSON.parse(localStorage.getItem(config.storageKey) || "{}");
    } catch {
      return {};
    }
  }

  function saveLocal(dateStr, time, barber = "DEFAULT") {
    const map = getLocalMap();
    const key = barberSelect ? `${dateStr}|${barber}` : dateStr;
    map[key] = map[key] || [];
    if (!map[key].includes(time)) map[key].push(time);
    localStorage.setItem(config.storageKey, JSON.stringify(map));
  }

  function getTakenSet(dateStr) {
    const map = getLocalMap();
    const taken = new Set(remoteBookedSet);
    if (barberSelect) {
      const barber = barberSelect.value;
      (map[`${dateStr}|Any Available Barber`] || []).forEach((t) => taken.add(t));
      (map[`${dateStr}|${barber}`] || []).forEach((t) => taken.add(t));
    } else {
      (map[dateStr] || []).forEach((t) => taken.add(t));
    }
    return taken;
  }

  async function fetchAvailability(dateStr) {
    if (!config.availabilityUrl) return;
    try {
      const params = new URLSearchParams({ date: dateStr });
      if (barberSelect) params.set("barber", barberSelect.value);
      const res = await fetch(`${config.availabilityUrl}?${params.toString()}`);
      if (!res.ok) return;
      const data = await res.json();
      remoteBookedSet = new Set(data.bookedTimes || []);
    } catch {
      // Local fallback stays usable if API is offline
    }
  }

  function renderSlots() {
    if (!slotsContainer || !timeInput || !slotsLabel) return;
    slotsContainer.innerHTML = "";
    timeInput.value = "";

    const taken = getTakenSet(selectedDateISO);
    const freeCount = DEFAULT_SLOTS.filter((s) => !taken.has(s)).length;
    slotsLabel.textContent = `Free Times on ${selectedDateISO} (${freeCount} open)`;

    DEFAULT_SLOTS.forEach((slot) => {
      const isFree = !taken.has(slot);
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "slot-btn";
      btn.textContent = isFree ? slot : `${slot} (Booked)`;
      btn.disabled = !isFree;
      if (isFree) {
        btn.addEventListener("click", () => {
          slotsContainer.querySelectorAll(".slot-btn").forEach((b) => b.classList.remove("active"));
          btn.classList.add("active");
          timeInput.value = slot;
        });
      }
      slotsContainer.appendChild(btn);
    });
  }

  function renderCalendar() {
    if (!daysEl || !monthLabelEl || !dateInput) return;
    daysEl.innerHTML = "";

    const first = new Date(viewYear, viewMonth, 1);
    const last = new Date(viewYear, viewMonth + 1, 0);
    monthLabelEl.textContent = first.toLocaleDateString("en-US", { month: "long", year: "numeric" });

    for (let i = 0; i < first.getDay(); i++) {
      daysEl.appendChild(document.createElement("span"));
    }

    for (let day = 1; day <= last.getDate(); day++) {
      const iso = formatDateISO(viewYear, viewMonth, day);
      const dayDate = new Date(viewYear, viewMonth, day);
      const isPast = iso < todayISO;
      const isSunday = dayDate.getDay() === 0;

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "cal-day" + (iso === selectedDateISO ? " selected" : "");
      btn.textContent = day;
      btn.disabled = isPast || isSunday;

      if (!btn.disabled) {
        btn.addEventListener("click", async () => {
          selectedDateISO = iso;
          dateInput.value = iso;
          await fetchAvailability(iso);
          renderCalendar();
        });
      }
      daysEl.appendChild(btn);
    }

    dateInput.value = selectedDateISO;
    renderSlots();
  }

  prevBtn?.addEventListener("click", async () => {
    viewMonth--;
    if (viewMonth < 0) { viewMonth = 11; viewYear--; }
    await fetchAvailability(selectedDateISO);
    renderCalendar();
  });

  nextBtn?.addEventListener("click", async () => {
    viewMonth++;
    if (viewMonth > 11) { viewMonth = 0; viewYear++; }
    await fetchAvailability(selectedDateISO);
    renderCalendar();
  });

  barberSelect?.addEventListener("change", async () => {
    await fetchAvailability(selectedDateISO);
    renderCalendar();
  });

  return {
    refresh: async () => {
      await fetchAvailability(selectedDateISO);
      renderCalendar();
    },
    saveLocal,
    getDate: () => dateInput?.value || "",
    getTime: () => timeInput?.value || ""
  };
}

const chairCalendar = createBookingCalendar({
  storageKey: "cnk_chair_bookings",
  daysId: "calendarDays",
  monthLabelId: "calendarMonthLabel",
  prevBtnId: "prevMonthBtn",
  nextBtnId: "nextMonthBtn",
  dateInputId: "bookingDate",
  timeInputId: "selectedTime",
  slotsContainerId: "timeSlots",
  slotsLabelId: "slotsLabel",
  barberSelectId: "bookingBarber",
  availabilityUrl: `${API_BASE}/api/chair-bookings/availability`
});

const homeCallCalendar = createBookingCalendar({
  storageKey: "cnk_home_call_bookings",
  daysId: "hcCalendarDays",
  monthLabelId: "hcCalendarMonthLabel",
  prevBtnId: "hcPrevMonthBtn",
  nextBtnId: "hcNextMonthBtn",
  dateInputId: "hcDate",
  timeInputId: "hcSelectedTime",
  slotsContainerId: "hcTimeSlots",
  slotsLabelId: "hcSlotsLabel",
  availabilityUrl: `${API_BASE}/api/home-call-bookings/availability`
});

async function postBooking(path, payload) {
  const res = await fetch(`${API_BASE}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
  return data;
}

const bookingForm = document.getElementById("bookingForm");
const bookingStatus = document.getElementById("bookingStatus");
bookingForm?.addEventListener("submit", async (e) => {
  e.preventDefault();

  const clientName = document.getElementById("clientName").value.trim();
  const clientPhone = document.getElementById("clientPhone").value.trim();
  const barber = document.getElementById("bookingBarber").value;
  const service = document.getElementById("bookingService").value;
  const bookingDate = chairCalendar.getDate();
  const bookingTime = chairCalendar.getTime();

  if (!bookingDate || !bookingTime) {
    setStatus(bookingStatus, "Select both a date and a time slot.", "error");
    return;
  }

  setStatus(bookingStatus, "Saving chair booking...");
  try {
    await postBooking("/api/chair-bookings", {
      clientName, clientPhone, barber, service, bookingDate, bookingTime
    });
  } catch (err) {
    setStatus(bookingStatus, `Database error: ${err.message}`, "error");
    return;
  }

  chairCalendar.saveLocal(bookingDate, bookingTime, barber);
  await chairCalendar.refresh();
  setStatus(bookingStatus, "Saved to chair_bookings. Opening WhatsApp...", "ok");

  const text =
    `*New Chair Booking - Cuts & Kicks*\n` +
    `Name: ${clientName}\nPhone: ${clientPhone}\nBarber: ${barber}\n` +
    `Service: ${service}\nDate: ${bookingDate}\nTime: ${bookingTime}`;
  window.open(`https://wa.me/${254729156827}?text=${encodeURIComponent(text)}`, "_blank");
  bookingForm.reset();
  await chairCalendar.refresh();
});

const homeCallForm = document.getElementById("homeCallForm");
const homeCallStatus = document.getElementById("homeCallStatus");
homeCallForm?.addEventListener("submit", async (e) => {
  e.preventDefault();

  const clientName = document.getElementById("hcName").value.trim();
  const clientPhone = document.getElementById("hcContact").value.trim();
  const location = document.getElementById("hcLocation").value.trim();
  const service = document.getElementById("hcService").value;
  const bookingDate = homeCallCalendar.getDate();
  const bookingTime = homeCallCalendar.getTime();
  const notes = document.getElementById("hcNotes").value.trim();

  if (!bookingDate || !bookingTime) {
    setStatus(homeCallStatus, "Select both a date and a time slot.", "error");
    return;
  }

  setStatus(homeCallStatus, "Saving in-house call...");
  try {
    await postBooking("/api/home-call-bookings", {
      clientName, clientPhone, location, service, bookingDate, bookingTime, notes
    });
  } catch (err) {
    setStatus(homeCallStatus, `Database error: ${err.message}`, "error");
    return;
  }

  homeCallCalendar.saveLocal(bookingDate, bookingTime);
  await homeCallCalendar.refresh();
  setStatus(homeCallStatus, "Saved to home_call_bookings. Opening WhatsApp...", "ok");

  const text =
    `*New In-House Call - Cuts & Kicks*\n` +
    `Name: ${clientName}\nContact: ${clientPhone}\nLocation: ${location}\n` +
    `Service: ${service}\nDate: ${bookingDate}\nTime: ${bookingTime}\nNotes: ${notes || "None"}`;
  window.open(`https://wa.me/${254729156827}?text=${encodeURIComponent(text)}`, "_blank");
  homeCallForm.reset();
  await homeCallCalendar.refresh();
});

document.addEventListener("DOMContentLoaded", async () => {
  await Promise.all([chairCalendar.refresh(), homeCallCalendar.refresh()]);
});