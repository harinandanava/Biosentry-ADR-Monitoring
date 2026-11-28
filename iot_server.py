import random
import time
from flask import Flask, jsonify
from flask_cors import CORS
from datetime import datetime

app = Flask(__name__)
CORS(app)  # Enable CORS for all routes

def generate_sensor_data():
    """Generates simulated sensor data."""
    # Simulate body temperature (36.0 - 37.5 C)
    temp = round(random.uniform(36.0, 37.5), 2)
    
    # Simulate pressure (Assuming arbitrary unit or contact pressure ~ 10-20 or purely synthetic)
    # User didn't specify unit, so providing a generic fluctuating value.
    # If Blood Pressure, it's usually two numbers. Let's provide a single 'pressure' value 
    # as requested, maybe atmospheric ~1013 hPa or something else.
    # Let's stick to a generic value that looks like it's measuring something dynamic.
    # e.g. 98.0 - 102.0
    pressure = round(random.uniform(98.0, 102.0), 2)
    
    # Simulate SpO2 (95 - 100 %)
    spo2 = round(random.uniform(95.0, 100.0), 1)
    
    # Simulate SC / GSR (Skin Conductance) in microSiemens (0.1 - 5.0 uS)
    # Stress/arousal usually increases this.
    skin_conductance = round(random.uniform(0.5, 5.0), 3)

    return {
        "timestamp": datetime.now().isoformat(),
        "temperature": temp,
        "pressure": pressure,
        "spo2": spo2,
        "skin_conductance": skin_conductance
    }

@app.route('/metrics', methods=['GET'])
def get_metrics():
    data = generate_sensor_data()
    return jsonify(data)

@app.route('/', methods=['GET'])
def health_check():
    return jsonify({"status": "running", "service": "BioSentry IoT Simulator"})

if __name__ == '__main__':
    # Run on all interfaces to make it accessible if needed, port 5000
    print("Starting BioSentry IoT Simulator on port 5000...")
    app.run(host='0.0.0.0', port=5000, debug=True)
