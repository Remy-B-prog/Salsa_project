import { useState } from 'react';
import type { MovementTimeStep } from '../model';

type TimeStepsEditorProps = {
  value: MovementTimeStep[];
  onChange: (steps: MovementTimeStep[]) => void;
};

export function TimeStepsEditor({ value, onChange }: TimeStepsEditorProps) {
  const [selectedTime, setSelectedTime] = useState(1);
  const availableTimes = Array.from({ length: 18 }, (_, index) => index + 1).filter(
    (time) => !value.some((step) => step.time === time),
  );
  const nextTime = availableTimes.includes(selectedTime) ? selectedTime : availableTimes[0];

  return (
    <fieldset className="video-source time-steps-editor">
      <legend>Description temps par temps</legend>
      <p>Ajoute une description libre pour les temps utiles, de 1 a 18.</p>

      {value.map((step) => (
        <div className="time-step-entry" key={step.time}>
          <div className="form-field">
            <label htmlFor={`time-step-${step.time}`}>Temps {step.time}</label>
            <textarea
              id={`time-step-${step.time}`}
              rows={2}
              value={step.description}
              onChange={(event) =>
                onChange(
                  value.map((item) =>
                    item.time === step.time ? { ...item, description: event.target.value } : item,
                  ),
                )
              }
            />
          </div>
          <button
            type="button"
            className="schema-remove"
            onClick={() => onChange(value.filter((item) => item.time !== step.time))}
          >
            Retirer le temps {step.time}
          </button>
        </div>
      ))}

      {nextTime !== undefined && (
        <div className="time-step-actions">
          <div className="form-field">
            <label htmlFor="new-time-step">Temps a ajouter</label>
            <select
              id="new-time-step"
              value={nextTime}
              onChange={(event) => setSelectedTime(Number(event.target.value))}
            >
              {availableTimes.map((time) => (
                <option key={time} value={time}>
                  Temps {time}
                </option>
              ))}
            </select>
          </div>
          <button
            type="button"
            className="secondary-button"
            onClick={() =>
              onChange(
                [...value, { time: nextTime, description: '' }].sort((a, b) => a.time - b.time),
              )
            }
          >
            Ajouter un temps
          </button>
        </div>
      )}
    </fieldset>
  );
}
