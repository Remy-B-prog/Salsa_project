import { useState } from 'react';
import type { MovementTimeStep } from '../model';
import { getTimeStepLabel, MAX_TIME_STEPS } from '../timeStepCount';

type TimeStepsEditorProps = {
  value: MovementTimeStep[];
  onChange: (steps: MovementTimeStep[]) => void;
};

export function TimeStepsEditor({ value, onChange }: TimeStepsEditorProps) {
  const [selectedTime, setSelectedTime] = useState(1);
  const availableTimes = Array.from({ length: MAX_TIME_STEPS }, (_, index) => index + 1).filter(
    (time) => !value.some((step) => step.time === time),
  );
  const nextTime = availableTimes.includes(selectedTime) ? selectedTime : availableTimes[0];

  return (
    <fieldset className="video-source time-steps-editor">
      <legend>Description temps par temps</legend>
      <p>Ajoute des descriptions libres ; les temps 1 a 8 recommencent jusqu'a trois fois.</p>

      {value.map((step) => (
        <div className="time-step-entry" key={step.time}>
          <div className="form-field">
            <label htmlFor={`time-step-${step.time}`}>{getTimeStepLabel(step.time)}</label>
            <textarea
              id={`time-step-${step.time}`}
              aria-label={
                step.time > 8 ? `${getTimeStepLabel(step.time)} (position ${step.time})` : undefined
              }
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
            aria-label={
              step.time > 8
                ? `Retirer le ${getTimeStepLabel(step.time).toLowerCase()} (position ${step.time})`
                : undefined
            }
            onClick={() => onChange(value.filter((item) => item.time !== step.time))}
          >
            Retirer le {getTimeStepLabel(step.time).toLowerCase()}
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
                <option
                  key={time}
                  value={time}
                  aria-label={time > 8 ? `${getTimeStepLabel(time)} (position ${time})` : undefined}
                >
                  {getTimeStepLabel(time)}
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
