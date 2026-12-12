import Link from 'next/link';
import { Smartphone } from 'lucide-react';

export default function Home() {
  return (
    <main className="mx-auto max-w-xl space-y-4 p-8">
      <Smartphone aria-hidden="true" />
      <h1 className="text-3xl font-semibold">Personal Finance</h1>
      <p>Zero manual expense entry. One-tap categorization.</p>
      <p>Project under development.</p>
      <nav className="flex gap-4"><Link href="/download" className="underline">Download</Link><Link href="/privacy" className="underline">Privacy policy</Link></nav>
    </main>
  );
}
