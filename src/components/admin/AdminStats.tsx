import { Card, CardContent } from "@/components/ui/card";
import { Users, Calendar, TrendingUp, Star, Activity, MessageSquare } from "lucide-react";

interface Stats {
  totalUsers: number;
  totalSessions: number;
  completedSessions: number;
  avgRating: number;
  activeToday: number;
  totalMessages: number;
  totalClubs: number;
  pendingSessions: number;
}

interface AdminStatsProps {
  stats: Stats;
}

const AdminStats = ({ stats }: AdminStatsProps) => {
  const statCards = [
    {
      label: "Total Users",
      value: stats.totalUsers,
      icon: Users,
      color: "primary",
      bgClass: "bg-primary/10",
      textClass: "text-primary",
    },
    {
      label: "Total Sessions",
      value: stats.totalSessions,
      icon: Calendar,
      color: "secondary",
      bgClass: "bg-secondary/10",
      textClass: "text-secondary",
    },
    {
      label: "Completed",
      value: stats.completedSessions,
      icon: TrendingUp,
      color: "teal",
      bgClass: "bg-teal/10",
      textClass: "text-teal",
    },
    {
      label: "Avg Rating",
      value: stats.avgRating || "-",
      icon: Star,
      color: "primary",
      bgClass: "bg-primary/10",
      textClass: "text-primary",
    },
    {
      label: "Active Today",
      value: stats.activeToday,
      icon: Activity,
      color: "secondary",
      bgClass: "bg-secondary/10",
      textClass: "text-secondary",
    },
    {
      label: "Total Messages",
      value: stats.totalMessages,
      icon: MessageSquare,
      color: "teal",
      bgClass: "bg-teal/10",
      textClass: "text-teal",
    },
    {
      label: "Study Clubs",
      value: stats.totalClubs,
      icon: Users,
      color: "primary",
      bgClass: "bg-primary/10",
      textClass: "text-primary",
    },
    {
      label: "Pending Sessions",
      value: stats.pendingSessions,
      icon: Calendar,
      color: "secondary",
      bgClass: "bg-yellow-500/10",
      textClass: "text-yellow-600",
    },
  ];

  return (
    <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {statCards.map((stat) => (
        <Card key={stat.label} className="gradient-card border-border">
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className={`w-12 h-12 rounded-xl ${stat.bgClass} flex items-center justify-center`}>
                <stat.icon className={`w-6 h-6 ${stat.textClass}`} />
              </div>
              <div>
                <p className="text-3xl font-bold text-foreground">{stat.value}</p>
                <p className="text-sm text-muted-foreground">{stat.label}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
};

export default AdminStats;
