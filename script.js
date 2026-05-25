// ===== WaveBreaker - Breathing Exercise Visualizer =====

// ===== Configuration =====
const TECHNIQUES = {
    '478': { name: '4-7-8 Relaxing', inhale: 4, hold1: 7, exhale: 8, hold2: 0 },
    'box': { name: 'Box Breathing', inhale: 4, hold1: 4, exhale: 4, hold2: 4 },
    'coherent': { name: '4-4-4 Coherent', inhale: 4, hold1: 4, exhale: 4, hold2: 0 }
};

// ===== State =====
let state = {
    isRunning: false,
    currentTechnique: '478',
    currentPhase: 'idle', // idle, inhale, hold1, exhale, hold2
    phaseProgress: 0,
    cycleCount: 0,
    sessionStartTime: null,
    sessionTimerInterval: null,
    breathAnimationId: null,
    waveAnimationId: null,
    particleAnimationId: null,
    soundEnabled: false,
    theme: 'dark',
    breathingScale: 1
};

// ===== DOM Elements =====
const elements = {
    ambientBg: document.getElementById('ambientBg'),
    waveCanvas: document.getElementById('waveCanvas'),
    particleCanvas: document.getElementById('particleCanvas'),
    breathingCircle: document.getElementById('breathingCircle'),
    breathingText: document.getElementById('breathingText'),
    progressRing: document.getElementById('progressRing'),
    phaseDots: document.getElementById('phaseDots'),
    sessionTimer: document.getElementById('sessionTimer'),
    cycleCount: document.getElementById('cycleCount'),
    currentTechnique: document.getElementById('currentTechnique'),
    startBtn: document.getElementById('startBtn'),
    customInputs: document.getElementById('customInputs'),
    soundToggle: document.getElementById('soundToggle'),
    themeToggle: document.getElementById('themeToggle'),
    historyBtn: document.getElementById('historyBtn'),
    historyModal: document.getElementById('historyModal'),
    modalClose: document.getElementById('modalClose'),
    historyList: document.getElementById('historyList')
};

// ===== Canvas Setup =====
const waveCtx = elements.waveCanvas.getContext('2d');
const particleCtx = elements.particleCanvas.getContext('2d');
let particles = [];

function resizeCanvases() {
    const dpr = window.devicePixelRatio || 1;
    const width = window.innerWidth;
    const height = window.innerHeight;

    elements.waveCanvas.width = width * dpr;
    elements.waveCanvas.height = height * dpr;
    elements.waveCanvas.style.width = `${width}px`;
    elements.waveCanvas.style.height = `${height}px`;
    waveCtx.scale(dpr, dpr);

    elements.particleCanvas.width = width * dpr;
    elements.particleCanvas.height = height * dpr;
    elements.particleCanvas.style.width = `${width}px`;
    elements.particleCanvas.style.height = `${height}px`;
    particleCtx.scale(dpr, dpr);
}

// ===== Wave Animation =====
let waveOffset = 0;

function drawWaves() {
    const width = elements.waveCanvas.width / (window.devicePixelRatio || 1);
    const height = elements.waveCanvas.height / (window.devicePixelRatio || 1);

    waveCtx.clearRect(0, 0, width, height);

    const waveAmplitude = 30 * state.breathingScale;
    const waveFrequency = 0.02;
    const waveSpeed = 0.03;

    // Draw multiple wave layers
    const waves = [
        { y: height * 0.65, amplitude: waveAmplitude, frequency: waveFrequency, speed: waveSpeed, color: 'rgba(6, 182, 212, 0.15)' },
        { y: height * 0.7, amplitude: waveAmplitude * 0.8, frequency: waveFrequency * 1.2, speed: waveSpeed * 0.8, color: 'rgba(139, 92, 246, 0.12)' },
        { y: height * 0.75, amplitude: waveAmplitude * 0.6, frequency: waveFrequency * 0.8, speed: waveSpeed * 1.2, color: 'rgba(59, 130, 246, 0.1)' }
    ];

    waves.forEach(wave => {
        waveCtx.beginPath();
        waveCtx.moveTo(0, height);

        for (let x = 0; x <= width; x += 2) {
            const y = wave.y + Math.sin(x * wave.frequency + waveOffset * wave.speed) * wave.amplitude
                + Math.sin(x * wave.frequency * 0.5 + waveOffset * wave.speed * 0.7) * wave.amplitude * 0.5;
            waveCtx.lineTo(x, y);
        }

        waveCtx.lineTo(width, height);
        waveCtx.closePath();
        waveCtx.fillStyle = wave.color;
        waveCtx.fill();
    });

    waveOffset += 1;
    state.waveAnimationId = requestAnimationFrame(drawWaves);
}

// ===== Particle System =====
class Particle {
    constructor() {
        this.reset();
    }

    reset() {
        const width = elements.particleCanvas.width / (window.devicePixelRatio || 1);
        const height = elements.particleCanvas.height / (window.devicePixelRatio || 1);

        this.x = Math.random() * width;
        this.y = Math.random() * height;
        this.size = Math.random() * 3 + 1;
        this.speedX = (Math.random() - 0.5) * 0.5;
        this.speedY = (Math.random() - 0.5) * 0.3 - 0.2;
        this.opacity = Math.random() * 0.5 + 0.1;
        this.fadeSpeed = Math.random() * 0.005 + 0.002;
        this.growing = Math.random() > 0.5;
    }

    update() {
        this.x += this.speedX;
        this.y += this.speedY;

        // Breathing effect
        if (state.isRunning) {
            const breathFactor = state.currentPhase === 'inhale' ? 1.02 :
                state.currentPhase === 'exhale' ? 0.98 : 1;
            this.speedX *= breathFactor;
            this.speedY *= breathFactor;
        }

        // Fade in/out
        if (this.growing) {
            this.opacity += this.fadeSpeed;
            if (this.opacity >= 0.6) this.growing = false;
        } else {
            this.opacity -= this.fadeSpeed;
            if (this.opacity <= 0.1) {
                this.reset();
                this.growing = true;
            }
        }

        // Wrap around
        const width = elements.particleCanvas.width / (window.devicePixelRatio || 1);
        const height = elements.particleCanvas.height / (window.devicePixelRatio || 1);
        if (this.x < 0) this.x = width;
        if (this.x > width) this.x = 0;
        if (this.y < 0) this.y = height;
        if (this.y > height) this.y = 0;
    }

    draw(ctx) {
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 255, 255, ${this.opacity})`;
        ctx.fill();
    }
}

function initParticles() {
    particles = [];
    const count = Math.min(50, Math.floor(window.innerWidth * window.innerHeight / 20000));
    for (let i = 0; i < count; i++) {
        particles.push(new Particle());
    }
}

function drawParticles() {
    const width = elements.particleCanvas.width / (window.devicePixelRatio || 1);
    const height = elements.particleCanvas.height / (window.devicePixelRatio || 1);

    particleCtx.clearRect(0, 0, width, height);

    particles.forEach(particle => {
        particle.update();
        particle.draw(particleCtx);
    });

    state.particleAnimationId = requestAnimationFrame(drawParticles);
}

// ===== Sound System =====
let audioContext = null;

function initAudio() {
    if (audioContext) return;
    audioContext = new (window.AudioContext || window.webkitAudioContext)();
}

function playChime(frequency = 440, duration = 0.3) {
    if (!state.soundEnabled || !audioContext) return;

    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();

    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);

    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(frequency, audioContext.currentTime);

    gainNode.gain.setValueAtTime(0, audioContext.currentTime);
    gainNode.gain.linearRampToValueAtTime(0.15, audioContext.currentTime + 0.05);
    gainNode.gain.exponentialRampToValueAtTime(0.001, audioContext.currentTime + duration);

    oscillator.start(audioContext.currentTime);
    oscillator.stop(audioContext.currentTime + duration);
}

// ===== Breathing Logic =====
function getTechnique() {
    if (state.currentTechnique === 'custom') {
        return {
            name: 'Custom',
            inhale: parseInt(document.getElementById('customInhale').value) || 4,
            hold1: parseInt(document.getElementById('customHold1').value) || 0,
            exhale: parseInt(document.getElementById('customExhale').value) || 4,
            hold2: parseInt(document.getElementById('customHold2').value) || 0
        };
    }
    return TECHNIQUES[state.currentTechnique];
}

function getTotalDuration() {
    const tech = getTechnique();
    return tech.inhale + tech.hold1 + tech.exhale + tech.hold2;
}

function updatePhaseDots(phase) {
    const dots = elements.phaseDots.querySelectorAll('.phase-dot');
    dots.forEach(dot => {
        dot.classList.remove('active', 'inhale', 'hold', 'exhale');
    });

    if (phase === 'inhale') {
        dots[0].classList.add('active', 'inhale');
    } else if (phase === 'hold1') {
        dots[1].classList.add('active', 'hold');
    } else if (phase === 'exhale') {
        dots[2].classList.add('active', 'exhale');
    } else if (phase === 'hold2') {
        dots[3].classList.add('active', 'hold');
    }
}

function updateAmbientBg(phase) {
    elements.ambientBg.className = 'ambient-bg';
    if (phase === 'inhale') elements.ambientBg.classList.add('inhale');
    else if (phase === 'hold1' || phase === 'hold2') elements.ambientBg.classList.add('hold');
    else if (phase === 'exhale') elements.ambientBg.classList.add('exhale');
}

function updateBreathingCircle(phase, progress) {
    const circle = elements.breathingCircle;
    const tech = getTechnique();

    let scale = 1;
    if (phase === 'inhale') {
        scale = 1 + (progress * 0.3); // Scale up to 1.3
    } else if (phase === 'exhale') {
        scale = 1.3 - (progress * 0.3); // Scale down to 1
    } else if (phase === 'hold1') {
        scale = 1.3; // Stay expanded
    } else if (phase === 'hold2') {
        scale = 1; // Stay contracted
    }

    state.breathingScale = scale;
    circle.style.transform = `scale(${scale})`;

    // Update progress ring
    const circumference = 2 * Math.PI * 90; // radius = 90
    let totalProgress = 0;

    if (phase === 'inhale') {
        totalProgress = (progress * tech.inhale) / getTotalDuration();
    } else if (phase === 'hold1') {
        totalProgress = (tech.inhale + progress * tech.hold1) / getTotalDuration();
    } else if (phase === 'exhale') {
        totalProgress = (tech.inhale + tech.hold1 + progress * tech.exhale) / getTotalDuration();
    } else if (phase === 'hold2') {
        totalProgress = (tech.inhale + tech.hold1 + tech.exhale + progress * tech.hold2) / getTotalDuration();
    }

    const offset = circumference * (1 - totalProgress);
    elements.progressRing.style.strokeDashoffset = offset;
}

function updateBreathingText(phase) {
    const texts = {
        'inhale': 'Breathe In',
        'hold1': 'Hold',
        'exhale': 'Breathe Out',
        'hold2': 'Hold',
        'idle': 'Ready'
    };
    elements.breathingText.textContent = texts[phase] || 'Ready';
}

async function runBreathingCycle() {
    const tech = getTechnique();
    const phases = [];

    if (tech.inhale > 0) phases.push({ name: 'inhale', duration: tech.inhale });
    if (tech.hold1 > 0) phases.push({ name: 'hold1', duration: tech.hold1 });
    if (tech.exhale > 0) phases.push({ name: 'exhale', duration: tech.exhale });
    if (tech.hold2 > 0) phases.push({ name: 'hold2', duration: tech.hold2 });

    for (const phase of phases) {
        if (!state.isRunning) return;

        state.currentPhase = phase.name;
        updatePhaseDots(phase.name);
        updateAmbientBg(phase.name);
        updateBreathingText(phase.name);

        // Play chime on phase transition
        if (phase.name === 'inhale') playChime(523.25, 0.4); // C5
        else if (phase.name === 'hold1') playChime(659.25, 0.3); // E5
        else if (phase.name === 'exhale') playChime(392, 0.4); // G4
        else if (phase.name === 'hold2') playChime(493.88, 0.3); // B4

        // Animate through phase duration
        const startTime = Date.now();
        const durationMs = phase.duration * 1000;

        await new Promise(resolve => {
            function animate() {
                if (!state.isRunning) {
                    resolve();
                    return;
                }

                const elapsed = Date.now() - startTime;
                const progress = Math.min(elapsed / durationMs, 1);

                state.phaseProgress = progress;
                updateBreathingCircle(phase.name, progress);

                if (progress < 1) {
                    state.breathAnimationId = requestAnimationFrame(animate);
                } else {
                    resolve();
                }
            }
            animate();
        });
    }

    state.cycleCount++;
    elements.cycleCount.textContent = state.cycleCount;
}

async function startBreathing() {
    if (state.isRunning) return;

    state.isRunning = true;
    state.cycleCount = 0;
    state.sessionStartTime = Date.now();
    elements.cycleCount.textContent = '0';
    elements.breathingCircle.classList.add('active');

    // Update button
    elements.startBtn.classList.add('running');
    elements.startBtn.querySelector('.start-btn__text').textContent = 'Stop Session';
    elements.startBtn.querySelector('.start-btn__icon').textContent = '⏸';

    // Start session timer
    state.sessionTimerInterval = setInterval(updateSessionTimer, 1000);

    // Disable technique switching
    document.querySelectorAll('.technique-btn').forEach(btn => btn.disabled = true);

    // Run breathing cycles
    while (state.isRunning) {
        await runBreathingCycle();
    }
}

function stopBreathing() {
    state.isRunning = false;
    state.currentPhase = 'idle';

    // Cancel animations
    if (state.breathAnimationId) cancelAnimationFrame(state.breathAnimationId);

    // Reset UI
    elements.breathingCircle.classList.remove('active');
    elements.breathingCircle.style.transform = 'scale(1)';
    elements.breathingText.textContent = 'Ready';
    elements.ambientBg.className = 'ambient-bg';
    elements.progressRing.style.strokeDashoffset = 2 * Math.PI * 90;

    // Reset phase dots
    const dots = elements.phaseDots.querySelectorAll('.phase-dot');
    dots.forEach(dot => dot.classList.remove('active', 'inhale', 'hold', 'exhale'));

    // Update button
    elements.startBtn.classList.remove('running');
    elements.startBtn.querySelector('.start-btn__text').textContent = 'Begin Session';
    elements.startBtn.querySelector('.start-btn__icon').textContent = '▶';

    // Stop timer
    if (state.sessionTimerInterval) {
        clearInterval(state.sessionTimerInterval);
        state.sessionTimerInterval = null;
    }

    // Enable technique switching
    document.querySelectorAll('.technique-btn').forEach(btn => btn.disabled = false);

    // Save session
    if (state.cycleCount > 0) {
        saveSession();
    }

    // Reset breathing scale
    state.breathingScale = 1;
}

// ===== Timer =====
function updateSessionTimer() {
    if (!state.sessionStartTime) return;

    const elapsed = Math.floor((Date.now() - state.sessionStartTime) / 1000);
    const minutes = Math.floor(elapsed / 60);
    const seconds = elapsed % 60;

    elements.sessionTimer.textContent = `${minutes}:${seconds.toString().padStart(2, '0')}`;
}

// ===== Session History =====
function saveSession() {
    const sessions = JSON.parse(localStorage.getItem('wavebreaker_sessions') || '[]');
    const tech = getTechnique();
    const elapsed = Math.floor((Date.now() - state.sessionStartTime) / 1000);

    sessions.unshift({
        date: new Date().toISOString(),
        technique: tech.name,
        cycles: state.cycleCount,
        duration: elapsed
    });

    // Keep only last 50 sessions
    if (sessions.length > 50) sessions.length = 50;

    localStorage.setItem('wavebreaker_sessions', JSON.stringify(sessions));
}

function loadHistory() {
    const sessions = JSON.parse(localStorage.getItem('wavebreaker_sessions') || '[]');

    if (sessions.length === 0) {
        elements.historyList.innerHTML = '<p class="empty-state">No sessions recorded yet.</p>';
        return;
    }

    elements.historyList.innerHTML = sessions.map(session => {
        const date = new Date(session.date);
        const dateStr = date.toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
        const durationStr = `${Math.floor(session.duration / 60)}:${(session.duration % 60).toString().padStart(2, '0')}`;

        return `
            <div class="history-item">
                <div class="history-info">
                    <span class="history-technique">${session.technique}</span>
                    <span class="history-date">${dateStr}</span>
                </div>
                <div class="history-stats">
                    <div class="history-stat">
                        <span class="history-stat-label">Cycles</span>
                        <span class="history-stat-value">${session.cycles}</span>
                    </div>
                    <div class="history-stat">
                        <span class="history-stat-label">Duration</span>
                        <span class="history-stat-value">${durationStr}</span>
                    </div>
                </div>
            </div>
        `;
    }).join('');
}

// ===== Theme =====
function toggleTheme() {
    state.theme = state.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', state.theme);
    elements.themeToggle.querySelector('.icon').textContent = state.theme === 'dark' ? '🌙' : '☀️';
    localStorage.setItem('wavebreaker_theme', state.theme);
}

// ===== Sound =====
function toggleSound() {
    state.soundEnabled = !state.soundEnabled;
    elements.soundToggle.querySelector('.icon').textContent = state.soundEnabled ? '🔊' : '🔇';

    if (state.soundEnabled) {
        initAudio();
    }

    localStorage.setItem('wavebreaker_sound', state.soundEnabled);
}

// ===== Event Listeners =====
function initEventListeners() {
    // Start/Stop button
    elements.startBtn.addEventListener('click', () => {
        if (state.isRunning) {
            stopBreathing();
        } else {
            startBreathing();
        }
    });

    // Technique buttons
    document.querySelectorAll('.technique-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            if (state.isRunning) return;

            document.querySelectorAll('.technique-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');

            state.currentTechnique = btn.dataset.technique;
            const tech = getTechnique();
            elements.currentTechnique.textContent = tech.name.split(' ')[0];

            // Show/hide custom inputs
            elements.customInputs.style.display = state.currentTechnique === 'custom' ? 'grid' : 'none';
        });
    });

    // Theme toggle
    elements.themeToggle.addEventListener('click', toggleTheme);

    // Sound toggle
    elements.soundToggle.addEventListener('click', toggleSound);

    // History modal
    elements.historyBtn.addEventListener('click', () => {
        loadHistory();
        elements.historyModal.classList.add('active');
    });

    elements.modalClose.addEventListener('click', () => {
        elements.historyModal.classList.remove('active');
    });

    elements.historyModal.addEventListener('click', (e) => {
        if (e.target === elements.historyModal) {
            elements.historyModal.classList.remove('active');
        }
    });

    // Keyboard shortcuts
    document.addEventListener('keydown', (e) => {
        if (e.code === 'Space') {
            e.preventDefault();
            if (state.isRunning) stopBreathing();
            else startBreathing();
        }
        if (e.code === 'Escape') {
            elements.historyModal.classList.remove('active');
        }
    });

    // Window resize
    window.addEventListener('resize', () => {
        resizeCanvases();
        initParticles();
    });
}

// ===== Initialization =====
function init() {
    // Load saved preferences
    const savedTheme = localStorage.getItem('wavebreaker_theme');
    if (savedTheme) {
        state.theme = savedTheme;
        document.documentElement.setAttribute('data-theme', state.theme);
        elements.themeToggle.querySelector('.icon').textContent = state.theme === 'dark' ? '🌙' : '☀️';
    }

    const savedSound = localStorage.getItem('wavebreaker_sound');
    if (savedSound === 'true') {
        state.soundEnabled = true;
        elements.soundToggle.querySelector('.icon').textContent = '🔊';
    }

    // Setup
    resizeCanvases();
    initParticles();
    initEventListeners();

    // Start animations
    drawWaves();
    drawParticles();

    // Initial UI state
    const tech = getTechnique();
    elements.currentTechnique.textContent = tech.name.split(' ')[0];
}

// Start the app
document.addEventListener('DOMContentLoaded', init);
