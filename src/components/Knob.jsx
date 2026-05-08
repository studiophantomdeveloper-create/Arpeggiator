import React, { useState, useEffect, useRef } from 'react';

const Knob = ({ label, min, max, value, onChange, step = 1 }) => {
  const [internalValue, setInternalValue] = useState(value);
  const knobRef = useRef(null);
  const startY = useRef(0);
  const startValue = useRef(0);

  useEffect(() => {
    setInternalValue(value);
  }, [value]);

  const handleMouseDown = (e) => {
    startY.current = e.clientY;
    startValue.current = internalValue;
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
  };

  const handleMouseMove = (e) => {
    const deltaY = startY.current - e.clientY;
    const range = max - min;
    const speed = range / 200; // Adjust sensitivity
    let newValue = startValue.current + deltaY * speed;
    newValue = Math.max(min, Math.min(max, newValue));
    
    if (step) {
      newValue = Math.round(newValue / step) * step;
    }

    setInternalValue(newValue);
    onChange(newValue);
  };

  const handleMouseUp = () => {
    window.removeEventListener('mousemove', handleMouseMove);
    window.removeEventListener('mouseup', handleMouseUp);
  };

  const percentage = ((internalValue - min) / (max - min)) * 270; // 270 degrees of rotation
  const rotation = percentage - 135; // Offset to start at -135deg

  const displayValue = step < 1 ? internalValue.toFixed(2) : Math.round(internalValue);

  return (
    <div className="knob-container">
      <div className="knob-value">{displayValue}</div>
      <div 
        className="knob-outer" 
        onMouseDown={handleMouseDown}
        style={{ '--percentage': `${(internalValue - min) / (max - min) * 100}%` }}
      >
        <div className="knob-inner" style={{ transform: `rotate(${rotation}deg)` }}>
          <div className="knob-pointer"></div>
        </div>
      </div>
      <div className="knob-label">{label}</div>
    </div>
  );
};

export default Knob;
