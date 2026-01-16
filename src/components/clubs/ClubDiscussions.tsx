import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import { Plus, MessageSquare, Pin, ArrowLeft, Send, Trash2 } from "lucide-react";
import { format } from "date-fns";

interface Discussion {
  id: string;
  title: string;
  content: string;
  author_id: string;
  is_pinned: boolean;
  created_at: string;
  reply_count?: number;
  author?: {
    full_name: string;
    avatar_url: string | null;
  };
}

interface Reply {
  id: string;
  content: string;
  author_id: string;
  created_at: string;
  author?: {
    full_name: string;
    avatar_url: string | null;
  };
}

interface ClubDiscussionsProps {
  clubId: string;
}

const ClubDiscussions = ({ clubId }: ClubDiscussionsProps) => {
  const { user } = useAuth();
  const [discussions, setDiscussions] = useState<Discussion[]>([]);
  const [loading, setLoading] = useState(true);
  const [showNewDialog, setShowNewDialog] = useState(false);
  const [creating, setCreating] = useState(false);
  const [newDiscussion, setNewDiscussion] = useState({ title: "", content: "" });
  const [selectedDiscussion, setSelectedDiscussion] = useState<Discussion | null>(null);
  const [replies, setReplies] = useState<Reply[]>([]);
  const [newReply, setNewReply] = useState("");
  const [sendingReply, setSendingReply] = useState(false);

  useEffect(() => {
    fetchDiscussions();
  }, [clubId]);

  const fetchDiscussions = async () => {
    const { data } = await supabase
      .from("club_discussions")
      .select("*")
      .eq("club_id", clubId)
      .order("is_pinned", { ascending: false })
      .order("created_at", { ascending: false });

    if (data) {
      // Get author profiles and reply counts
      const authorIds = [...new Set(data.map((d) => d.author_id))];
      const { data: profiles } = await supabase
        .from("profiles")
        .select("user_id, full_name, avatar_url")
        .in("user_id", authorIds);

      const profileMap = new Map(profiles?.map((p) => [p.user_id, p]) || []);

      // Get reply counts
      const discussionIds = data.map((d) => d.id);
      const replyCounts = await Promise.all(
        discussionIds.map(async (id) => {
          const { count } = await supabase
            .from("club_discussion_replies")
            .select("*", { count: "exact", head: true })
            .eq("discussion_id", id);
          return { id, count: count || 0 };
        })
      );
      const replyCountMap = new Map(replyCounts.map((r) => [r.id, r.count]));

      setDiscussions(
        data.map((d) => ({
          ...d,
          author: profileMap.get(d.author_id) || undefined,
          reply_count: replyCountMap.get(d.id) || 0,
        }))
      );
    }
    setLoading(false);
  };

  const createDiscussion = async () => {
    if (!user || !newDiscussion.title.trim() || !newDiscussion.content.trim()) {
      toast.error("Please fill in all fields");
      return;
    }

    setCreating(true);
    const { error } = await supabase.from("club_discussions").insert({
      club_id: clubId,
      author_id: user.id,
      title: newDiscussion.title.trim(),
      content: newDiscussion.content.trim(),
    });

    if (error) {
      toast.error("Failed to create discussion");
    } else {
      toast.success("Discussion created!");
      setShowNewDialog(false);
      setNewDiscussion({ title: "", content: "" });
      fetchDiscussions();
      // Track activity
      await supabase.from("club_member_activity").insert({
        club_id: clubId,
        user_id: user.id,
        activity_type: "discussion_created",
        activity_data: { title: newDiscussion.title.trim() },
      });
    }
    setCreating(false);
  };

  const openDiscussion = async (discussion: Discussion) => {
    setSelectedDiscussion(discussion);
    
    const { data } = await supabase
      .from("club_discussion_replies")
      .select("*")
      .eq("discussion_id", discussion.id)
      .order("created_at", { ascending: true });

    if (data) {
      const authorIds = [...new Set(data.map((r) => r.author_id))];
      const { data: profiles } = await supabase
        .from("profiles")
        .select("user_id, full_name, avatar_url")
        .in("user_id", authorIds);

      const profileMap = new Map(profiles?.map((p) => [p.user_id, p]) || []);

      setReplies(
        data.map((r) => ({
          ...r,
          author: profileMap.get(r.author_id) || undefined,
        }))
      );
    }
  };

  const sendReply = async () => {
    if (!user || !selectedDiscussion || !newReply.trim()) return;

    setSendingReply(true);
    const { error } = await supabase.from("club_discussion_replies").insert({
      discussion_id: selectedDiscussion.id,
      author_id: user.id,
      content: newReply.trim(),
    });

    if (!error) {
      setNewReply("");
      openDiscussion(selectedDiscussion);
      // Track activity
      await supabase.from("club_member_activity").insert({
        club_id: clubId,
        user_id: user.id,
        activity_type: "discussion_reply",
        activity_data: { discussion_title: selectedDiscussion.title },
      });
    }
    setSendingReply(false);
  };

  const deleteReply = async (replyId: string) => {
    const { error } = await supabase
      .from("club_discussion_replies")
      .delete()
      .eq("id", replyId);

    if (!error && selectedDiscussion) {
      openDiscussion(selectedDiscussion);
    }
  };

  if (selectedDiscussion) {
    return (
      <Card>
        <CardHeader>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setSelectedDiscussion(null)}
            className="w-fit mb-2"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Discussions
          </Button>
          <div className="flex items-start gap-4">
            <Avatar>
              <AvatarImage src={selectedDiscussion.author?.avatar_url || undefined} />
              <AvatarFallback>
                {selectedDiscussion.author?.full_name?.charAt(0) || "?"}
              </AvatarFallback>
            </Avatar>
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <CardTitle>{selectedDiscussion.title}</CardTitle>
                {selectedDiscussion.is_pinned && (
                  <Badge variant="secondary">
                    <Pin className="w-3 h-3 mr-1" />
                    Pinned
                  </Badge>
                )}
              </div>
              <p className="text-sm text-muted-foreground">
                by {selectedDiscussion.author?.full_name || "Unknown"} •{" "}
                {format(new Date(selectedDiscussion.created_at), "MMM d, yyyy")}
              </p>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="prose prose-sm max-w-none">
            <p className="whitespace-pre-wrap">{selectedDiscussion.content}</p>
          </div>

          <div className="border-t pt-6">
            <h4 className="font-semibold mb-4">
              Replies ({replies.length})
            </h4>
            <div className="space-y-4">
              {replies.map((reply) => (
                <div key={reply.id} className="flex gap-3 p-4 bg-muted/50 rounded-lg">
                  <Avatar className="w-8 h-8">
                    <AvatarImage src={reply.author?.avatar_url || undefined} />
                    <AvatarFallback>
                      {reply.author?.full_name?.charAt(0) || "?"}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-sm">
                          {reply.author?.full_name || "Unknown"}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          {format(new Date(reply.created_at), "MMM d, HH:mm")}
                        </span>
                      </div>
                      {reply.author_id === user?.id && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => deleteReply(reply.id)}
                        >
                          <Trash2 className="w-4 h-4 text-destructive" />
                        </Button>
                      )}
                    </div>
                    <p className="text-sm mt-1 whitespace-pre-wrap">{reply.content}</p>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex gap-2 mt-4">
              <Textarea
                placeholder="Write a reply..."
                value={newReply}
                onChange={(e) => setNewReply(e.target.value)}
                className="min-h-[80px]"
              />
              <Button
                onClick={sendReply}
                disabled={sendingReply || !newReply.trim()}
                className="shrink-0"
              >
                <Send className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h3 className="text-lg font-semibold">Discussions</h3>
        <Dialog open={showNewDialog} onOpenChange={setShowNewDialog}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="w-4 h-4 mr-2" />
              New Discussion
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Start a Discussion</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 pt-4">
              <Input
                placeholder="Discussion title"
                value={newDiscussion.title}
                onChange={(e) =>
                  setNewDiscussion({ ...newDiscussion, title: e.target.value })
                }
              />
              <Textarea
                placeholder="What would you like to discuss?"
                value={newDiscussion.content}
                onChange={(e) =>
                  setNewDiscussion({ ...newDiscussion, content: e.target.value })
                }
                className="min-h-[150px]"
              />
              <Button onClick={createDiscussion} disabled={creating} className="w-full">
                {creating ? "Creating..." : "Create Discussion"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-12">
          <div className="animate-spin w-6 h-6 border-2 border-primary border-t-transparent rounded-full" />
        </div>
      ) : discussions.length === 0 ? (
        <Card className="text-center py-12">
          <CardContent>
            <MessageSquare className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
            <p className="text-muted-foreground">No discussions yet. Start one!</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {discussions.map((discussion) => (
            <Card
              key={discussion.id}
              className="cursor-pointer hover:border-primary/30 transition-colors"
              onClick={() => openDiscussion(discussion)}
            >
              <CardContent className="p-4">
                <div className="flex items-start gap-4">
                  <Avatar>
                    <AvatarImage src={discussion.author?.avatar_url || undefined} />
                    <AvatarFallback>
                      {discussion.author?.full_name?.charAt(0) || "?"}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <h4 className="font-semibold truncate">{discussion.title}</h4>
                      {discussion.is_pinned && (
                        <Pin className="w-4 h-4 text-primary shrink-0" />
                      )}
                    </div>
                    <p className="text-sm text-muted-foreground line-clamp-1">
                      {discussion.content}
                    </p>
                    <div className="flex items-center gap-4 mt-2 text-xs text-muted-foreground">
                      <span>{discussion.author?.full_name || "Unknown"}</span>
                      <span>
                        {format(new Date(discussion.created_at), "MMM d, yyyy")}
                      </span>
                      <span className="flex items-center gap-1">
                        <MessageSquare className="w-3 h-3" />
                        {discussion.reply_count} replies
                      </span>
                    </div>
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

export default ClubDiscussions;
