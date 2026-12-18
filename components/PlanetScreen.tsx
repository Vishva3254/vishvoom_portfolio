'use client';

import { useState } from 'react';
import { Download, Github, Linkedin, Mail, Phone, ExternalLink } from 'lucide-react';
import { track } from '@/lib/track';
import { Entry, PlanetData, Section } from '@/data/portfolio';

const LINK_ICONS = { email: Mail, phone: Phone, linkedin: Linkedin, github: Github, cv: Download };

function Tags({ items }: { items: string[] }) {
  return (
    <div className="flex flex-wrap gap-2">
      {items.map((item) => (
        <span key={item} className="text-[11px] font-mono px-2 py-0.5 bg-cyan-500/15 text-cyan-300 rounded-full border border-cyan-500/30">
          {item}
        </span>
      ))}
    </div>
  );
}

function EntryCard({ entry }: { entry: Entry }) {
  return (
    <article className="p-4 border border-cyan-500/30 bg-black/30 space-y-2">
      {(entry.period || entry.status) && (
        <div className="flex items-center justify-between gap-3 text-[11px] font-mono text-cyan-400">
          <span>{entry.period}</span>
          {entry.status && (
            <span className={entry.status === 'Live' ? 'text-green-400' : 'text-amber-300'}>{entry.status}</span>
          )}
        </div>
      )}
      <h3 className="text-base font-semibold text-white leading-snug">{entry.title}</h3>
      {entry.org && <p className="text-sm text-cyan-300/80">{entry.org}</p>}
      {entry.points.length > 0 && (
        <ul className="space-y-1.5 text-sm text-cyan-50/80 leading-relaxed list-disc pl-4 marker:text-cyan-500">
          {entry.points.map((point) => <li key={point}>{point}</li>)}
        </ul>
      )}
      {entry.tags && <div className="pt-1"><Tags items={entry.tags} /></div>}
      {entry.link && (
        <a
          href={entry.link}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-2 pt-1 text-sm text-cyan-300 hover:text-white underline underline-offset-4"
        >
          Visit <ExternalLink size={14} />
        </a>
      )}
    </article>
  );
}

function SectionContent({ section }: { section: Section }) {
  return (
    <div className="space-y-4">
      {section.role && (
        <div className="space-y-1">
          <div className="text-[11px] font-mono text-cyan-400">{section.role.period}</div>
          <h3 className="text-lg font-semibold text-white">{section.role.title}</h3>
          <p className="text-sm text-cyan-300/80">{section.role.org}</p>
        </div>
      )}

      {section.entries?.map((entry) => <EntryCard key={entry.title} entry={entry} />)}

      {section.skillGroups?.map((group) => (
        <div key={group.name} className="space-y-2">
          <h3 className="text-sm font-semibold text-white">{group.name}</h3>
          <Tags items={group.items} />
        </div>
      ))}

      {section.links?.map((link) => {
        const Icon = LINK_ICONS[link.kind];
        const isWeb = link.href.startsWith('http');
        return (
          <a
            key={link.href}
            href={link.href}
            download={link.kind === 'cv' || undefined}
            target={isWeb ? '_blank' : undefined}
            rel={isWeb ? 'noreferrer' : undefined}
            className="flex items-center gap-3 p-4 border border-cyan-500/30 bg-black/30 hover:border-cyan-300 text-cyan-50 transition-colors"
          >
            <Icon size={18} className="text-cyan-400" />
            <span>{link.label}</span>
          </a>
        );
      })}
    </div>
  );
}

/** What the control room's wall display shows. Width and height are the display's size in pixels. */
export default function PlanetScreen({ planet, width, height, portrait }: {
  planet: PlanetData,
  width: number,
  height: number,
  portrait: boolean
}) {
  const [active, setActive] = useState(0);

  return (
    <div
      style={{ width, height }}
      className={`relative flex overflow-hidden rounded-[6px] bg-[#040d15] text-left ${portrait ? 'flex-col' : ''}`}
    >
      {/* Backlight falling off towards the edges, and a faint sheen on the glass */}
      <div
        aria-hidden
        className="absolute inset-0 pointer-events-none"
        style={{
          background: 'linear-gradient(115deg, rgba(255,255,255,0.045) 0%, rgba(255,255,255,0.015) 28%, transparent 29%), radial-gradient(ellipse at center, rgba(56,140,180,0.10), transparent 70%)',
          boxShadow: 'inset 0 0 60px rgba(0,0,0,0.75)'
        }}
      />
      <div className={portrait ? 'px-5 pt-5 border-b border-cyan-500/30' : 'w-[32%] shrink-0 p-6 border-r border-cyan-500/30 overflow-y-auto scrollbar-hide'}>
        <h2 className="text-2xl font-bold text-white tracking-tight leading-tight">{planet.name}</h2>
        <p className="mt-2 text-sm text-cyan-100/80 leading-relaxed">{planet.tagline}</p>
        <div
          role="tablist"
          aria-label={`${planet.name} sections`}
          aria-orientation={portrait ? 'horizontal' : 'vertical'}
          className={portrait ? 'mt-3 flex flex-wrap gap-x-5' : 'mt-6 flex flex-col gap-1'}
        >
          {planet.sections.map((section, i) => {
            const selected = i === active;
            const style = portrait
              ? `border-b-2 -mb-px ${selected ? 'border-cyan-400 text-white' : 'border-transparent text-cyan-300/70'}`
              : `px-3 ${selected ? 'bg-cyan-500/20 text-white' : 'text-cyan-300/70 hover:text-white hover:bg-cyan-500/10'}`;
            return (
              <button
                key={section.label}
                role="tab"
                aria-selected={selected}
                onClick={() => {
                  setActive(i);
                  if (!selected) track('tab', { planet: planet.name, tab: section.label });
                }}
                className={`py-2 text-sm text-left transition-colors ${style}`}
              >
                {section.label}
              </button>
            );
          })}
        </div>
      </div>

      <div key={active} role="tabpanel" className="flex-1 min-h-0 min-w-0 overflow-y-auto scrollbar-hide p-5 md:p-6">
        <SectionContent section={planet.sections[active]} />
      </div>
    </div>
  );
}
