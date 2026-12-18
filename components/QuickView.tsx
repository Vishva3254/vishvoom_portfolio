import type { ReactNode } from 'react';
import Link from 'next/link';
import { Download, ExternalLink, Rocket } from 'lucide-react';
import CvViewer from '@/components/CvViewer';
import ReadingTracker from '@/components/ReadingTracker';
import StatsNote from '@/components/StatsNote';
import french from '@/data/french';
import { cvs, planets, type Entry, type Role } from '@/data/portfolio';

export type Lang = 'en' | 'fr';

const copy = {
  en: {
    title: 'AI and Robotics Engineer, Évry, Île-de-France',
    intro: 'AI engineer with over a year of professional experience and three AI/ML internships, now in M2 Mechatronics, Machine Vision and Artificial Intelligence at Université Paris-Saclay. Open to a 6-month end-of-studies internship from February 2027, with the aim of continuing in a full-time role.',
    download: 'Download CV (PDF)', seeCv: 'See the CV below', visit: 'Visit', explore: 'Explore the 3D version',
    current: 'Current projects', experience: 'Experience', internships: 'Internships', research: 'Published research',
    independent: 'Independent work', skills: 'Skills', spoken: 'Spoken languages', education: 'Education',
    certifications: 'Certifications', beyond: 'Beyond work'
  },
  fr: {
    title: 'Ingénieure IA et robotique, Évry, Île-de-France',
    intro: "Ingénieure IA avec plus d'un an d'expérience professionnelle et trois stages en IA/ML, actuellement en M2 Mécatronique, Vision industrielle et Intelligence artificielle à l'Université Paris-Saclay. Disponible pour un stage de fin d'études de 6 mois à partir de février 2027, avec l'envie de poursuivre en poste à temps plein.",
    download: 'Télécharger le CV (PDF)', seeCv: 'Voir le CV plus bas', visit: 'Voir le site', explore: 'Explorer la version 3D (en anglais)',
    current: 'Projets en cours', experience: 'Expérience', internships: 'Stages', research: 'Publication',
    independent: 'Projets indépendants', skills: 'Compétences', spoken: 'Langues', education: 'Formation',
    certifications: 'Certifications', beyond: 'Au-delà du travail'
  }
} satisfies Record<Lang, Record<string, string>>;

/** Names and technical terms have no entry in the French text and stay as they are */
const translator = (lang: Lang) => (text: string) => (lang === 'fr' ? french[text] ?? text : text);

const planet = (id: string) => planets.find((item) => item.id === id)!;
const entriesOf = (id: string) => planet(id).sections.flatMap((section) => section.entries ?? []);
const sectionOf = (id: string, label: string) => planet(id).sections.find((section) => section.label === label);

/** Sections that share an employer are one job here, not one per tab */
const jobs = planet('experience').sections.reduce<{ role?: Role, entries: Entry[] }[]>((list, { role, entries = [] }) => {
  const same = role && list.find((job) => job.role === role);
  if (same) same.entries.push(...entries);
  else list.push({ role, entries: [...entries] });
  return list;
}, []);
// Newest first
const experience = [...jobs.filter((job) => !job.role), ...jobs.filter((job) => job.role)];

const links = sectionOf('contact', 'Contact')?.links ?? [];
const skills = sectionOf('home', 'Skills')?.skillGroups ?? [];
const languages = sectionOf('home', 'Languages')?.entries ?? [];
const certifications = sectionOf('education', 'Certifications')?.entries ?? [];
const studies = [...(sectionOf('education', 'Degrees')?.entries ?? []), ...(sectionOf('education', 'Scholarships')?.entries ?? [])];
const beyond = [...(sectionOf('contact', 'Sport')?.entries ?? []), ...(sectionOf('contact', 'Leadership')?.entries ?? [])];
const isActive = (entry: Entry) => entry.status === 'In progress';

/** The name is the English title, so visit statistics add up across both languages */
function Block({ title, name, id, children }: { title: string, name: string, id?: string, children: ReactNode }) {
  return (
    <section id={id} data-section={name} className="scroll-mt-6 border-t border-slate-700 py-10 md:grid md:grid-cols-[11rem_1fr] md:gap-10">
      <h2 className="mb-6 text-xl font-semibold text-white md:mb-0">{title}</h2>
      <div className="min-w-0 space-y-8">{children}</div>
    </section>
  );
}

function Item({ entry, lang, level: Heading = 'h3' }: { entry: Entry, lang: Lang, level?: 'h3' | 'h4' }) {
  const t = translator(lang);
  return (
    <article>
      <div className="flex flex-wrap items-baseline justify-between gap-x-6">
        <Heading className="font-semibold text-white">{t(entry.title)}</Heading>
        {entry.period && <p className="text-sm text-slate-400">{t(entry.period)}</p>}
      </div>
      {entry.org && <p className="text-slate-400">{t(entry.org)}</p>}
      {entry.points.length > 0 && (
        <ul className="mt-2 list-disc space-y-1 pl-5 marker:text-slate-500">
          {entry.points.map((point) => <li key={point}>{t(point)}</li>)}
        </ul>
      )}
      {entry.tags && <p className="mt-2 text-sm text-slate-400">{entry.tags.map(t).join(', ')}</p>}
      {entry.link && (
        <a href={entry.link} target="_blank" rel="noreferrer" className="mt-2 inline-flex items-center gap-2 text-cyan-300 underline underline-offset-4 hover:text-white">
          {copy[lang].visit} <ExternalLink size={14} />
        </a>
      )}
    </article>
  );
}

export default function QuickView({ lang }: { lang: Lang }) {
  const text = copy[lang];
  const t = translator(lang);
  const cv = cvs.find((item) => item.lang === lang)!;

  return (
    <div lang={lang} className="min-h-dvh bg-[#0a1018] text-slate-300">
      <ReadingTracker place={lang === 'fr' ? 'Quick view (French)' : 'Quick view'} />
      <main className="mx-auto max-w-4xl px-5 pb-16 leading-relaxed">
        <header className="pb-12 pt-6 md:pb-16">
          <nav aria-label="Language / Langue" className="mb-10 flex justify-end">
            <div className="flex rounded-md border border-slate-600 p-0.5">
              {cvs.map((item) => (
                <Link
                  key={item.lang}
                  href={item.lang === 'fr' ? '/quick-view/fr' : '/quick-view'}
                  lang={item.lang}
                  hrefLang={item.lang}
                  aria-current={item.lang === lang ? 'page' : undefined}
                  className={`rounded px-4 py-2 text-sm font-medium ${item.lang === lang ? 'bg-slate-100 text-slate-900' : 'text-slate-300 hover:text-white'}`}
                >
                  {item.label}
                </Link>
              ))}
            </div>
          </nav>
          <h1 className="text-4xl font-bold tracking-tight text-white md:text-5xl">Vishwa Patel</h1>
          <p className="mt-2 text-xl text-cyan-300">{text.title}</p>
          <p className="mt-6 max-w-2xl text-lg">{text.intro}</p>

          <a
            href={cv.pdf}
            download
            className="mt-8 inline-flex items-center gap-2 rounded-md bg-cyan-300 px-4 py-2.5 font-medium text-slate-950 hover:bg-white"
          >
            <Download size={17} /> {text.download}
          </a>

          <ul className="mt-6 flex flex-wrap gap-x-6 gap-y-2">
            {links.map((link) => (
              <li key={link.kind}>
                <a
                  href={link.href}
                  {...(link.href.startsWith('http') && { target: '_blank', rel: 'noreferrer' })}
                  className="underline decoration-slate-500 underline-offset-4 hover:text-white"
                >
                  {link.label}
                </a>
              </li>
            ))}
            <li><a href="#cv" className="underline decoration-slate-500 underline-offset-4 hover:text-white">{text.seeCv}</a></li>
          </ul>
        </header>

        <Block title={text.current} name={copy.en.current}>
          {[...entriesOf('robotics'), ...entriesOf('research').filter(isActive)].map((entry) => <Item key={entry.title} entry={entry} lang={lang} />)}
        </Block>

        <Block title={text.experience} name={copy.en.experience}>
          {experience.map(({ role, entries }) => role ? (
            <div key={role.title}>
              <div className="flex flex-wrap items-baseline justify-between gap-x-6">
                <h3 className="font-semibold text-white">{t(role.title)}</h3>
                <p className="text-sm text-slate-400">{t(role.period)}</p>
              </div>
              <p className="text-slate-400">{t(role.org)}</p>
              <div className="mt-5 space-y-6 border-l border-slate-700 pl-5">
                {entries.map((entry) => <Item key={entry.title} entry={entry} lang={lang} level="h4" />)}
              </div>
            </div>
          ) : entries.map((entry) => <Item key={entry.title} entry={entry} lang={lang} />))}
        </Block>

        <Block title={text.internships} name={copy.en.internships}>
          {entriesOf('internships').map((entry) => <Item key={entry.title} entry={entry} lang={lang} />)}
        </Block>

        <Block title={text.research} name={copy.en.research}>
          {entriesOf('research').filter((entry) => !isActive(entry)).map((entry) => <Item key={entry.title} entry={entry} lang={lang} />)}
        </Block>

        <Block title={text.independent} name={copy.en.independent}>
          {entriesOf('projects').map((entry) => <Item key={entry.title} entry={entry} lang={lang} />)}
        </Block>

        <Block title={text.skills} name={copy.en.skills}>
          <dl className="space-y-4">
            {skills.map((group) => (
              <div key={group.name}>
                <dt className="font-semibold text-white">{t(group.name)}</dt>
                <dd>{group.items.map(t).join(', ')}</dd>
              </div>
            ))}
            <div>
              <dt className="font-semibold text-white">{text.spoken}</dt>
              <dd>{languages.map((item) => `${t(item.title)} (${t(item.points[0])})`).join(', ')}</dd>
            </div>
          </dl>
        </Block>

        <Block title={text.education} name={copy.en.education}>
          {studies.map((entry) => <Item key={entry.title} entry={entry} lang={lang} />)}
        </Block>

        <Block title={text.certifications} name={copy.en.certifications}>
          <ul className="space-y-2">
            {certifications.map((item) => <li key={item.title}>{t(item.title)} <span className="text-slate-400">({t(item.org ?? '')})</span></li>)}
          </ul>
        </Block>

        <Block title={text.beyond} name={copy.en.beyond}>
          {beyond.map((entry) => <Item key={entry.title} entry={entry} lang={lang} />)}
        </Block>

        <Block title="CV" name="CV" id="cv">
          <CvViewer lang={lang} />
        </Block>

        <footer className="border-t border-slate-700 pt-10">
          <Link href="/" prefetch={false} className="inline-flex items-center gap-2 text-cyan-300 underline underline-offset-4 hover:text-white">
            <Rocket size={17} /> {text.explore}
          </Link>
          <StatsNote lang={lang} className="mt-8 max-w-2xl text-sm text-slate-400" />
        </footer>
      </main>
    </div>
  );
}
