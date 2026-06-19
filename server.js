const express = require('express');
const axios = require('axios');
const sqlite3 = require('sqlite3');
const { open } = require('sqlite');
const path = require('path');

const app = express();
const PORT = 3000;

// Serve static files from the 'public' folder
app.use(express.static(path.join(__dirname, 'public')));
app.use(express.json());

let db;

// Initialize Database
(async () => {
    db = await open({
        filename: './quotes.db',
        driver: sqlite3.Database
    });

    // Create table for history if it doesn't exist
    await db.exec(`
        CREATE TABLE IF NOT EXISTS quote_history (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            text TEXT NOT NULL,
            author TEXT NOT NULL,
            timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
        )
    `);
})();

// Route: Fetch a new random quote and save it to history
app.get('/api/quote/random', async (req, res) => {
    try {
        // Fetching from a reliable, free, public quotes API
        const response = await axios.get('https://api.quotable.io/random');
        const { content, author } = response.data;

        // Save to database history
        await db.run(
            'INSERT INTO quote_history (text, author) VALUES (?, ?)',
            [content, author]
        );

        res.json({ text: content, author: author });
    } catch (error) {
        // Fallback quote if the external API faces downtime
        const fallback = {
            text: "The only limit to our realization of tomorrow is our doubts of today.",
            author: "Franklin D. Roosevelt"
        };
        
        await db.run('INSERT INTO quote_history (text, author) VALUES (?, ?)', [fallback.text, fallback.author]);
        res.json(fallback);
    }
});

// Route: Get all saved quote history
app.get('/api/quote/history', async (req, res) => {
    try {
        const history = await db.all('SELECT * FROM quote_history ORDER BY timestamp DESC');
        res.json(history);
    } catch (error) {
        res.status(500).json({ error: 'Failed to retrieve history' });
    }
});

app.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
});