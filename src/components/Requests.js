import React, { useState } from 'react';
import { useApp } from '../state/AppState';
import { developerById } from '../data/seed';
import Icon from './Icon';
import { Avatar, Tags } from './Tags';
import { ContactPanel, ProfileDetail } from './DeveloperCard';

export default function Requests({ notify, onDiscover }) {
  const { state, dispatch } = useApp();
  const [tab, setTab] = useState('received');
  const [detail, setDetail] = useState(null);
  const incoming = state.requests.filter(r => r.recipient === 'me' && r.status === 'pending').length;
  const connected = state.requests.filter(r => r.status === 'accepted').length;
  const shown = state.requests.filter(r => tab === 'connections' ? r.status === 'accepted' : tab === 'sent' ? r.sender === 'me' && r.status !== 'accepted' : r.recipient === 'me' && r.status !== 'accepted');
  const respond = (request, status) => {
    dispatch({ type: 'RESPOND', id: request.id, status });
    if (status === 'accepted') { setTab('connections'); notify('You’re connected! Contact details are now available.'); }
    else notify('Request declined.');
  };
  return <div className="requests-page"><div className="page-intro"><span className="eyebrow">GOOD THINGS START HERE</span><h1>Your next team, taking shape.</h1><p>A shared idea today. Something playable tomorrow.</p></div>
    <div className="request-tabs" role="tablist" aria-label="Request views">{[['received', 'Received', incoming], ['sent', 'Sent', state.requests.filter(r => r.sender === 'me' && r.status !== 'accepted').length], ['connections', 'Connections', connected]].map(([id, label, count]) => <button key={id} role="tab" id={`tab-${id}`} aria-controls="requests-panel" aria-selected={tab === id} tabIndex={tab === id ? 0 : -1} onKeyDown={event => { const tabs = ['received', 'sent', 'connections']; if (['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) { event.preventDefault(); const next = event.key === 'Home' ? 'received' : event.key === 'End' ? 'connections' : tabs[(tabs.indexOf(tab) + (event.key === 'ArrowRight' ? 1 : 2)) % 3]; setTab(next); document.getElementById(`tab-${next}`)?.focus(); } }} onClick={() => setTab(id)}>{label}<span>{count}</span></button>)}</div>
    <div id="requests-panel" role="tabpanel" aria-labelledby={`tab-${tab}`} className="request-list">
      {!shown.length && <div className="empty-state"><span className="empty-icon"><Icon name={tab === 'connections' ? 'people' : 'requests'} size={34} /></span><h2>{tab === 'connections' ? 'Your team is out there.' : 'A little quiet here, for now.'}</h2><p>{tab === 'sent' ? 'Find someone you’d love to build with and send your first pitch.' : tab === 'connections' ? 'Accept a request to connect and share contact details.' : 'You’ve caught up with your incoming requests.'}</p><button className="button primary" onClick={onDiscover}>Discover developers</button></div>}
      {shown.map(request => { const person = developerById[request.sender === 'me' ? request.recipient : request.sender]; return <article className="request-card" key={request.id}>
        <div className="request-card-header"><Avatar person={person} /><div><button className="name-button" onClick={() => setDetail({ person, connected: request.status === 'accepted' })}>{person.name}</button><p>{person.roles.join(' · ')}</p></div><span className={`status-tag ${request.status}`}>{request.status === 'accepted' ? 'Connected' : request.status === 'pending' ? 'Pending' : 'Declined'}</span></div>
        <div className="request-pitch"><span className="micro muted">{request.sender === 'me' ? 'YOUR PITCH' : 'THEIR IDEA'}</span><p>{request.pitch}</p></div><Tags ids={person.wantTagIds} tone="violet" />
        {request.status === 'accepted' ? <ContactPanel person={person} notify={notify} /> : <div className="request-actions"><button className="text-button" onClick={() => setDetail({ person, connected: false })}>View full profile</button>{request.recipient === 'me' && request.status === 'pending' ? <div><button className="button secondary compact" onClick={() => respond(request, 'declined')}>Decline</button><button className="button primary compact" onClick={() => respond(request, 'accepted')}><Icon name="check" size={16} />Accept request</button></div> : <span className="muted small">{request.status === 'pending' ? 'Demo request · awaiting a response' : 'Contact details remain private'}</span>}</div>}
      </article>; })}
    </div>
    {detail && <ProfileDetail person={detail.person} connected={detail.connected} notify={notify} onClose={() => setDetail(null)} />}
  </div>;
}
