// format.js: how dates and labels are shown to people.
// Intl is built into every browser, so no date library is needed (D-078).

const dateFormat = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
const dateTimeFormat = new Intl.DateTimeFormat('en-IN', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
});

export const formatDate = (iso) => dateFormat.format(new Date(iso)); // "8 Dec 2026"
export const formatDateTime = (iso) => dateTimeFormat.format(new Date(iso)); // "8 Dec 2026, 2:30 pm"

// "Samsung Galaxy S21" (the device type is shown separately)
export const deviceName = (device) => `${device.brand} ${device.model}`;
