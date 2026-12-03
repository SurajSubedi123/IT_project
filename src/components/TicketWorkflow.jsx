import React, { useEffect, useState } from 'react';
import { api } from '../api';

function WorkflowHeading({ title, subtitle }) {
  return (
    <>
      <header className="workflow-heading"><h1>{title}</h1></header>
      <p className="workflow-intro">{subtitle}</p>
    </>
  );
}

export function ResumeTicketPage({ id, go }) {
  const [drafts, setDrafts] = useState(null);
  const [selected, setSelected] = useState(id || '');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    api('tickets').then(({ tickets }) => {
      const saved = tickets.filter(ticket => ticket.status === 'Saved Draft')
        .sort((first, second) => new Date(second.updatedAt) - new Date(first.updatedAt));
      setDrafts(saved);
      setSelected(saved.some(ticket => String(ticket.id) === id) ? id : String(saved[0]?.id || ''));
    }).catch(err => setError(err.message));
  }, [id]);

  async function resume(event) {
    event.preventDefault();
    setPending(true);
    setError('');
    try {
      await api(`tickets/${selected}`, { action: 'resume' });
      go(`simulation/${selected}`);
    } catch (err) {
      setError(err.message);
      setPending(false);
    }
  }

  return (
    <div className="training-page workflow-page">
      <WorkflowHeading title="Resume Saved Ticket" subtitle="Select a saved ticket and continue from your last step." />
      <form className="workflow-form workflow-body" onSubmit={resume}>
        {error && <p className="page-error" role="alert">{error}</p>}
        <section className="panel progress-panel">
          {!drafts && !error && <p role="status">Loading saved tickets…</p>}
          {drafts?.length === 0 && <p>No saved drafts yet. Save progress from a simulation to resume it here.</p>}
          {drafts?.length > 0 && (
            <fieldset className="draft-list">
              <legend>Saved Drafts</legend>
              {drafts.map(ticket => (
                <label key={ticket.id}>
                  <input type="radio" name="draft" value={ticket.id}
                    checked={selected === String(ticket.id)} onChange={event => setSelected(event.target.value)}
                    disabled={pending} />
                  Ticket {ticket.id} · {ticket.issue}
                </label>
              ))}
              <p className="muted">Restores device state, command history and student notes.</p>
            </fieldset>
          )}
        </section>
        <div className="page-actions">
          <button className="action-btn soft" disabled={!selected || !drafts?.length || pending}>Resume Troubleshooting</button>
          <a className="action-btn soft" href="#tickets">My Tickets</a>
        </div>
      </form>
    </div>
  );
}

export default function TicketWorkflow({ view, id, go }) {
  const [data, setData] = useState(null);
  const [choices, setChoices] = useState([]);
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  const [saved, setSaved] = useState('');

  useEffect(() => {
    api(`tickets/${id}`).then(setData).catch(err => setError(err.message));
    if (view === 'verify') {
      api('tickets').then(({ tickets }) => setChoices(tickets)).catch(err => setError(err.message));
    }
  }, [id, view]);

  async function update(action, fields = {}) {
    setPending(true);
    setError('');
    setSaved('');
    try {
      const result = await api(`tickets/${id}`, { ...fields, action });
      setData(result);
      if (action === 'save') setSaved('Progress saved. You can reopen this draft from My Tickets.');
      if (action === 'notes') setSaved('Notes saved.');
      if (action === 'resolve') setSaved('Verification passed. Ticket resolved.');
      return true;
    } catch (err) {
      setError(err.message);
      return false;
    } finally {
      setPending(false);
    }
  }

  function message() {
    if (error) return <p className="page-error" role="alert">{error}</p>;
    if (saved) return <p className="notice" role="status">{saved}</p>;
  }

  if (!data) {
    return (
      <div className="training-page">
        {message() || <p role="status">Loading ticket…</p>}
        <a href="#tickets">← Back to Tickets</a>
      </div>
    );
  }

  const { ticket, guidance, verificationPassed, verificationCommands } = data;
  const resolved = ticket.status === 'Resolved';
  const simulation = `simulation/${id}`;

  if (view === 'ticket') {
    async function submitDetails(event) {
      event.preventDefault();
      const action = event.nativeEvent.submitter?.value;
      if (resolved) return go(simulation);
      const fields = Object.fromEntries(new FormData(event.currentTarget));
      if (await update('notes', fields) && action !== 'notes') {
        go(ticket.status === 'Saved Draft' ? `resume/${id}` : simulation);
      }
    }

    return (
      <div className="training-page workflow-page">
        <header className="panel screen-heading">
          <h1>Ticket {id} · {ticket.issue}</h1>
          <p>Training ticket details · {ticket.status} · Priority: {ticket.priority}</p>
        </header>
        <section className="panel detail-panel">
          <h2>Reported symptoms</h2>
          <p className="ticket-text">{ticket.symptom}</p>
          <p className="muted">{ticket.scenario} · Affected device: {ticket.affectedDevice}</p>
          {ticket.notes && <p className="ticket-text"><strong>Additional notes</strong><br />{ticket.notes}</p>}
        </section>
        <section className="panel"><p>{guidance}</p></section>
        <form className="workflow-form" onSubmit={submitDetails}>
          <section className="panel form-fields">
            <label>What did you observe?
              <textarea name="observations" defaultValue={ticket.observations} readOnly={resolved}
                maxLength={4000} placeholder="Type symptoms or findings in your own words…" />
            </label>
            <label>Command output / evidence
              <textarea name="evidence" defaultValue={ticket.evidence} readOnly={resolved}
                maxLength={4000} placeholder="Paste or record the relevant diagnostic results…" />
            </label>
            {ticket.resolutionNote && <p className="ticket-text"><strong>Resolution note</strong><br />{ticket.resolutionNote}</p>}
          </section>
          {message()}
          <div className="notice page-actions spread">
            <a className="action-btn soft" href="#tickets">← Back to Tickets</a>
            <div className="page-actions">
              {!resolved && <button type="submit" className="action-btn soft" value="notes" disabled={pending}>Save Notes</button>}
              <button type="submit" className="action-btn" value="simulation" disabled={pending}>
                {resolved ? 'View Simulation' : ticket.status === 'Saved Draft' ? 'Resume Troubleshooting →' : 'Start Troubleshooting →'}
              </button>
            </div>
          </div>
        </form>
      </div>
    );
  }

  if (view === 'save') {
    return (
      <div className="training-page workflow-page">
        <WorkflowHeading title="Save Ticket Progress" subtitle="Save an unfinished ticket without closing it." />
        <div className="workflow-form workflow-body">
          <section className="panel progress-panel">
            <h2>Ticket {id} · {ticket.status}</h2>
            <p>{ticket.issue}</p>
            <p>Saves scenario, device states, command history and notes.</p>
          </section>
          {message()}
          <div className="page-actions">
            <button type="button" className="action-btn soft" disabled={pending || resolved}
              onClick={() => update('save')}>Save</button>
            <a className="action-btn soft" href={`#${simulation}`}>Return to Troubleshooting</a>
            <a className="action-btn soft" href="#tickets">My Tickets</a>
          </div>
        </div>
      </div>
    );
  }

  async function resolve(event) {
    event.preventDefault();
    await update('resolve', Object.fromEntries(new FormData(event.currentTarget)));
  }

  return (
    <div className="training-page workflow-page">
      <WorkflowHeading title="Verify and Resolve" subtitle="Select a ticket, check the result, then resolve it." />
      <form className="workflow-form workflow-body" onSubmit={resolve}>
        <section className="panel form-fields verification-panel">
          <h2>Verification checklist for selected ticket</h2>
          {resolved ? (
            <p className="ticket-text"><strong>Resolved</strong>{ticket.resolutionNote && <><br />{ticket.resolutionNote}</>}</p>
          ) : (
            <>
              <label className="check-row"><input type="checkbox" name="fixed" required /> The reported problem is fixed</label>
              <label className="check-row"><input type="checkbox" name="tested" required /> The relevant test now succeeds</label>
              {!verificationPassed && (
                <p className="notice">Apply the fix and run {verificationCommands.join(' or ')} in the simulator to verify it.</p>
              )}
              <label>Resolution note
                <textarea name="resolutionNote" rows={3} maxLength={4000} required
                  placeholder="Describe what you changed and how you tested it." />
              </label>
            </>
          )}
        </section>
        <label className="notice ticket-selector">
          Selected ticket
          <select value={id} disabled={pending} onChange={event => go(`verify/${event.target.value}`)}>
            {choices.length ? choices.map(item => (
              <option key={item.id} value={item.id}>Ticket {item.id} · {item.issue}</option>
            )) : <option value={id}>Ticket {id} · {ticket.issue}</option>}
          </select>
        </label>
        {message()}
        <div className="page-actions">
          {!resolved && <button className="action-btn soft" disabled={pending || !verificationPassed}>Resolve and Close</button>}
          <a className="action-btn soft" href={`#${simulation}`}>Back to Simulation</a>
          {resolved && <a className="action-btn soft" href="#tickets">My Tickets</a>}
        </div>
      </form>
    </div>
  );
}
