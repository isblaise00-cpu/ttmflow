import { FolderKanban, TrendingUp, CheckCircle, Clock } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';

interface StatCard {
  label: string;
  value: number | string;
  icon: React.ElementType;
  color: string;
  sub?: string;
}

export function StatsCards({ stats }: { stats: StatCard[] }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {stats.map((s) => (
        <Card key={s.label}>
          <CardContent className="p-5">
            <div className="flex items-center justify-between mb-3">
              <span className="text-sm text-slate-500">{s.label}</span>
              <div className={`p-2 rounded-lg ${s.color}`}>
                <s.icon size={16} className="text-white" />
              </div>
            </div>
            <p className="text-2xl font-bold text-slate-800">{s.value}</p>
            {s.sub && <p className="text-xs text-slate-400 mt-1">{s.sub}</p>}
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
