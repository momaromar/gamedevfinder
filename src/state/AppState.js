import React, { createContext, useContext, useEffect, useReducer, useState } from 'react';
import { createInitialState, developers, developerById } from '../data/seed';
import { TAGS_BY_ID, ROLES, ENGINES } from '../data/catalog';

export const STORAGE_KEY = 'gamedevfinder:v1';
const AppContext = createContext(null);
const isText = value => typeof value === 'string';
const isList = value => Array.isArray(value) && value.every(isText);
const isTags = value => isList(value) && value.every(id => TAGS_BY_ID[id]);
const isSubset = (value, choices) => isList(value) && value.every(item => choices.includes(item));

export function safeUrl(value) {
  if (!value) return '';
  try {
    const url = new URL(value);
    return ['https:', 'http:'].includes(url.protocol) ? url.href : '';
  } catch { return ''; }
}

function validProfile(profile) {
  return profile && profile.id === 'me' && ['name', 'bio', 'location', 'experience', 'availability', 'collaboration'].every(key => isText(profile[key])) && profile.name.trim() &&
    isSubset(profile.roles, ROLES) && isSubset(profile.engines, ENGINES) && isSubset(profile.seekingRoles, ROLES) && isTags(profile.madeTagIds) && isTags(profile.wantTagIds) &&
    profile.contacts && ['email', 'discord', 'portfolio'].every(key => isText(profile.contacts[key])) &&
    Array.isArray(profile.projects) && profile.projects.every(project => project && ['id', 'title', 'description', 'url'].every(key => isText(project[key])) && isTags(project.tagIds));
}

export function isValidState(state) {
  if (!state || state.version !== 1 || !validProfile(state.profile) || !state.filters) return false;
  if (!isSubset(state.filters.roles, ROLES) || !isSubset(state.filters.engines, ENGINES) || !isTags(state.filters.genreIds) || !state.filters.genreIds.every(id => TAGS_BY_ID[id].category === 'genre')) return false;
  if (!isList(state.passes) || !state.passes.every(id => developerById[id]) || !Array.isArray(state.requests)) return false;
  const pairs = new Set();
  return state.requests.every(request => {
    if (!request || !['id', 'pitch', 'createdAt'].every(key => isText(request[key])) || !Number.isFinite(Date.parse(request.createdAt)) || !['pending', 'accepted', 'declined'].includes(request.status)) return false;
    if (!(request.sender === 'me' && developerById[request.recipient]) && !(request.recipient === 'me' && developerById[request.sender])) return false;
    const pair = [request.sender, request.recipient].sort().join(':');
    if (pairs.has(pair)) return false;
    pairs.add(pair);
    return true;
  });
}

function readStorage() {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (!saved) return { data: createInitialState(), warning: '' };
    const parsed = JSON.parse(saved);
    if (!isValidState(parsed)) throw new Error('Invalid save');
    return { data: parsed, warning: '' };
  } catch (error) {
    return { data: createInitialState(), warning: error.name === 'SecurityError' ? 'Browser storage is unavailable. Changes will last for this session only.' : 'Your saved demo could not be loaded. A fresh demo has been restored.' };
  }
}

export function appReducer(state, action) {
  switch (action.type) {
    case 'PASS': return state.passes.includes(action.id) || !developerById[action.id] ? state : { ...state, passes: [...state.passes, action.id] };
    case 'REVISIT': return { ...state, passes: [] };
    case 'FILTERS': return { ...state, filters: action.filters };
    case 'PROFILE': return validProfile(action.profile) ? { ...state, profile: action.profile } : state;
    case 'SEND': {
      if (!developerById[action.recipient] || !action.pitch.trim() || action.pitch.trim().length > 500 || state.requests.some(r => r.sender === action.recipient || r.recipient === action.recipient)) return state;
      return { ...state, requests: [{ id: action.id, sender: 'me', recipient: action.recipient, pitch: action.pitch.trim(), status: 'pending', createdAt: action.createdAt }, ...state.requests] };
    }
    case 'RESPOND': return { ...state, requests: state.requests.map(request => request.id === action.id && request.recipient === 'me' && request.status === 'pending' && ['accepted', 'declined'].includes(action.status) ? { ...request, status: action.status } : request) };
    case 'RESET': return createInitialState();
    default: return state;
  }
}

export function selectDevelopers(state) {
  const { roles, engines, genreIds } = state.filters;
  const hasAny = (selected, values) => !selected.length || selected.some(value => values.includes(value));
  return developers.filter(person => !state.passes.includes(person.id) &&
    !state.requests.some(request => request.sender === person.id || request.recipient === person.id) &&
    hasAny(roles, person.roles) && hasAny(engines, person.engines) && hasAny(genreIds, person.wantTagIds));
}

export function AppProvider({ children }) {
  const [initial] = useState(readStorage);
  const [state, dispatch] = useReducer(appReducer, initial.data);
  const [warning, setWarning] = useState(initial.warning);
  useEffect(() => {
    try { window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); }
    catch { setWarning('Browser storage is unavailable. Changes will last for this session only.'); }
  }, [state]);
  return <AppContext.Provider value={{ state, dispatch, warning, dismissWarning: () => setWarning('') }}>{children}</AppContext.Provider>;
}

export function useApp() { return useContext(AppContext); }
