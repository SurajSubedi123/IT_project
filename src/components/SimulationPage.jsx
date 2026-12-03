import React, { useEffect, useState } from 'react';
import { api } from '../api';

export default function SimulationPage({ id, go }) {
  const [data, setData] = useState(null);
  const [device, setDevice] = useState('PC');
  const [command, setCommand] = useState('');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    api(`tickets/${id}`).then(result => {
      setData(result);
      setDevice(result.logs.at(-1)?.device || 'PC');
    }).catch(err => setError(err.message));
  }, [id]);

  async function act(action) {
    setPending(true);
    setError('');
    setMessage('');
    try {
      const result = await api(`tickets/${id}`, { action, device, command });
      setData(result);
      if (action === 'run') setCommand('');
      if (action === 'repair') setMessage('Simulated fix applied. Run a command again to check the result.');
    } catch (err) {
      setError(err.message);
    } finally {
      setPending(false);
    }
  }

  if (!data) {
    return (
      <div className="training-page">
        {error ? <p className="page-error" role="alert">{error}</p> : <p role="status">Loading ticket…</p>}
        <a href="#tickets">← My Tickets</a>
      </div>
    );
  }

  const { ticket, devices, logs, commands, repair, guidance, verificationPassed, verificationCommands } = data;
  const resolved = ticket.status === 'Resolved';
  const deviceLogs = logs.filter(log => log.device === device);

  return (
    <div className="training-page simulation-page">
      <header className="panel screen-heading">
        <h1>Troubleshooting Simulation</h1>
        <p>Investigate the symptom by selecting a device and typing diagnostic commands.</p>
      </header>
      <section className="panel simulation-details" aria-label="Ticket details">
        <h2>Ticket {ticket.id} · {ticket.issue}</h2>
        <p className="ticket-text">{ticket.symptom}</p>
        <fieldset>
          <legend>Choose active terminal</legend>
          {Object.entries(devices).map(([value, name]) => (
            <label key={name}>
              <input type="radio" name="device" checked={device === value} onChange={() => setDevice(value)} />
              {name}
            </label>
          ))}
        </fieldset>
        <p className="muted">Network devices: PC → Switch → Router · Status: {ticket.status}</p>
      </section>

      <section className="terminal" aria-label="Simulated terminal">
        <h2>Simulated terminal · {devices[device]}</h2>
        <div className="command-log" role="log" aria-label="Command history">
          {deviceLogs.length === 0 && <p>No commands run on this device yet.</p>}
          {deviceLogs.map(log => <pre key={log.id}>{'> ' + log.command + '\n' + log.output}</pre>)}
        </div>
        {!resolved && (
          <form onSubmit={event => { event.preventDefault(); act('run'); }}>
            <label htmlFor="command">Command</label>
            <input id="command" value={command} onChange={event => setCommand(event.target.value)}
              placeholder="Type a command here…" autoComplete="off" spellCheck="false" maxLength={80} />
            <button className="action-btn" disabled={pending || !command.trim()}>Run Command ↵</button>
          </form>
        )}
      </section>

      <section className="panel command-help" aria-label="Available diagnostics">
        <p>Commands: {commands[device].map(text => <code key={text}>{text}</code>)}</p>
        {!resolved && repair && !ticket.repaired && (
          <button className="action-btn soft" disabled={pending} onClick={() => act('repair')}>{repair}</button>
        )}
        <p className="muted">{guidance}</p>
        {!resolved && ticket.repaired && (
          <p>{verificationPassed ? 'Verification test passed.' : `To confirm the fix, run ${verificationCommands.join(' or ')}.`}</p>
        )}
      </section>
      {error && <p className="page-error" role="alert">{error}</p>}
      {message && <p className="notice" role="status">{message}</p>}

      <div className="page-actions simulation-actions">
        <button className="action-btn" onClick={() => go('tickets')}>← My Tickets</button>
        {!resolved && (
          <>
            <button className="action-btn" disabled={pending} onClick={() => go(`save/${id}`)}>Save Progress</button>
            <button className="action-btn" disabled={pending} onClick={() => go(`verify/${id}`)}>Verify &amp; Resolve</button>
          </>
        )}
        <button className="action-btn" onClick={() => go(`devices?ticket=${id}`)}>
          Networking Basics
        </button>
      </div>
      <a className="edit-ticket-link" href={`#ticket/${id}`}>{resolved ? 'View ticket details and resolution' : 'View ticket details and add notes'}</a>
    </div>
  );
}
