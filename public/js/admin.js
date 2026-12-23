// Load Admin Dashboard Statistics

async function loadDashboardStats() {
    try {
        const response = await fetch('/api/admin/stats');

        if (!response.ok) {
            throw new Error('Failed to fetch dashboard statistics');
        }

        const stats = await response.json();

        document.getElementById('totalEvents').textContent = stats.totalEvents;
        document.getElementById('totalStudents').textContent = stats.totalStudents;
        document.getElementById('totalRegistrations').textContent = stats.totalRegistrations;

    } catch (error) {
        console.error('Error loading dashboard statistics:', error);
    }
}

// Load statistics when the page opens
loadDashboardStats();
// Load all events in the Admin Dashboard

async function loadAdminEvents() {

    const container = document.getElementById('adminEventsContainer');

    try {
        const response = await fetch('/api/admin/events');

        if (!response.ok) {
            throw new Error('Failed to fetch events');
        }

        const events = await response.json();

        // Display a message if there are no events
        if (events.length === 0) {
            container.innerHTML = '<p>No events available.</p>';
            return;
        }

        // Create the events table
        let tableHTML = `
            <table class="admin-events-table">
                <thead>
                    <tr>
                        <th>Event Name</th>
                        <th>Category</th>
                        <th>Date</th>
                        <th>Venue</th>
                        <th>Actions</th>
                    </tr>
                </thead>
                <tbody>
        `;

        events.forEach(event => {
            const date = new Date(event.event_date).toLocaleDateString('en-IN', {
                day: 'numeric',
                month: 'short',
                year: 'numeric',
                timeZone: 'UTC'
            });

            tableHTML += `
                <tr>
                    <td>${escapeHTML(event.title)}</td>
                    <td>${escapeHTML(event.category)}</td>
                    <td>${date}</td>
                    <td>${escapeHTML(event.venue)}</td>
                    <td>
                        <button class="edit-btn" data-id="${event.event_id}">Edit</button>
                        <button class="delete-btn" data-id="${event.event_id}">Delete</button>
                    </td>
                </tr>
            `;
        });

        tableHTML += `
                </tbody>
            </table>
        `;

        container.innerHTML = tableHTML;

    } catch (error) {
        console.error('Error loading admin events:', error);
        container.textContent = 'Unable to load events. Please refresh the page.';
    }
}

// Escape HTML to prevent event data from being interpreted as markup
function escapeHTML(value) {
    return String(value ?? '').replace(/[&<>"']/g, character => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
    })[character]);
}

// Load events when the dashboard opens
loadAdminEvents();
// Add Event Form Toggle

const addEventBtn = document.getElementById('addEventBtn');
const addEventForm = document.getElementById('addEventForm');
const cancelEventBtn = document.getElementById('cancelEventBtn');

// Show the form
addEventBtn.addEventListener('click', () => {
    addEventForm.hidden = false;
    addEventBtn.hidden = true;
});

// Hide the form
cancelEventBtn.addEventListener('click', () => {
    addEventForm.hidden = true;
    addEventBtn.hidden = false;
});
// Handle Add and Edit Event Form Submission

addEventForm.addEventListener('submit', async (e) => {

    e.preventDefault();

    const message = document.getElementById('eventFormMessage');

    // Check whether we are editing an existing event
    const editingId = addEventForm.dataset.editingId;

    // Collect form data
    const eventData = {
        title: document.getElementById('eventTitle').value.trim(),
        description: document.getElementById('eventDescription').value.trim(),
        category: document.getElementById('eventCategory').value,
        eventDate: document.getElementById('eventDate').value,
        eventTime: document.getElementById('eventTime').value,
        venue: document.getElementById('eventVenue').value.trim(),
        capacity: document.getElementById('eventCapacity').value
    };

    try {

        // Choose the API depending on the form mode
        const url = editingId
            ? `/api/admin/events/${editingId}`
            : '/api/admin/events';

        const method = editingId ? 'PUT' : 'POST';

        const response = await fetch(url, {
            method: method,
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(eventData)
        });

        const result = await response.json();

        if (!response.ok) {
            message.textContent = result.message || 'Operation failed.';
            message.style.color = 'red';
            return;
        }

        // Display success message
        message.textContent = editingId
            ? 'Event updated successfully!'
            : 'Event created successfully!';

        message.style.color = 'green';

        // Reset the form
        addEventForm.reset();

        // Clear editing mode
        delete addEventForm.dataset.editingId;

        // Restore original heading
        addEventForm.querySelector('h3').textContent = 'Add New Event';

        // Refresh dashboard
        loadAdminEvents();
        loadDashboardStats();

        // Hide form after successful operation
        setTimeout(() => {
            addEventForm.hidden = true;
            addEventBtn.hidden = false;
            message.textContent = '';
        }, 1500);

    } catch (error) {

        console.error('Error saving event:', error);

        message.textContent = 'Something went wrong. Please try again.';
        message.style.color = 'red';
    }

});


// Handle Edit Event Button

document.getElementById('adminEventsContainer').addEventListener('click', async (e) => {

    if (!e.target.classList.contains('edit-btn')) {
        return;
    }

    const eventId = e.target.dataset.id;

    try {

        const response = await fetch(`/api/events/${eventId}`);

        if (!response.ok) {
            throw new Error('Failed to fetch event details');
        }

        const event = await response.json();

        // Show the event form
        addEventForm.hidden = false;
        addEventBtn.hidden = true;

        // Change form heading
        addEventForm.querySelector('h3').textContent = 'Edit Event';

        // Populate the form with existing event details
        document.getElementById('eventTitle').value = event.title;
        document.getElementById('eventDescription').value = event.description || '';
        document.getElementById('eventCategory').value = event.category;
        document.getElementById('eventDate').value = event.event_date.split('T')[0];
        document.getElementById('eventTime').value = event.event_time || '';
        document.getElementById('eventVenue').value = event.venue;
        document.getElementById('eventCapacity').value = event.capacity || '';

        // Store the event ID for updating later
        addEventForm.dataset.editingId = eventId;

        // Clear previous messages
        document.getElementById('eventFormMessage').textContent = '';

        // Scroll to the form
        addEventForm.scrollIntoView({
            behavior: 'smooth',
            block: 'start'
        });

    } catch (error) {

        console.error('Error loading event details:', error);
        alert('Unable to load event details.');

    }

});
// Handle Delete Event Button

document.getElementById('adminEventsContainer').addEventListener('click', async (e) => {

    if (!e.target.classList.contains('delete-btn')) {
        return;
    }

    const eventId = e.target.dataset.id;

    // Confirm before deleting
    const confirmDelete = confirm(
        'Are you sure you want to delete this event?'
    );

    if (!confirmDelete) {
        return;
    }

    try {

        const response = await fetch(`/api/admin/events/${eventId}`, {
            method: 'DELETE'
        });

        const result = await response.json();

        if (!response.ok) {
            alert(result.message || 'Failed to delete event.');
            return;
        }

        alert('Event deleted successfully!');

        // Refresh events and statistics
        loadAdminEvents();
        loadDashboardStats();

    } catch (error) {

        console.error('Error deleting event:', error);

        alert('Something went wrong. Please try again.');

    }

});