const express = require('express');
const cors = require('cors');

const app = express();
const PORT = 5000;

// Enable CORS for all routes
app.use(cors());

// Simulation helper functions
const randomInRange = (min, max) => Math.random() * (max - min) + min;

const generateSensorData = () => {
    return {
        timestamp: new Date().toISOString(),
        // Temperature: 36.5 - 37.5 Celsius
        temperature: parseFloat(randomInRange(36.5, 37.5).toFixed(2)),

        // Pressure: 98.0 - 102.0 (Arbitrary IoT value)
        pressure: parseFloat(randomInRange(98.0, 102.0).toFixed(2)),

        // SpO2: 95.0 - 100.0 %
        spo2: parseFloat(randomInRange(95.0, 100.0).toFixed(1)),

        // Skin Conductance (GSR): 0.5 - 5.0 uS
        skin_conductance: parseFloat(randomInRange(0.5, 5.0).toFixed(3))
    };
};

// Routes
app.get('/', (req, res) => {
    res.json({
        status: 'running',
        service: 'BioSentry IoT Simulator (Node.js)'
    });
});

app.get('/metrics', (req, res) => {
    const data = generateSensorData();
    res.json(data);
});

// Start server
app.listen(PORT, () => {
    console.log(`BioSentry IoT Simulator running on http://localhost:${PORT}`);
});
