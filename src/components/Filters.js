import React, { useState } from 'react';
import { useApp } from '../state/AppState';
import { ROLES, ENGINES } from '../data/catalog';
import Icon from './Icon';
import { Tags } from './Tags';
import TagPicker from './TagPicker';

export function ChoiceChips({ label, options, value, onChange }) {
  return <div className="choice-chips" role="group" aria-label={label}>{options.map(option => <button type="button" key={option} aria-pressed={value.includes(option)} className={`choice-chip ${value.includes(option) ? 'selected' : ''}`} onClick={() => onChange(value.includes(option) ? value.filter(item => item !== option) : [...value, option])}>{value.includes(option) && <Icon name="check" size={13} />}{option}</button>)}</div>;
}

export default function Filters() {
  const { state, dispatch } = useApp();
  const [picking, setPicking] = useState(false);
  const { filters } = state;
  const update = (key, value) => dispatch({ type: 'FILTERS', filters: { ...filters, [key]: value } });
  const count = Object.values(filters).flat().length;
  return <section className="filter-panel">
    <div className="panel-heading"><h2><Icon name="filter" size={18} />Your kind of people</h2>{count > 0 && <button className="text-button" onClick={() => dispatch({ type: 'FILTERS', filters: { roles: [], engines: [], genreIds: [] } })}>Clear</button>}</div>
    <p className="muted small">Find the skills for your next big idea.</p>
    <details className="filter-section" open><summary>Developer roles<Icon name="chevron" size={16} /></summary><ChoiceChips label="Filter developer roles" options={ROLES} value={filters.roles} onChange={value => update('roles', value)} /></details>
    <details className="filter-section" open><summary>Game engines<Icon name="chevron" size={16} /></summary><ChoiceChips label="Filter game engines" options={ENGINES} value={filters.engines} onChange={value => update('engines', value)} /></details>
    <div className="filter-section"><div className="section-label"><span>Wants to make</span><Icon name="game" size={17} /></div><Tags ids={filters.genreIds} /><button className="add-tags-button" onClick={() => setPicking(true)}><Icon name="plus" size={16} />{filters.genreIds.length ? 'Edit genres' : 'Choose game genres'}</button><p className="muted micro">Matches any choice in each group.</p></div>
    {picking && <TagPicker title="Filter by game genres" genresOnly value={filters.genreIds} onApply={value => update('genreIds', value)} onClose={() => setPicking(false)} />}
  </section>;
}
