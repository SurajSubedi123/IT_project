import React from 'react';

const titles = {
  home: 'Home',
  login: 'Login and Sign Up',
  signup: 'Login and Sign Up',
  tickets: 'My Tickets Dashboard',
  scenarios: 'Select Scenario',
  create: 'Create Ticket',
  ticket: 'Ticket Details',
  save: 'Save Ticket Progress',
  resume: 'Resume Saved Ticket',
  verify: 'Verify and Resolve',
  devices: 'Networking Basics / Devices',
  commands: 'Networking Basics / Models and Commands',
  simulation: 'Troubleshooting Simulation',
};

export default function Navbar({ page, user, signOut }) {
  return (
    <header className="site-header">
      <div className="site-brand">
        <a href="#home">IT SIMULATION PROJECT</a>
        {titles[page] && <span> / {titles[page]}</span>}
      </div>
      <nav aria-label="Main navigation">
        <a href="#home" aria-current={page === 'home' ? 'page' : undefined}>Home View</a>
        {user ? (
          <>
            <a href="#tickets" aria-current={page === 'tickets' ? 'page' : undefined}>My Tickets</a>
            <span className="student-name">{user.name}</span>
            <button type="button" onClick={signOut}>Sign Out</button>
          </>
        ) : (
          <a href="#login" aria-current={page === 'login' || page === 'signup' ? 'page' : undefined}>Login &amp; Sign Up</a>
        )}
      </nav>
    </header>
  );
}
