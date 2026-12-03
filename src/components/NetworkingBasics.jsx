import React from 'react';

const devices = [
  { type: 'Router', icon: '⇄', model: 'Cisco ISR 4331', purpose: 'Connects different networks and forwards IP packets.', role: 'WAN/LAN routing' },
  { type: 'Switch', icon: '▦', model: 'Cisco Catalyst 2960', purpose: 'Connects devices within a local area network.', role: 'Ethernet switching' },
  { type: 'Firewall', icon: '▣', model: 'Fortinet FortiGate 60F', purpose: 'Filters traffic based on security rules.', role: 'Traffic security' },
  { type: 'Access Point', icon: 'Wi-Fi', model: 'Ubiquiti UniFi U6 Lite', purpose: 'Provides wireless access to the network.', role: 'Wi-Fi connectivity' },
];

const commands = [
  ['ipconfig', 'Shows IP addressing configuration.', 'ipconfig /all'],
  ['ping', 'Tests simulated reachability to the gateway.', 'ping 192.0.2.1'],
  ['tracert', 'Displays route hops through the simulated network.', 'tracert 192.0.2.80'],
  ['nslookup', 'Checks DNS name resolution.', 'nslookup example.test'],
];

export default function NetworkingBasics({ page, ticketId }) {
  const query = ticketId ? `?ticket=${ticketId}` : '';
  const showDevices = page === 'devices';

  return (
    <div className="training-page lessons-page">
      <h1>{showDevices ? 'Networking Basics · Devices' : 'Networking Basics · Models and Commands'}</h1>
      {showDevices ? (
        <div className="lesson-grid">
          {devices.map(device => (
            <section className="panel lesson-device" key={device.type}>
              <h2>{device.type}</h2>
              <div className="device-content">
                <span className="device-icon" aria-hidden="true">{device.icon}</span>
                <div>
                  <p>{device.purpose}</p>
                  <p className="muted">Example: {device.model}</p>
                  <a href={`#commands${query}`} aria-label={`Learn more about ${device.type}`}>Learn More</a>
                </div>
              </div>
            </section>
          ))}
        </div>
      ) : (
        <div className="lesson-grid">
          <section className="panel lesson-reference">
            <h2>Device identification guide</h2>
            {devices.map(device => (
              <article key={device.model}>
                <h3>{device.model}</h3>
                <p className="device-type">Type: {device.type}</p>
                <p className="muted">Typical role: {device.role}</p>
              </article>
            ))}
          </section>
          <section className="panel lesson-reference">
            <h2>Troubleshooting command reference</h2>
            {commands.map(([name, description, example]) => (
              <article key={name}>
                <h3>{name}</h3>
                <p className="muted">{description}</p>
                <code>{example}</code>
              </article>
            ))}
          </section>
        </div>
      )}
      <div className="page-actions lesson-actions">
        {showDevices ? (
          <a className="action-btn" href={`#commands${query}`}>Next: Commands</a>
        ) : (
          <a className="action-btn" href={`#devices${query}`}>Back: Devices</a>
        )}
        <a className="action-btn" href="#home">Home</a>
        {ticketId && <a className="action-btn soft" href={`#simulation/${ticketId}`}>Back to Troubleshooting</a>}
      </div>
    </div>
  );
}
