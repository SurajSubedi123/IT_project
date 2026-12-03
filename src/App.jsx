import React, { useEffect, useState } from 'react';
import { api } from './api';
import Navbar from './components/Navbar';
import LoginPage from './components/LoginPage';
import HomePage from './components/HomePage';
import TicketsPage from './components/TicketsPage';
import ScenariosPage from './components/ScenariosPage';
import SimulationPage from './components/SimulationPage';
import CreateTicketPage from './components/CreateTicketPage';
import TicketWorkflow, { ResumeTicketPage } from './components/TicketWorkflow';
import NetworkingBasics from './components/NetworkingBasics';
import './training.css';

function getPage() {
  return window.location.hash.slice(1) || 'home';
}

function go(page) {
  window.location.hash = page;
}

export default function App() {
  const [page, setPage] = useState(getPage);
  const [session, setSession] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    function updatePage() {
      setPage(getPage());
      setError('');
      window.scrollTo(0, 0);
    }
    window.addEventListener('hashchange', updatePage);
    return () => window.removeEventListener('hashchange', updatePage);
  }, []);

  useEffect(() => {
    api('session').then(setSession).catch(err => setError(err.message));
  }, []);

  function signedIn(user) {
    setSession(previous => ({ ...previous, user }));
    if (section === 'login' || section === 'signup') go('tickets');
  }

  async function signOut() {
    try {
      await api('logout', {});
      setSession(previous => ({ ...previous, user: null }));
      go('login');
    } catch (err) {
      setError(err.message);
    }
  }

  const [route, query = ''] = page.split('?');
  const [section, item] = route.split('/');
  const validId = item && /^\d+$/.test(item);
  const isTicketView = ['ticket', 'simulation', 'save', 'verify'].includes(section) && validId;
  const isResume = section === 'resume' && (!item || validId);
  const isCreate = section === 'create' && item && /^[a-z-]+$/.test(item);
  const returnTicket = new URLSearchParams(query).get('ticket');
  const user = session?.user;
  const needsLogin = !user && (section === 'tickets' || section === 'scenarios' || isCreate || isTicketView || isResume);
  const activePage = needsLogin ? 'login' : section;
  let screen;

  if (!session) {
    screen = error
      ? <div className="training-page"><button className="action-btn" onClick={() => window.location.reload()}>Retry connection</button></div>
      : <p className="training-page" role="status">Connecting to the simulator…</p>;
  } else if (activePage === 'home') {
    screen = <HomePage user={user} scenarioCount={session.scenarioCount} go={go} />;
  } else if (activePage === 'login' || activePage === 'signup') {
    const initialForm = needsLogin ? null : activePage;
    screen = <LoginPage key={page} initialForm={initialForm} onSignedIn={signedIn} />;
  } else if (activePage === 'tickets') {
    screen = <TicketsPage go={go} />;
  } else if (activePage === 'scenarios') {
    screen = <ScenariosPage key={page} go={go} initialSelection={new URLSearchParams(query).get('selected')} />;
  } else if (isCreate) {
    screen = <CreateTicketPage key={item} slug={item} go={go} />;
  } else if (isResume) {
    screen = <ResumeTicketPage key={page} id={item} go={go} />;
  } else if (isTicketView && section === 'simulation') {
    screen = <SimulationPage key={item} id={item} go={go} />;
  } else if (isTicketView) {
    screen = <TicketWorkflow key={route} view={section} id={item} go={go} />;
  } else if (section === 'devices' || section === 'commands') {
    screen = <NetworkingBasics page={section} ticketId={user && /^\d+$/.test(returnTicket || '') ? returnTicket : null} />;
  } else {
    screen = <div className="training-page"><h1>Page not found</h1><a href="#home">Return to Home</a></div>;
  }

  return (
    <>
      <Navbar page={activePage} user={user} signOut={signOut} />
      <main>
        {error && <p className="training-page page-error" role="alert">{error}</p>}
        {screen}
      </main>
    </>
  );
}
