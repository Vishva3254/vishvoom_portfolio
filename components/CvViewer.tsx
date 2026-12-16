'use client';

import { useState } from 'react';
import Image from 'next/image';
import { Download, ExternalLink } from 'lucide-react';
import { cvs } from '@/data/portfolio';

/** A readable picture of the CV, since phones do not show PDFs inside a page, with the real PDF one tap away. */
export default function CvViewer() {
  const [active, setActive] = useState(0);
  const cv = cvs[active];

  return (
    <div>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <div role="group" aria-label="CV language" className="flex rounded-md border border-slate-600 p-0.5">
          {cvs.map((item, i) => (
            <button
              key={item.lang}
              lang={item.lang}
              aria-pressed={i === active}
              onClick={() => setActive(i)}
              className={`rounded px-3 py-1.5 text-sm ${i === active ? 'bg-slate-100 text-slate-900' : 'text-slate-300 hover:text-white'}`}
            >
              {item.label}
            </button>
          ))}
        </div>
        <a href={cv.pdf} download className="inline-flex items-center gap-2 text-cyan-300 underline underline-offset-4 hover:text-white">
          <Download size={16} /> Download PDF
        </a>
        <a href={cv.pdf} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 text-cyan-300 underline underline-offset-4 hover:text-white">
          <ExternalLink size={16} /> Open full size
        </a>
      </div>
      <a href={cv.pdf} target="_blank" rel="noreferrer" className="mt-5 block">
        <Image
          key={cv.image}
          src={cv.image}
          alt={`CV of Vishwa Patel (${cv.label}). The same information is written on this page.`}
          width={cv.width}
          height={cv.height}
          unoptimized
          className="h-auto w-full bg-white"
        />
      </a>
    </div>
  );
}
