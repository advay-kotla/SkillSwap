import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ScrollArea } from "@/components/ui/scroll-area";
import { 
  MessageCircle, 
  FileText, 
  Calendar, 
  BarChart3, 
  Megaphone,
  UserPlus,
  Shield,
  Activity as ActivityIcon
} from "lucide-react";
import { format, formatDistanceToNow } from "date-fns";

interface ActivityItem {
  id: string;
  user_id: string;
  activity_type: string;
  activity_data: Record<string, unknown> | null;
  created_at: string;
  user?: {
    full_name: string;
    avatar_url: string | null;
  };
}

interface ClubActivityProps {
  clubId: string;
}

const ClubActivity = ({ clubId }: ClubActivityProps) => {
  const [activities, setActivities] = useState<ActivityItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchActivity();
  }, [clubId]);

  const fetchActivity = async () => {
    const { data } = await supabase
      .from("club_member_activity")
      .select("*")
      .eq("club_id", clubId)
      .order("created_at", { ascending: false })
      .limit(50);

    if (data) {
      const userIds = [...new Set(data.map((a) => a.user_id))];
      const { data: profiles } = await supabase
        .from("profiles")
        .select("user_id, full_name, avatar_url")
        .in("user_id", userIds);

      const profileMap = new Map(profiles?.map((p) => [p.user_id, p]) || []);

      setActivities(
        data.map((a) => ({
          ...a,
          activity_data: a.activity_data as Record<string, unknown> | null,
          user: profileMap.get(a.user_id) || undefined,
        }))
      );
    }
    setLoading(false);
  };

  const getActivityIcon = (type: string) => {
    switch (type) {
      case "message":
        return <MessageCircle className="w-4 h-4 text-blue-500" />;
      case "discussion_created":
      case "discussion_reply":
        return <FileText className="w-4 h-4 text-green-500" />;
      case "event_created":
        return <Calendar className="w-4 h-4 text-purple-500" />;
      case "poll_created":
        return <BarChart3 className="w-4 h-4 text-orange-500" />;
      case "announcement":
        return <Megaphone className="w-4 h-4 text-primary" />;
      case "member_joined":
        return <UserPlus className="w-4 h-4 text-teal-500" />;
      case "member_promoted":
        return <Shield className="w-4 h-4 text-indigo-500" />;
      default:
        return <ActivityIcon className="w-4 h-4 text-muted-foreground" />;
    }
  };

  const getActivityDescription = (activity: ActivityItem) => {
    const userName = activity.user?.full_name || "Someone";
    const data = activity.activity_data || {};

    switch (activity.activity_type) {
      case "message":
        return `${userName} sent a message`;
      case "discussion_created":
        return `${userName} created a discussion: "${data.title || "..."}"`;
      case "discussion_reply":
        return `${userName} replied to "${data.discussion_title || "a discussion"}"`;
      case "event_created":
        return `${userName} created an event: "${data.title || "..."}"`;
      case "poll_created":
        return `${userName} created a poll: "${data.question || "..."}"`;
      case "announcement":
        return `${userName} posted an announcement`;
      case "member_joined":
        return `${userName} joined the club`;
      case "member_promoted":
        return `${userName} promoted a member`;
      default:
        return `${userName} did something`;
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <ActivityIcon className="w-5 h-5" />
          Recent Activity
        </CardTitle>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin w-6 h-6 border-2 border-primary border-t-transparent rounded-full" />
          </div>
        ) : activities.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground">
            No activity yet. Be the first to do something!
          </div>
        ) : (
          <ScrollArea className="h-[500px] pr-4">
            <div className="space-y-4">
              {activities.map((activity) => (
                <div
                  key={activity.id}
                  className="flex items-start gap-3 pb-4 border-b last:border-0"
                >
                  <Avatar className="w-8 h-8">
                    <AvatarImage src={activity.user?.avatar_url || undefined} />
                    <AvatarFallback className="text-xs">
                      {activity.user?.full_name?.charAt(0) || "?"}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      {getActivityIcon(activity.activity_type)}
                      <p className="text-sm">{getActivityDescription(activity)}</p>
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">
                      {formatDistanceToNow(new Date(activity.created_at), { addSuffix: true })}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </ScrollArea>
        )}
      </CardContent>
    </Card>
  );
};

export default ClubActivity;
