import React, { useState, useEffect } from 'react';
import Knob from './components/Knob';
import Keyboard from './components/Keyboard';
import { audioEngine } from './audioEngine';
import { Power, Home } from 'lucide-react';

function App() {
  const [settings, setSettings] = useState({
    onoff: true,
    tempo: 65, // Dreamy Chill
    clockSource: 0,
    swing: 0.5,
    intervalo: 0,
    ciclos: 0,
    wave: 'TRIANGULAR',
    octTrans: 0,
    semiTrans: 0,
    modula: 0.1,
    amp: 0.4,
    a: 0.8, // Slow swell
    d: 1.0,
    s: 0.8,
    r: 1.2,
    reverbMix: 0.7, // Deep reverb
    filterCutoff: 500, // Warm
    filterRes: 1,
    master: 0.12,
    mode: 1
  });

  const [activeNotes, setActiveNotes] = useState([]);
  const [initialized, setInitialized] = useState(false);
  const [keyboardOctave, setKeyboardOctave] = useState(0);

  const KEY_MAP = {
    'a': 0, 'w': 1, 's': 2, 'e': 3, 'd': 4, 'f': 5, 't': 6, 'g': 7, 'y': 8, 'h': 9, 'u': 10, 'j': 11, 'k': 12
  };

  useEffect(() => {
    audioEngine.updateSettings(settings);
  }, [settings]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.repeat) return;
      const noteOffset = KEY_MAP[e.key.toLowerCase()];
      if (noteOffset !== undefined) {
        const midi = 48 + (keyboardOctave * 12) + noteOffset;
        handleNoteOn(midi);
      }
      if (e.key === 'ArrowLeft') shiftOctave(-1);
      if (e.key === 'ArrowRight') shiftOctave(1);
    };

    const handleKeyUp = (e) => {
      const noteOffset = KEY_MAP[e.key.toLowerCase()];
      if (noteOffset !== undefined) {
        const midi = 48 + (keyboardOctave * 12) + noteOffset;
        handleNoteOff(midi);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [keyboardOctave, initialized]);

  const handleInit = () => {
    if (!initialized) {
      audioEngine.init();
      setInitialized(true);
    }
  };

  const shiftOctave = (dir) => {
    setKeyboardOctave(prev => Math.max(-2, Math.min(2, prev + dir)));
  };

  const updateSetting = (key, value) => {
    handleInit();
    setSettings(prev => ({ ...prev, [key]: value }));
  };

  const handleNoteOn = (midi) => {
    handleInit();
    setActiveNotes(prev => prev.includes(midi) ? prev : [...prev, midi]);
    audioEngine.addNote(midi);
  };

  const handleNoteOff = (midi) => {
    setActiveNotes(prev => prev.filter(n => n !== midi));
    audioEngine.removeNote(midi);
  };

  return (
    <div className="app-layout">
      <div className="arpeggiator-container" onClick={handleInit}>
        <div className="header">Arpegiador</div>
        <div className="main-panel">

          {/* CTRL ARPEGIADOR */}
          <div className="section-group">
            <div className="section-title">CRTL. ARPEGIADOR</div>
            <div className="row">
              <Knob label="Vel. Arp." min={1} max={500} value={settings.tempo} onChange={(v) => updateSetting('tempo', v)} />
              <div className="button-group">
                <div style={{ fontSize: '0.7rem', color: '#fff', marginBottom: '5px' }}>Arpegio</div>
                <button
                  className={`custom-button ${settings.clockSource === 1 ? 'active' : ''}`}
                  onClick={() => updateSetting('clockSource', settings.clockSource === 1 ? 0 : 1)}
                >
                  {settings.clockSource === 0 ? 'Arpegio' : 'Solo'}
                </button>
                <div className="checkbox-container" style={{ marginTop: '10px' }}>
                  <div
                    className={`custom-checkbox ${settings.onoff ? 'active' : ''}`}
                    onClick={() => updateSetting('onoff', !settings.onoff)}
                  >
                    {settings.onoff && <div style={{ width: '20px', height: '20px', backgroundColor: '#000' }}></div>}
                  </div>
                  <span>ON/OFF</span>
                </div>
              </div>
            </div>
          </div>

          {/* ARPEGIO */}
          <div className="section-group">
            <div className="section-title">ARPEGIO</div>
            <div className="row">
              <Knob label="Intervalo" min={-4} max={16} value={settings.intervalo} onChange={(v) => updateSetting('intervalo', v)} />
              <Knob label="Ciclos" min={0} max={10} value={settings.ciclos} onChange={(v) => updateSetting('ciclos', v)} />
              <Knob label="SW" min={0} max={2} step={0.1} value={settings.swing} onChange={(v) => updateSetting('swing', v)} />
            </div>
            <div style={{ display: 'flex', justifyContent: 'center', marginTop: '10px' }}>
              <select
                className="custom-select"
                value={settings.mode}
                onChange={(e) => updateSetting('mode', parseInt(e.target.value))}
              >
                <option value={1}>ARRIBA-ABAJO</option>
                <option value={2}>ALEATORIO</option>
              </select>
            </div>
          </div>

          {/* SINTETIZADOR */}
          <div className="section-group">
            <div className="section-title">SINTETIZADOR</div>
            <div className="row" style={{ marginBottom: '15px' }}>
              <div className="select-container">
                <div className="select-label">FORMA</div>
                <select
                  className="custom-select"
                  value={settings.wave}
                  onChange={(e) => updateSetting('wave', e.target.value)}
                >
                  <option value="SIERRA">SIERRA</option>
                  <option value="CUADRADA">CUADRADA</option>
                  <option value="TRIANGULAR">TRIANGULAR</option>
                </select>
              </div>
              <div className="select-container">
                <div className="select-label">OCTAVA</div>
                <select className="custom-select" style={{ width: '50px' }} value={settings.octTrans} onChange={(e) => updateSetting('octTrans', parseInt(e.target.value))}>
                  {[-4, -3, -2, -1, 0, 1, 2, 3, 4].map(n => <option key={n} value={n}>{n}</option>)}
                </select>
              </div>
              <div className="select-container">
                <div className="select-label">SEMI</div>
                <select className="custom-select" style={{ width: '50px' }} value={settings.semiTrans} onChange={(e) => updateSetting('semiTrans', parseInt(e.target.value))}>
                  {Array.from({ length: 23 }, (_, i) => i - 11).map(n => <option key={n} value={n}>{n}</option>)}
                </select>
              </div>
            </div>
            <div className="row">
              <Knob label="Amp" min={0} max={1} step={0.01} value={settings.amp} onChange={(v) => updateSetting('amp', v)} />
              <Knob label="Modula" min={0} max={1} step={0.01} value={settings.modula} onChange={(v) => updateSetting('modula', v)} />
              <Knob label="Reverb" min={0} max={1} step={0.01} value={settings.reverbMix} onChange={(v) => updateSetting('reverbMix', v)} />
            </div>
          </div>

          {/* ENV AMP */}
          <div className="section-group">
            <div className="section-title">ENV AMP</div>
            <div className="row">
              <Knob label="A" min={0.001} max={2} step={0.01} value={settings.a} onChange={(v) => updateSetting('a', v)} />
              <Knob label="D" min={0.001} max={2} step={0.01} value={settings.d} onChange={(v) => updateSetting('d', v)} />
              <Knob label="S" min={0} max={1} step={0.01} value={settings.s} onChange={(v) => updateSetting('s', v)} />
              <Knob label="R" min={0.001} max={2} step={0.01} value={settings.r} onChange={(v) => updateSetting('r', v)} />
            </div>
          </div>

          {/* KEYBOARD & MASTER */}
          <div className="keyboard-section">
            <div className="octave-controls">
              <button className="octave-btn" onClick={() => shiftOctave(1)}>▲</button>
              <span className="octave-label">OCT {keyboardOctave >= 0 ? `+${keyboardOctave}` : keyboardOctave}</span>
              <button className="octave-btn" onClick={() => shiftOctave(-1)}>▼</button>
            </div>
            <Keyboard
              onNoteOn={handleNoteOn}
              onNoteOff={handleNoteOff}
              activeNotes={activeNotes}
              keyboardOctave={keyboardOctave}
            />
            <div className="master-section">
              <Knob label="Master" min={0} max={1} step={0.01} value={settings.master} onChange={(v) => updateSetting('master', v)} />
            </div>
          </div>

          {!initialized && (
            <div style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, display: 'flex', justifyContent: 'center', alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 10, borderRadius: '8px' }}>
              <button onClick={handleInit} style={{ padding: '15px 30px', fontSize: '1.2rem', fontWeight: 'bold', cursor: 'pointer', borderRadius: '30px', border: 'none', backgroundColor: 'var(--accent-teal)', color: 'white' }}>
                CLICK TO START
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="home-action-container">
        <a href="https://phantomstudio-five.vercel.app/" className="home-performance-btn">
          <Home size={28} />
        </a>
      </div>

      <footer className="app-footer">
        @ Grull Picture Web - Juan Sanz - Derechos reservados
      </footer>
    </div>
  );

}

export default App;
