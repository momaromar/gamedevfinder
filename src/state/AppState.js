import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { supabase, supabaseConfigurationError, errorMessage } from '../lib/supabase';
import { createRepository, emptyFilters, emptyProfile } from '../lib/repository';
export { safeUrl } from '../lib/repository';

const AppContext = createContext(null);
const emptyState = () => ({ profile: null, developers: [], requests: [], passes: [], filters: emptyFilters() });

export function selectDevelopers(state) {
  const { roles, engines, genreIds } = state.filters;
  const hasAny = (selected, values) => !selected.length || selected.some(value => values.includes(value));
  return state.developers.filter(person => person.isPublished && person.id !== state.profile?.id && !state.passes.includes(person.id) &&
    !state.requests.some(request => request.sender === person.id || request.recipient === person.id) &&
    hasAny(roles, person.roles) && hasAny(engines, person.engines) && hasAny(genreIds, person.wantTagIds));
}

export function AppProvider({ children, client = supabase, configuration = supabaseConfigurationError }) {
  const repository = useMemo(() => client ? createRepository(client) : null, [client]);
  const [session, setSession] = useState(null);
  const [authReady, setAuthReady] = useState(!client);
  const [recovery, setRecovery] = useState(() => new URLSearchParams(window.location.search).get('mode') === 'recovery');
  const [state, setState] = useState(emptyState);
  const [loading, setLoading] = useState(false);
  const [loadedAccount, setLoadedAccount] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const user = session?.user;
  const identity = useRef(user?.id);
  identity.current = user?.id;
  const generation = useRef(0);
  const mutation = useRef(false);
  const filterWrites = useRef(Promise.resolve());
  const filtersVersion = useRef(0);

  useEffect(() => {
    // Old demo data is never imported into real accounts.
    try { window.localStorage.removeItem('gamedevfinder:v1'); } catch { /* Storage may be disabled. */ }
    if (!client) return;
    let active = true;
    let authEvents = 0;
    const hash = new URLSearchParams(window.location.hash.slice(1));
    if (hash.get('error_description')) setError(hash.get('error_description'));
    // Auth callbacks only change React state; database calls run in separate effects.
    const { data: { subscription } } = client.auth.onAuthStateChange((event, nextSession) => {
      if (!active) return;
      authEvents += 1;
      setSession(nextSession); setAuthReady(true);
      if (event === 'PASSWORD_RECOVERY') setRecovery(true);
      if (event === 'SIGNED_OUT') setError('');
    });
    client.auth.getSession().then(({ data, error: authError }) => {
      if (!active || authEvents) return;
      if (authError) setError(errorMessage(authError));
      setSession(data?.session || null); setAuthReady(true);
    }).catch(cause => { if (active && !authEvents) { setError(errorMessage(cause)); setAuthReady(true); } });
    return () => { active = false; subscription.unsubscribe(); };
  }, [client]);

  const refresh = useCallback(async () => {
    if (!repository || !user) return false;
    const request = ++generation.current;
    const filterVersion = filtersVersion.current;
    await filterWrites.current;
    const data = await repository.load(user);
    if (identity.current !== user.id || request !== generation.current) return false;
    setState(previous => ({ ...data, filters: filterVersion === filtersVersion.current ? data.filters : previous.filters }));
    setLoadedAccount(user.id);
    return true;
  }, [repository, user]);

  useEffect(() => {
    generation.current += 1;
    setLoadedAccount(null);
    setState(user ? { ...emptyState(), profile: emptyProfile(user) } : emptyState());
    if (!user) { setLoading(false); return; }
    setError('');
    let active = true;
    setLoading(true);
    refresh().catch(cause => { if (active) setError(errorMessage(cause)); }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
    // A token refresh must not reset an in-progress profile form.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id, repository]);

  useEffect(() => {
    if (!user) return;
    const poll = () => {
      if (document.visibilityState === 'visible' && !mutation.current) refresh().catch(cause => { if (identity.current === user.id) setError(errorMessage(cause)); });
    };
    const timer = setInterval(poll, 30000);
    window.addEventListener('focus', poll);
    return () => { clearInterval(timer); window.removeEventListener('focus', poll); };
  }, [user, refresh]);

  const mutate = async operation => {
    if (!user || mutation.current) return false;
    mutation.current = true; setBusy(true); setError('');
    const accountId = user.id;
    try {
      await operation();
      if (identity.current !== accountId) return false;
      try { await refresh(); }
      catch (cause) { if (identity.current === accountId) setError(`Your change was saved, but the latest data could not be loaded. Refresh to retry. ${errorMessage(cause)}`); }
      return true;
    } catch (cause) { if (identity.current === accountId) setError(errorMessage(cause)); return false; }
    finally { mutation.current = false; setBusy(false); }
  };

  const dispatch = action => {
    if (action.type !== 'FILTERS' || !user) return;
    filtersVersion.current += 1;
    setState(previous => ({ ...previous, filters: action.filters }));
    const accountId = user.id;
    filterWrites.current = filterWrites.current.then(() => {
      if (identity.current === accountId) return repository.saveFilters(accountId, action.filters);
    }).catch(cause => { if (identity.current === accountId) setError(`Filters could not be saved. ${errorMessage(cause)}`); });
  };
  const clearRecovery = () => {
    setRecovery(false);
    const url = new URL(window.location.href); url.searchParams.delete('mode'); url.hash = '';
    window.history.replaceState({}, '', url.pathname + url.search);
  };

  return <AppContext.Provider value={{
    state, dispatch, user, auth: client?.auth, authReady, configuration, loading, loadedAccount, busy, error, recovery, clearRecovery,
    dismissError: () => setError(''),
    refresh: async () => { setError(''); try { return await refresh(); } catch (cause) { setError(errorMessage(cause)); return false; } },
    saveProfile: profile => mutate(() => repository.saveProfile(profile)),
    pass: id => mutate(() => repository.pass(user.id, id)),
    revisit: () => mutate(() => repository.revisit(user.id)),
    sendRequest: (recipient, pitch) => mutate(() => repository.send(user.id, recipient, pitch)),
    respond: (id, status) => mutate(() => repository.respond(id, status)),
    signOut: async () => { const result = await client.auth.signOut({ scope: 'local' }); if (result.error) setError(errorMessage(result.error)); },
  }}>{children}</AppContext.Provider>;
}

export function useApp() { return useContext(AppContext); }
