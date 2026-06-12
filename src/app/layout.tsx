import type { Metadata } from 'next';
import { Inter, Noto_Naskh_Arabic, Noto_Nastaliq_Urdu } from 'next/font/google';
import './globals.css';

const inter = Inter({
  variable: '--font-inter',
  subsets: ['latin'],
  display: 'swap',
});

const notoNaskh = Noto_Naskh_Arabic({
  variable: '--font-noto-naskh',
  subsets: ['arabic'],
  weight: ['400', '500', '600', '700'],
  display: 'swap',
});

const notoNastaliq = Noto_Nastaliq_Urdu({
  variable: '--font-noto-nastaliq',
  subsets: ['arabic'],
  weight: ['400', '700'],
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'SehatSahi - Medical Report Explainer in Urdu & English',
  description: 'Upload any medical report (blood test, MRI, X-ray, discharge summary) and get an instant, plain explanation in simple Urdu or English.',
  keywords: ['medical report explainer', 'urdu medical explanation', 'pakistan health', 'blood test explanation in urdu', 'sehat sahi'],
  viewport: 'width=device-width, initial-scale=1, maximum-scale=1',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${notoNaskh.variable} ${notoNastaliq.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-slate-950 text-slate-100 font-sans selection:bg-emerald-500 selection:text-slate-950">
        {children}
      </body>
    </html>
  );
}
