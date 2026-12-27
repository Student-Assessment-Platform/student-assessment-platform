import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { EvaluationQueryProvider } from '@/features/evaluation';
import './globals.css';

export const metadata: Metadata = {
  title: 'Student Assessment Platform — Evaluation & Grading',
  description: 'Team H Evaluation & Grading Management vertical slice',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased">
        <EvaluationQueryProvider>{children}</EvaluationQueryProvider>
      </body>
    </html>
  );
}
