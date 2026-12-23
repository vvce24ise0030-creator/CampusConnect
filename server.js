const express = require('express');
const path = require('path');
const bcrypt = require('bcryptjs');
const session = require('express-session');
require('dotenv').config();
const db = require('./config/db');

const app = express();

const PORT = 3000;
// Middleware to process incoming JSON data
app.use(express.json());
// Session configuration
app.use(session({
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: {
        httpOnly: true,
        secure: false,
        sameSite: 'lax',
        maxAge: 24 * 60 * 60 * 1000
    }
}));
// Middleware to check whether the user is an admin
function isAdmin(req, res, next) {

    // Check whether the user is logged in
    if (!req.session.user) {
        return res.status(401).send('Please log in to continue.');
    }

    // Check whether the logged-in user is an admin
    if (req.session.user.role !== 'admin') {
        return res.status(403).send('Access denied. Admin privileges required.');
    }

    // Allow access if the user is an admin
    next();
}
// Middleware to check whether the user is a student
function isStudent(req, res, next) {

    // Check whether the user is logged in
    if (!req.session.user) {
        return res.status(401).json({
            message: 'Please log in to continue.'
        });
    }

    // Check whether the logged-in user is a student
    if (req.session.user.role !== 'student') {
        return res.status(403).json({
            message: 'Only students can perform this action.'
        });
    }

    // Allow access if the user is a student
    next();
}

// Serve static files
app.use(express.static(path.join(__dirname, 'public')));

// Homepage route
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'views', 'index.html'));
});
// Route to open the registration page
app.get('/register', (req, res) => {
    res.sendFile(path.join(__dirname, 'views', 'register.html'));
});
// Route to open the login page
app.get('/login', (req, res) => {
    res.sendFile(path.join(__dirname, 'views', 'login.html'));
});
// Protected admin dashboard route
app.get('/admin-dashboard', isAdmin, (req, res) => {
    res.sendFile(path.join(__dirname, 'views', 'admin-dashboard.html'));
});
// Student Dashboard
app.get('/student-dashboard', isStudent, (req, res) => {
    res.sendFile(path.join(__dirname, 'views', 'student-dashboard.html'));
});
// API for student registration
app.post('/api/register', async (req, res) => {
    try {
        const { name, email, password, confirmPassword } = req.body;

        // Validate required fields
        if (!name || !email || !password || !confirmPassword) {
            return res.status(400).json({
                message: 'All fields are required.'
            });
        }

        // Check password length
        if (password.length < 8) {
            return res.status(400).json({
                message: 'Password must contain at least 8 characters.'
            });
        }

        // Check password confirmation
        if (password !== confirmPassword) {
            return res.status(400).json({
                message: 'Passwords do not match.'
            });
        }

        // Hash the password
        const hashedPassword = await bcrypt.hash(password, 10);

        // Insert student into MySQL
        const sql = `
            INSERT INTO users (name, email, password_hash)
            VALUES (?, ?, ?)
        `;

        db.query(sql, [name.trim(), email.trim().toLowerCase(), hashedPassword], (err, result) => {
            if (err) {
                if (err.code === 'ER_DUP_ENTRY') {
                    return res.status(409).json({
                        message: 'An account with this email already exists.'
                    });
                }

                console.error('Registration error:', err);

                return res.status(500).json({
                    message: 'Registration failed. Please try again.'
                });
            }

            res.status(201).json({
                message: 'Registration successful!',
                userId: result.insertId
            });
        });

    } catch (error) {
        console.error('Registration error:', error);

        res.status(500).json({
            message: 'Something went wrong.'
        });
    }
});
// API for student login
app.post('/api/login', (req, res) => {
    const { email, password } = req.body;

    // Validate input
    if (!email || !password) {
        return res.status(400).json({
            message: 'Email and password are required.'
        });
    }

    // Find the user in MySQL
    const sql = 'SELECT * FROM users WHERE email = ?';

    db.query(sql, [email.trim().toLowerCase()], async (err, results) => {

        if (err) {
            console.error('Login error:', err);

            return res.status(500).json({
                message: 'Login failed. Please try again.'
            });
        }

        // Check whether the user exists
        if (results.length === 0) {
            return res.status(401).json({
                message: 'Invalid email or password.'
            });
        }

        const user = results[0];

        // Compare entered password with stored hash
        const passwordMatch = await bcrypt.compare(
            password,
            user.password_hash
        );

        if (!passwordMatch) {
            return res.status(401).json({
                message: 'Invalid email or password.'
            });
        }

        // Create a new session after successful login
        req.session.regenerate((err) => {

            if (err) {
                console.error('Session error:', err);

                return res.status(500).json({
                    message: 'Unable to create login session.'
                });
            }

            // Store user information in the session
            req.session.user = {
                user_id: user.user_id,
                name: user.name,
                email: user.email,
                role: user.role
            };

            res.json({
                message: 'Login successful!',
                user: {
                    name: user.name,
                    role: user.role
                }
            });
        });
    });
});
// API to check the logged-in user
app.get('/api/me', (req, res) => {

    if (!req.session.user) {
        return res.status(401).json({
            message: 'You are not logged in.'
        });
    }

    res.json({
        loggedIn: true,
        user: req.session.user
    });
});
// API for student logout
app.post('/api/logout', (req, res) => {

    req.session.destroy((err) => {

        if (err) {
            return res.status(500).json({
                message: 'Logout failed.'
            });
        }

        res.clearCookie('connect.sid');

        res.json({
            message: 'Logged out successfully.'
        });
    });
});
// Route to open the event details page
app.get('/event-details', (req, res) => {
    res.sendFile(path.join(__dirname, 'views', 'event-details.html'));
});

// API to fetch a specific event using its ID
app.get('/api/events/:id', (req, res) => {
    const eventId = Number(req.params.id);

    // Validate event ID
    if (!Number.isInteger(eventId) || eventId <= 0) {
        return res.status(400).json({
            message: 'Invalid event ID'
        });
    }

    const sql = 'SELECT * FROM events WHERE event_id = ?';

    db.query(sql, [eventId], (err, results) => {
        if (err) {
            console.error('Error fetching event:', err);
            return res.status(500).json({
                message: 'Failed to fetch event'
            });
        }

        if (results.length === 0) {
            return res.status(404).json({
                message: 'Event not found'
            });
        }

        res.json(results[0]);
    });
});
// API to fetch all events
app.get('/api/events', (req, res) => {

    const sql = 'SELECT * FROM events';

    db.query(sql, (err, results) => {

        if (err) {
            console.error('Error fetching events:', err);
            return res.status(500).json({
                message: 'Failed to fetch events'
            });
        }

        res.json(results);

    });

});
// Admin Dashboard Statistics API
app.get('/api/admin/stats', isAdmin, (req, res) => {

    const sql = `
        SELECT
            (SELECT COUNT(*) FROM events) AS totalEvents,
            (SELECT COUNT(*) FROM users WHERE role = 'student') AS totalStudents,
            (SELECT COUNT(*) FROM registrations WHERE status = 'registered') AS totalRegistrations
    `;

    db.query(sql, (err, results) => {

        if (err) {
            console.error('Error fetching admin statistics:', err);
            return res.status(500).json({
                message: 'Failed to fetch dashboard statistics'
            });
        }

        res.json(results[0]);
    });
});
// Admin API to fetch all events
app.get('/api/admin/events', isAdmin, (req, res) => {

    const sql = `
        SELECT *
        FROM events
        ORDER BY event_date ASC
    `;

    db.query(sql, (err, results) => {

        if (err) {
            console.error('Error fetching admin events:', err);

            return res.status(500).json({
                message: 'Failed to fetch events.'
            });
        }

        res.json(results);
    });
});
// Admin API to create a new event
app.post('/api/admin/events', isAdmin, (req, res) => {

    const {
        title,
        description,
        category,
        eventDate,
        eventTime,
        venue,
        capacity
    } = req.body;

    // Validate required fields
    if (!title || !category || !eventDate || !venue) {
        return res.status(400).json({
            message: 'Please fill in all required fields.'
        });
    }

    // Validate category
    const validCategories = [
        'Technical',
        'Cultural',
        'Sports',
        'Workshop',
        'Other'
    ];

    if (!validCategories.includes(category)) {
        return res.status(400).json({
            message: 'Invalid event category.'
        });
    }

    // Validate capacity
    if (
        capacity !== null &&
        capacity !== undefined &&
        capacity !== '' &&
        (!Number.isInteger(Number(capacity)) || Number(capacity) < 1)
    ) {
        return res.status(400).json({
            message: 'Capacity must be a positive number.'
        });
    }

    // Insert event into MySQL
    const sql = `
        INSERT INTO events
        (title, description, category, event_date, event_time, venue, capacity, created_by)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `;

    const values = [
        title.trim(),
        description || null,
        category,
        eventDate,
        eventTime || null,
        venue.trim(),
        capacity === '' || capacity === undefined || capacity === null
            ? null
            : Number(capacity),
        req.session.user.user_id
    ];

    db.query(sql, values, (err, result) => {

        if (err) {
            console.error('Error creating event:', err);

            return res.status(500).json({
                message: 'Failed to create event.'
            });
        }

        res.status(201).json({
            message: 'Event created successfully!',
            eventId: result.insertId
        });
    });
});
// Admin API to update an existing event
app.put('/api/admin/events/:id', isAdmin, (req, res) => {

    const eventId = Number(req.params.id);

    // Validate event ID
    if (!Number.isInteger(eventId) || eventId <= 0) {
        return res.status(400).json({
            message: 'Invalid event ID.'
        });
    }

    const {
        title,
        description,
        category,
        eventDate,
        eventTime,
        venue,
        capacity
    } = req.body;

    // Validate required fields
    if (!title || !category || !eventDate || !venue) {
        return res.status(400).json({
            message: 'Please fill in all required fields.'
        });
    }

    // Validate category
    const validCategories = [
        'Technical',
        'Cultural',
        'Sports',
        'Workshop',
        'Other'
    ];

    if (!validCategories.includes(category)) {
        return res.status(400).json({
            message: 'Invalid event category.'
        });
    }

    // Validate capacity
    if (
        capacity !== null &&
        capacity !== undefined &&
        capacity !== '' &&
        (!Number.isInteger(Number(capacity)) || Number(capacity) < 1)
    ) {
        return res.status(400).json({
            message: 'Capacity must be a positive number.'
        });
    }

    const sql = `
        UPDATE events
        SET title = ?,
            description = ?,
            category = ?,
            event_date = ?,
            event_time = ?,
            venue = ?,
            capacity = ?
        WHERE event_id = ?
    `;

    const values = [
        title.trim(),
        description || null,
        category,
        eventDate,
        eventTime || null,
        venue.trim(),
        capacity === '' || capacity === undefined || capacity === null
            ? null
            : Number(capacity),
        eventId
    ];

    db.query(sql, values, (err, result) => {

        if (err) {
            console.error('Error updating event:', err);

            return res.status(500).json({
                message: 'Failed to update event.'
            });
        }

        if (result.affectedRows === 0) {
            return res.status(404).json({
                message: 'Event not found.'
            });
        }

        res.json({
            message: 'Event updated successfully!'
        });
    });
});
// Admin API to delete an event
app.delete('/api/admin/events/:id', isAdmin, (req, res) => {

    const eventId = Number(req.params.id);

    // Validate event ID
    if (!Number.isInteger(eventId) || eventId <= 0) {
        return res.status(400).json({
            message: 'Invalid event ID.'
        });
    }

    const sql = 'DELETE FROM events WHERE event_id = ?';

    db.query(sql, [eventId], (err, result) => {

        if (err) {
            console.error('Error deleting event:', err);

            // Event may have existing registrations
            if (err.code === 'ER_ROW_IS_REFERENCED_2') {
                return res.status(409).json({
                    message: 'This event has registrations and cannot be deleted.'
                });
            }

            return res.status(500).json({
                message: 'Failed to delete event.'
            });
        }

        if (result.affectedRows === 0) {
            return res.status(404).json({
                message: 'Event not found.'
            });
        }

        res.json({
            message: 'Event deleted successfully!'
        });
    });
});
// API for students to register for an event
app.post('/api/events/:id/register', isStudent, async (req, res) => {

    const eventId = Number(req.params.id);
    const userId = req.session.user.user_id;

    // Validate event ID
    if (!Number.isInteger(eventId) || eventId <= 0) {
        return res.status(400).json({
            message: 'Invalid event ID.'
        });
    }

    const connection = await db.promise().getConnection();

    try {

        // Start database transaction
        await connection.beginTransaction();

        // Check whether the event exists
        const [events] = await connection.query(
    `SELECT *, (event_date < CURDATE()) AS is_past
     FROM events
     WHERE event_id = ?
     FOR UPDATE`,
    [eventId]
);

        if (events.length === 0) {
            await connection.rollback();

            return res.status(404).json({
                message: 'Event not found.'
            });
        }

        const event = events[0];
        // Prevent registration for past events
if (event.is_past) {
    await connection.rollback();

    return res.status(400).json({
        message: 'Registration is closed because this event has already passed.'
    });
}

        // Check whether the student already registered
        const [existing] = await connection.query(
            'SELECT * FROM registrations WHERE user_id = ? AND event_id = ?',
            [userId, eventId]
        );

        if (existing.length > 0 && existing[0].status === 'registered') {
            await connection.rollback();

            return res.status(409).json({
                message: 'You are already registered for this event.'
            });
        }

        // Count current registrations
        const [counts] = await connection.query(
            `SELECT COUNT(*) AS total
             FROM registrations
             WHERE event_id = ? AND status = 'registered'`,
            [eventId]
        );

        // Check event capacity
        if (
            event.capacity !== null &&
            counts[0].total >= event.capacity
        ) {
            await connection.rollback();

            return res.status(409).json({
                message: 'Sorry, this event is full.'
            });
        }

        // Reactivate cancelled registration or create a new one
        if (existing.length > 0) {

            await connection.query(
                `UPDATE registrations
                 SET status = 'registered'
                 WHERE user_id = ? AND event_id = ?`,
                [userId, eventId]
            );

        } else {

            await connection.query(
                `INSERT INTO registrations (user_id, event_id)
                 VALUES (?, ?)`,
                [userId, eventId]
            );

        }

        // Save transaction
        await connection.commit();

        res.status(201).json({
            message: 'Successfully registered for the event!'
        });

    } catch (error) {

        await connection.rollback();

        console.error('Event registration error:', error);

        res.status(500).json({
            message: 'Unable to register for this event.'
        });

    } finally {

        connection.release();

    }

});
// API for students to cancel an event registration
app.delete('/api/events/:id/register', isStudent, (req, res) => {

    const eventId = Number(req.params.id);
    const userId = req.session.user.user_id;

    // Validate event ID
    if (!Number.isInteger(eventId) || eventId <= 0) {
        return res.status(400).json({
            message: 'Invalid event ID.'
        });
    }

    // Update registration status to cancelled
    const sql = `
        UPDATE registrations
        SET status = 'cancelled'
        WHERE user_id = ?
        AND event_id = ?
        AND status = 'registered'
    `;

    db.query(sql, [userId, eventId], (err, result) => {

        if (err) {
            console.error('Cancellation error:', err);

            return res.status(500).json({
                message: 'Failed to cancel registration.'
            });
        }

        if (result.affectedRows === 0) {
            return res.status(404).json({
                message: 'No active registration found for this event.'
            });
        }

        res.json({
            message: 'Registration cancelled successfully!'
        });

    });

});
// API to fetch events registered by the logged-in student
app.get('/api/student/registrations', isStudent, (req, res) => {

    const userId = req.session.user.user_id;

    const sql = `
        SELECT
            r.registration_id,
            r.status,
            r.registration_date,
            e.event_id,
            e.title,
            e.description,
            e.category,
            e.event_date,
            e.event_time,
            e.venue
        FROM registrations r
        JOIN events e ON r.event_id = e.event_id
        WHERE r.user_id = ?
        AND r.status = 'registered'
        ORDER BY e.event_date ASC
    `;

    db.query(sql, [userId], (err, results) => {

        if (err) {
            console.error('Student registrations error:', err);

            return res.status(500).json({
                message: 'Unable to fetch your registrations.'
            });
        }

        res.json(results);

    });

});
// Start server
app.listen(PORT, () => {
    console.log(`CampusConnect server running on port ${PORT}`);
});