let sharedAudioCtx = null;
let nextSoundTime = 0;

function getAudioContext() {
    if (typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!sharedAudioCtx) {
        sharedAudioCtx = new AudioCtx();
    }
    if (sharedAudioCtx.state === 'suspended') {
        sharedAudioCtx.resume().catch(() => {});
    }
    return sharedAudioCtx;
}

function playSequence(notes, gapSec = 0.025) {
    try {
        const ctx = getAudioContext();
        if (!ctx) return;
        let start = Math.max(ctx.currentTime, nextSoundTime);
        notes.forEach(({frequency, duration}) => {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            const end = start + duration;
            osc.type = 'sine';
            osc.frequency.setValueAtTime(frequency, start);
            gain.gain.setValueAtTime(0.14, start);
            gain.gain.exponentialRampToValueAtTime(0.001, end);
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start(start);
            osc.stop(end);
            start = end + gapSec;
        });
        nextSoundTime = start;
    } catch {
        // Ignore audio errors if blocked by browser policy
    }
}

export function playTone(frequency, durationSec = 0.12) {
    playSequence([{frequency, duration: durationSec}], 0);
}

export function playMoveSound() {
    playTone(440, 0.12);
}

export function playCaptureSound() {
    playTone(220, 0.14);
}

export function playQueenCaptureSound() {
    playSequence([
        {frequency: 392, duration: 0.16},
        {frequency: 294, duration: 0.16},
        {frequency: 196, duration: 0.22},
    ]);
}

export function playPromotionSound() {
    playSequence([
        {frequency: 523, duration: 0.14},
        {frequency: 659, duration: 0.14},
        {frequency: 784, duration: 0.14},
    ]);
}

export function playVictorySound() {
    playSequence([
        {frequency: 523, duration: 0.13},
        {frequency: 523, duration: 0.13},
        {frequency: 523, duration: 0.13},
        {frequency: 784, duration: 0.18},
        {frequency: 1047, duration: 0.42},
    ]);
}

export function playDefeatSound() {
    playSequence([
        {frequency: 330, duration: 0.3},
        {frequency: 277, duration: 0.3},
        {frequency: 233, duration: 0.3},
        {frequency: 175, duration: 0.42},
    ]);
}

export function playDrawSound() {
    playSequence([
        {frequency: 392, duration: 0.16},
        {frequency: 440, duration: 0.16},
        {frequency: 392, duration: 0.32},
    ]);
}

export function prefersReducedMotion() {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}
