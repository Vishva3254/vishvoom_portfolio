import type { Metadata } from 'next';
import QuickView from '@/components/QuickView';

export const metadata: Metadata = {
  title: 'Vishwa Patel | CV and projects',
  description: 'AI and Robotics Engineer in Évry, Île-de-France. Projects, experience, research and CV. Open to a 6-month internship from February 2027.',
  alternates: {
    canonical: '/quick-view',
    languages: { en: '/quick-view', fr: '/quick-view/fr' }
  }
};

export default function QuickViewPage() {
  return <QuickView lang="en" />;
}
