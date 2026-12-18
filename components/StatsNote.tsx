'use client';

import { useState } from 'react';
import { isTrackingOff, setTrackingOff } from '@/lib/track';

const copy = {
  en: {
    note: 'This site keeps its own anonymous visit statistics for 6 months: where visits come from (down to the city), device, pages opened and time spent. No names, IP addresses or cookies.',
    off: 'Turn off for me', done: 'Turned off in this browser.'
  },
  fr: {
    note: 'Ce site tient ses propres statistiques de visite anonymes pendant 6 mois : provenance (à la ville près), appareil, pages ouvertes et temps passé. Sans noms, adresses IP ni cookies.',
    off: 'Désactiver pour moi', done: 'Désactivé dans ce navigateur.'
  }
};

export default function StatsNote({ lang, className }: { lang: 'en' | 'fr', className: string }) {
  const [off, setOff] = useState(false);
  const text = copy[lang];

  return (
    <p className={className}>
      {text.note}{' '}
      {off ? <span role="status">{text.done}</span> : (
        <button
          type="button"
          onClick={() => {
            setTrackingOff(true);
            setOff(isTrackingOff());
          }}
          className="underline underline-offset-2 hover:text-white"
        >
          {text.off}
        </button>
      )}
    </p>
  );
}
