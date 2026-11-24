import { useEffect, useState } from 'react';
import { studioService } from '../services/studioService.js';

export function useHealth() {
  const [health, setHealth] = useState(null);

  useEffect(() => {
    let active = true;

    studioService
      .health()
      .then((data) => {
        if (active) setHealth(data);
      })
      .catch(() => {
        if (active) setHealth(null);
      });

    return () => {
      active = false;
    };
  }, []);

  return health;
}
