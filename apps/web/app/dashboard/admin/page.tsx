'use client';

import { Header } from '@/components/layout/Header';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Settings, Users, Building2, ScrollText } from 'lucide-react';
import Link from 'next/link';

const adminSections = [
  {
    title: 'Utilisateurs',
    description: 'Gérer les comptes et les rôles utilisateurs',
    icon: Users,
    href: '/dashboard/admin/users',
    color: 'bg-blue-50 text-blue-600',
  },
  {
    title: 'Comités',
    description: 'Configurer les comités et leurs membres',
    icon: Building2,
    href: '/dashboard/admin/committees',
    color: 'bg-purple-50 text-purple-600',
  },
  {
    title: 'Logs d\'audit',
    description: 'Consulter l\'historique de toutes les actions',
    icon: ScrollText,
    href: '/dashboard/admin/audit',
    color: 'bg-orange-50 text-orange-600',
  },
  {
    title: 'Paramètres',
    description: 'Configurer les paramètres globaux de la plateforme',
    icon: Settings,
    href: '/dashboard/admin/settings',
    color: 'bg-slate-50 text-slate-600',
  },
];

export default function AdminPage() {
  return (
    <>
      <Header title="Administration" subtitle="Gestion de la plateforme TTMFlow" />

      <div className="flex-1 p-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-3xl">
          {adminSections.map((section) => (
            <Link key={section.href} href={section.href}>
              <Card className="hover:shadow-md transition-shadow cursor-pointer group h-full">
                <CardContent className="p-6 flex items-start gap-4">
                  <div className={`p-3 rounded-xl ${section.color}`}>
                    <section.icon size={22} />
                  </div>
                  <div>
                    <h3 className="font-semibold text-slate-800 group-hover:text-[#2E75B6] transition-colors">
                      {section.title}
                    </h3>
                    <p className="text-sm text-slate-500 mt-1">{section.description}</p>
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      </div>
    </>
  );
}
