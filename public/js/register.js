// Get the registration form
const registerForm = document.getElementById('registerForm');

// Get the message element
const registerMessage = document.getElementById('registerMessage');

// Handle form submission
registerForm.addEventListener('submit', async (event) => {
    event.preventDefault();

    // Get values entered by the student
    const name = document.getElementById('name').value.trim();
    const email = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value;
    const confirmPassword = document.getElementById('confirmPassword').value;

    // Check whether passwords match
    if (password !== confirmPassword) {
        registerMessage.textContent = 'Passwords do not match!';
        registerMessage.style.color = 'red';
        return;
    }

    try {
        // Send registration details to the backend
        const response = await fetch('/api/register', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                name,
                email,
                password,
                confirmPassword
            })
        });

        const data = await response.json();

        if (response.ok) {
            registerMessage.textContent = data.message;
            registerMessage.style.color = 'green';

            registerForm.reset();
        } else {
            registerMessage.textContent = data.message;
            registerMessage.style.color = 'red';
        }

    } catch (error) {
        registerMessage.textContent = 'Unable to connect to the server.';
        registerMessage.style.color = 'red';
    }
});