import { useEffect, useState } from 'react';
import { http } from '../api/http.js';

export function useMessageCounts() {
  const [counts, setCounts] = useState({});
  useEffect(() => {
    let active = true;
    let timer;
    async function load() {
      try {
        const data = await http('/api/messages');
        if (active) setCounts(data);
      } catch {
        // Keep the last counts during temporary outages.
      }
      if (active) timer = setTimeout(load, 15000);
    }
    load();
    return () => { active = false; clearTimeout(timer); };
  }, []);
  return counts;
}
