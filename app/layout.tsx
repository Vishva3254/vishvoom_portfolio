import type {Metadata} from 'next';
import { Inter, JetBrains_Mono } from 'next/font/google';
import Analytics from '@/components/Analytics';
import './globals.css';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-sans',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-mono',
});

export const metadata: Metadata = {
  metadataBase: new URL('https://vishvoom-portfolio.vercel.app'),
  title: 'Vishwa Patel | AI and Robotics Engineer',
  description: 'Explore the work of Vishwa Patel, AI and Robotics Engineer, in an interactive 3D space portfolio',
};

export default function RootLayout({children}: {children: React.ReactNode}) {
  return (
    <html lang="en" className={`${inter.variable} ${jetbrainsMono.variable}`}>
      <body suppressHydrationWarning className="bg-black">
        {children}
        <Analytics />
      </body>
    </html>
  );
}
