// Get the login form
const loginForm = document.getElementById('loginForm');

// Get the message element
const loginMessage = document.getElementById('loginMessage');

// Handle form submission
loginForm.addEventListener('submit', async (event) => {

    event.preventDefault();

    // Get entered credentials
    const email = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value;

    try {
        // Send login details to the backend
        const response = await fetch('/api/login', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                email,
                password
            })
        });

        const data = await response.json();

        if (response.ok) {

            loginMessage.textContent = data.message;
            loginMessage.style.color = 'green';

            // Redirect after successful login
            setTimeout(() => {
                window.location.href = '/';
            }, 1000);

        } else {

            loginMessage.textContent = data.message;
            loginMessage.style.color = 'red';

        }

    } catch (error) {

        loginMessage.textContent = 'Unable to connect to the server.';
        loginMessage.style.color = 'red';

    }
});