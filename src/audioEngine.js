const WAVEFORMS = {
  'SIERRA': 'sawtooth',
  'CUADRADA': 'square',
  'TRIANGULAR': 'triangle'
};

class AudioEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.activeOscillators = new Map();
    this.settings = {
      onoff: true,
      tempo: 140,
      clockSource: 0, // 0: Arp, 1: Solo
      swing: 0.5,
      intervalo: 7,
      ciclos: 5,
      wave: 'TRIANGULAR',
      octTrans: 0,
      semiTrans: 0,
      modula: 0,
      amp: 0.3,
      a: 0.1,
      d: 0.2,
      s: 1.0,
      r: 0.5, // Safe release value
      master: 0.5,
      reverbMix: 0.3, // Added reverb mix
      mode: 1 // 1: Arriba-Abajo, 2: Aleatorio
    };

    this.notes = []; // Active notes from keyboard
    this.arpIndex = 0;
    this.arpCycle = 0;
    this.arpDirection = 1;
    this.nextNoteTime = 0;
    this.timerId = null;
    this.reverbNode = null;
    this.reverbGain = null;
    this.dryGain = null;
  }

  init() {
    if (this.ctx) return;
    this.ctx = new (window.AudioContext || window.webkitAudioContext)();

    this.masterGain = this.ctx.createGain();

    // Reverb Setup
    this.reverbNode = this.ctx.createConvolver();
    this.reverbNode.buffer = this.createImpulseResponse(2.0, 2.0);

    this.reverbGain = this.ctx.createGain();
    this.dryGain = this.ctx.createGain();

    this.masterGain.connect(this.dryGain);
    this.masterGain.connect(this.reverbNode);
    this.reverbNode.connect(this.reverbGain);

    this.dryGain.connect(this.ctx.destination);
    this.reverbGain.connect(this.ctx.destination);

    this.updateMasterVolume();
    this.updateReverbMix();

    this.nextNoteTime = this.ctx.currentTime;
    this.scheduler();
  }

  createImpulseResponse(duration, decay) {
    const sampleRate = this.ctx.sampleRate;
    const length = sampleRate * duration;
    const impulse = this.ctx.createBuffer(2, length, sampleRate);

    for (let channel = 0; channel < 2; channel++) {
      const channelData = impulse.getChannelData(channel);
      for (let i = 0; i < length; i++) {
        channelData[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / length, decay);
      }
    }
    return impulse;
  }

  updateSettings(newSettings) {
    const oldReverbMix = this.settings.reverbMix;
    this.settings = { ...this.settings, ...newSettings };
    if (this.masterGain) {
      this.updateMasterVolume();
      if (oldReverbMix !== this.settings.reverbMix) {
        this.updateReverbMix();
      }
    }
  }

  updateMasterVolume() {
    if (this.masterGain) {
      // We keep masterGain at 1 and control dry/wet relative to it, 
      // or just use master as a global multiplier.
      // Let's use it as a global multiplier for both dry and wet.
      this.masterGain.gain.setTargetAtTime(this.settings.master, this.ctx.currentTime, 0.05);
    }
  }

  updateReverbMix() {
    if (this.reverbGain && this.dryGain) {
      const mix = this.settings.reverbMix; // 0 to 1
      this.reverbGain.gain.setTargetAtTime(mix, this.ctx.currentTime, 0.05);
      this.dryGain.gain.setTargetAtTime(1 - mix, this.ctx.currentTime, 0.05);
    }
  }

  addNote(midiNote) {
    if (!this.notes.includes(midiNote)) {
      this.notes.push(midiNote);
      this.notes.sort((a, b) => a - b);
    }
    if (this.settings.clockSource === 1) { // SOLO mode
      this.playNote(midiNote);
    }
  }

  removeNote(midiNote) {
    this.notes = this.notes.filter(n => n !== midiNote);
    if (this.settings.clockSource === 1) {
      this.stopNote(midiNote);
    }
  }

  playNote(midiNote, time = this.ctx.currentTime) {
    if (!this.settings.onoff) return;

    const freq = this.midiToFreq(midiNote + (this.settings.octTrans * 12) + this.settings.semiTrans);
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = WAVEFORMS[this.settings.wave] || 'sawtooth';
    osc.frequency.setValueAtTime(freq, time);

    // Portamento (Modula)
    if (this.settings.modula > 0) {
      // Simple portamento implementation could go here
    }

    // ADSR
    const { a, d, s, r, amp } = this.settings;
    gain.gain.setValueAtTime(0, time);
    gain.gain.linearRampToValueAtTime(amp, time + a);
    gain.gain.linearRampToValueAtTime(amp * s, time + a + d);

    osc.connect(gain);
    gain.connect(this.masterGain);

    osc.start(time);

    const noteKey = `${midiNote}-${time}`;
    this.activeOscillators.set(noteKey, { osc, gain, midiNote });

    // Handle release if not arpeggiated or manual stop
    if (this.settings.clockSource === 0) {
      const duration = (60 / (this.settings.tempo * 4)) * 0.8;
      this.stopNote(noteKey, time + duration);
    }
  }

  stopNote(midiNoteOrKey, time = this.ctx.currentTime) {
    if (typeof midiNoteOrKey === 'string') {
      const data = this.activeOscillators.get(midiNoteOrKey);
      if (data) {
        this._executeStop(midiNoteOrKey, data, time);
      }
    } else {
      // Find all oscillators for this midi note (Solo mode)
      for (const [key, data] of this.activeOscillators.entries()) {
        if (data.midiNote === midiNoteOrKey) {
          this._executeStop(key, data, time);
        }
      }
    }
  }

  _executeStop(key, data, time) {
    const { osc, gain } = data;
    const release = Math.max(this.settings.r, 0.05); // Ensure safe minimum release
    gain.gain.cancelScheduledValues(time);
    gain.gain.setValueAtTime(gain.gain.value, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + release);
    osc.stop(time + release + 0.1);
    this.activeOscillators.delete(key);
  }

  midiToFreq(midi) {
    return 440 * Math.pow(2, (midi - 69) / 12);
  }

  scheduler() {
    while (this.nextNoteTime < this.ctx.currentTime + 0.1) {
      this.scheduleNote(this.nextNoteTime);
      this.advanceNote();
    }
    this.timerId = setTimeout(() => this.scheduler(), 25);
  }

  scheduleNote(time) {
    if (this.settings.clockSource === 0 && this.notes.length > 0 && this.settings.onoff) {
      const baseNote = this.getCurrentArpNote();
      const intervalShift = this.arpCycle * this.settings.intervalo;
      this.playNote(baseNote + intervalShift, time);
    }
  }

  getCurrentArpNote() {
    if (this.notes.length === 0) return 60;
    if (this.settings.mode === 2) { // Random
      return this.notes[Math.floor(Math.random() * this.notes.length)];
    }
    return this.notes[this.arpIndex % this.notes.length];
  }

  advanceNote() {
    const secondsPerBeat = 60.0 / (this.settings.tempo * 4); // 16th notes

    // Swing implementation
    let swingMultiplier = 1;
    if (this.arpIndex % 2 === 1) {
      swingMultiplier = this.settings.swing * 2;
    }

    this.nextNoteTime += secondsPerBeat * swingMultiplier;

    if (this.notes.length === 0) return;

    this.arpIndex++;
    if (this.arpIndex >= this.notes.length) {
      this.arpIndex = 0;
      this.arpCycle++;
      if (this.arpCycle > this.settings.ciclos) {
        this.arpCycle = 0;
      }
    }
  }
}

export const audioEngine = new AudioEngine();
