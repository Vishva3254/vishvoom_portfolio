import Image from 'next/image';
import { Download, ExternalLink } from 'lucide-react';
import { cvs } from '@/data/portfolio';

const copy = {
  en: { download: 'Download PDF', open: 'Open full size', alt: 'CV of Vishwa Patel. The same information is written on this page.' },
  fr: { download: 'Télécharger le PDF', open: 'Ouvrir en grand', alt: 'CV de Vishwa Patel. Les mêmes informations sont écrites sur cette page.' }
};

/** A readable picture of the CV, since phones do not show PDFs inside a page, with the real PDF one tap away. */
export default function CvViewer({ lang }: { lang: 'en' | 'fr' }) {
  const cv = cvs.find((item) => item.lang === lang)!;
  const text = copy[lang];

  return (
    <div>
      <div className="flex flex-wrap gap-x-6 gap-y-3">
        <a href={cv.pdf} download className="inline-flex items-center gap-2 text-cyan-300 underline underline-offset-4 hover:text-white">
          <Download size={16} /> {text.download}
        </a>
        <a href={cv.pdf} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 text-cyan-300 underline underline-offset-4 hover:text-white">
          <ExternalLink size={16} /> {text.open}
        </a>
      </div>
      <a href={cv.pdf} target="_blank" rel="noreferrer" className="mt-5 block">
        <Image src={cv.image} alt={text.alt} width={cv.width} height={cv.height} unoptimized className="h-auto w-full bg-white" />
      </a>
    </div>
  );
}
