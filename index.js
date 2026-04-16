const express = require('express');
const axios = require('axios');
const fs = require('fs');

const app = express();
app.use(express.json());

// ================= TEST =================
app.get('/', (req, res) => {
    res.send("Lab3 is running");
});

// ================= SYNC =================
app.get('/sync', async (req, res) => {
    const { date } = req.query;

    try {
        const url = `https://www.cnb.cz/en/financial_markets/foreign_exchange_market/exchange_rate_fixing/daily.txt?date=${date}`;
        const response = await axios.get(url);

        const lines = response.data.split('\n').slice(2);

        let data = [];

        lines.forEach(line => {
            if (!line) return;

            const parts = line.split('|');

            data.push({
                date: date,
                currency: parts[3],
                rate: parseFloat(parts[4].replace(',', '.'))
            });
        });

        fs.writeFileSync('data.json', JSON.stringify(data, null, 2));

        res.json({
            message: "Data synced",
            count: data.length
        });

    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "Failed to fetch data" });
    }
});

// ================= REPORT (WITH DATE RANGE) =================
app.get('/report', (req, res) => {
    const { currency, startDate, endDate } = req.query;

    if (!fs.existsSync('data.json')) {
        return res.json({ message: "No data yet" });
    }

    const data = JSON.parse(fs.readFileSync('data.json'));

    // filter by currency
    let filtered = data.filter(d => d.currency === currency);

    // filter by date range (optional)
    if (startDate && endDate) {
        filtered = filtered.filter(d => d.date >= startDate && d.date <= endDate);
    }

    if (filtered.length === 0) {
        return res.json({ message: "No data for this query" });
    }

    const rates = filtered.map(d => d.rate);

    const min = Math.min(...rates);
    const max = Math.max(...rates);
    const avg = rates.reduce((a, b) => a + b, 0) / rates.length;

    res.json({
        currency,
        startDate: startDate || "all",
        endDate: endDate || "all",
        min,
        max,
        avg: avg.toFixed(4)
    });
});

// ================= START =================
app.listen(3001, () => {
    console.log("Lab3 server running on port 3001");
});