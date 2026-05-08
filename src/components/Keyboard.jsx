import React from 'react';

const Keyboard = ({ onNoteOn, onNoteOff, activeNotes, keyboardOctave }) => {
  const baseMidi = 48 + (keyboardOctave * 12);
  const notes = [
    { midi: baseMidi + 0, type: 'white', label: `C${3 + keyboardOctave}` },
    { midi: baseMidi + 1, type: 'black' },
    { midi: baseMidi + 2, type: 'white' },
    { midi: baseMidi + 3, type: 'black' },
    { midi: baseMidi + 4, type: 'white' },
    { midi: baseMidi + 5, type: 'white' },
    { midi: baseMidi + 6, type: 'black' },
    { midi: baseMidi + 7, type: 'white' },
    { midi: baseMidi + 8, type: 'black' },
    { midi: baseMidi + 9, type: 'white' },
    { midi: baseMidi + 10, type: 'black' },
    { midi: baseMidi + 11, type: 'white' },
    { midi: baseMidi + 12, type: 'white', label: `C${4 + keyboardOctave}` },
  ];

  const getLeft = (index) => {
    // Map indices to left position for black keys
    const whiteKeyWidth = 20;
    const offsets = [0, 13, 20, 33, 40, 60, 73, 80, 93, 100, 113, 120, 140];
    return offsets[index];
  };

  return (
    <div className="keyboard">
      {notes.map((note, i) => (
        <div
          key={note.midi}
          className={`${note.type}-key ${activeNotes.includes(note.midi) ? 'active' : ''}`}
          style={note.type === 'black' ? { left: `${getLeft(i)}px` } : {}}
          onMouseDown={() => onNoteOn(note.midi)}
          onMouseUp={() => onNoteOff(note.midi)}
          onMouseLeave={() => onNoteOff(note.midi)}
        >
          {note.label && <span style={{ position: 'absolute', bottom: 2, left: 2, fontSize: '8px', color: '#666' }}>{note.label}</span>}
        </div>
      ))}
    </div>
  );
};

export default Keyboard;
