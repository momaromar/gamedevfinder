import React, { useMemo, useState } from 'react';
import Modal from './Modal';
import Icon from './Icon';
import { CATALOG, CATEGORIES, TAGS_BY_ID, searchCatalog } from '../data/catalog';

export default function TagPicker({ title, value, onApply, onClose, genresOnly = false }) {
  const [selected, setSelected] = useState([...value]);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState(genresOnly ? 'genre' : 'all');
  const results = useMemo(() => searchCatalog(query, category), [query, category]);
  const toggle = id => setSelected(current => current.includes(id) ? current.filter(item => item !== id) : [...current, id]);
  return <Modal title={title} subtitle={`Find your kind of game. ${genresOnly ? CATALOG.filter(t => t.category === 'genre').length : CATALOG.length} possibilities to explore.`} onClose={onClose} className="tag-picker">
    <div className="picker-body">
      <div className="search-input"><Icon name="search" /><input data-autofocus aria-label="Search game types" placeholder="Search genres, styles, platforms…" value={query} onChange={event => setQuery(event.target.value)} /></div>
      {!genresOnly && <div className="category-tabs" role="group" aria-label="Game type categories">{[{ id: 'all', label: 'All types' }, ...CATEGORIES].map(item => <button type="button" key={item.id} className={category === item.id ? 'active' : ''} aria-pressed={category === item.id} onClick={() => setCategory(item.id)}>{item.label}</button>)}</div>}
      <div className="picker-selected"><div className="section-label"><span>{selected.length} selected</span><button type="button" className="text-button" onClick={() => setSelected([])} disabled={!selected.length}>Clear all</button></div><div className="tags">{selected.map(id => <button type="button" className="tag violet removable" aria-label={`Remove ${TAGS_BY_ID[id].label}`} key={id} onClick={() => toggle(id)}>{TAGS_BY_ID[id].label}<Icon name="close" size={13} /></button>)}{!selected.length && <span className="muted small">Choose as many as you like.</span>}</div></div>
      <div className="catalog-results" aria-label="Available game types">{CATEGORIES.filter(group => results.some(tag => tag.category === group.id)).map(group => <fieldset key={group.id} className="catalog-group"><legend>{group.label}</legend><div className="catalog-options">{results.filter(tag => tag.category === group.id).map(tag => <label className={`catalog-option ${selected.includes(tag.id) ? 'selected' : ''}`} key={tag.id}><input type="checkbox" checked={selected.includes(tag.id)} onChange={() => toggle(tag.id)} /><span>{tag.label}</span></label>)}</div></fieldset>)}{!results.length && <div className="small-empty"><Icon name="search" size={30} /><p>No game types found. Try another search or category.</p></div>}</div>
    </div>
    <footer className="modal-footer"><button className="button secondary" onClick={onClose}>Cancel</button><button className="button primary" onClick={() => { onApply(selected); onClose(); }}>Apply selections{selected.length ? ` (${selected.length})` : ''}</button></footer>
  </Modal>;
}
