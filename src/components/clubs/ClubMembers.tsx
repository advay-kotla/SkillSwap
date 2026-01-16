import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { toast } from "sonner";
import { Crown, Shield, User, MoreVertical, UserMinus } from "lucide-react";
import { format } from "date-fns";

interface ClubMember {
  id: string;
  user_id: string;
  role: string;
  joined_at: string;
  profile?: {
    full_name: string;
    avatar_url: string | null;
  };
}

interface ClubMembersProps {
  clubId: string;
  members: ClubMember[];
  isAdmin: boolean;
  onRefresh: () => void;
}

const ClubMembers = ({ clubId, members, isAdmin, onRefresh }: ClubMembersProps) => {
  const { user } = useAuth();

  const getRoleIcon = (role: string) => {
    switch (role) {
      case "admin":
        return <Crown className="w-4 h-4 text-primary" />;
      case "moderator":
        return <Shield className="w-4 h-4 text-blue-500" />;
      default:
        return <User className="w-4 h-4 text-muted-foreground" />;
    }
  };

  const getRoleBadge = (role: string) => {
    switch (role) {
      case "admin":
        return <Badge className="bg-primary/10 text-primary">Admin</Badge>;
      case "moderator":
        return <Badge className="bg-blue-500/10 text-blue-500">Moderator</Badge>;
      default:
        return <Badge variant="secondary">Member</Badge>;
    }
  };

  const promoteToModerator = async (memberId: string, userId: string) => {
    const { error } = await supabase
      .from("club_members")
      .update({ role: "moderator" })
      .eq("id", memberId);

    if (error) {
      toast.error("Failed to promote member");
    } else {
      toast.success("Member promoted to moderator!");
      onRefresh();
      // Track activity
      await supabase.from("club_member_activity").insert({
        club_id: clubId,
        user_id: user?.id,
        activity_type: "member_promoted",
        activity_data: { promoted_user_id: userId },
      });
    }
  };

  const demoteToMember = async (memberId: string) => {
    const { error } = await supabase
      .from("club_members")
      .update({ role: "member" })
      .eq("id", memberId);

    if (error) {
      toast.error("Failed to demote member");
    } else {
      toast.success("Member demoted");
      onRefresh();
    }
  };

  const removeMember = async (memberId: string, memberUserId: string) => {
    if (memberUserId === user?.id) {
      toast.error("You cannot remove yourself");
      return;
    }

    const { error } = await supabase
      .from("club_members")
      .delete()
      .eq("id", memberId);

    if (error) {
      toast.error("Failed to remove member");
    } else {
      toast.success("Member removed");
      onRefresh();
    }
  };

  // Sort: admins first, then moderators, then members
  const sortedMembers = [...members].sort((a, b) => {
    const roleOrder: Record<string, number> = { admin: 0, moderator: 1, member: 2 };
    return (roleOrder[a.role] || 2) - (roleOrder[b.role] || 2);
  });

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h3 className="text-lg font-semibold">
          Members ({members.length})
        </h3>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {sortedMembers.map((member) => (
          <Card key={member.id}>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Avatar>
                    <AvatarImage src={member.profile?.avatar_url || undefined} />
                    <AvatarFallback>
                      {member.profile?.full_name?.charAt(0) || "?"}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-medium">
                        {member.profile?.full_name || "Unknown"}
                      </span>
                      {getRoleIcon(member.role)}
                    </div>
                    <div className="flex items-center gap-2 mt-1">
                      {getRoleBadge(member.role)}
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">
                      Joined {format(new Date(member.joined_at), "MMM d, yyyy")}
                    </p>
                  </div>
                </div>

                {isAdmin && member.user_id !== user?.id && member.role !== "admin" && (
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon">
                        <MoreVertical className="w-4 h-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      {member.role === "member" && (
                        <DropdownMenuItem
                          onClick={() => promoteToModerator(member.id, member.user_id)}
                        >
                          <Shield className="w-4 h-4 mr-2" />
                          Promote to Moderator
                        </DropdownMenuItem>
                      )}
                      {member.role === "moderator" && (
                        <DropdownMenuItem onClick={() => demoteToMember(member.id)}>
                          <User className="w-4 h-4 mr-2" />
                          Demote to Member
                        </DropdownMenuItem>
                      )}
                      <DropdownMenuItem
                        onClick={() => removeMember(member.id, member.user_id)}
                        className="text-destructive"
                      >
                        <UserMinus className="w-4 h-4 mr-2" />
                        Remove from Club
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
};

export default ClubMembers;
