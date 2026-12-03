import React, { useEffect, useState } from 'react';
import { api } from '../api';

const statuses = ['Open', 'In Progress', 'Resolved', 'Saved Draft'];
const priorities = ['All', 'High', 'Medium', 'Low'];

export default function TicketsPage({ go }) {
  const [tickets, setTickets] = useState(null);
  const [priority, setPriority] = useState('All');
  const [selected, setSelected] = useState(null);
  const [error, setError] = useState('');
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    api('tickets').then(data => setTickets(data.tickets)).catch(err => setError(err.message));
  }, []);

  const visibleTickets = (tickets || []).filter(ticket => priority === 'All' || ticket.priority === priority);
  const current = visibleTickets.find(ticket => ticket.id === selected);

  async function deleteTicket() {
    if (!window.confirm(`Delete Ticket ${current.id} and its saved progress?`)) return;
    setDeleting(true);
    setError('');
    try {
      await api(`tickets/${current.id}`, { action: 'delete' });
      setTickets(previous => previous.filter(ticket => ticket.id !== current.id));
      setSelected(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="training-page">
      <div className="page-actions"><a className="action-btn" href="#home">Home</a></div>
      <section className="panel" aria-labelledby="overview">
        <h1 id="overview">Ticket overview</h1>
        <dl className="ticket-stats">
          {statuses.map(status => (
            <div key={status}>
              <dt>{status === 'Saved Draft' ? 'Saved Drafts' : status}</dt>
              <dd>{tickets ? tickets.filter(ticket => ticket.status === status).length : '—'}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="panel" aria-labelledby="all-tickets">
        <div className="section-bar">
          <h2 id="all-tickets">All Training Tickets</h2>
          <div className="page-actions">
            <button className="action-btn" onClick={deleteTicket} disabled={!current || deleting}>Delete Ticket</button>
            <button className="action-btn" onClick={() => go('scenarios')}>Create Ticket</button>
          </div>
        </div>
        <div className="filters" aria-label="Filter tickets by priority">
          <span>Filter by</span>
          {priorities.map(value => (
            <button key={value} aria-pressed={value === priority} onClick={() => setPriority(value)}>{value}</button>
          ))}
        </div>
        {error && <p className="page-error" role="alert">{error}</p>}
        {!tickets && !error && <p role="status">Loading tickets…</p>}
        {tickets && (
          <>
            <div className="table-wrap">
              <table>
                <thead><tr><th>Ticket ID</th><th>Issue</th><th>Priority</th><th>Status</th></tr></thead>
                <tbody>
                  {visibleTickets.map(ticket => (
                    <tr key={ticket.id} className={selected === ticket.id ? 'selected-row' : ''}>
                      <td>
                        <input type="radio" name="selected-ticket" aria-label={`Select Ticket ${ticket.id}`}
                          checked={selected === ticket.id} onChange={() => setSelected(ticket.id)} />
                        <a href={`#ticket/${ticket.id}`}>Ticket {ticket.id}</a>
                      </td>
                      <td>{ticket.issue}</td>
                      <td><span className={`priority ${ticket.priority.toLowerCase()}`}>{ticket.priority}</span></td>
                      <td>{ticket.status}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {visibleTickets.length === 0 && (
              <p className="empty-state">{tickets.length ? 'No tickets match this filter.' : 'No tickets yet. Create a ticket to start training.'}</p>
            )}
            <div className="page-actions end">
              <button className="action-btn soft" disabled={!current || deleting}
                onClick={() => go(current.status === 'Saved Draft' ? `resume/${current.id}` : `ticket/${current.id}`)}>
                {current?.status === 'Saved Draft' ? 'Resume Ticket' : 'View Ticket'}
              </button>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
