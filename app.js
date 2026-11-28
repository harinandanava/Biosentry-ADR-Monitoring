 * BioSentry Application Logic
    * Handles navigation, state management, and sensor simulation.
 * Includes Mock Backend(AuthService).
 */

// Mock Backend Service
const AuthService = {
    STORAGE_KEY: 'biosentry_db_users',

    getUsers: function () {
        return JSON.parse(localStorage.getItem(this.STORAGE_KEY) || '[]');
    },

    saveUser: function (user) {
        const users = this.getUsers();
        users.push(user);
        localStorage.setItem(this.STORAGE_KEY, JSON.stringify(users));
    },

    findUser: function (identifier) { // Email or Mobile
        const users = this.getUsers();
        return users.find(u => u.email === identifier || u.mobile === identifier);
    },

    register: function (data) {
        if (this.findUser(data.email)) return { success: false, msg: "Email already registered" };
        if (this.findUser(data.mobile)) return { success: false, msg: "Mobile already registered" };

        // Simulating Password Hash (In real app, use bcrypt)
        const passwordHash = btoa(data.password);

        const newUser = {
            id: 'BIO-' + Math.floor(Math.random() * 10000),
            name: data.name,
            email: data.email,
            mobile: data.mobile,
            passwordHash: passwordHash,
            role: 'patient',
            created_at: new Date().toISOString()
        };

        this.saveUser(newUser);
        return { success: true, user: newUser };
    },

    login: function (identifier, password) {
        const user = this.findUser(identifier);

        // Check User & Password Hash
        if (user && user.passwordHash === btoa(password)) {
            // Remove sensitive data for session
            const sessionUser = { ...user };
            delete sessionUser.passwordHash;
            return { success: true, user: sessionUser };
        }
        return { success: false, msg: "Invalid credentials" };
    }
};

const app = {
    state: {
        currentUser: null,
        isMonitoring: false,
        alerts: [],
        vitals: {
            hr: 75,
            spo2: 98,
            temp: 36.6,
            bpSys: 120,
            bpDia: 80,
            movement: "Resting" // NEW
        },
        profile: {}, // NEW: Extended Profile
        medication: {}, // NEW: Med Details
        chartInstance: null,
        stream: null // Webcam stream
    },

    // Configuration
    thresholds: {
        hr: { min: 60, max: 100 },
        spo2: { min: 95, max: 100 },
        temp: { min: 36.1, max: 37.2 },
        bpSys: { min: 90, max: 120 },
        bpDia: { min: 60, max: 80 }
    },

    init: function () {
        console.log("BioSentry Initialized");

        // Splash Screen Logic
        setTimeout(() => {
            const splash = document.getElementById('splash-screen');
            splash.style.opacity = '0';
            splash.style.transition = 'opacity 0.5s';
            setTimeout(() => {
                splash.style.display = 'none';
                this.checkAuth();
            }, 500);
        }, 2500); // 2.5s Splash

        // Initialize Chart
        this.initChart();
    },

    checkAuth: function () {
        const user = localStorage.getItem('biosentry_user');
        if (user) {
            this.state.currentUser = JSON.parse(user);
            // Changed Flow: Login -> Onboarding (Ad)
            this.navigate('onboarding-screen');
        } else {
            this.navigate('auth-screen');
        }
    },

    // NEW: Onboarding Logic
    currentSlide: 0,
    showSlide: function (index) {
        const slides = document.querySelectorAll('.slide');
        const dots = document.querySelectorAll('.dot');
        const btnText = document.getElementById('onboarding-btn-text');

        slides.forEach(s => s.classList.remove('active'));
        dots.forEach(d => d.classList.remove('active'));

        slides[index].classList.add('active');
        dots[index].classList.add('active');

        this.currentSlide = index;

        if (index === slides.length - 1) {
            btnText.innerText = "Profile Setup";
        } else {
            btnText.innerText = "Next";
        }
    },

    nextSlideOrFinish: function () {
        const slides = document.querySelectorAll('.slide');
        if (this.currentSlide < slides.length - 1) {
            this.showSlide(this.currentSlide + 1);
        } else {
            this.flowNext('profile');
        }
    },

    // Flow Manager
    flowNext: function (step) {
        if (step === 'profile') {
            this.navigate('setup-profile-screen');
        } else if (step === 'medication') {
            // Save Profile Data
            this.state.profile = {
                gender: document.getElementById('setup-gender').value,
                age: document.getElementById('setup-age').value,
                weight: document.getElementById('setup-weight').value,
                pregnancy: document.getElementById('setup-pregnancy').value,
                conditions: document.getElementById('setup-conditions').value
            };

            // Set User Name in Welcome Screen
            const userName = this.state.currentUser ? this.state.currentUser.name : "Patient";
            document.getElementById('welcome-user-name').innerText = userName;

            this.navigate('setup-medication-screen');
        } else if (step === 'pairing') {
            // Save Med Data
            this.state.medication = {
                name: document.getElementById('med-name').value,
                batch: document.getElementById('med-batch').value,
                time: document.getElementById('med-time').value,
                date: document.getElementById('med-date').value
            };
            this.navigate('pairing-screen');
            this.simulatePairing();
        } else if (step === 'monitor') {
            this.navigate('dashboard-screen');
            this.startMonitoring();
        }
    },

    simulatePairing: function () {
        const status = document.getElementById('pairing-status');
        const btn = document.getElementById('btn-pair-continue');

        status.innerText = "Searching for Devices...";
        status.style.color = "var(--text-secondary)";

        setTimeout(() => {
            status.innerText = "Connecting to BioSentry Band...";
            setTimeout(() => {
                status.innerText = "✓ Device Paired Successfully!";
                status.style.color = "var(--success-color)";
                btn.style.display = 'inline-block';
            }, 1500);
        }, 2000);
    },

    startWebcam: async function () {
        try {
            const video = document.getElementById('webcam-feed');
            this.state.stream = await navigator.mediaDevices.getUserMedia({ video: true });
            video.srcObject = this.state.stream;
            document.querySelector('.recording-indicator').style.display = 'block';
        } catch (err) {
            alert("Camera access denied or n/a. Using simulated analysis.");
            console.error("Cam Error:", err);
        }
    },

    stopWebcam: function () {
        if (this.state.stream) {
            this.state.stream.getTracks().forEach(track => track.stop());
            document.querySelector('.recording-indicator').style.display = 'none';
        }
    },

    finishMonitoring: function () {
        this.stopWebcam();
        this.state.isMonitoring = false; // Stop loops
        this.navigate('ai-report-screen');
        this.runAIAnalysis();
    },

    runAIAnalysis: function () {
        const loading = document.getElementById('analysis-loading');
        const result = document.getElementById('analysis-result');
        loading.style.display = 'block';
        result.style.display = 'none';

        // Simulate AI Processing Time
        setTimeout(() => {
            loading.style.display = 'none';
            result.style.display = 'block';
            this.generateriskReport();
        }, 3000);
    },

    generateriskReport: function () {
        // Logic: Check max HR/BP recorded during session + "Mock" Visual Symptom
        const v = this.state.vitals;
        const banner = document.getElementById('risk-banner');
        const list = document.getElementById('ai-logic-list');
        const action = document.getElementById('ai-action-card');

        // Randomize "Visual" Finding for Demo
        const visualRisk = Math.random() > 0.7; // 30% chance of visual finding
        const isCritical = v.hr > 110 || v.spo2 < 92 || visualRisk;

        if (isCritical) {
            banner.className = 'risk-indicator risk-high';
            banner.innerHTML = '<h2>HIGH RISK DETECTED</h2><p>Potential ADR Identified</p>';

            let reasons = "";
            if (v.hr > 110) reasons += "<li>Tachycardia detected (HR > 110)</li>";
            if (v.spo2 < 92) reasons += "<li>Hypoxia detected (SpO2 < 92%)</li>";
            if (visualRisk) reasons += "<li>AI Vision: Facial Distress/Rash detected.</li>";

            list.innerHTML = reasons || "<li>Complex anomaly detected.</li>";

            const medName = this.state.medication.name || "Unknown Med";

            action.innerHTML = `
                <div class="card-header"><span class="card-title" style="color:var(--danger-color)">Actions Required</span></div>
                <div style="background: #ffe3e3; padding: 10px; border-radius: 8px; margin-bottom: 15px;">
                    <p class="text-sm"><strong>Simulated Alert:</strong> Reaction to ${medName}</p>
                </div>
                
                <button class="btn btn-danger" onclick="app.reportPharmacovigilance('${medName}')">⚠ Report to Pharmacovigilance</button>
                <div style="height: 10px;"></div>
                <button class="btn btn-primary" onclick="window.location.href='tel:911'">Call Emergency</button>
            `;

            // Auto-Alert Logic
            this.generateAlert("High Risk: AI Prediction. Doctor Notified.", "critical");

        } else {
            banner.className = 'risk-indicator risk-low';
            banner.innerHTML = '<h2>LOW RISK</h2><p>No immediate ADR detected</p>';
            list.innerHTML = "<li>Vitals within baseline.</li><li>No visible distress symptoms.</li>";
            action.innerHTML = '<div class="card-header"><span class="card-title">Recommendation</span></div><p>Continue monitoring medication course.</p>';
        }
    },

    reportPharmacovigilance: function (medName) {
        alert("Alert Sent to Pharmacovigilance Centre:\\n\\nPatient ID: BIO-4921\\nMedicine: " + medName + "\\nSeverity: High\\n\\n(Simulated)");
        console.log("PHARMACOVIGILANCE API: Report Sent for " + medName);
    },

    login: function () {
        const id = document.getElementById('login-id').value;
        const pass = document.getElementById('login-pass').value;

        if (!id || !pass) {
            alert("Please enter credentials");
            return;
        }

        const res = AuthService.login(id, pass);
        if (res.success) {
            this.state.currentUser = res.user;
            localStorage.setItem('biosentry_user', JSON.stringify(res.user));
            this.navigate('dashboard-screen');
            this.startMonitoring();
            // Reset Fields
            document.getElementById('login-id').value = '';
            document.getElementById('login-pass').value = '';
        } else {
            alert(res.msg);
        }
    },

    register: function () {
        const name = document.getElementById('reg-name').value;
        const email = document.getElementById('reg-email').value;
        const mobile = document.getElementById('reg-mobile').value;
        const pass = document.getElementById('reg-pass').value;
        const terms = document.getElementById('reg-terms').checked;

        if (!name || !email || !mobile || !pass) {
            alert("Please fill all fields");
            return;
        }
        if (!terms) {
            alert("Please accept Terms & Conditions");
            return;
        }

        const res = AuthService.register({ name, email, mobile, password: pass });

        if (res.success) {
            alert("Registration Successful! Please Login.");
            this.switchAuthTab('login');
        } else {
            alert(res.msg);
        }
    },

    forgotPassword: function () {
        const email = prompt("Enter your registered Email:");
        if (email) {
            alert(`OTP sent to ${email} (Simulation)`);
        }
    },

    switchAuthTab: function (tab) {
        const formLogin = document.getElementById('form-login');
        const formSignup = document.getElementById('form-signup');
        const tabs = document.querySelectorAll('.auth-tab');

        if (tab === 'login') {
            formLogin.style.display = 'block';
            formSignup.style.display = 'none';
            tabs[0].classList.add('active');
            tabs[1].classList.remove('active');
        } else {
            formLogin.style.display = 'none';
            formSignup.style.display = 'block';
            tabs[0].classList.remove('active');
            tabs[1].classList.add('active');
        }
    },

    logout: function () {
        this.state.currentUser = null;
        this.state.isMonitoring = false;
        localStorage.removeItem('biosentry_user');
        this.navigate('auth-screen');
    },

    navigate: function (screenId) {
        // Hide all screens
        document.querySelectorAll('.screen').forEach(s => {
            s.classList.remove('active');
            s.style.display = 'none';
        });

        // Show target screen
        const target = document.getElementById(screenId);
        if (target) {
            target.style.display = target.id === 'auth-screen' ? 'flex' : 'block';

            // Small timeout to allow display:block to apply before adding active class for animation
            setTimeout(() => {
                target.classList.add('active');
            }, 10);
        }

        // Update Bottom Nav
        document.querySelectorAll('.nav-item').forEach(item => {
            item.classList.toggle('active', item.dataset.target === screenId);
        });

        // Hide Navigation on Auth Screen
        const nav = document.querySelector('.bottom-nav');
        const header = document.querySelector('.app-header');
        const emergency = document.querySelector('.emergency-btn');

        if (screenId === 'auth-screen') {
            if (nav) nav.style.display = 'none';
            if (emergency) emergency.style.display = 'none';
        } else {
            if (nav) nav.style.display = 'flex';
            if (emergency) emergency.style.display = 'flex';
        }
    },

    startMonitoring: function () {
        if (this.state.isMonitoring) return;
        this.state.isMonitoring = true;

        setInterval(() => {
            if (!this.state.currentUser) return;
            this.simulateData();
            this.updateDashboard();
            this.checkADR();
        }, 2000); // Update every 2 seconds
    },

    simulateData: function () {
        // Random fluctuation helper
        const fluctuate = (val, range) => {
            const change = (Math.random() - 0.5) * range;
            return parseFloat((val + change).toFixed(1));
        };

        // Simulate Heart Rate (occasional spikes)
        let newHr = fluctuate(this.state.vitals.hr, 4);
        // drift back to normal if too high/low absent event
        if (newHr > 110) newHr -= 2;
        if (newHr < 50) newHr += 2;
        this.state.vitals.hr = newHr;

        // SpO2
        this.state.vitals.spo2 = Math.min(100, Math.max(90, fluctuate(this.state.vitals.spo2, 1)));

        // Temp
        this.state.vitals.temp = fluctuate(this.state.vitals.temp, 0.2);

        // BP
        this.state.vitals.bpSys = Math.floor(fluctuate(this.state.vitals.bpSys, 3));
        this.state.vitals.bpDia = Math.floor(fluctuate(this.state.vitals.bpDia, 2));

        // Update Chart
        this.updateChart(new Date().toLocaleTimeString(), this.state.vitals.hr);
    },

    checkADR: function () {
        const v = this.state.vitals;
        const t = this.thresholds;
        let healthState = 'Normal';
        let alertMessage = "";

        // Simple Check Logic
        if (v.hr > t.hr.max || v.hr < t.hr.min ||
            v.spo2 < t.spo2.min ||
            v.temp > t.temp.max) {

            healthState = 'Warning';

            // Critical Check
            if (v.hr > 120 || v.spo2 < 90) {
                healthState = 'Critical';
                alertMessage = `Critical Vitals detected! HR: ${v.hr.toFixed(0)}, SpO2: ${v.spo2.toFixed(1)}%`;
                this.generateAlert(alertMessage, 'critical');
            } else if (Math.random() > 0.9) { // Don't spam warnings
                this.generateAlert("Abnormal vital signs detected.", 'warning');
            }
        }

        this.updateStatus(healthState);
    },

    updateDashboard: function () {
        const v = this.state.vitals;
        document.getElementById('val-hr').textContent = v.hr.toFixed(0);
        document.getElementById('val-spo2').textContent = v.spo2.toFixed(1);
        document.getElementById('val-temp').textContent = v.temp.toFixed(1);
        document.getElementById('val-bp').textContent = `${v.bpSys}/${v.bpDia}`;
    },

    updateStatus: function (status) {
        const badge = document.getElementById('health-status-badge');
        const badgeText = badge.querySelector('span:last-child') || badge; // Keep the dot

        badge.className = 'status-badge'; // reset
        if (status === 'Normal') {
            badge.classList.add('status-normal');
            badge.innerHTML = '<span class="dot" style="width: 8px; height: 8px; background: currentColor; border-radius: 50%; margin-right: 6px;"></span>Normal';
        } else if (status === 'Warning') {
            badge.classList.add('status-warning');
            badge.innerHTML = '<ion-icon name="warning"></ion-icon>Warning';
        } else {
            badge.classList.add('status-critical');
            badge.innerHTML = '<ion-icon name="alert-circle"></ion-icon>Critical';
        }
    },

    generateAlert: function (msg, type) {
        // Avoid duplicate alerts in short span
        const lastAlert = this.state.alerts[0];
        if (lastAlert && (Date.now() - lastAlert.timestamp < 10000)) return;

        const alert = {
            id: Date.now(),
            msg: msg,
            type: type,
            timestamp: Date.now(),
            timeStr: new Date().toLocaleTimeString()
        };

        this.state.alerts.unshift(alert);
        this.renderAlerts();

        // Simulate auto-notification to healthcare provider
        if (type === 'critical') {
            console.log("SENDING ALERT TO DOCTOR:", alert);
        }
    },

    renderAlerts: function () {
        const list = document.getElementById('alerts-list');
        if (!list) return;

        if (this.state.alerts.length === 0) {
            list.innerHTML = `<div class="card"><p class="text-muted" style="text-align: center;">No recent alerts</p></div>`;
            return;
        }

        list.innerHTML = this.state.alerts.map(a => `
            <div class="card" style="border-left: 4px solid ${a.type === 'critical' ? 'var(--critical-color)' : 'var(--warning-color)'}">
                <div class="card-header" style="margin-bottom: 5px;">
                    <span class="card-title" style="color: ${a.type === 'critical' ? 'var(--critical-color)' : 'var(--warning-color)'}">
                        ${a.type.toUpperCase()}
                    </span>
                    <span class="text-muted text-xs">${a.timeStr}</span>
                </div>
                <p>${a.msg}</p>
            </div>
        `).join('');
    },

    triggerEmergency: function () {
        if (confirm("Call Emergency Services (911)?")) {
            alert("Calling Ambulance...");
            this.generateAlert("Emergency Call Triggered by Patient", "critical");
        }
    },

    initChart: function () {
        const ctx = document.getElementById('vitalChart');
        if (!ctx) return;

        this.state.chartInstance = new Chart(ctx, {
            type: 'line',
            data: {
                labels: [],
                datasets: [{
                    label: 'Heart Rate',
                    data: [],
                    borderColor: '#00b894',
                    tension: 0.4,
                    fill: false,
                    pointRadius: 0
                }]
            },
            options: {
                responsive: true,
                plugins: { legend: { display: false } },
                scales: {
                    x: { display: false },
                    y: { display: false } // minimalist
                },
                animation: { duration: 0 }
            }
        });
    },

    updateChart: function (label, value) {
        if (!this.state.chartInstance) return;

        const chart = this.state.chartInstance;
        if (chart.data.labels.length > 20) {
            chart.data.labels.shift();
            chart.data.datasets[0].data.shift();
        }
        chart.data.labels.push(label);
        chart.data.datasets[0].data.push(value);
        chart.update();
    }
};

// Initialize on Load
document.addEventListener('DOMContentLoaded', () => {
    app.init();
});
