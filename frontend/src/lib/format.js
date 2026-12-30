const MONTHS = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];

// "2026-12-29 14:30:00" menjadi "29 Des 2026, 14:30"
export function formatDate(value) {
  if (!value) return "-";
  const [date, time] = value.split(" ");
  const [year, month, day] = date.split("-");
  const text = `${Number(day)} ${MONTHS[month - 1]} ${year}`;
  return time ? `${text}, ${time.slice(0, 5)}` : text;
}

export const STATUS = {
  expected: "Waiting For Check In",
  checked_in: "Checked In",
  on_survey: "On Survey",
  surveyed: "Completed Survey",
  in_yard: "Completed In",
  released: "Completed Out",
};

export const RELEASE_STATUS = {
  waiting: "Waiting For Check In",
  checked_in: "Checked In",
  on_survey: "On Survey",
  surveyed: "Completed Survey",
  completed: "Completed Out",
};

export const METHODS = { cash: "Tunai", transfer: "Transfer" };

export const formatMoney = (value) => `Rp ${Number(value).toLocaleString("id-ID")}`;

// "2026-12" menjadi "Des 26"
export const monthName = (value) => `${MONTHS[value.slice(5) - 1]} ${value.slice(2, 4)}`;

// Format YYYY-MM-DD sesuai jam komputer, untuk input type="date"
export function daysAgo(days) {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return date.toLocaleDateString("sv-SE");
}

export const today = () => daysAgo(0);
