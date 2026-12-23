const categoryButtons = document.querySelectorAll('.category-btn');

// Function to filter events by category and search
function filterEvents(selectedCategory) {

    const eventCards = document.querySelectorAll('.event-card');

    const searchInput = document.getElementById('eventSearch');

    const searchText = searchInput
        ? searchInput.value.toLowerCase().trim()
        : '';

    eventCards.forEach(card => {

        const eventCategory = card.dataset.category;
        const eventContent = card.textContent.toLowerCase();

        const matchesCategory =
            selectedCategory === 'All' ||
            selectedCategory === eventCategory;

        const matchesSearch =
            eventContent.includes(searchText);

        if (matchesCategory && matchesSearch) {
            card.style.display = 'block';
        } else {
            card.style.display = 'none';
        }

    });

}

// Category button functionality
categoryButtons.forEach(button => {

    button.addEventListener('click', () => {

        const selectedCategory = button.dataset.category;

        categoryButtons.forEach(btn => btn.classList.remove('active'));

        button.classList.add('active');

        filterEvents(selectedCategory);

    });

});

// Event search functionality
const eventSearch = document.getElementById('eventSearch');

eventSearch.addEventListener('input', () => {

    const activeButton = document.querySelector('.category-btn.active');

    const selectedCategory = activeButton
        ? activeButton.dataset.category
        : 'All';

    filterEvents(selectedCategory);

});
// Fetch events from MySQL
async function loadEvents() {

    try {

        const response = await fetch('/api/events');

        if (!response.ok) {
            throw new Error('Failed to fetch events');
        }

        const events = await response.json();

        const eventsContainer = document.getElementById('eventsContainer');

        eventsContainer.innerHTML = '';

        events.forEach(event => {

            // Create event card
            const eventCard = document.createElement('div');

            eventCard.classList.add('event-card');

            eventCard.dataset.category = event.category;

            // Category styling and icons
            let categoryClass = event.category.toLowerCase();
            let categoryIcon = '📌';

            if (event.category === 'Technical') {
                categoryIcon = '💻';
            } else if (event.category === 'Cultural') {
                categoryIcon = '🎭';
            } else if (event.category === 'Sports') {
                categoryIcon = '⚽';
            } else if (event.category === 'Workshop') {
                categoryIcon = '🛠️';
            }

            // Event image section
            const eventImage = document.createElement('div');

            eventImage.classList.add('event-image', categoryClass);

            eventImage.innerHTML = `
                ${categoryIcon}
                <span>${event.category}</span>
            `;

            // Event details section
            const eventDetails = document.createElement('div');

            eventDetails.classList.add('event-details');

            // Format date
            const formattedDate = new Date(event.event_date)
                .toLocaleDateString('en-IN', {
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric',
                    timeZone: 'UTC'
                });

            const eventDate = document.createElement('p');
            eventDate.classList.add('event-date');
            eventDate.textContent = formattedDate;

            const title = document.createElement('h3');
            title.textContent = event.title;

            const description = document.createElement('p');
            description.classList.add('event-description');
            description.textContent = event.description || '';

            const info = document.createElement('p');
            info.classList.add('event-info');

            info.textContent = `Time: ${event.event_time || 'TBA'} | Venue: ${event.venue}`;

            const button = document.createElement('button');
            button.classList.add('event-btn');
            button.textContent = 'View Details';
            button.addEventListener('click', () => {
    window.location.href = `/event-details?id=${event.event_id}`;
});

            // Add elements to event details
            eventDetails.appendChild(eventDate);
            eventDetails.appendChild(title);
            eventDetails.appendChild(description);
            eventDetails.appendChild(info);
            eventDetails.appendChild(button);

            // Add image and details to card
            eventCard.appendChild(eventImage);
            eventCard.appendChild(eventDetails);

            // Add card to homepage
            eventsContainer.appendChild(eventCard);

        });

        // Apply active category filter
        const activeButton = document.querySelector('.category-btn.active');

        if (activeButton) {
            filterEvents(activeButton.dataset.category);
        }

    } catch (error) {

        console.error('Error loading events:', error);

    }

}

// Load events when homepage opens
loadEvents();
// Dynamic Navigation
async function loadNavigation() {

    const navButtons = document.getElementById('navButtons');

    try {

        const response = await fetch('/api/me');
        const data = await response.json();

        // User is not logged in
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

        // Display dashboard link based on role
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

        // Logout functionality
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

// Load navigation when homepage opens
loadNavigation();