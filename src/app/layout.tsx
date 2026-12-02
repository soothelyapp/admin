import type { Metadata } from 'next';
import { Inter, Geist_Mono } from 'next/font/google';
import { InlineScript } from '@/components/inline-script';
import './globals.css';

const sans = Inter({ variable: '--font-inter', subsets: ['latin'] });
const mono = Geist_Mono({ variable: '--font-geist-mono', subsets: ['latin'] });

export const metadata: Metadata = {
  title: { default: 'Soothely Admin', template: '%s · Soothely Admin' },
  description: 'Content and usage for the Soothely app.',
  robots: { index: false, follow: false },
};

// Runs before first paint so a saved dark choice never flashes light.
const themeScript = `try{var d=document.documentElement.dataset;d.theme=localStorage.getItem('soothely.theme')==='dark'?'dark':'light';d.sidebar=localStorage.getItem('soothely.sidebar')==='collapsed'?'collapsed':'open'}catch(e){}`;

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="en" data-theme="light" data-sidebar="open" suppressHydrationWarning className={`${sans.variable} ${mono.variable} h-full`}>
      <head>
        <InlineScript html={themeScript} />
      </head>
      <body className="min-h-full">{children}</body>
    </html>
  );
}
