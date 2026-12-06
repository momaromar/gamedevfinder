import React, { useRef, useState } from 'react';
import ProjectImage from './ProjectImage';
import Icon from './Icon';
import Modal from './Modal';
import { Avatar, Tags } from './Tags';
import { safeUrl } from '../state/AppState';

export function DeveloperCard({ person, onPass, onCollaborate, onExpand, disabled = false }) {
  const start = useRef(null);
  const [drag, setDrag] = useState(0);
  const pointerDown = event => {
    if (disabled || event.button !== 0 || event.target.closest('button, a, input')) return;
    start.current = { x: event.clientX, y: event.clientY, id: event.pointerId, horizontal: false, cancelled: false };
  };
  const pointerMove = event => {
    const gesture = start.current;
    if (!gesture || gesture.id !== event.pointerId || gesture.cancelled) return;
    const dx = event.clientX - gesture.x; const dy = event.clientY - gesture.y;
    if (!gesture.horizontal && Math.abs(dy) > 12 && Math.abs(dy) > Math.abs(dx)) { gesture.cancelled = true; setDrag(0); return; }
    if (!gesture.horizontal && Math.abs(dx) > 12 && Math.abs(dx) > Math.abs(dy) * 1.4) {
      gesture.horizontal = true;
      event.currentTarget.setPointerCapture?.(event.pointerId);
    }
    if (gesture.horizontal) setDrag(Math.max(-180, Math.min(180, dx)));
  };
  const pointerUp = event => {
    const gesture = start.current;
    start.current = null; setDrag(0);
    if (!gesture || gesture.id !== event.pointerId || !gesture.horizontal || gesture.cancelled) return;
    if (event.currentTarget.hasPointerCapture?.(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
    const dx = event.clientX - gesture.x;
    if (!disabled && dx > 100) onCollaborate(); else if (!disabled && dx < -100) onPass();
  };
  const project = person.projects[0];
  return <article className={`developer-card ${drag ? 'dragging' : ''}`} style={{ transform: `translateX(${drag * .55}px) rotate(${drag / 35}deg)` }} onPointerDown={pointerDown} onPointerMove={pointerMove} onPointerUp={pointerUp} onPointerCancel={() => { start.current = null; setDrag(0); }} onPointerLeave={() => { if (!start.current?.horizontal) start.current = null; }} aria-label={`${person.name}'s developer card`}>
    <div className="card-art"><ProjectImage url={project?.imageUrl} title={project?.title} /><div className="art-vignette" /><span className="portfolio-badge"><Icon name="game" size={15} />{project ? 'FROM THEIR PORTFOLIO' : 'THEIR NEXT CHAPTER'}</span><div className="art-caption"><span>{project?.title || 'Your first game starts somewhere.'}</span><small>{project?.description || 'Looking for a team to create something new.'}</small></div><button className="art-info-button" onClick={onExpand} aria-label={`View ${person.name}'s full profile`}><Icon name="user" size={18} /></button>{Math.abs(drag) > 35 && <span className={`swipe-stamp ${drag > 0 ? 'yes' : 'no'}`}>{drag > 0 ? 'LET’S BUILD' : 'PASS'}</span>}</div>
    <div className="card-body">
      <div className="developer-heading"><Avatar person={person} size="large" /><div className="developer-title"><div className="name-line"><h2>{person.name}</h2><span className="available-badge"><span />Open to collab</span></div><p>{person.roles.join(' · ')}</p></div></div>
      <div className="developer-meta"><span><Icon name="pin" size={15} />{person.location}</span><span><Icon name="clock" size={15} />{person.availability}</span></div>
      <p className="developer-bio">{person.bio}</p>
      <div className="experience-tags"><span className="engine-label"><Icon name="code" size={16} />{person.engines.join(' + ')}</span>{person.experience && <span>{person.experience} experience</span>}<span>{person.collaboration}</span></div>
      <div className="game-interests"><section><h3><Icon name="briefcase" size={15} />Games I’ve made</h3>{person.madeTagIds.length ? <Tags ids={person.madeTagIds} limit={4} /> : <p className="muted small">Ready to make my first game</p>}</section><section><h3><Icon name="spark" size={15} />Games I want to make</h3><Tags ids={person.wantTagIds} limit={4} tone="violet" /></section></div>
      <div className="card-bottom"><span><Icon name="people" size={16} />{person.seekingRoles.length ? `Looking for ${person.seekingRoles.join(' & ').toLowerCase()}` : 'Open to collaborators'}</span><button className="text-button" onClick={onExpand}>Full profile</button></div>
    </div>
  </article>;
}

export function ContactPanel({ person, notify }) {
  const [manualCopy, setManualCopy] = useState('');
  const copy = async value => {
    try { await navigator.clipboard.writeText(value); notify('Contact copied to clipboard.'); }
    catch { setManualCopy(value); }
  };
  if (!person.contacts) return <section className="contact-panel"><p>Contact details are not available. Refresh to try again.</p></section>;
  const portfolio = safeUrl(person.contacts.portfolio);
  return <section className="contact-panel"><h3><Icon name="check" size={17} />You’re connected</h3><p className="muted small">Take the next step together using their shared contact details.</p>
    {person.contacts.email && <div className="contact-row"><span className="contact-type">Email</span><a href={`mailto:${encodeURIComponent(person.contacts.email)}`}>{person.contacts.email}</a><button className="icon-button" aria-label={`Copy ${person.name}'s email`} onClick={() => copy(person.contacts.email)}><Icon name="copy" size={17} /></button></div>}
    {person.contacts.discord && <div className="contact-row"><span className="contact-type">Discord</span><span>{person.contacts.discord}</span><button className="icon-button" aria-label={`Copy ${person.name}'s Discord`} onClick={() => copy(person.contacts.discord)}><Icon name="copy" size={17} /></button></div>}
    {portfolio && <div className="contact-row"><span className="contact-type">Portfolio</span><a href={portfolio} target="_blank" rel="noreferrer">Visit portfolio</a><button className="icon-button" aria-label={`Copy ${person.name}'s portfolio URL`} onClick={() => copy(portfolio)}><Icon name="copy" size={17} /></button></div>}
    {!Object.values(person.contacts).some(Boolean) && <p className="small muted">No contact details have been added yet.</p>}
    {manualCopy && <label className="field small">Clipboard unavailable. Select and copy this contact:<input readOnly value={manualCopy} onFocus={event => event.target.select()} /></label>}
  </section>;
}

export function ProfileDetail({ person, onClose, onCollaborate, connected, notify }) {
  return <Modal title={person.name} subtitle={`${person.roles.join(' · ')} · ${person.location}`} onClose={onClose} className="profile-detail">
    <div className="profile-cover"><ProjectImage url={person.projects[0]?.imageUrl} title={person.projects[0]?.title} /></div>
    <div className="detail-body"><div className="detail-meta"><span><Icon name="clock" size={16} />{person.availability}</span><span>{person.experience} experience</span><span>{person.collaboration}</span></div><p>{person.bio}</p><div className="tags">{person.engines.map(engine => <span className="tag" key={engine}>{engine}</span>)}</div>
      <section className="detail-section"><h3>Games I’ve made</h3>{person.madeTagIds.length ? <Tags ids={person.madeTagIds} /> : <p className="muted">No finished games yet. Everyone starts somewhere.</p>}</section>
      <section className="detail-section"><h3>Games I want to make</h3><Tags ids={person.wantTagIds} tone="violet" /></section>
      <section className="detail-section"><h3>Looking for collaborators</h3><div className="tags">{person.seekingRoles.map(role => <span key={role} className="tag">{role}</span>)}</div></section>
      <section className="detail-section"><h3>Selected projects <span className="muted">({person.projects.length})</span></h3>{person.projects.map(project => <div className="detail-project" key={project.id}><ProjectImage url={project.imageUrl} title={project.title} /><div><h4>{project.title}</h4><p className="muted small">{project.description}</p><Tags ids={project.tagIds} />{safeUrl(project.url) && <a href={safeUrl(project.url)} target="_blank" rel="noreferrer" className="project-link"><Icon name="link" size={15} />View game</a>}</div></div>)}{!person.projects.length && <p className="muted">An open canvas for a first collaboration.</p>}</section>
      {connected ? <ContactPanel person={person} notify={notify} /> : <div className="contact-locked"><Icon name="link" size={17} /><p>Contact details are shared after a request is accepted.</p></div>}
    </div>
    <footer className="modal-footer"><button className="button secondary" onClick={onClose}>Close profile</button>{onCollaborate && <button className="button primary" onClick={onCollaborate}><Icon name="spark" size={17} />Let’s collaborate</button>}</footer>
  </Modal>;
}

export function PitchModal({ person, onClose, onSend, busy = false, error = '' }) {
  const [pitch, setPitch] = useState('');
  return <Modal title="A great game starts with hello." subtitle={`Tell ${person.name.split(' ')[0]} what you’d love to build together.`} onClose={busy ? () => {} : onClose} className="pitch-modal">
    <form onSubmit={event => { event.preventDefault(); if (!busy && pitch.trim()) onSend(pitch); }}>
      <div className="pitch-body"><div className="pitch-recipient"><Avatar person={person} /><div><strong>{person.name}</strong><p>{person.roles.join(' · ')}</p></div><Icon name="spark" size={26} /></div><label className="field">Your collaboration pitch<textarea data-autofocus rows="5" disabled={busy} required maxLength={500} value={pitch} onChange={event => setPitch(event.target.value)} placeholder="I’m working on a cozy exploration game and love your art style. Want to try a small prototype together?" /></label><div className="pitch-count">{pitch.length} / 500</div>{error && <p role="alert" className="form-error">{error}</p>}<div className="info-note"><Icon name="link" size={17} /><span>You’ll share contact details once the request is accepted.</span></div><p className="muted micro">Your pitch will appear in their received collaboration requests.</p></div>
      <footer className="modal-footer"><button type="button" className="button secondary" disabled={busy} onClick={onClose}>Cancel</button><button className="button primary" type="submit" disabled={busy || !pitch.trim()}><Icon name="requests" size={17} />{busy ? 'Sending…' : 'Send request'}</button></footer>
    </form>
  </Modal>;
}
