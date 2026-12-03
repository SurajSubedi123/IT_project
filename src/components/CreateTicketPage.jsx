import React, { useEffect, useState } from 'react';
import { api } from '../api';

export default function CreateTicketPage({ slug, go }) {
  const [scenario, setScenario] = useState(null);
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);

  useEffect(() => {
    api('scenarios').then(({ scenarios }) => {
      const match = scenarios.find(item => item.slug === slug);
      if (match) setScenario(match);
      else setError('Choose a training scenario before creating a ticket.');
    }).catch(err => setError(err.message));
  }, [slug]);

  async function createTicket(event) {
    event.preventDefault();
    const fields = Object.fromEntries(new FormData(event.currentTarget));
    setPending(true);
    setError('');
    try {
      const { ticket } = await api('tickets', { ...fields, scenario: slug });
      go(`simulation/${ticket.id}`);
    } catch (err) {
      setError(err.message);
      setPending(false);
    }
  }

  return (
    <div className="training-page workflow-page">
      <header className="panel screen-heading">
        <h1>Create Ticket</h1>
        <p>Describe the issue in your own words before opening the troubleshooting workspace.</p>
      </header>
      {error && <p className="page-error" role="alert">{error}</p>}
      {scenario ? (
        <form className="workflow-form" onSubmit={createTicket}>
          <section className="panel form-fields">
            <label>Selected scenario<input value={scenario.name} readOnly /></label>
            <label>Issue title
              <input name="title" maxLength={100} placeholder={`e.g. ${scenario.issue}`} required />
            </label>
            <label>Describe the symptoms
              <textarea name="symptoms" rows={2} maxLength={2000}
                placeholder="Enter what you observed in your own words." required />
            </label>
            <label>Affected device
              <input name="affectedDevice" defaultValue={scenario.defaultDevice} maxLength={100} required />
            </label>
            <fieldset className="priority-options">
              <legend>Priority</legend>
              {['Low', 'Medium', 'High'].map(priority => (
                <label key={priority}>
                  <input type="radio" name="priority" value={priority} defaultChecked={priority === scenario.priority} />
                  {priority}
                </label>
              ))}
            </fieldset>
            <label>Additional notes (optional)
              <textarea name="notes" rows={2} maxLength={4000} placeholder="When did it start? What have you tried?" />
            </label>
          </section>
          <div className="notice page-actions spread">
            <a className="action-btn" href={`#scenarios?selected=${slug}`}>← Select Scenario</a>
            <button className="action-btn" disabled={pending}>
              {pending ? 'Creating ticket…' : 'Start Simulation →'}
            </button>
          </div>
        </form>
      ) : (
        <a className="action-btn" href="#scenarios">← Select Scenario</a>
      )}
    </div>
  );
}
