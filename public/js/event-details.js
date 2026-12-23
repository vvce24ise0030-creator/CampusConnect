// Get the event ID from the URL
const urlParams = new URLSearchParams(window.location.search);
const eventId = urlParams.get('id');

// Get the HTML container
const eventDetailsContainer = document.getElementById('eventDetails');


// Fetch the selected event from the backend
async function loadEventDetails() {

    try {
        if (!eventId || !/^\d+$/.test(eventId) || Number(eventId) <= 0) {
            throw new Error('Invalid event ID');
        }

        const response = await fetch(`/api/events/${eventId}`);

        if (!response.ok) {
            throw new Error('Event not found');
        }

        const event = await response.json();

        // Display event information
        eventDetailsContainer.innerHTML = '';

        const title = document.createElement('h2');
        title.textContent = event.title;

        const category = document.createElement('p');
        category.textContent = `Category: ${event.category}`;

        const description = document.createElement('p');
        description.textContent = event.description || 'No description available.';

        const date = document.createElement('p');
        date.textContent = `Date: ${new Date(event.event_date).toLocaleDateString('en-IN', {
            day: 'numeric',
            month: 'long',
            year: 'numeric',
            timeZone: 'UTC'
        })}`;

        const time = document.createElement('p');
        time.textContent = `Time: ${event.event_time || 'Not specified'}`;

        const venue = document.createElement('p');
        venue.textContent = `Venue: ${event.venue}`;

        const capacity = document.createElement('p');
        capacity.textContent = `Capacity: ${event.capacity || 'Not specified'}`;

        eventDetailsContainer.append(
            title,
            category,
            description,
            date,
            time,
            venue,
            capacity
        );

        // Add registration functionality
        await setupRegistrationButton();

    } catch (error) {
        eventDetailsContainer.textContent = error.message;
    }
}


// Check login status and create registration button
async function setupRegistrationButton() {

    const button = document.createElement('button');
    button.className = 'event-register-btn';

    const message = document.createElement('p');
    message.id = 'registrationMessage';

    const loginResponse = await fetch('/api/me');
    const loginData = await loginResponse.json();

    // User is not logged in
    if (!loginData.user) {

        button.textContent = 'Login to Register';

        button.addEventListener('click', () => {
            window.location.href = '/login';
        });

        eventDetailsContainer.append(button, message);
        return;
    }

    // Only students can register
    if (loginData.user.role !== 'student') {

        message.textContent = 'Student accounts are required to register for events.';

        eventDetailsContainer.append(message);
        return;
    }

    // Check whether the student has already registered
    const registrationsResponse = await fetch('/api/student/registrations');
    const registrations = await registrationsResponse.json();

    const isRegistered = registrationsResponse.ok &&
        registrations.some(registration => registration.event_id === Number(eventId));

    button.textContent = isRegistered
        ? 'Cancel Registration'
        : 'Register for Event';

    if (isRegistered) {
        button.classList.add('cancel-btn');
    }

    button.addEventListener('click', async () => {

        const method = isRegistered
            ? 'DELETE'
            : 'POST';

        button.disabled = true;

        try {
            const response = await fetch(`/api/events/${eventId}/register`, {
                method: method
            });

            const data = await response.json();

            message.textContent = data.message;

            if (response.ok) {
                await setupRegistrationButton();
            }

        } catch (error) {
            message.textContent = 'Something went wrong. Please try again.';
        }

        button.disabled = false;

    });

    eventDetailsContainer.append(button, message);
}
    // Remove previously displayed registration controls
    const oldButton = eventDetailsContainer.querySelector('.event-register-btn');
    const oldMessage = document.getElementById('registrationMessage');

    if (oldButton) oldButton.remove();
    if (oldMessage) oldMessage.remove();


// Run the function
loadEventDetails();
// Dynamic Navigation
async function loadNavigation() {

    const navButtons = document.getElementById('navButtons');

    try {

        const response = await fetch('/api/me');
        const data = await response.json();

        // Logged-out user
        if (!data.user) {
            navButtons.innerHTML = `
                <button class="login-btn" onclick="window.location.href='/login'">
                    Login
                </button>

                <button class="register-btn" onclick="window.location.href='/register'">
                    Register
                </button>
            `;
            return;
        }

        // Dashboard based on user role
        const dashboardLink = data.user.role === 'admin'
            ? '/admin-dashboard'
            : '/student-dashboard';

        const dashboardText = data.user.role === 'admin'
            ? 'Admin Dashboard'
            : 'My Dashboard';

        navButtons.innerHTML = `
            <a href="${dashboardLink}" class="login-btn">
                ${dashboardText}
            </a>

            <button class="register-btn" id="logoutBtn">
                Logout
            </button>
        `;

        // Logout
        document.getElementById('logoutBtn').addEventListener('click', async () => {

            await fetch('/api/logout', {
                method: 'POST'
            });

            window.location.href = '/login';

        });

    } catch (error) {
        console.error('Navigation error:', error);
    }
}

loadNavigation();