import React, { useEffect, useState } from 'react';
import { api } from '../api';

export default function ScenariosPage({ go, initialSelection }) {
  const [scenarios, setScenarios] = useState(null);
  const [selected, setSelected] = useState(initialSelection || '');
  const [error, setError] = useState('');

  useEffect(() => {
    api('scenarios').then(data => setScenarios(data.scenarios)).catch(err => setError(err.message));
  }, []);

  const chosen = scenarios?.find(scenario => scenario.slug === selected);

  function continueToForm(event) {
    event.preventDefault();
    if (chosen) go(`create/${chosen.slug}`);
  }

  return (
    <div className="training-page">
      <header className="panel screen-heading">
        <h1>Select Scenario</h1>
        <p>Choose a training problem. The underlying fault is hidden until you investigate.</p>
      </header>
      <form onSubmit={continueToForm} className="scenario-form">
        {error && <p className="page-error" role="alert">{error}</p>}
        {!scenarios && !error && <p role="status">Loading scenarios…</p>}
        {scenarios?.map(scenario => (
          <div key={scenario.slug} className={`panel scenario ${selected === scenario.slug ? 'chosen' : ''}`}>
            <h2>{scenario.name}</h2>
            <p>Symptom: {scenario.symptom}</p>
            <p className="muted">Devices: {scenario.devices} · Skills: {scenario.skills}</p>
            <label className="scenario-choice">
              <input type="radio" name="scenario" value={scenario.slug} checked={selected === scenario.slug}
                onChange={() => setSelected(scenario.slug)}
                aria-label={`Select ${scenario.name}`} />
              Select this scenario
            </label>
          </div>
        ))}
        {chosen && (
          <p className="notice" role="status">
            Selected: {chosen.name}
          </p>
        )}
        <div className="page-actions spread">
          <a className="action-btn" href="#home">← Home</a>
          <button className="action-btn" disabled={!chosen}>
            Continue → Create Ticket
          </button>
        </div>
      </form>
    </div>
  );
}
