import type { Metadata } from 'next';
import QuickView from '@/components/QuickView';

export const metadata: Metadata = {
  title: 'Vishwa Patel | CV et projets',
  description: 'Ingénieure IA et robotique à Évry, Île-de-France. Projets, expérience, recherche et CV. Disponible pour un stage de 6 mois à partir de février 2027.',
  alternates: {
    canonical: '/quick-view/fr',
    languages: { en: '/quick-view', fr: '/quick-view/fr' }
  }
};

export default function QuickViewFrenchPage() {
  return <QuickView lang="fr" />;
}
