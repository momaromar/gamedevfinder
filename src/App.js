import React, { useEffect, useState } from 'react';
import './styles.css';
import { AppProvider, selectDevelopers, useApp } from './state/AppState';
import { developers } from './data/seed';
import Icon from './components/Icon';
import { Avatar } from './components/Tags';
import Modal from './components/Modal';
import Filters from './components/Filters';
import { DeveloperCard, PitchModal, ProfileDetail } from './components/DeveloperCard';
import Requests from './components/Requests';
import ProfileEditor, { newId } from './components/ProfileEditor';

function Application() {
  const { state, dispatch, warning, dismissWarning } = useApp();
  const [page, setPage] = useState('discover');
  const [detail, setDetail] = useState(null);
  const [pitchPerson, setPitchPerson] = useState(null);
  const [filterOpen, setFilterOpen] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);
  const [toast, setToast] = useState('');
  const incoming = state.requests.filter(request => request.recipient === 'me' && request.status === 'pending').length;
  const candidates = selectDevelopers(state);
  const current = candidates[0];
  const activeFilters = Object.values(state.filters).flat().length;
  useEffect(() => { if (toast) { const timer = setTimeout(() => setToast(''), 4500); return () => clearTimeout(timer); } }, [toast]);
  const navigate = id => { setPage(id); setDetail(null); setPitchPerson(null); setFilterOpen(false); };
  const pass = () => { dispatch({ type: 'PASS', id: current.id }); setToast(`${current.name.split(' ')[0]} passed. You can revisit passed profiles anytime.`); };
  const send = pitch => { dispatch({ type: 'SEND', recipient: pitchPerson.id, pitch, id: newId(), createdAt: new Date().toISOString() }); setPitchPerson(null); setDetail(null); setToast('Request saved. Find it in Requests → Sent.'); };
  const navItems = [['discover', 'discover', 'Discover'], ['requests', 'requests', 'Requests'], ['profile', 'user', 'My Profile']];
  return <div className="app-shell">
    <a className="skip-link" href="#main-content">Skip to content</a>
    <aside className="sidebar"><a className="brand" href="#discover" onClick={event => { event.preventDefault(); navigate('discover'); }} aria-label="GameDevFinder home"><span className="brand-mark"><Icon name="game" size={25} /></span><span>GameDev<span className="brand-light">Finder</span><small>GOOD PEOPLE. GREAT GAMES.</small></span></a><div className="sidebar-group-label">YOUR CREATIVE SPACE</div>
      <nav className="main-nav" aria-label="Main navigation">{navItems.map(([id, icon, label]) => <button key={id} className={page === id ? 'active' : ''} aria-current={page === id ? 'page' : undefined} onClick={() => navigate(id)}><Icon name={icon} /><span>{label}</span>{id === 'requests' && incoming > 0 && <span className="nav-count">{incoming}</span>}</button>)}</nav>
      <div className="sidebar-note"><div className="note-art"><Icon name="spark" size={26} /><span>+</span><Icon name="code" size={25} /><span>=</span><Icon name="game" size={27} /></div><h3>Great games take<br />good chemistry.</h3><p>Your next collaborator could be one swipe away.</p><span className="tiny-rule" /></div>
      <div className="sidebar-bottom"><button className="reset-button" onClick={() => setResetOpen(true)}><Icon name="reset" size={16} />Reset demo</button><button className="sidebar-profile" onClick={() => navigate('profile')} aria-label="Edit my profile"><Avatar person={state.profile} /><span><strong>{state.profile.name}</strong><small>{state.profile.roles[0] || 'Game developer'}</small></span><Icon name="chevron" size={16} /></button></div>
    </aside>
    <div className="workspace"><header className="topbar"><div className="breadcrumb"><Icon name={navItems.find(item => item[0] === page)[1]} size={18} /><span>{navItems.find(item => item[0] === page)[2]}</span></div><div className="topbar-right"><span className="demo-pill"><span />Demo workspace</span><button className="topbar-avatar-button" aria-label="Open my profile" onClick={() => navigate('profile')}><Avatar person={state.profile} size="small-avatar" /></button></div></header>
      {warning && <div className="storage-warning" role="alert"><span>{warning}</span><button className="icon-button" aria-label="Dismiss storage notice" onClick={dismissWarning}><Icon name="close" size={17} /></button></div>}
      <main id="main-content" tabIndex="-1" className={`main-content ${page === 'discover' ? 'discover-page' : ''}`}>
        {page === 'discover' && <><div className="page-intro discover-intro"><span className="eyebrow"><span />FIND YOUR PLAYER TWO</span><h1>Great games start with<br className="desktop-break" /> the right people<span className="accent">.</span></h1><p>Find your creative match. Build something worth playing.</p></div><div className="discovery-layout"><section className="deck-section" aria-label="Discover developers"><div className="deck-toolbar"><span className="deck-counter"><Icon name="people" size={17} /><strong>{candidates.length}</strong> developers to discover</span><button className="button secondary compact mobile-filter-button" onClick={() => setFilterOpen(true)}><Icon name="filter" size={17} />Filters{activeFilters ? ` (${activeFilters})` : ''}</button><span className="deck-sort">Made for collaboration<Icon name="spark" size={15} /></span></div>
          {current ? <><div className="card-stage"><div className="card-stack-shadow" /><DeveloperCard key={current.id} person={current} onPass={pass} onCollaborate={() => setPitchPerson(current)} onExpand={() => setDetail(current)} /></div><div className="swipe-actions"><button className="pass-button" onClick={pass}><span><Icon name="close" size={25} /></span>Pass for now</button><button className="collaborate-button" onClick={() => setPitchPerson(current)}><Icon name="spark" size={23} />Let’s collaborate</button></div><p className="swipe-hint">Swipe a card or use the buttons. Your next team starts here.</p></> : <div className="empty-state deck-empty"><span className="empty-icon"><Icon name="discover" size={38} /></span><h2>{activeFilters ? 'Your people are still out there.' : 'You’ve explored the whole deck.'}</h2><p>{activeFilters ? 'Try opening up your filters to discover more creative possibilities.' : 'Check your requests or give a passed profile a second look.'}</p><div className="empty-actions">{activeFilters > 0 && <button className="button primary" onClick={() => dispatch({ type: 'FILTERS', filters: { roles: [], engines: [], genreIds: [] } })}>Clear filters</button>}{state.passes.length > 0 && <button className="button secondary" onClick={() => dispatch({ type: 'REVISIT' })}>Revisit passed profiles</button>}<button className="text-button" onClick={() => navigate('requests')}>View requests</button></div></div>}
          {current && state.passes.length > 0 && <button className="revisit-button" onClick={() => { dispatch({ type: 'REVISIT' }); setToast('Passed profiles are back in the deck.'); }}><Icon name="reset" size={14} />Revisit passed profiles ({state.passes.length})</button>}
        </section><aside className="discovery-rail"><div className="desktop-filters"><Filters /></div><div className="community-panel"><div className="mini-avatar-stack">{developers.slice(0, 4).map(person => <Avatar key={person.id} person={person} size="small-avatar" />)}<span>+12</span></div><h3>Solo dev doesn’t have<br />to mean going it alone.</h3><p>Artists, coders, storytellers. Different skills. A shared love of making games.</p><div className="community-footer"><Icon name="heart" size={15} />Built for the indie spirit</div></div></aside></div><div className="demo-footer"><Icon name="game" size={15} /><span>{developers.length} fictional developers. Real possibilities for your next idea. Progress saves in this browser.</span></div></>}
        {page === 'requests' && <Requests notify={setToast} onDiscover={() => navigate('discover')} />}
        {page === 'profile' && <ProfileEditor notify={setToast} />}
      </main>
    </div>
    <nav className="mobile-nav" aria-label="Mobile navigation">{navItems.map(([id, icon, label]) => <button key={id} className={page === id ? 'active' : ''} aria-current={page === id ? 'page' : undefined} onClick={() => navigate(id)}><span><Icon name={icon} />{id === 'requests' && incoming > 0 && <span className="mobile-nav-count">{incoming}</span>}</span>{label}</button>)}<button onClick={() => setResetOpen(true)}><Icon name="reset" />Reset demo</button></nav>
    <div className={`toast ${toast ? 'visible' : ''}`} role="status" aria-live="polite">{toast && <><Icon name="check" size={18} />{toast}</>}</div>
    {detail && !pitchPerson && <ProfileDetail person={detail} onClose={() => setDetail(null)} onCollaborate={() => { setPitchPerson(detail); setDetail(null); }} />}
    {pitchPerson && <PitchModal person={pitchPerson} onClose={() => setPitchPerson(null)} onSend={send} />}
    {filterOpen && <Modal title="Find your people" subtitle="Filters update your discovery deck immediately." onClose={() => setFilterOpen(false)} className="filter-drawer"><Filters /><footer className="modal-footer"><button className="button primary" onClick={() => setFilterOpen(false)}>Show {candidates.length} developers</button></footer></Modal>}
    {resetOpen && <Modal title="Start fresh?" subtitle="This resets your profile edits, filters, passes, and requests to the original demo." onClose={() => setResetOpen(false)}><div className="reset-content"><Icon name="reset" size={38} /><p>Your saved changes in this browser will be replaced with the sample data.</p></div><footer className="modal-footer"><button className="button secondary" onClick={() => setResetOpen(false)}>Keep exploring</button><button className="button primary" onClick={() => { dispatch({ type: 'RESET' }); navigate('discover'); setResetOpen(false); setToast('Fresh start. The demo has been reset.'); }}>Reset demo data</button></footer></Modal>}
  </div>;
}

export default function App() { return <AppProvider><Application /></AppProvider>; }
