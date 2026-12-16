import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import Link from 'next/link';
import { Download, ExternalLink, Rocket } from 'lucide-react';
import CvViewer from '@/components/CvViewer';
import { cvs, planets, type Entry, type Role } from '@/data/portfolio';

export const metadata: Metadata = {
  title: 'Vishwa Patel | CV and projects',
  description: 'AI and Robotics Engineer in Évry, Île-de-France. Projects, experience, research and CV. Open to a 6-month internship from February 2027.',
  alternates: { canonical: '/quick-view' }
};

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

function Block({ title, id, children }: { title: string, id?: string, children: ReactNode }) {
  return (
    <section id={id} className="scroll-mt-6 border-t border-slate-700 py-10 md:grid md:grid-cols-[11rem_1fr] md:gap-10">
      <h2 className="mb-6 text-xl font-semibold text-white md:mb-0">{title}</h2>
      <div className="min-w-0 space-y-8">{children}</div>
    </section>
  );
}

function Item({ entry, level: Heading = 'h3' }: { entry: Entry, level?: 'h3' | 'h4' }) {
  return (
    <article>
      <div className="flex flex-wrap items-baseline justify-between gap-x-6">
        <Heading className="font-semibold text-white">{entry.title}</Heading>
        {entry.period && <p className="text-sm text-slate-400">{entry.period}</p>}
      </div>
      {entry.org && <p className="text-slate-400">{entry.org}</p>}
      {entry.points.length > 0 && (
        <ul className="mt-2 list-disc space-y-1 pl-5 marker:text-slate-500">
          {entry.points.map((point) => <li key={point}>{point}</li>)}
        </ul>
      )}
      {entry.tags && <p className="mt-2 text-sm text-slate-400">{entry.tags.join(', ')}</p>}
      {entry.link && (
        <a href={entry.link} target="_blank" rel="noreferrer" className="mt-2 inline-flex items-center gap-2 text-cyan-300 underline underline-offset-4 hover:text-white">
          Visit <ExternalLink size={14} />
        </a>
      )}
    </article>
  );
}

export default function QuickView() {
  return (
    <div className="min-h-dvh bg-[#0a1018] text-slate-300">
      <main className="mx-auto max-w-4xl px-5 pb-16 leading-relaxed">
        <header className="py-12 md:py-16">
          <h1 className="text-4xl font-bold tracking-tight text-white md:text-5xl">Vishwa Patel</h1>
          <p className="mt-2 text-xl text-cyan-300">AI and Robotics Engineer, Évry, Île-de-France</p>
          <p className="mt-6 max-w-2xl text-lg">
            AI engineer with over a year of professional experience and three AI/ML internships, now in M2 Mechatronics,
            Machine Vision and Artificial Intelligence at Université Paris-Saclay. Open to a 6-month end-of-studies
            internship from February 2027, with the aim of continuing in a full-time role.
          </p>

          <div className="mt-8 flex flex-wrap gap-3">
            {cvs.map((cv, i) => (
              <a
                key={cv.lang}
                href={cv.pdf}
                download
                className={`inline-flex items-center gap-2 rounded-md px-4 py-2.5 font-medium ${i === 0 ? 'bg-cyan-300 text-slate-950 hover:bg-white' : 'border border-slate-500 text-white hover:border-white'}`}
              >
                <Download size={17} /> CV in {cv.lang === 'fr' ? 'French' : 'English'}
              </a>
            ))}
          </div>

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
            <li><a href="#cv" className="underline decoration-slate-500 underline-offset-4 hover:text-white">See the CV below</a></li>
          </ul>
        </header>

        <Block title="Current projects">
          {[...entriesOf('robotics'), ...entriesOf('research').filter(isActive)].map((entry) => <Item key={entry.title} entry={entry} />)}
        </Block>

        <Block title="Experience">
          {experience.map(({ role, entries }) => role ? (
            <div key={role.title}>
              <div className="flex flex-wrap items-baseline justify-between gap-x-6">
                <h3 className="font-semibold text-white">{role.title}</h3>
                <p className="text-sm text-slate-400">{role.period}</p>
              </div>
              <p className="text-slate-400">{role.org}</p>
              <div className="mt-5 space-y-6 border-l border-slate-700 pl-5">
                {entries.map((entry) => <Item key={entry.title} entry={entry} level="h4" />)}
              </div>
            </div>
          ) : entries.map((entry) => <Item key={entry.title} entry={entry} />))}
        </Block>

        <Block title="Internships">
          {entriesOf('internships').map((entry) => <Item key={entry.title} entry={entry} />)}
        </Block>

        <Block title="Published research">
          {entriesOf('research').filter((entry) => !isActive(entry)).map((entry) => <Item key={entry.title} entry={entry} />)}
        </Block>

        <Block title="Independent work">
          {entriesOf('projects').map((entry) => <Item key={entry.title} entry={entry} />)}
        </Block>

        <Block title="Skills">
          <dl className="space-y-4">
            {skills.map((group) => (
              <div key={group.name}>
                <dt className="font-semibold text-white">{group.name}</dt>
                <dd>{group.items.join(', ')}</dd>
              </div>
            ))}
            <div>
              <dt className="font-semibold text-white">Spoken languages</dt>
              <dd>{languages.map((item) => `${item.title} (${item.points[0]})`).join(', ')}</dd>
            </div>
          </dl>
        </Block>

        <Block title="Education">
          {studies.map((entry) => <Item key={entry.title} entry={entry} />)}
        </Block>

        <Block title="Certifications">
          <ul className="space-y-2">
            {certifications.map((item) => <li key={item.title}>{item.title} <span className="text-slate-400">({item.org})</span></li>)}
          </ul>
        </Block>

        <Block title="Beyond work">
          {beyond.map((entry) => <Item key={entry.title} entry={entry} />)}
        </Block>

        <Block title="CV" id="cv">
          <CvViewer />
        </Block>

        <footer className="border-t border-slate-700 pt-10">
          <Link href="/" prefetch={false} className="inline-flex items-center gap-2 text-cyan-300 underline underline-offset-4 hover:text-white">
            <Rocket size={17} /> Explore the 3D version
          </Link>
        </footer>
      </main>
    </div>
  );
}
