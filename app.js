/* Enhanced Appointment Booking System with Bootstrap UI */

const storageKey = 'appointments-v1';
const clientsKey = 'clients-v1';
const appointmentForm = document.getElementById('booking-form');
const submitBtn = document.getElementById('submitBtn');
const resetBtn = document.getElementById('resetBtn');
const appointmentsTable = document.querySelector('#appointmentsTable tbody');
const statusFilter = document.getElementById('statusFilter');
const searchInput = document.getElementById('searchInput');
const viewMode = document.getElementById('viewMode');
const exportBtn = document.getElementById('exportBtn');
const importBtn = document.getElementById('importBtn');
const importFile = document.getElementById('importFile');
const listView = document.getElementById('list-view');
const calendarView = document.getElementById('calendar-view');
const dashboardView = document.getElementById('dashboard-view');
const calendarGrid = document.getElementById('calendarGrid');
const toastElem = document.getElementById('toast');
const toastMessage = document.getElementById('toastMessage');
const formTitle = document.getElementById('form-title');
const isRecurring = document.getElementById('isRecurring');

// Client management elements
const clientSelect = document.getElementById('clientSelect');
const newClientToggle = document.getElementById('newClientToggle');
const newClientFields = document.getElementById('newClientFields');
const addClientBtn = document.getElementById('addClientBtn');
const clientNameInput = document.getElementById('clientName');
const contactEmailInput = document.getElementById('contactEmail');

// Dashboard elements
const totalAppointments = document.getElementById('totalAppointments');
const confirmedAppointments = document.getElementById('confirmedAppointments');
const pendingAppointments = document.getElementById('pendingAppointments');
const cancelledAppointments = document.getElementById('cancelledAppointments');
const upcomingList = document.getElementById('upcomingList');

let appointments = [];
let clients = [];
let editId = null;

class Client {
  constructor({id, name, email, phone, notes, createdAt}) {
    this.id = id || crypto.randomUUID();
    this.name = name;
    this.email = email;
    this.phone = phone || '';
    this.notes = notes || '';
    this.createdAt = createdAt || new Date().toISOString();
  }

  toJSON() {
    return {
      id: this.id,
      name: this.name,
      email: this.email,
      phone: this.phone,
      notes: this.notes,
      createdAt: this.createdAt
    };
  }
}

class Appointment {
  constructor({id, clientId, clientName, contactEmail, serviceType, date, time, duration, status, notes, createdAt, updatedAt, isRecurring = false, recurringId = null}) {
    this.id = id || crypto.randomUUID();
    this.clientId = clientId;
    this.clientName = clientName;
    this.contactEmail = contactEmail;
    this.serviceType = serviceType;
    this.date = date;
    this.time = time;
    this.duration = duration;
    this.status = status;
    this.notes = notes;
    this.createdAt = createdAt || new Date().toISOString();
    this.updatedAt = updatedAt || this.createdAt;
    this.isRecurring = isRecurring;
    this.recurringId = recurringId || (isRecurring ? this.id : null);
  }

  getEndTime() {
    const [hours, minutes] = this.time.split(':').map(Number);
    const startInMinutes = hours*60 + minutes;
    const end = new Date();
    end.setHours(0, startInMinutes + Number(this.duration), 0, 0);
    return `${String(end.getHours()).padStart(2, '0')}:${String(end.getMinutes()).padStart(2, '0')}`;
  }

  conflictsWith(other) {
    if (this.id === other.id) return false;
    if (this.date !== other.date) return false;

    const startA = timeToMinutes(this.time);
    const endA = startA + Number(this.duration);
    const startB = timeToMinutes(other.time);
    const endB = startB + Number(other.duration);
    return startA < endB && startB < endA;
  }

  toJSON() {
    return {
      id: this.id,
      clientId: this.clientId,
      clientName: this.clientName,
      contactEmail: this.contactEmail,
      serviceType: this.serviceType,
      date: this.date,
      time: this.time,
      duration: this.duration,
      status: this.status,
      notes: this.notes,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt,
      isRecurring: this.isRecurring,
      recurringId: this.recurringId
    };
  }
}

function timeToMinutes(val) {
  const [h, m] = val.split(':').map(Number);
  return h*60 + m;
}

function showToast(message, type = 'primary') {
  toastMessage.textContent = message;
  toastElem.className = `toast align-items-center text-white bg-${type} border-0 position-fixed bottom-0 end-0 m-3`;
  const bsToast = new bootstrap.Toast(toastElem);
  bsToast.show();
}

function loadData() {
  try {
    const raw = localStorage.getItem(storageKey);
    appointments = raw ? JSON.parse(raw).map(obj => new Appointment(obj)) : [];
  } catch (error) {
    appointments = [];
    console.error('Could not parse data', error);
  }

  try {
    const clientsRaw = localStorage.getItem(clientsKey);
    clients = clientsRaw ? JSON.parse(clientsRaw).map(obj => new Client(obj)) : generateRandomClients();
    if (!clientsRaw) saveClientsData(); // Save the generated clients
  } catch (error) {
    clients = generateRandomClients();
    console.error('Could not parse clients data', error);
  }
}

function saveData() {
  localStorage.setItem(storageKey, JSON.stringify(appointments));
}

function saveClientsData() {
  localStorage.setItem(clientsKey, JSON.stringify(clients));
}

function generateRandomClients() {
  const firstNames = ['John', 'Jane', 'Michael', 'Sarah', 'David', 'Emma', 'James', 'Lisa', 'Robert', 'Maria', 'William', 'Anna', 'Richard', 'Jennifer', 'Charles'];
  const lastNames = ['Smith', 'Johnson', 'Williams', 'Brown', 'Jones', 'Garcia', 'Miller', 'Davis', 'Rodriguez', 'Martinez', 'Hernandez', 'Lopez', 'Gonzalez', 'Wilson', 'Anderson'];
  const domains = ['gmail.com', 'yahoo.com', 'hotmail.com', 'outlook.com', 'icloud.com'];

  const generatedClients = [];
  for (let i = 0; i < 15; i++) {
    const firstName = firstNames[Math.floor(Math.random() * firstNames.length)];
    const lastName = lastNames[Math.floor(Math.random() * lastNames.length)];
    const name = `${firstName} ${lastName}`;
    const email = `${firstName.toLowerCase()}.${lastName.toLowerCase()}@${domains[Math.floor(Math.random() * domains.length)]}`;
    const phone = `(${Math.floor(Math.random() * 900) + 100})-${Math.floor(Math.random() * 900) + 100}-${Math.floor(Math.random() * 9000) + 1000}`;

    generatedClients.push(new Client({
      name: name,
      email: email,
      phone: phone,
      notes: `Client since ${new Date(Date.now() - Math.random() * 365 * 24 * 60 * 60 * 1000).toLocaleDateString()}`
    }));
  }

  return generatedClients;
}

function populateClientSelect() {
  clientSelect.innerHTML = '<option value="">Select existing client</option>';
  clients.sort((a, b) => a.name.localeCompare(b.name)).forEach(client => {
    const option = document.createElement('option');
    option.value = client.id;
    option.textContent = `${client.name} (${client.email})`;
    clientSelect.appendChild(option);
  });
}

function addNewClient(name, email, phone = '', notes = '') {
  const newClient = new Client({ name, email, phone, notes });
  clients.push(newClient);
  saveClientsData();
  populateClientSelect();
  return newClient;
}

function getClientById(id) {
  return clients.find(client => client.id === id);
}

function getFilteredAppointments() {
  const search = searchInput.value.trim().toLowerCase();
  const status = statusFilter.value;

  return appointments
    .filter((a) => status === 'all' || a.status === status)
    .filter((a) => {
      if (!search) return true;
      return [a.clientName, a.contactEmail, a.serviceType, a.date, a.time, a.notes]
        .join(' ').toLowerCase().includes(search);
    })
    .sort((a, b) => new Date(`${a.date}T${a.time}`) - new Date(`${b.date}T${b.time}`));
}

function renderTable() {
  const list = getFilteredAppointments();
  appointmentsTable.innerHTML = '';

  if (!list.length) {
    appointmentsTable.innerHTML = `<tr><td colspan="7" class="text-center text-muted py-4">No appointments found.</td></tr>`;
    return;
  }

  for (const [index, appointment] of list.entries()) {
    const row = document.createElement('tr');
    row.innerHTML = `
      <td>${index + 1}</td>
      <td>${appointment.date}</td>
      <td>${appointment.time} - ${appointment.getEndTime()}</td>
      <td>
        <strong>${escapeHtml(appointment.clientName)}</strong><br>
        <small class="text-muted">${escapeHtml(appointment.contactEmail)}</small>
      </td>
      <td>${escapeHtml(appointment.serviceType)}</td>
      <td><span class="status-pill status-${appointment.status.toLowerCase()}">${appointment.status}</span></td>
      <td>
        <div class="btn-group btn-group-sm">
          <button class="btn btn-outline-primary edit-btn" data-id="${appointment.id}" title="Edit">
            <i class="bi bi-pencil"></i>
          </button>
          <button class="btn btn-outline-info notify-btn" data-id="${appointment.id}" title="Send Notification">
            <i class="bi bi-bell"></i>
          </button>
          <button class="btn btn-outline-danger delete-btn" data-id="${appointment.id}" title="Delete">
            <i class="bi bi-trash"></i>
          </button>
          ${appointment.isRecurring ? '<button class="btn btn-outline-info recurring-btn" data-id="' + appointment.id + '" title="View Series"><i class="bi bi-repeat"></i></button>' : ''}
        </div>
      </td>
    `;
    appointmentsTable.appendChild(row);
  }
}

function renderCalendar() {
  const days = [];
  const now = new Date();

  // Start from today instead of Sunday
  for (let i = 0; i < 7; i++) {
    const d = new Date(now);
    d.setDate(now.getDate() + i);
    d.setHours(0,0,0,0);
    days.push(d);
  }

  calendarGrid.innerHTML = '';
  const filtered = getFilteredAppointments();

  for (const d of days) {
    const key = d.toISOString().split('T')[0];
    const dayAppointments = filtered.filter(a => a.date === key);

    const cell = document.createElement('div');
    cell.className = 'calendar-cell';

    cell.innerHTML = `<h3>${d.toLocaleDateString(undefined, {weekday:'short', month:'short', day:'numeric'})}</h3>`;

    if (!dayAppointments.length) {
      cell.insertAdjacentHTML('beforeend', '<p class="text-muted mb-0">No bookings</p>');
    }

    dayAppointments
      .sort((a,b) => timeToMinutes(a.time) - timeToMinutes(b.time))
      .forEach((appointment) => {
        const chip = document.createElement('div');
        chip.className = `event-chip ${appointment.status.toLowerCase()}`;
        chip.innerHTML = `<strong>${appointment.time}</strong> ${escapeHtml(appointment.clientName)}<br><small>${escapeHtml(appointment.serviceType)}</small>`;
        chip.addEventListener('click', () => startEdit(appointment.id));
        cell.appendChild(chip);
      });

    calendarGrid.appendChild(cell);
  }
}

function renderDashboard() {
  const all = appointments;
  const confirmed = all.filter(a => a.status === 'Confirmed').length;
  const pending = all.filter(a => a.status === 'Pending').length;
  const cancelled = all.filter(a => a.status === 'Cancelled').length;

  totalAppointments.textContent = all.length;
  confirmedAppointments.textContent = confirmed;
  pendingAppointments.textContent = pending;
  cancelledAppointments.textContent = cancelled;

  // Upcoming appointments
  const now = new Date();
  const nextWeek = new Date(now);
  nextWeek.setDate(now.getDate() + 7);

  const upcoming = all
    .filter(a => {
      const apptDate = new Date(a.date);
      return apptDate >= now && apptDate <= nextWeek && a.status !== 'Cancelled';
    })
    .sort((a, b) => new Date(`${a.date}T${a.time}`) - new Date(`${b.date}T${b.time}`))
    .slice(0, 5);

  upcomingList.innerHTML = '';
  if (!upcoming.length) {
    upcomingList.innerHTML = '<li class="list-group-item text-muted">No upcoming appointments</li>';
  } else {
    upcoming.forEach(appt => {
      const item = document.createElement('li');
      item.className = 'list-group-item d-flex justify-content-between align-items-center';
      item.innerHTML = `
        <div>
          <strong>${escapeHtml(appt.clientName)}</strong> - ${escapeHtml(appt.serviceType)}
          <br><small class="text-muted">${appt.date} at ${appt.time}</small>
        </div>
        <span class="badge bg-${appt.status === 'Confirmed' ? 'success' : 'warning'}">${appt.status}</span>
      `;
      upcomingList.appendChild(item);
    });
  }
}

function updateMode() {
  listView.classList.add('d-none');
  calendarView.classList.add('d-none');
  dashboardView.classList.add('d-none');

  if (viewMode.value === 'calendar') {
    calendarView.classList.remove('d-none');
    renderCalendar();
  } else if (viewMode.value === 'dashboard') {
    dashboardView.classList.remove('d-none');
    renderDashboard();
  } else {
    listView.classList.remove('d-none');
  }
}

function escapeHtml(text) {
  const element = document.createElement('div');
  element.textContent = text;
  return element.innerHTML;
}

function loadForm(appointment) {
  // If appointment has a clientId, select that client
  if (appointment.clientId) {
    clientSelect.value = appointment.clientId;
    newClientToggle.checked = false;
    toggleNewClientFields();
    // Populate fields from selected client
    const client = getClientById(appointment.clientId);
    if (client) {
      clientNameInput.value = client.name;
      contactEmailInput.value = client.email;
    }
  } else {
    // For legacy appointments without clientId
    clientSelect.value = '';
    newClientToggle.checked = true;
    toggleNewClientFields();
    clientNameInput.value = appointment.clientName;
    contactEmailInput.value = appointment.contactEmail;
  }

  document.getElementById('serviceType').value = appointment.serviceType;
  document.getElementById('date').value = appointment.date;
  document.getElementById('time').value = appointment.time;
  document.getElementById('duration').value = appointment.duration;
  document.getElementById('status').value = appointment.status;
  document.getElementById('notes').value = appointment.notes;
  document.getElementById('isRecurring').checked = appointment.isRecurring;
  editId = appointment.id;
  submitBtn.innerHTML = '<i class="bi bi-check-circle me-1"></i>Update Appointment';
  formTitle.innerHTML = '<i class="bi bi-pencil-square me-2"></i>Update Appointment';
}

function startEdit(id) {
  const appointment = appointments.find((a) => a.id === id);
  if (!appointment) return;
  loadForm(appointment);
  window.scrollTo({top: 0, behavior: 'smooth'});
}

function resetForm() {
  appointmentForm.reset();
  clientSelect.value = '';
  newClientToggle.checked = false;
  toggleNewClientFields();
  editId = null;
  submitBtn.innerHTML = '<i class="bi bi-check-circle me-1"></i>Save Appointment';
  formTitle.innerHTML = '<i class="bi bi-calendar-plus me-2"></i>Book New Appointment';
}

function createRecurringAppointments(baseAppointment) {
  const recurringAppointments = [];
  const baseDate = new Date(baseAppointment.date);

  // Create 4 weekly appointments
  for (let i = 0; i < 4; i++) {
    const newDate = new Date(baseDate);
    newDate.setDate(baseDate.getDate() + (i * 7));

    const recurringAppt = new Appointment({
      ...baseAppointment.toJSON(),
      id: crypto.randomUUID(),
      date: newDate.toISOString().split('T')[0],
      recurringId: baseAppointment.id,
      isRecurring: true
    });

    recurringAppointments.push(recurringAppt);
  }

  return recurringAppointments;
}

function checkConflict(candidate) {
  const hasConflict = appointments.some((a) => candidate.conflictsWith(a));
  if (!hasConflict) return null;

  const located = appointments.find((other) => candidate.conflictsWith(other));
  return `Conflict: appointment with ${located.clientName} at ${located.date} ${located.time} already exists.`;
}

function handleAddOrUpdate(event) {
  event.preventDefault();

  let clientId = null;
  let clientName = '';
  let contactEmail = '';

  // Handle client selection/creation
  if (newClientToggle.checked) {
    // New client
    clientName = document.getElementById('clientName').value.trim();
    contactEmail = document.getElementById('contactEmail').value.trim();

    if (!clientName || !contactEmail) {
      showToast('Client name and email are required.', 'danger');
      return;
    }

    // Check if client already exists
    const existingClient = clients.find(c => c.email.toLowerCase() === contactEmail.toLowerCase());
    if (existingClient) {
      clientId = existingClient.id;
      showToast('Client already exists, using existing client data.', 'warning');
    } else {
      // Add new client
      const newClient = addNewClient(clientName, contactEmail);
      clientId = newClient.id;
      showToast('New client added successfully.', 'success');
    }
  } else {
    // Existing client
    clientId = clientSelect.value;
    if (!clientId) {
      showToast('Please select an existing client or add a new one.', 'danger');
      return;
    }
    const selectedClient = getClientById(clientId);
    if (!selectedClient) {
      showToast('Selected client not found.', 'danger');
      return;
    }
    clientName = selectedClient.name;
    contactEmail = selectedClient.email;
  }

  const data = {
    id: editId,
    clientId: clientId,
    clientName: clientName,
    contactEmail: contactEmail,
    serviceType: document.getElementById('serviceType').value,
    date: document.getElementById('date').value,
    time: document.getElementById('time').value,
    duration: document.getElementById('duration').value,
    status: document.getElementById('status').value,
    notes: document.getElementById('notes').value.trim(),
    isRecurring: document.getElementById('isRecurring').checked,
    updatedAt: new Date().toISOString(),
  };

  if (!data.serviceType || !data.date || !data.time || !data.duration) {
    showToast('All required fields are mandatory.', 'danger');
    return;
  }

  if (new Date(`${data.date}T${data.time}`) < new Date(new Date().toISOString().slice(0,16))) {
    showToast('Cannot schedule in the past.', 'danger');
    return;
  }

  const candidate = new Appointment(data);
  const conflictMessage = checkConflict(candidate);
  if (conflictMessage) {
    showToast(conflictMessage, 'danger');
    return;
  }

  if (editId) {
    const index = appointments.findIndex((a) => a.id === editId);
    if (index >= 0) {
      appointments[index] = candidate;
      showToast('Appointment updated successfully.', 'success');
    }
  } else {
    appointments.push(candidate);

    // Handle recurring appointments
    if (data.isRecurring) {
      const recurringAppts = createRecurringAppointments(candidate);
      appointments.push(...recurringAppts);
      showToast('Recurring appointment series created successfully.', 'success');
    } else {
      showToast('Appointment booked successfully.', 'success');
    }
  }

  saveData();
  resetForm();
  renderTable();
  if (viewMode.value === 'calendar') renderCalendar();
  if (viewMode.value === 'dashboard') renderDashboard();

  // Show notification for the appointment
  const action = editId ? 'updated' : 'created';
  showAppointmentNotification(candidate, action);
}

function handleTableAction(e) {
  const target = e.target.closest('button');
  if (!target) return;

  const id = target.dataset.id;
  if (target.classList.contains('edit-btn')) {
    startEdit(id);
  } else if (target.classList.contains('notify-btn')) {
    const appointment = appointments.find((a) => a.id === id);
    if (appointment) {
      showAppointmentNotification(appointment, 'notified');
    }
  } else if (target.classList.contains('delete-btn')) {
    const action = confirm('Cancel this appointment? This is permanent.');
    if (!action) return;
    appointments = appointments.filter((a) => a.id !== id);
    saveData();
    renderTable();
    if (viewMode.value === 'calendar') renderCalendar();
    if (viewMode.value === 'dashboard') renderDashboard();
    showToast('Appointment deleted.', 'success');
  } else if (target.classList.contains('recurring-btn')) {
    const series = appointments.filter(a => a.recurringId === id || a.id === id);
    alert(`Recurring series: ${series.length} appointments\n${series.map(a => `${a.date} ${a.time}`).join('\n')}`);
  }
}

function exportData() {
  const dataStr = JSON.stringify(appointments.map(a => a.toJSON()), null, 2);
  const dataBlob = new Blob([dataStr], {type: 'application/json'});
  const url = URL.createObjectURL(dataBlob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `appointments-${new Date().toISOString().split('T')[0]}.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
  showToast('Data exported successfully.', 'success');
}

function importData() {
  const file = importFile.files[0];
  if (!file) {
    showToast('Please select a file to import.', 'warning');
    return;
  }

  const reader = new FileReader();
  reader.onload = (e) => {
    try {
      const importedData = JSON.parse(e.target.result);
      const newAppointments = importedData.map(obj => new Appointment(obj));

      // Check for conflicts
      const conflicts = [];
      for (const appt of newAppointments) {
        const conflict = checkConflict(appt);
        if (conflict) conflicts.push(conflict);
      }

      if (conflicts.length > 0) {
        showToast(`Import failed: ${conflicts.length} conflicts found.`, 'danger');
        return;
      }

      appointments.push(...newAppointments);
      saveData();
      renderTable();
      if (viewMode.value === 'calendar') renderCalendar();
      if (viewMode.value === 'dashboard') renderDashboard();
      showToast(`Imported ${newAppointments.length} appointments successfully.`, 'success');

      // Close modal
      bootstrap.Modal.getInstance(document.getElementById('importModal')).hide();
      importFile.value = '';
    } catch (error) {
      showToast('Invalid file format.', 'danger');
    }
  };
  reader.readAsText(file);
}

function showAppointmentNotification(appointment, action = 'created') {
  const modal = new bootstrap.Modal(document.getElementById('notificationModal'));
  const header = document.getElementById('notificationHeader');
  const title = document.getElementById('notificationTitle');
  const alert = document.getElementById('notificationAlert');
  const message = document.getElementById('notificationMessage');

  // Update modal appearance based on status
  header.className = 'modal-header';
  alert.className = 'alert';

  switch(appointment.status) {
    case 'Confirmed':
      header.classList.add('bg-success', 'text-white');
      alert.classList.add('alert-success');
      title.innerHTML = '<i class="bi bi-check-circle-fill me-2"></i>Appointment Confirmed!';
      message.textContent = `Great news! Your appointment has been confirmed.`;
      break;
    case 'Pending':
      header.classList.add('bg-warning', 'text-dark');
      alert.classList.add('alert-warning');
      title.innerHTML = '<i class="bi bi-clock-fill me-2"></i>Appointment Pending';
      message.textContent = `Your appointment request has been received and is pending confirmation.`;
      break;
    case 'Cancelled':
      header.classList.add('bg-danger', 'text-white');
      alert.classList.add('alert-danger');
      title.innerHTML = '<i class="bi bi-x-circle-fill me-2"></i>Appointment Cancelled';
      message.textContent = `We're sorry, but your appointment has been cancelled.`;
      break;
    default:
      header.classList.add('bg-primary', 'text-white');
      alert.classList.add('alert-primary');
      title.innerHTML = '<i class="bi bi-calendar-plus me-2"></i>Appointment Update';
      message.textContent = `Your appointment has been ${action}.`;
  }

  // Fill appointment details
  document.getElementById('notifyClientName').textContent = appointment.clientName;
  document.getElementById('notifyClientEmail').textContent = appointment.contactEmail;
  document.getElementById('notifyServiceType').textContent = appointment.serviceType;
  document.getElementById('notifyDateTime').textContent = `${appointment.date} at ${appointment.time} (${appointment.duration} minutes)`;
  document.getElementById('notifyStatus').textContent = appointment.status;
  document.getElementById('notifyStatus').className = `status-pill status-${appointment.status.toLowerCase()}`;

  const notesSection = document.getElementById('notifyNotesSection');
  if (appointment.notes && appointment.notes.trim()) {
    document.getElementById('notifyNotes').textContent = appointment.notes;
    notesSection.style.display = 'block';
  } else {
    notesSection.style.display = 'none';
  }

  // Store current appointment for notification actions
  window.currentNotificationAppointment = appointment;

  modal.show();
}

function generateEmailContent(appointment) {
  const subject = `Appointment ${appointment.status}: ${appointment.serviceType}`;
  const body = `Dear ${appointment.clientName},

Your appointment details:

Service: ${appointment.serviceType}
Date: ${appointment.date}
Time: ${appointment.time}
Duration: ${appointment.duration} minutes
Status: ${appointment.status}

${appointment.notes ? `Notes: ${appointment.notes}\n\n` : ''}

${appointment.status === 'Confirmed' ?
  'Your appointment has been confirmed. Please arrive 10 minutes early.' :
  appointment.status === 'Pending' ?
  'Your appointment request is pending confirmation. We will contact you soon.' :
  'Your appointment has been cancelled. Please contact us to reschedule.'
}

Best regards,
AppointmentHub Team`;

  return { subject, body };
}

function sendEmailNotification() {
  const appointment = window.currentNotificationAppointment;
  if (!appointment) return;

  const { subject, body } = generateEmailContent(appointment);
  const mailtoLink = `mailto:${appointment.contactEmail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

  window.open(mailtoLink, '_blank');
  showToast('Email client opened with appointment details.', 'info');
}

function printAppointmentNotification() {
  const appointment = window.currentNotificationAppointment;
  if (!appointment) return;

  const printWindow = window.open('', '_blank');
  const { subject, body } = generateEmailContent(appointment);

  printWindow.document.write(`
    <!DOCTYPE html>
    <html>
    <head>
      <title>${subject}</title>
      <style>
        body { font-family: Arial, sans-serif; margin: 40px; }
        .header { border-bottom: 2px solid #007bff; padding-bottom: 20px; margin-bottom: 30px; }
        .details { background: #f8f9fa; padding: 20px; border-radius: 5px; }
        .status { display: inline-block; padding: 5px 15px; border-radius: 20px; color: white; font-weight: bold; }
        .status-confirmed { background: #28a745; }
        .status-pending { background: #ffc107; color: #000; }
        .status-cancelled { background: #dc3545; }
      </style>
    </head>
    <body>
      <div class="header">
        <h1>AppointmentHub</h1>
        <h2>${subject}</h2>
      </div>

      <div class="details">
        <h3>Appointment Details</h3>
        <p><strong>Client:</strong> ${appointment.clientName}</p>
        <p><strong>Email:</strong> ${appointment.contactEmail}</p>
        <p><strong>Service:</strong> ${appointment.serviceType}</p>
        <p><strong>Date:</strong> ${appointment.date}</p>
        <p><strong>Time:</strong> ${appointment.time}</p>
        <p><strong>Duration:</strong> ${appointment.duration} minutes</p>
        <p><strong>Status:</strong> <span class="status status-${appointment.status.toLowerCase()}">${appointment.status}</span></p>
        ${appointment.notes ? `<p><strong>Notes:</strong> ${appointment.notes}</p>` : ''}
      </div>

      <div style="margin-top: 30px; padding: 20px; background: #e9ecef; border-radius: 5px;">
        <p><strong>Important:</strong> ${
          appointment.status === 'Confirmed' ?
          'Please arrive 10 minutes early for your appointment.' :
          appointment.status === 'Pending' ?
          'Your appointment request is pending confirmation. We will contact you soon.' :
          'Your appointment has been cancelled. Please contact us to reschedule.'
        }</p>
      </div>
    </body>
    </html>
  `);

  printWindow.document.close();
  printWindow.print();
}

async function copyAppointmentDetails() {
  const appointment = window.currentNotificationAppointment;
  if (!appointment) return;

  const details = `Appointment Details:
Client: ${appointment.clientName}
Email: ${appointment.contactEmail}
Service: ${appointment.serviceType}
Date: ${appointment.date}
Time: ${appointment.time}
Duration: ${appointment.duration} minutes
Status: ${appointment.status}
${appointment.notes ? `Notes: ${appointment.notes}` : ''}`;

  try {
    await navigator.clipboard.writeText(details);
    showToast('Appointment details copied to clipboard!', 'success');
  } catch (err) {
    // Fallback for older browsers
    const textArea = document.createElement('textarea');
    textArea.value = details;
    document.body.appendChild(textArea);
    textArea.select();
    document.execCommand('copy');
    document.body.removeChild(textArea);
    showToast('Appointment details copied to clipboard!', 'success');
  }
}

function generateSMSTemplate() {
  const appointment = window.currentNotificationAppointment;
  if (!appointment) return;

  const smsTemplates = {
    'Confirmed': `Hi ${appointment.clientName}, your ${appointment.serviceType} appointment on ${appointment.date} at ${appointment.time} has been confirmed. Please arrive 10 minutes early.`,
    'Pending': `Hi ${appointment.clientName}, your ${appointment.serviceType} appointment request for ${appointment.date} at ${appointment.time} is pending confirmation. We'll update you soon.`,
    'Cancelled': `Hi ${appointment.clientName}, we're sorry but your ${appointment.serviceType} appointment on ${appointment.date} at ${appointment.time} has been cancelled. Please contact us to reschedule.`
  };

  const template = smsTemplates[appointment.status] || `Appointment update: ${appointment.serviceType} on ${appointment.date} at ${appointment.time} - Status: ${appointment.status}`;

  copyAppointmentDetails(); // Also copy full details
  showToast('SMS template copied! Use your phone to send the message.', 'info');

  // Show SMS template in a toast
  setTimeout(() => {
    showToast(`SMS: ${template.substring(0, 50)}...`, 'info');
  }, 1000);
}

function toggleNewClientFields() {
  if (newClientToggle.checked) {
    newClientFields.classList.remove('d-none');
    clientSelect.disabled = true;
    clientSelect.value = '';
  } else {
    newClientFields.classList.add('d-none');
    clientSelect.disabled = false;
    // Clear new client fields
    clientNameInput.value = '';
    contactEmailInput.value = '';
  }
}

function handleClientSelectChange() {
  const selectedClientId = clientSelect.value;
  if (selectedClientId) {
    const client = getClientById(selectedClientId);
    if (client) {
      clientNameInput.value = client.name;
      contactEmailInput.value = client.email;
    }
  } else {
    clientNameInput.value = '';
    contactEmailInput.value = '';
  }
}

function handleAddClient() {
  const name = document.getElementById('newClientName').value.trim();
  const email = document.getElementById('newClientEmail').value.trim();
  const phone = document.getElementById('newClientPhone').value.trim();
  const notes = document.getElementById('newClientNotes').value.trim();

  if (!name || !email) {
    showToast('Name and email are required.', 'danger');
    return;
  }

  // Check if client already exists
  const existingClient = clients.find(c => c.email.toLowerCase() === email.toLowerCase());
  if (existingClient) {
    showToast('Client with this email already exists.', 'warning');
    return;
  }

  addNewClient(name, email, phone, notes);
  showToast('Client added successfully.', 'success');

  // Clear form
  document.getElementById('newClientName').value = '';
  document.getElementById('newClientEmail').value = '';
  document.getElementById('newClientPhone').value = '';
  document.getElementById('newClientNotes').value = '';

  // Close modal
  bootstrap.Modal.getInstance(document.getElementById('addClientModal')).hide();
}

function attachEvents() {
  appointmentForm.addEventListener('submit', handleAddOrUpdate);
  resetBtn.addEventListener('click', resetForm);
  statusFilter.addEventListener('change', () => { renderTable(); if(viewMode.value==='calendar') renderCalendar(); });
  searchInput.addEventListener('input', () => { renderTable(); if(viewMode.value==='calendar') renderCalendar(); });
  viewMode.addEventListener('change', updateMode);
  exportBtn.addEventListener('click', exportData);
  importBtn.addEventListener('click', importData);
  appointmentsTable.closest('table').addEventListener('click', handleTableAction);

  // Client management events
  newClientToggle.addEventListener('change', toggleNewClientFields);
  clientSelect.addEventListener('change', handleClientSelectChange);
  addClientBtn.addEventListener('click', handleAddClient);

  // Notification events
  document.getElementById('emailNotificationBtn').addEventListener('click', sendEmailNotification);
  document.getElementById('printNotificationBtn').addEventListener('click', printAppointmentNotification);
  document.getElementById('copyNotificationBtn').addEventListener('click', copyAppointmentDetails);
  document.getElementById('smsNotificationBtn').addEventListener('click', generateSMSTemplate);
  document.getElementById('sendNotificationBtn').addEventListener('click', () => {
    showToast('Notification sent successfully!', 'success');
    bootstrap.Modal.getInstance(document.getElementById('notificationModal')).hide();
  });
}

function init() {
  loadData();
  populateClientSelect();
  attachEvents();
  renderTable();
  updateMode();
  showToast('Enhanced appointment system loaded. Features: client management, recurring bookings, export/import, dashboard analytics.');
}

init();
