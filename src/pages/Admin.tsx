import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import Navbar from "@/components/Navbar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import { format, subDays, startOfDay } from "date-fns";
import {
  ArrowLeft,
  Shield,
  Search,
  RefreshCw,
  LayoutDashboard,
  Users,
  Calendar,
  BarChart3,
  Activity,
} from "lucide-react";
import AdminStats from "@/components/admin/AdminStats";
import ActivityFeed, { ActivityItem } from "@/components/admin/ActivityFeed";
import AnalyticsCharts from "@/components/admin/AnalyticsCharts";
import UserManagement from "@/components/admin/UserManagement";

interface UserProfile {
  user_id: string;
  full_name: string;
  bio: string | null;
  avatar_url: string | null;
  skills_offered: string[];
  is_available: boolean;
  created_at: string;
  location: string | null;
}

interface SessionData {
  id: string;
  skill: string;
  session_date: string;
  status: string;
  created_at: string;
  tutor_profile: { full_name: string };
  student_profile: { full_name: string };
}

interface UserRole {
  user_id: string;
  role: "admin" | "moderator" | "user";
}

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

const Admin = () => {
  const { user, loading, isAdmin } = useAuth();
  const navigate = useNavigate();
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [userRoles, setUserRoles] = useState<UserRole[]>([]);
  const [sessions, setSessions] = useState<SessionData[]>([]);
  const [activities, setActivities] = useState<ActivityItem[]>([]);
  const [stats, setStats] = useState<Stats>({
    totalUsers: 0,
    totalSessions: 0,
    completedSessions: 0,
    avgRating: 0,
    activeToday: 0,
    totalMessages: 0,
    totalClubs: 0,
    pendingSessions: 0,
  });
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Analytics data
  const [sessionsPerDay, setSessionsPerDay] = useState<{ date: string; count: number }[]>([]);
  const [skillDistribution, setSkillDistribution] = useState<{ skill: string; count: number }[]>([]);
  const [userGrowth, setUserGrowth] = useState<{ date: string; count: number }[]>([]);
  const [sessionStatus, setSessionStatus] = useState<{ status: string; count: number }[]>([]);

  useEffect(() => {
    if (!loading && !user) {
      navigate("/auth");
    } else if (!loading && user && !isAdmin) {
      toast.error("Access denied. Admin privileges required.");
      navigate("/dashboard");
    }
  }, [user, loading, isAdmin, navigate]);

  useEffect(() => {
    if (user && isAdmin) {
      fetchData();
    }
  }, [user, isAdmin]);

  const fetchData = async () => {
    setIsRefreshing(true);
    
    // Fetch users
    const { data: usersData } = await supabase
      .from("profiles")
      .select("*")
      .order("created_at", { ascending: false });

    if (usersData) {
      setUsers(usersData);
    }

    // Fetch user roles
    const { data: rolesData } = await supabase
      .from("user_roles")
      .select("user_id, role");

    if (rolesData) {
      setUserRoles(rolesData as UserRole[]);
    }

    // Fetch all sessions (admin has access via RLS policy)
    const { data: sessionsData } = await supabase
      .from("sessions")
      .select(`
        *,
        tutor_profile:profiles!sessions_tutor_id_fkey(full_name),
        student_profile:profiles!sessions_student_id_fkey(full_name)
      `)
      .order("created_at", { ascending: false });

    if (sessionsData) {
      setSessions(sessionsData);
    }

    // Fetch messages count
    const { count: messagesCount } = await supabase
      .from("messages")
      .select("*", { count: "exact", head: true });

    // Fetch clubs count
    const { count: clubsCount } = await supabase
      .from("clubs")
      .select("*", { count: "exact", head: true });

    // Fetch average rating
    const { data: reviewsData } = await supabase
      .from("reviews")
      .select("rating");

    // Calculate stats
    const today = startOfDay(new Date()).toISOString();
    const activeToday = usersData?.filter(
      (u) => u.created_at >= today || sessionsData?.some(
        (s) => (s.tutor_profile?.full_name === u.full_name || s.student_profile?.full_name === u.full_name) && s.created_at >= today
      )
    ).length || 0;

    const avgRating = reviewsData && reviewsData.length > 0
      ? Math.round((reviewsData.reduce((sum, r) => sum + r.rating, 0) / reviewsData.length) * 10) / 10
      : 0;

    setStats({
      totalUsers: usersData?.length || 0,
      totalSessions: sessionsData?.length || 0,
      completedSessions: sessionsData?.filter((s) => s.status === "completed").length || 0,
      avgRating,
      activeToday,
      totalMessages: messagesCount || 0,
      totalClubs: clubsCount || 0,
      pendingSessions: sessionsData?.filter((s) => s.status === "pending").length || 0,
    });

    // Generate analytics data
    generateAnalyticsData(usersData || [], sessionsData || []);

    // Generate activity feed
    generateActivityFeed(usersData || [], sessionsData || [], reviewsData || []);

    setIsRefreshing(false);
  };

  const generateAnalyticsData = (users: UserProfile[], sessions: SessionData[]) => {
    // Sessions per day (last 7 days)
    const last7Days = Array.from({ length: 7 }, (_, i) => {
      const date = subDays(new Date(), 6 - i);
      return format(date, "MMM d");
    });

    const sessionsPerDayData = last7Days.map((date) => ({
      date,
      count: sessions.filter((s) => format(new Date(s.created_at), "MMM d") === date).length,
    }));
    setSessionsPerDay(sessionsPerDayData);

    // User growth (last 7 days cumulative)
    let cumulative = 0;
    const userGrowthData = last7Days.map((date) => {
      cumulative += users.filter((u) => format(new Date(u.created_at), "MMM d") === date).length;
      return { date, count: cumulative || users.length };
    });
    setUserGrowth(userGrowthData);

    // Skill distribution
    const skillCounts: Record<string, number> = {};
    users.forEach((u) => {
      u.skills_offered?.forEach((skill) => {
        skillCounts[skill] = (skillCounts[skill] || 0) + 1;
      });
    });
    const skillData = Object.entries(skillCounts)
      .map(([skill, count]) => ({ skill, count }))
      .sort((a, b) => b.count - a.count);
    setSkillDistribution(skillData);

    // Session status distribution
    const statusCounts: Record<string, number> = {};
    sessions.forEach((s) => {
      statusCounts[s.status] = (statusCounts[s.status] || 0) + 1;
    });
    const statusData = Object.entries(statusCounts).map(([status, count]) => ({ status, count }));
    setSessionStatus(statusData);
  };

  const generateActivityFeed = (
    users: UserProfile[],
    sessions: SessionData[],
    reviews: { rating: number }[]
  ) => {
    const activities: ActivityItem[] = [];

    // Recent user signups
    users.slice(0, 5).forEach((u) => {
      activities.push({
        id: `user-${u.user_id}`,
        type: "user_joined",
        description: `${u.full_name} joined SkillSwap`,
        timestamp: u.created_at,
      });
    });

    // Recent sessions
    sessions.slice(0, 10).forEach((s) => {
      activities.push({
        id: `session-${s.id}`,
        type: s.status === "completed" ? "session_completed" : "session_created",
        description: `${s.tutor_profile?.full_name} tutored ${s.student_profile?.full_name} in ${s.skill}`,
        timestamp: s.created_at,
      });
    });

    // Sort by timestamp
    activities.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
    setActivities(activities.slice(0, 20));
  };

  const filteredSessions = sessions.filter((s) => {
    if (statusFilter !== "all" && s.status !== statusFilter) return false;
    if (
      searchQuery &&
      !s.skill.toLowerCase().includes(searchQuery.toLowerCase()) &&
      !s.tutor_profile?.full_name.toLowerCase().includes(searchQuery.toLowerCase()) &&
      !s.student_profile?.full_name.toLowerCase().includes(searchQuery.toLowerCase())
    )
      return false;
    return true;
  });

  if (loading || !isAdmin) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main className="container mx-auto px-4 pt-24 pb-12">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-6"
        >
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <Button variant="ghost" onClick={() => navigate("/dashboard")} className="gap-2">
                <ArrowLeft className="w-4 h-4" />
                Back
              </Button>
              <div className="flex items-center gap-2">
                <Shield className="w-6 h-6 text-primary" />
                <h1 className="font-display text-3xl font-bold text-foreground">Admin Panel</h1>
              </div>
            </div>
            <Button
              variant="outline"
              onClick={fetchData}
              disabled={isRefreshing}
              className="gap-2"
            >
              <RefreshCw className={`w-4 h-4 ${isRefreshing ? "animate-spin" : ""}`} />
              Refresh Data
            </Button>
          </div>

          {/* Tabs */}
          <Tabs defaultValue="overview" className="space-y-6">
            <TabsList className="grid w-full grid-cols-4 lg:w-auto lg:inline-grid">
              <TabsTrigger value="overview" className="gap-2">
                <LayoutDashboard className="w-4 h-4 hidden sm:inline" />
                Overview
              </TabsTrigger>
              <TabsTrigger value="users" className="gap-2">
                <Users className="w-4 h-4 hidden sm:inline" />
                Users
              </TabsTrigger>
              <TabsTrigger value="sessions" className="gap-2">
                <Calendar className="w-4 h-4 hidden sm:inline" />
                Sessions
              </TabsTrigger>
              <TabsTrigger value="analytics" className="gap-2">
                <BarChart3 className="w-4 h-4 hidden sm:inline" />
                Analytics
              </TabsTrigger>
            </TabsList>

            {/* Overview Tab */}
            <TabsContent value="overview" className="space-y-6">
              <AdminStats stats={stats} />
              <div className="grid lg:grid-cols-2 gap-6">
                <ActivityFeed activities={activities} />
                <Card className="gradient-card border-border">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Activity className="w-5 h-5" />
                      Quick Actions
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <Button
                      variant="outline"
                      className="w-full justify-start gap-2"
                      onClick={() => navigate("/find-tutors")}
                    >
                      <Users className="w-4 h-4" />
                      View All Tutors
                    </Button>
                    <Button
                      variant="outline"
                      className="w-full justify-start gap-2"
                      onClick={() => navigate("/clubs")}
                    >
                      <Users className="w-4 h-4" />
                      Manage Clubs
                    </Button>
                    <Button
                      variant="outline"
                      className="w-full justify-start gap-2"
                      onClick={() => navigate("/sessions")}
                    >
                      <Calendar className="w-4 h-4" />
                      View All Sessions
                    </Button>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>

            {/* Users Tab */}
            <TabsContent value="users">
              <UserManagement users={users} userRoles={userRoles} onRefresh={fetchData} />
            </TabsContent>

            {/* Sessions Tab */}
            <TabsContent value="sessions">
              <Card className="gradient-card border-border">
                <CardHeader>
                  <div className="flex flex-col sm:flex-row justify-between gap-4">
                    <CardTitle>All Sessions</CardTitle>
                    <div className="flex gap-2">
                      <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                        <Input
                          placeholder="Search..."
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          className="pl-9 w-48"
                        />
                      </div>
                      <Select value={statusFilter} onValueChange={setStatusFilter}>
                        <SelectTrigger className="w-32">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">All Status</SelectItem>
                          <SelectItem value="pending">Pending</SelectItem>
                          <SelectItem value="confirmed">Confirmed</SelectItem>
                          <SelectItem value="completed">Completed</SelectItem>
                          <SelectItem value="cancelled">Cancelled</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Skill</TableHead>
                          <TableHead>Tutor</TableHead>
                          <TableHead>Student</TableHead>
                          <TableHead>Date</TableHead>
                          <TableHead>Status</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {filteredSessions.length === 0 ? (
                          <TableRow>
                            <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                              No sessions found
                            </TableCell>
                          </TableRow>
                        ) : (
                          filteredSessions.map((s) => (
                            <TableRow key={s.id}>
                              <TableCell className="font-medium">{s.skill}</TableCell>
                              <TableCell>{s.tutor_profile?.full_name}</TableCell>
                              <TableCell>{s.student_profile?.full_name}</TableCell>
                              <TableCell className="text-muted-foreground">
                                {format(new Date(s.session_date), "MMM d, yyyy")}
                              </TableCell>
                              <TableCell>
                                <span
                                  className={`px-2 py-1 text-xs rounded-full capitalize ${
                                    s.status === "completed"
                                      ? "bg-teal/10 text-teal"
                                      : s.status === "confirmed"
                                      ? "bg-primary/10 text-primary"
                                      : s.status === "cancelled"
                                      ? "bg-destructive/10 text-destructive"
                                      : "bg-yellow-500/10 text-yellow-600"
                                  }`}
                                >
                                  {s.status}
                                </span>
                              </TableCell>
                            </TableRow>
                          ))
                        )}
                      </TableBody>
                    </Table>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Analytics Tab */}
            <TabsContent value="analytics">
              <AnalyticsCharts
                sessionsPerDay={sessionsPerDay}
                skillDistribution={skillDistribution}
                userGrowth={userGrowth}
                sessionStatus={sessionStatus}
              />
            </TabsContent>
          </Tabs>
        </motion.div>
      </main>
    </div>
  );
};

export default Admin;
