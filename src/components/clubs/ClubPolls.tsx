import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import { Plus, BarChart3, Trash2, Check } from "lucide-react";
import { format } from "date-fns";

interface PollOption {
  id: string;
  option_text: string;
  vote_count: number;
}

interface Poll {
  id: string;
  question: string;
  is_active: boolean;
  ends_at: string | null;
  created_at: string;
  creator_id: string;
  options: PollOption[];
  total_votes: number;
  user_voted_option?: string | null;
}

interface ClubPollsProps {
  clubId: string;
}

const ClubPolls = ({ clubId }: ClubPollsProps) => {
  const { user } = useAuth();
  const [polls, setPolls] = useState<Poll[]>([]);
  const [loading, setLoading] = useState(true);
  const [showNewDialog, setShowNewDialog] = useState(false);
  const [creating, setCreating] = useState(false);
  const [newPoll, setNewPoll] = useState({
    question: "",
    options: ["", ""],
  });

  useEffect(() => {
    fetchPolls();
  }, [clubId]);

  const fetchPolls = async () => {
    const { data: pollsData } = await supabase
      .from("club_polls")
      .select("*")
      .eq("club_id", clubId)
      .order("created_at", { ascending: false });

    if (pollsData) {
      const pollsWithOptions = await Promise.all(
        pollsData.map(async (poll) => {
          // Get options
          const { data: options } = await supabase
            .from("club_poll_options")
            .select("*")
            .eq("poll_id", poll.id);

          // Get votes for each option
          const optionsWithVotes = await Promise.all(
            (options || []).map(async (option) => {
              const { count } = await supabase
                .from("club_poll_votes")
                .select("*", { count: "exact", head: true })
                .eq("option_id", option.id);
              return { ...option, vote_count: count || 0 };
            })
          );

          // Check if user voted
          let userVotedOption = null;
          if (user) {
            const optionIds = optionsWithVotes.map((o) => o.id);
            const { data: vote } = await supabase
              .from("club_poll_votes")
              .select("option_id")
              .in("option_id", optionIds)
              .eq("user_id", user.id)
              .maybeSingle();
            userVotedOption = vote?.option_id || null;
          }

          const totalVotes = optionsWithVotes.reduce((sum, o) => sum + o.vote_count, 0);

          return {
            ...poll,
            options: optionsWithVotes,
            total_votes: totalVotes,
            user_voted_option: userVotedOption,
          };
        })
      );

      setPolls(pollsWithOptions);
    }
    setLoading(false);
  };

  const createPoll = async () => {
    if (!user || !newPoll.question.trim()) {
      toast.error("Please enter a question");
      return;
    }

    const validOptions = newPoll.options.filter((o) => o.trim());
    if (validOptions.length < 2) {
      toast.error("Please add at least 2 options");
      return;
    }

    setCreating(true);
    const { data: poll, error } = await supabase
      .from("club_polls")
      .insert({
        club_id: clubId,
        creator_id: user.id,
        question: newPoll.question.trim(),
      })
      .select()
      .single();

    if (error || !poll) {
      toast.error("Failed to create poll");
      setCreating(false);
      return;
    }

    // Add options
    const { error: optionsError } = await supabase.from("club_poll_options").insert(
      validOptions.map((text) => ({
        poll_id: poll.id,
        option_text: text.trim(),
      }))
    );

    if (optionsError) {
      toast.error("Failed to add options");
    } else {
      toast.success("Poll created!");
      setShowNewDialog(false);
      setNewPoll({ question: "", options: ["", ""] });
      fetchPolls();
      // Track activity
      await supabase.from("club_member_activity").insert({
        club_id: clubId,
        user_id: user.id,
        activity_type: "poll_created",
        activity_data: { question: newPoll.question.trim() },
      });
    }
    setCreating(false);
  };

  const vote = async (pollId: string, optionId: string) => {
    if (!user) return;

    const poll = polls.find((p) => p.id === pollId);
    if (!poll || !poll.is_active) return;

    // If already voted on this poll, remove old vote first
    if (poll.user_voted_option) {
      await supabase
        .from("club_poll_votes")
        .delete()
        .eq("option_id", poll.user_voted_option)
        .eq("user_id", user.id);
    }

    // Add new vote
    const { error } = await supabase.from("club_poll_votes").insert({
      option_id: optionId,
      user_id: user.id,
    });

    if (!error) {
      fetchPolls();
    }
  };

  const addOption = () => {
    if (newPoll.options.length < 6) {
      setNewPoll({ ...newPoll, options: [...newPoll.options, ""] });
    }
  };

  const removeOption = (index: number) => {
    if (newPoll.options.length > 2) {
      const updated = newPoll.options.filter((_, i) => i !== index);
      setNewPoll({ ...newPoll, options: updated });
    }
  };

  const updateOption = (index: number, value: string) => {
    const updated = [...newPoll.options];
    updated[index] = value;
    setNewPoll({ ...newPoll, options: updated });
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h3 className="text-lg font-semibold">Polls</h3>
        <Dialog open={showNewDialog} onOpenChange={setShowNewDialog}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="w-4 h-4 mr-2" />
              Create Poll
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create Poll</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 pt-4">
              <div className="space-y-2">
                <Label>Question *</Label>
                <Input
                  placeholder="What would you like to ask?"
                  value={newPoll.question}
                  onChange={(e) => setNewPoll({ ...newPoll, question: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label>Options</Label>
                {newPoll.options.map((option, index) => (
                  <div key={index} className="flex gap-2">
                    <Input
                      placeholder={`Option ${index + 1}`}
                      value={option}
                      onChange={(e) => updateOption(index, e.target.value)}
                    />
                    {newPoll.options.length > 2 && (
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => removeOption(index)}
                      >
                        <Trash2 className="w-4 h-4 text-destructive" />
                      </Button>
                    )}
                  </div>
                ))}
                {newPoll.options.length < 6 && (
                  <Button variant="outline" size="sm" onClick={addOption}>
                    <Plus className="w-4 h-4 mr-1" />
                    Add Option
                  </Button>
                )}
              </div>
              <Button onClick={createPoll} disabled={creating} className="w-full">
                {creating ? "Creating..." : "Create Poll"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-12">
          <div className="animate-spin w-6 h-6 border-2 border-primary border-t-transparent rounded-full" />
        </div>
      ) : polls.length === 0 ? (
        <Card className="text-center py-12">
          <CardContent>
            <BarChart3 className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
            <p className="text-muted-foreground">No polls yet. Create one!</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {polls.map((poll) => (
            <Card key={poll.id}>
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                  <CardTitle className="text-lg">{poll.question}</CardTitle>
                  {!poll.is_active && (
                    <Badge variant="secondary">Closed</Badge>
                  )}
                </div>
                <p className="text-sm text-muted-foreground">
                  {poll.total_votes} vote{poll.total_votes !== 1 ? "s" : ""} •{" "}
                  {format(new Date(poll.created_at), "MMM d, yyyy")}
                </p>
              </CardHeader>
              <CardContent className="space-y-3">
                {poll.options.map((option) => {
                  const percentage =
                    poll.total_votes > 0
                      ? Math.round((option.vote_count / poll.total_votes) * 100)
                      : 0;
                  const isSelected = poll.user_voted_option === option.id;

                  return (
                    <div
                      key={option.id}
                      className={`relative p-3 rounded-lg border cursor-pointer transition-colors ${
                        isSelected
                          ? "border-primary bg-primary/5"
                          : "hover:border-primary/50"
                      } ${!poll.is_active ? "cursor-not-allowed opacity-60" : ""}`}
                      onClick={() => poll.is_active && vote(poll.id, option.id)}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                          {isSelected && (
                            <Check className="w-4 h-4 text-primary" />
                          )}
                          <span className="font-medium">{option.option_text}</span>
                        </div>
                        <span className="text-sm text-muted-foreground">
                          {percentage}% ({option.vote_count})
                        </span>
                      </div>
                      <Progress value={percentage} className="h-2" />
                    </div>
                  );
                })}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};

export default ClubPolls;
