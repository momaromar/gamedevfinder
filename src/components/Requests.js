import React, { useState } from 'react';
import { useApp } from '../state/AppState';
import Icon from './Icon';
import { Avatar, Tags } from './Tags';
import { ContactPanel, ProfileDetail } from './DeveloperCard';

export default function Requests({ notify, onDiscover }) {
  const { state, user, respond, busy } = useApp();
  const [tab, setTab] = useState('received');
  const [detailId, setDetailId] = useState(null);
  const incoming = state.requests.filter(r => r.recipient === user.id && r.status === 'pending').length;
  const connected = state.requests.filter(r => r.status === 'accepted').length;
  const sent = state.requests.filter(r => r.sender === user.id && r.status !== 'accepted').length;
  const shown = state.requests.filter(r => tab === 'connections' ? r.status === 'accepted' : tab === 'sent' ? r.sender === user.id && r.status !== 'accepted' : r.recipient === user.id && r.status !== 'accepted');
  const people = Object.fromEntries(state.developers.map(person => [person.id, person]));
  const detail = people[detailId];
  const detailConnected = state.requests.some(r => r.status === 'accepted' && (r.sender === detailId || r.recipient === detailId));
  const decide = async (request, status) => {
    if (!await respond(request.id, status)) return;
    if (status === 'accepted') { setTab('connections'); notify('You’re connected! Contact details are now available.'); }
    else notify('Request declined.');
  };
  const keyboardTab = event => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    const tabs = ['received', 'sent', 'connections'];
    const next = event.key === 'Home' ? 'received' : event.key === 'End' ? 'connections' : tabs[(tabs.indexOf(tab) + (event.key === 'ArrowRight' ? 1 : 2)) % 3];
    setTab(next); document.getElementById(`tab-${next}`)?.focus();
  };
  return <div className="requests-page">
    <div className="page-intro"><span className="eyebrow">GOOD THINGS START HERE</span><h1>Your next team, taking shape.</h1><p>A shared idea today. Something playable tomorrow.</p></div>
    <div className="request-tabs" role="tablist" aria-label="Request views">
      {[['received', 'Received', incoming], ['sent', 'Sent', sent], ['connections', 'Connections', connected]].map(([id, label, count]) => <button key={id} role="tab" id={`tab-${id}`} aria-controls="requests-panel" aria-selected={tab === id} tabIndex={tab === id ? 0 : -1} onKeyDown={keyboardTab} onClick={() => setTab(id)}>{label}<span>{count}</span></button>)}
    </div>
    <div id="requests-panel" role="tabpanel" aria-labelledby={`tab-${tab}`} className="request-list">
      {!shown.length && <div className="empty-state"><span className="empty-icon"><Icon name={tab === 'connections' ? 'people' : 'requests'} size={34} /></span><h2>{tab === 'connections' ? 'Your team is out there.' : 'No requests here yet.'}</h2><p>{tab === 'sent' ? 'Find someone you’d love to build with and send your first pitch.' : tab === 'connections' ? 'Accept a request to connect and share contact details.' : 'New collaboration requests will appear here.'}</p><button className="button primary" onClick={onDiscover}>Discover developers</button></div>}
      {shown.map(request => {
        const person = people[request.sender === user.id ? request.recipient : request.sender];
        if (!person) return <article className="request-card" key={request.id}><p>This profile is no longer available.</p></article>;
        return <article className="request-card" key={request.id}>
          <div className="request-card-header"><Avatar person={person} /><div><button className="name-button" onClick={() => setDetailId(person.id)}>{person.name}</button><p>{person.roles.join(' · ')}</p></div><span className={`status-tag ${request.status}`}>{request.status === 'accepted' ? 'Connected' : request.status === 'pending' ? 'Pending' : 'Declined'}</span></div>
          <div className="request-pitch"><span className="micro muted">{request.sender === user.id ? 'YOUR PITCH' : 'THEIR IDEA'}</span><p>{request.pitch}</p></div>
          <Tags ids={person.wantTagIds} tone="violet" />
          {request.status === 'accepted' ? <ContactPanel person={person} notify={notify} /> : <div className="request-actions"><button className="text-button" onClick={() => setDetailId(person.id)}>View full profile</button>{request.recipient === user.id && request.status === 'pending' ? <div><button className="button secondary compact" disabled={busy} onClick={() => decide(request, 'declined')}>Decline</button><button className="button primary compact" disabled={busy} onClick={() => decide(request, 'accepted')}><Icon name="check" size={16} />Accept request</button></div> : <span className="muted small">{request.status === 'pending' ? 'Awaiting a response' : 'Contact details remain private'}</span>}</div>}
        </article>;
      })}
    </div>
    {detail && <ProfileDetail person={detail} connected={detailConnected} notify={notify} onClose={() => setDetailId(null)} />}
  </div>;
}
