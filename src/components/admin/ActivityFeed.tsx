import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { format, formatDistanceToNow } from "date-fns";
import { UserPlus, Calendar, Star, MessageSquare, Users } from "lucide-react";

export interface ActivityItem {
  id: string;
  type: "user_joined" | "session_created" | "session_completed" | "review_added" | "club_created" | "message_sent";
  description: string;
  timestamp: string;
  metadata?: Record<string, string>;
}

interface ActivityFeedProps {
  activities: ActivityItem[];
}

const getActivityIcon = (type: ActivityItem["type"]) => {
  switch (type) {
    case "user_joined":
      return <UserPlus className="w-4 h-4 text-primary" />;
    case "session_created":
    case "session_completed":
      return <Calendar className="w-4 h-4 text-secondary" />;
    case "review_added":
      return <Star className="w-4 h-4 text-yellow-500" />;
    case "club_created":
      return <Users className="w-4 h-4 text-teal" />;
    case "message_sent":
      return <MessageSquare className="w-4 h-4 text-primary" />;
    default:
      return null;
  }
};

const getActivityColor = (type: ActivityItem["type"]) => {
  switch (type) {
    case "user_joined":
      return "bg-primary/10";
    case "session_created":
    case "session_completed":
      return "bg-secondary/10";
    case "review_added":
      return "bg-yellow-500/10";
    case "club_created":
      return "bg-teal/10";
    case "message_sent":
      return "bg-primary/10";
    default:
      return "bg-muted";
  }
};

const ActivityFeed = ({ activities }: ActivityFeedProps) => {
  return (
    <Card className="gradient-card border-border">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <span className="relative flex h-3 w-3">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75"></span>
            <span className="relative inline-flex rounded-full h-3 w-3 bg-primary"></span>
          </span>
          Live Activity Feed
        </CardTitle>
      </CardHeader>
      <CardContent>
        <ScrollArea className="h-[400px] pr-4">
          <div className="space-y-4">
            {activities.length === 0 ? (
              <p className="text-center text-muted-foreground py-8">No recent activity</p>
            ) : (
              activities.map((activity) => (
                <div
                  key={activity.id}
                  className="flex items-start gap-3 p-3 rounded-lg bg-muted/30 hover:bg-muted/50 transition-colors"
                >
                  <div className={`w-8 h-8 rounded-full ${getActivityColor(activity.type)} flex items-center justify-center flex-shrink-0`}>
                    {getActivityIcon(activity.type)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-foreground">{activity.description}</p>
                    <p className="text-xs text-muted-foreground mt-1">
                      {formatDistanceToNow(new Date(activity.timestamp), { addSuffix: true })}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        </ScrollArea>
      </CardContent>
    </Card>
  );
};

export default ActivityFeed;
