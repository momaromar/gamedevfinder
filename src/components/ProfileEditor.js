import React, { useState } from 'react';
import { useApp, safeUrl } from '../state/AppState';
import { ROLES, ENGINES } from '../data/catalog';
import Icon from './Icon';
import { Avatar, Tags } from './Tags';
import ProjectImage from './ProjectImage';
import Modal from './Modal';
import TagPicker from './TagPicker';
import { ChoiceChips } from './Filters';

export function newId() {
  if (window.crypto.randomUUID) return window.crypto.randomUUID();
  return '10000000-1000-4000-8000-100000000000'.replace(/[018]/g, c => (Number(c) ^ (window.crypto.getRandomValues(new Uint8Array(1))[0] & (15 >> (Number(c) / 4)))).toString(16));
}

function ProjectEditor({ project, onSave, onClose }) {
  const [draft, setDraft] = useState(() => project || { id: newId(), title: '', description: '', url: '', imageUrl: '', tagIds: [] });
  const [picking, setPicking] = useState(false);
  const [error, setError] = useState('');
  const field = (key, value) => setDraft(previous => ({ ...previous, [key]: value }));
  const submit = event => {
    event.preventDefault(); event.stopPropagation();
    if (!draft.title.trim()) { setError('Give your project a title.'); return; }
    if (draft.url && !safeUrl(draft.url)) { setError('Use a complete http:// or https:// project URL.'); return; }
    if (draft.imageUrl && !safeUrl(draft.imageUrl, true)) { setError('Use a complete https:// URL for your project artwork.'); return; }
    onSave({ ...draft, title: draft.title.trim(), url: draft.url.trim(), imageUrl: draft.imageUrl.trim() });
  };
  return <Modal title={project ? 'Edit project' : 'Add a project'} subtitle="A jam game, prototype, or finished release. It all counts." onClose={onClose}>
    <form onSubmit={submit}><div className="form-modal-body"><label className="field">Project title<input data-autofocus required maxLength={80} value={draft.title} onChange={e => field('title', e.target.value)} /></label><label className="field">Description<textarea rows={3} maxLength={500} value={draft.description} onChange={e => field('description', e.target.value)} /></label><label className="field">Project URL <span className="muted">(optional)</span><input type="url" placeholder="https://itch.io/your-game" value={draft.url} onChange={e => field('url', e.target.value)} /></label><label className="field">Artwork URL (optional)<input type="url" maxLength={2048} value={draft.imageUrl} onChange={e => field('imageUrl', e.target.value)} /><span className="muted small">Link to an HTTPS image of your own game. You can leave this blank.</span></label><div className="field"><span>Game types</span><Tags ids={draft.tagIds} /><button type="button" className="add-tags-button" onClick={() => setPicking(true)}><Icon name="plus" size={16} />Choose project game types</button></div>{error && <p className="form-error" role="alert">{error}</p>}</div><footer className="modal-footer"><button type="button" className="button secondary" onClick={onClose}>Cancel</button><button type="submit" className="button primary">Save project</button></footer></form>
    {picking && <TagPicker title="Project game types" value={draft.tagIds} onApply={value => field('tagIds', value)} onClose={() => setPicking(false)} />}
  </Modal>;
}

export default function ProfileEditor({ notify }) {
  const { state, saveProfile, busy, error: remoteError } = useApp();
  const [draft, setDraft] = useState(() => JSON.parse(JSON.stringify(state.profile)));
  const [picker, setPicker] = useState(null);
  const [projectEditor, setProjectEditor] = useState(null);
  const [error, setError] = useState('');
  const dirty = Object.keys(draft).some(key => JSON.stringify(draft[key]) !== JSON.stringify(state.profile[key]));
  const field = (key, value) => setDraft(previous => ({ ...previous, [key]: value }));
  const contact = (key, value) => field('contacts', { ...draft.contacts, [key]: value });
  const save = async event => {
    event.preventDefault();
    setError('');
    if (!draft.name.trim()) { setError('Please enter your name.'); return; }
    if (draft.isPublished && (!draft.roles.length || !draft.wantTagIds.length)) { setError('Choose at least one role and one game type you want to make before publishing.'); return; }
    if (draft.contacts.portfolio && !safeUrl(draft.contacts.portfolio)) { setError('Use a complete http:// or https:// portfolio URL.'); return; }
    const profile = { ...draft, name: draft.name.trim(), contacts: Object.fromEntries(Object.entries(draft.contacts).map(([key, value]) => [key, value.trim()])) };
    if (await saveProfile(profile)) { setDraft({ ...profile, exists: true }); setError(''); notify('Profile saved.'); }
  };
  return <div className="profile-page"><div className="page-intro"><span className="eyebrow">INTRODUCE YOUR CREATIVE SIDE</span><h1>There’s a teammate for your talent.</h1><p>Show what you’ve made. Share what you want to make next.</p></div>
    <form onSubmit={save}><fieldset className="profile-fields" disabled={busy}>
      <section className="profile-banner"><div className="profile-banner-pattern" /><Avatar person={draft} size="large" /><div><h2>{draft.name || 'Your name'}</h2><p>{draft.roles.join(' · ') || 'Your next adventure starts here'}</p></div><span className="profile-status">{draft.isPublished ? 'PUBLISHED PROFILE' : 'DRAFT PROFILE'}</span></section>
      <div className="editor-grid"><section className="editor-section"><div className="editor-section-title"><Icon name="user" /><div><h2>A little about you</h2><p>The person behind the projects.</p></div></div><div className="form-grid"><label className="field">Name<input required maxLength={60} value={draft.name} onChange={e => field('name', e.target.value)} /></label><label className="field">Location / time zone<input maxLength={80} value={draft.location} onChange={e => field('location', e.target.value)} /></label></div><label className="field">Bio<textarea rows={4} maxLength={800} value={draft.bio} onChange={e => field('bio', e.target.value)} /></label><div className="field"><span>Your roles</span><ChoiceChips label="Your roles" options={ROLES} value={draft.roles} onChange={value => field('roles', value)} /></div><div className="field"><span>Your engines</span><ChoiceChips label="Your engines" options={ENGINES} value={draft.engines} onChange={value => field('engines', value)} /></div><div className="form-grid"><label className="field">Experience<input maxLength={40} placeholder="e.g. 2 years, or just getting started" value={draft.experience} onChange={e => field('experience', e.target.value)} /></label><label className="field">Availability<select value={draft.availability} onChange={e => field('availability', e.target.value)}><option value="">Choose availability</option>{['A few hours / week', '5–10 hours / week', '10–20 hours / week', '20+ hours / week', 'Weekends', 'Flexible'].map(option => <option key={option}>{option}</option>)}</select></label></div></section>
      <section className="editor-section"><div className="editor-section-title"><Icon name="spark" /><div><h2>Your next collaboration</h2><p>Find people heading in the same direction.</p></div></div><label className="field">Collaboration style<select value={draft.collaboration} onChange={e => field('collaboration', e.target.value)}><option value="">Choose a collaboration style</option>{['Hobby project', 'Game jam', 'Indie project', 'Open to anything'].map(option => <option key={option}>{option}</option>)}</select></label><div className="field"><span>Roles you’re looking for</span><ChoiceChips label="Roles you’re looking for" options={ROLES} value={draft.seekingRoles} onChange={value => field('seekingRoles', value)} /></div><div className="preference-block"><h3>Games I’ve made</h3><p className="muted small">Your experience so far. It’s okay to start with none.</p><Tags ids={draft.madeTagIds} /><button type="button" className="add-tags-button" onClick={() => setPicker('madeTagIds')}><Icon name="plus" size={16} />Edit past game types</button></div><div className="preference-block future"><h3>Games I want to make</h3><p className="muted small">The worlds you haven’t built. Yet.</p><Tags ids={draft.wantTagIds} tone="violet" /><button type="button" className="add-tags-button" onClick={() => setPicker('wantTagIds')}><Icon name="plus" size={16} />Edit future game types</button></div></section></div>
      <section className="editor-section"><div className="editor-section-title"><Icon name="game" /><div><h2>Your portfolio <span className="muted">({draft.projects.length})</span></h2><p>Finished games, weekend experiments, and everything in between.</p></div><button type="button" className="button secondary compact" disabled={draft.projects.length >= 20} onClick={() => setProjectEditor({ project: null })}><Icon name="plus" size={16} />Add project</button></div><div className="portfolio-grid">{draft.projects.map(project => <article className="portfolio-project" key={project.id}><ProjectImage url={project.imageUrl} title={project.title} /><div className="portfolio-project-body"><h3>{project.title}</h3><p>{project.description}</p><Tags ids={project.tagIds} limit={3} /><div className="portfolio-project-actions"><button type="button" className="text-button" aria-label={`Edit ${project.title}`} onClick={() => setProjectEditor({ project })}><Icon name="edit" size={15} />Edit project</button><button type="button" className="icon-button" aria-label={`Remove ${project.title}`} onClick={() => field('projects', draft.projects.filter(p => p.id !== project.id))}><Icon name="trash" size={17} /></button></div></div></article>)}{!draft.projects.length && <div className="portfolio-empty"><Icon name="game" size={30} /><p>No games yet? You’re still in the right place.</p><span className="muted small">Your first collaboration could be the start.</span></div>}</div></section>
      <section className="editor-section"><div className="editor-section-title"><Icon name="link" /><div><h2>Keep the conversation going</h2><p>Contact details become visible after a request is accepted.</p></div></div><div className="contact-form-grid"><label className="field">Email<input type="email" value={draft.contacts.email} onChange={e => contact('email', e.target.value)} /></label><label className="field">Discord username<input maxLength={80} value={draft.contacts.discord} onChange={e => contact('discord', e.target.value)} /></label><label className="field">Portfolio URL<input type="url" value={draft.contacts.portfolio} onChange={e => contact('portfolio', e.target.value)} /></label></div><p className="muted small">Your contact details are stored separately and shared only with accepted collaborators.</p></section>
      <section className="editor-section"><label className="publish-toggle"><input type="checkbox" checked={draft.isPublished} onChange={e => field('isPublished', e.target.checked)} /><span><strong>Show my profile in Discover</strong><small>Choose at least one role and a future game type. Turning this off hides you from discovery; existing collaborators keep their connections.</small></span></label></section><div className="profile-save-bar"><span className="muted small" role="status">{dirty ? 'You have unsaved changes.' : 'Your profile is up to date.'}</span>{(error || remoteError) && <span className="form-error" role="alert">{error || remoteError}</span>}<button className="button primary" type="submit" disabled={busy}><Icon name="check" size={18} />{busy ? 'Saving…' : 'Save profile'}</button></div>
    </fieldset></form>
    {picker && <TagPicker title={picker === 'madeTagIds' ? 'Games I’ve made' : 'Games I want to make'} value={draft[picker]} onApply={value => field(picker, value)} onClose={() => setPicker(null)} />}
    {projectEditor && <ProjectEditor project={projectEditor.project} onClose={() => setProjectEditor(null)} onSave={project => { field('projects', draft.projects.some(p => p.id === project.id) ? draft.projects.map(p => p.id === project.id ? project : p) : [...draft.projects, project]); setProjectEditor(null); }} />}
  </div>;
}
