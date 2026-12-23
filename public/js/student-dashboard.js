// Get references to HTML elements
const studentName = document.getElementById('studentName');
const studentEmail = document.getElementById('studentEmail');
const registrationsContainer = document.getElementById('registrationsContainer');
const logoutBtn = document.getElementById('logoutBtn');


// Load student information
async function loadStudentProfile() {

    try {
        const response = await fetch('/api/me');
        const data = await response.json();

        if (!response.ok || !data.user) {
            window.location.href = '/login';
            return;
        }

        studentName.textContent = data.user.name;
        studentEmail.textContent = data.user.email;

    } catch (error) {
        console.error('Error loading student profile:', error);
    }
}


// Load registered events
async function loadRegistrations() {

    try {
        const response = await fetch('/api/student/registrations');
        const registrations = await response.json();

        if (!response.ok) {
            registrationsContainer.textContent =
                registrations.message || 'Unable to load registrations.';
            return;
        }

        registrationsContainer.innerHTML = '';

        if (registrations.length === 0) {
            registrationsContainer.textContent =
                'You have not registered for any events yet.';
            return;
        }

        registrations.forEach(event => {

            const card = document.createElement('div');
            card.className = 'registration-card';

            const title = document.createElement('h3');
            title.textContent = event.title;

            const category = document.createElement('p');
            category.textContent = `Category: ${event.category}`;

            const date = document.createElement('p');
            date.textContent = `Date: ${new Date(event.event_date).toLocaleDateString('en-IN', {
                day: 'numeric',
                month: 'short',
                year: 'numeric',
                timeZone: 'UTC'
            })}`;

            const venue = document.createElement('p');
            venue.textContent = `Venue: ${event.venue}`;

            const cancelBtn = document.createElement('button');
            cancelBtn.textContent = 'Cancel Registration';
            cancelBtn.className = 'cancel-registration-btn';
            cancelBtn.dataset.id = event.event_id;

            card.appendChild(title);
            card.appendChild(category);
            card.appendChild(date);
            card.appendChild(venue);
            card.appendChild(cancelBtn);

            registrationsContainer.appendChild(card);

        });

    } catch (error) {
        console.error('Error loading registrations:', error);
        registrationsContainer.textContent =
            'Something went wrong while loading your events.';
    }
}


// Cancel event registration
registrationsContainer.addEventListener('click', async (event) => {

    if (!event.target.classList.contains('cancel-registration-btn')) {
        return;
    }

    const eventId = event.target.dataset.id;

    const confirmCancel = confirm(
        'Are you sure you want to cancel this registration?'
    );

    if (!confirmCancel) {
        return;
    }

    try {
        const response = await fetch(`/api/events/${eventId}/register`, {
            method: 'DELETE'
        });

        const data = await response.json();

        alert(data.message);

        if (response.ok) {
            loadRegistrations();
        }

    } catch (error) {
        console.error('Cancellation error:', error);
        alert('Unable to cancel registration.');
    }

});


// Logout
logoutBtn.addEventListener('click', async () => {

    try {
        await fetch('/api/logout', {
            method: 'POST'
        });

        window.location.href = '/login';

    } catch (error) {
        console.error('Logout error:', error);
    }

});


// Load dashboard data
loadStudentProfile();
loadRegistrations();