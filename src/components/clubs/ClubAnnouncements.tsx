import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import { Megaphone, Plus } from "lucide-react";
import { format } from "date-fns";

interface Announcement {
  id: string;
  content: string;
  sender_id: string;
  created_at: string;
  sender?: {
    full_name: string;
    avatar_url: string | null;
  };
}

interface ClubAnnouncementsProps {
  clubId: string;
  isAdmin: boolean;
}

const ClubAnnouncements = ({ clubId, isAdmin }: ClubAnnouncementsProps) => {
  const { user } = useAuth();
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(true);
  const [showNewDialog, setShowNewDialog] = useState(false);
  const [creating, setCreating] = useState(false);
  const [newContent, setNewContent] = useState("");

  useEffect(() => {
    fetchAnnouncements();
  }, [clubId]);

  const fetchAnnouncements = async () => {
    const { data } = await supabase
      .from("club_messages")
      .select("*")
      .eq("club_id", clubId)
      .eq("is_announcement", true)
      .order("created_at", { ascending: false });

    if (data) {
      const senderIds = [...new Set(data.map((a) => a.sender_id))];
      const { data: profiles } = await supabase
        .from("profiles")
        .select("user_id, full_name, avatar_url")
        .in("user_id", senderIds);

      const profileMap = new Map(profiles?.map((p) => [p.user_id, p]) || []);

      setAnnouncements(
        data.map((a) => ({
          ...a,
          sender: profileMap.get(a.sender_id) || undefined,
        }))
      );
    }
    setLoading(false);
  };

  const createAnnouncement = async () => {
    if (!user || !newContent.trim()) {
      toast.error("Please enter announcement content");
      return;
    }

    setCreating(true);
    const { error } = await supabase.from("club_messages").insert({
      club_id: clubId,
      sender_id: user.id,
      content: newContent.trim(),
      message_type: "announcement",
      is_announcement: true,
    });

    if (error) {
      toast.error("Failed to create announcement");
    } else {
      toast.success("Announcement posted!");
      setShowNewDialog(false);
      setNewContent("");
      fetchAnnouncements();
      // Track activity
      await supabase.from("club_member_activity").insert({
        club_id: clubId,
        user_id: user.id,
        activity_type: "announcement",
        activity_data: { content_preview: newContent.trim().substring(0, 50) },
      });
    }
    setCreating(false);
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h3 className="text-lg font-semibold">Announcements</h3>
        {isAdmin && (
          <Dialog open={showNewDialog} onOpenChange={setShowNewDialog}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="w-4 h-4 mr-2" />
                New Announcement
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Create Announcement</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 pt-4">
                <Textarea
                  placeholder="Write your announcement..."
                  value={newContent}
                  onChange={(e) => setNewContent(e.target.value)}
                  className="min-h-[150px]"
                />
                <Button onClick={createAnnouncement} disabled={creating} className="w-full">
                  {creating ? "Posting..." : "Post Announcement"}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        )}
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-12">
          <div className="animate-spin w-6 h-6 border-2 border-primary border-t-transparent rounded-full" />
        </div>
      ) : announcements.length === 0 ? (
        <Card className="text-center py-12">
          <CardContent>
            <Megaphone className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
            <p className="text-muted-foreground">
              No announcements yet.
              {isAdmin && " Create one to notify all members!"}
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {announcements.map((announcement) => (
            <Card key={announcement.id} className="border-primary/20 bg-primary/5">
              <CardContent className="p-4">
                <div className="flex items-start gap-4">
                  <div className="shrink-0">
                    <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                      <Megaphone className="w-5 h-5 text-primary" />
                    </div>
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <Avatar className="w-6 h-6">
                        <AvatarImage src={announcement.sender?.avatar_url || undefined} />
                        <AvatarFallback className="text-xs">
                          {announcement.sender?.full_name?.charAt(0) || "?"}
                        </AvatarFallback>
                      </Avatar>
                      <span className="text-sm font-medium">
                        {announcement.sender?.full_name || "Unknown"}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {format(new Date(announcement.created_at), "MMM d, yyyy 'at' HH:mm")}
                      </span>
                    </div>
                    <p className="whitespace-pre-wrap">{announcement.content}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};

export default ClubAnnouncements;
