import { redirect } from 'next/navigation';

// Rediriger la racine vers le dashboard
export default function Home() {
  redirect('/dashboard');
}
