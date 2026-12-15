import { useEffect, useState } from 'react';
import { onDataChange } from '../api';

// Calls an API function and returns { data, loading, error }.
// Reloads when `deps` change and whenever any API call changes data.
export function useApi(load, deps = []) {
  const [state, setState] = useState({ data: null, loading: true, error: null });
  const [version, setVersion] = useState(0);

  useEffect(() => onDataChange(({ reset }) => {
    // Another user logged in: never show the previous user's data while reloading.
    if (reset) setState({ data: null, loading: true, error: null });
    setVersion((v) => v + 1);
  }), []);

  useEffect(() => {
    let alive = true;
    load().then(
      (data) => alive && setState({ data, loading: false, error: null }),
      (error) => alive && setState({ data: null, loading: false, error }),
    );
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, version]);

  return state;
}
