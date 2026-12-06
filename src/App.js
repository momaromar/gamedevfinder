import React, { useEffect, useState } from 'react';
import './styles.css';
import { AppProvider, selectDevelopers, useApp } from './state/AppState';
import Icon from './components/Icon';
import { Avatar } from './components/Tags';
import Modal from './components/Modal';
import Filters from './components/Filters';
import { DeveloperCard, PitchModal, ProfileDetail } from './components/DeveloperCard';
import Requests from './components/Requests';
import ProfileEditor from './components/ProfileEditor';
import AuthScreen, { SetupScreen } from './components/AuthScreen';

const navigation = [['discover', 'discover', 'Discover'], ['requests', 'requests', 'Requests'], ['profile', 'user', 'My Profile']];

function LiveApplication() {
  const { state, user, dispatch, busy, error, dismissError, pass, revisit, sendRequest, refresh, signOut } = useApp();
  const [page, setPage] = useState(state.profile.exists ? 'discover' : 'profile');
  const [detail, setDetail] = useState(null);
  const [pitchPerson, setPitchPerson] = useState(null);
  const [filterOpen, setFilterOpen] = useState(false);
  const [toast, setToast] = useState('');
  const incoming = state.requests.filter(request => request.recipient === user.id && request.status === 'pending').length;
  const candidates = selectDevelopers(state);
  const current = candidates[0];
  const activeFilters = Object.values(state.filters).flat().length;
  const pageItem = navigation.find(item => item[0] === page);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(''), 4500);
    return () => clearTimeout(timer);
  }, [toast]);

  const navigate = id => { setPage(id); setDetail(null); setPitchPerson(null); setFilterOpen(false); };
  const passCurrent = async () => { if (current && await pass(current.id)) setToast('Profile passed. You can revisit passed profiles anytime.'); };
  const revisitPassed = async () => { if (await revisit()) setToast('Passed profiles are back in the deck.'); };
  const collaborate = person => {
    if (!state.profile.isPublished) { navigate('profile'); setToast('Publish your profile before sending collaboration requests.'); return; }
    setDetail(null); setPitchPerson(person);
  };
  const send = async pitch => {
    if (await sendRequest(pitchPerson.id, pitch)) { setPitchPerson(null); setToast('Request sent. Find it in Requests, under Sent.'); }
  };

  return <div className="app-shell">
    <a className="skip-link" href="#main-content">Skip to content</a>
    <aside className="sidebar">
      <a className="brand" href="#discover" onClick={event => { event.preventDefault(); navigate('discover'); }} aria-label="GameDevFinder home">
        <span className="brand-mark"><Icon name="game" size={25} /></span><span>GameDev<span className="brand-light">Finder</span><small>GOOD PEOPLE. GREAT GAMES.</small></span>
      </a>
      <div className="sidebar-group-label">YOUR CREATIVE SPACE</div>
      <nav className="main-nav" aria-label="Main navigation">
        {navigation.map(([id, icon, label]) => <button key={id} className={page === id ? 'active' : ''} aria-current={page === id ? 'page' : undefined} onClick={() => navigate(id)}><Icon name={icon} /><span>{label}</span>{id === 'requests' && incoming > 0 && <span className="nav-count">{incoming}</span>}</button>)}
      </nav>
      <div className="sidebar-note"><div className="note-art"><Icon name="spark" size={26} /><span>+</span><Icon name="code" size={25} /><span>=</span><Icon name="game" size={27} /></div><h3>Great games take<br />good chemistry.</h3><p>Your next collaborator could be one swipe away.</p><span className="tiny-rule" /></div>
      <div className="sidebar-bottom">
        <button className="reset-button" disabled={busy} onClick={signOut}><Icon name="logout" size={16} />Sign out</button>
        <button className="sidebar-profile" onClick={() => navigate('profile')} aria-label="Edit my profile"><Avatar person={state.profile} /><span><strong>{state.profile.name || 'Your profile'}</strong><small>{state.profile.roles[0] || 'Complete your profile'}</small></span><Icon name="chevron" size={16} /></button>
      </div>
    </aside>
    <div className="workspace">
      <header className="topbar"><div className="breadcrumb"><Icon name={pageItem[1]} size={18} /><span>{pageItem[2]}</span></div><div className="topbar-right"><button className="text-button" disabled={busy} onClick={refresh}><Icon name="reset" size={15} />Refresh</button><button className="topbar-avatar-button" aria-label="Open my profile" onClick={() => navigate('profile')}><Avatar person={state.profile} size="small-avatar" /></button></div></header>
      {error && <div className="storage-warning" role="alert"><span>{error}</span><button className="icon-button" aria-label="Dismiss error" onClick={dismissError}><Icon name="close" size={17} /></button></div>}
      <main id="main-content" tabIndex="-1" className={`main-content ${page === 'discover' ? 'discover-page' : ''}`}>
        {page === 'discover' && <>
          <div className="page-intro discover-intro"><span className="eyebrow"><span />FIND YOUR PLAYER TWO</span><h1>Great games start with<br className="desktop-break" /> the right people<span className="accent">.</span></h1><p>Find your creative match. Build something worth playing.</p></div>
          {!state.profile.isPublished && <div className="publication-notice"><span>Your profile is hidden from discovery.</span><button className="text-button" onClick={() => navigate('profile')}>Complete and publish your profile</button></div>}
          <div className="discovery-layout">
            <section className="deck-section" aria-label="Discover developers">
              <div className="deck-toolbar"><span className="deck-counter"><Icon name="people" size={17} /><strong>{candidates.length}</strong> developers to discover</span><button className="button secondary compact mobile-filter-button" onClick={() => setFilterOpen(true)}><Icon name="filter" size={17} />Filters{activeFilters ? ` (${activeFilters})` : ''}</button><span className="deck-sort">Made for collaboration<Icon name="spark" size={15} /></span></div>
              {current ? <>
                <div className="card-stage"><div className="card-stack-shadow" /><DeveloperCard key={current.id} person={current} disabled={busy} onPass={passCurrent} onCollaborate={() => collaborate(current)} onExpand={() => setDetail(current)} /></div>
                <div className="swipe-actions"><button className="pass-button" disabled={busy} onClick={passCurrent}><span><Icon name="close" size={25} /></span>Pass for now</button><button className="collaborate-button" disabled={busy} onClick={() => collaborate(current)}><Icon name="spark" size={23} />Let’s collaborate</button></div>
                <p className="swipe-hint">Swipe a card or use the buttons. Your next team starts here.</p>
              </> : <div className="empty-state deck-empty"><span className="empty-icon"><Icon name="discover" size={38} /></span><h2>{activeFilters ? 'No developers match these filters.' : 'No new developers to discover yet.'}</h2><p>{activeFilters ? 'Try broadening your filters to find more collaborators.' : 'Published profiles will appear here as people join. Check back soon or revisit profiles you passed.'}</p><div className="empty-actions">{activeFilters > 0 && <button className="button primary" onClick={() => dispatch({ type: 'FILTERS', filters: { roles: [], engines: [], genreIds: [] } })}>Clear filters</button>}{state.passes.length > 0 && <button className="button secondary" disabled={busy} onClick={revisitPassed}>Revisit passed profiles</button>}<button className="text-button" onClick={() => navigate('requests')}>View requests</button></div></div>}
              {current && state.passes.length > 0 && <button className="revisit-button" disabled={busy} onClick={revisitPassed}><Icon name="reset" size={14} />Revisit passed profiles ({state.passes.length})</button>}
            </section>
            <aside className="discovery-rail"><div className="desktop-filters"><Filters /></div><div className="community-panel"><Icon name="people" size={30} /><h3>Solo dev doesn’t have<br />to mean going it alone.</h3><p>Artists, coders, storytellers. Different skills. A shared love of making games.</p><div className="community-footer"><Icon name="heart" size={15} />Built for the indie spirit</div></div></aside>
          </div>
        </>}
        {page === 'requests' && <Requests notify={setToast} onDiscover={() => navigate('discover')} />}
        {page === 'profile' && <ProfileEditor notify={setToast} />}
      </main>
    </div>
    <nav className="mobile-nav" aria-label="Mobile navigation">
      {navigation.map(([id, icon, label]) => <button key={id} className={page === id ? 'active' : ''} aria-current={page === id ? 'page' : undefined} onClick={() => navigate(id)}><span><Icon name={icon} />{id === 'requests' && incoming > 0 && <span className="mobile-nav-count">{incoming}</span>}</span>{label}</button>)}
      <button disabled={busy} onClick={signOut}><Icon name="logout" />Sign out</button>
    </nav>
    <div className={`toast ${toast ? 'visible' : ''}`} role="status" aria-live="polite">{toast && <><Icon name="check" size={18} />{toast}</>}</div>
    {detail && <ProfileDetail person={detail} onClose={() => setDetail(null)} onCollaborate={() => collaborate(detail)} />}
    {pitchPerson && <PitchModal person={pitchPerson} busy={busy} error={error} onClose={() => setPitchPerson(null)} onSend={send} />}
    {filterOpen && <Modal title="Find your people" subtitle="Filters update your discovery deck immediately." onClose={() => setFilterOpen(false)} className="filter-drawer"><Filters /><footer className="modal-footer"><button className="button primary" onClick={() => setFilterOpen(false)}>Show {candidates.length} developers</button></footer></Modal>}
  </div>;
}

export function Application() {
  const { configuration, authReady, user, recovery, loading, loadedAccount, state, error, refresh, signOut } = useApp();
  if (configuration) return <SetupScreen message={configuration} />;
  if (!authReady) return <div className="loading-screen" role="status">Loading your session…</div>;
  if (!user || recovery) return <AuthScreen />;
  if (!loading && loadedAccount !== user.id && error) return <div className="auth-layout"><section className="auth-card"><h1>Couldn’t load your workspace.</h1><p role="alert" className="form-error">{error}</p><button className="button primary" onClick={refresh}>Try again</button><button className="text-button" onClick={signOut}>Sign out</button></section></div>;
  if (loading || loadedAccount !== user.id || state.profile?.id !== user.id) return <div className="loading-screen" role="status">Loading your workspace…</div>;
  return <LiveApplication key={user.id} />;
}

export default function App() { return <AppProvider><Application /></AppProvider>; }
