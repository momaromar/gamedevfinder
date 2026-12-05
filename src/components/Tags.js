import React from 'react';
import { TAGS_BY_ID } from '../data/catalog';

export function Tags({ ids = [], limit, tone = '' }) {
  const known = ids.filter(id => TAGS_BY_ID[id]);
  const visible = limit ? known.slice(0, limit) : known;
  return <div className="tags">{visible.map(id => <span className={`tag ${tone}`} key={id}>{TAGS_BY_ID[id].label}</span>)}{limit && known.length > limit && <span className="tag" title={known.slice(limit).map(id => TAGS_BY_ID[id].label).join(', ')}>+{known.length - limit}</span>}</div>;
}

export function Avatar({ person, size = '', className = '' }) {
  return <span className={`avatar ${person.theme || 'space'} ${size} ${className}`} aria-hidden="true">{person.name.split(' ').filter(Boolean).slice(0, 2).map(word => word[0]).join('')}</span>;
}
