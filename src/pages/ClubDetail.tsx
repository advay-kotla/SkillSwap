import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import { 
  Users, 
  Crown, 
  ArrowLeft, 
  MessageCircle, 
  FileText, 
  Calendar, 
  BarChart3,
  Megaphone,
  Activity
} from "lucide-react";
import ClubChat from "@/components/clubs/ClubChat";
import ClubDiscussions from "@/components/clubs/ClubDiscussions";
import ClubEvents from "@/components/clubs/ClubEvents";
import ClubPolls from "@/components/clubs/ClubPolls";
import ClubMembers from "@/components/clubs/ClubMembers";
import ClubAnnouncements from "@/components/clubs/ClubAnnouncements";
import ClubActivity from "@/components/clubs/ClubActivity";

interface Club {
  id: string;
  name: string;
  description: string | null;
  skill_focus: string;
  creator_id: string;
  max_members: number;
  is_public: boolean;
  created_at: string;
}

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

const ClubDetail = () => {
  const { clubId } = useParams<{ clubId: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [club, setClub] = useState<Club | null>(null);
  const [members, setMembers] = useState<ClubMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [isMember, setIsMember] = useState(false);
  const [userRole, setUserRole] = useState<string | null>(null);

  useEffect(() => {
    if (clubId) {
      fetchClubDetails();
    }
  }, [clubId, user]);

  const fetchClubDetails = async () => {
    if (!clubId) return;

    const { data: clubData, error } = await supabase
      .from("clubs")
      .select("*")
      .eq("id", clubId)
      .single();

    if (error || !clubData) {
      toast.error("Club not found");
      navigate("/clubs");
      return;
    }

    setClub(clubData);

    // Fetch members
    const { data: membersData } = await supabase
      .from("club_members")
      .select("*")
      .eq("club_id", clubId);

    if (membersData) {
      // Check user membership first
      if (user) {
        const userMembership = membersData.find(m => m.user_id === user.id);
        setIsMember(!!userMembership);
        setUserRole(userMembership?.role || null);
      }

      // Fetch profiles separately
      const userIds = membersData.map(m => m.user_id);
      const { data: profilesData } = await supabase
        .from("profiles")
        .select("user_id, full_name, avatar_url")
        .in("user_id", userIds);

      const profileMap = new Map(profilesData?.map(p => [p.user_id, p]) || []);

      setMembers(membersData.map(m => ({
        ...m,
        profile: profileMap.get(m.user_id) || undefined
      })));
    }

    setLoading(false);
  };

  const joinClub = async () => {
    if (!user || !clubId) {
      navigate("/auth");
      return;
    }

    const { error } = await supabase.from("club_members").insert({
      club_id: clubId,
      user_id: user.id,
      role: "member",
    });

    if (error) {
      toast.error("Failed to join club");
    } else {
      toast.success("Joined club!");
      fetchClubDetails();
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <main className="pt-24 pb-16 flex items-center justify-center">
          <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
        </main>
      </div>
    );
  }

  if (!club) return null;

  const isAdmin = userRole === "admin";

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main className="pt-24 pb-16">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          {/* Header */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-8"
          >
            <Button
              variant="ghost"
              onClick={() => navigate("/clubs")}
              className="mb-4"
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Clubs
            </Button>

            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              <div>
                <div className="flex items-center gap-3 mb-2">
                  <h1 className="font-display text-3xl sm:text-4xl font-bold text-foreground">
                    {club.name}
                  </h1>
                  {club.creator_id === user?.id && (
                    <Crown className="w-6 h-6 text-primary" />
                  )}
                </div>
                <div className="flex items-center gap-3">
                  <Badge variant="secondary">{club.skill_focus}</Badge>
                  <span className="text-sm text-muted-foreground flex items-center gap-1">
                    <Users className="w-4 h-4" />
                    {members.length} / {club.max_members} members
                  </span>
                </div>
                {club.description && (
                  <p className="text-muted-foreground mt-3 max-w-2xl">
                    {club.description}
                  </p>
                )}
              </div>

              {!isMember && (
                <Button
                  variant="hero"
                  onClick={joinClub}
                  disabled={members.length >= club.max_members}
                >
                  Join Club
                </Button>
              )}
            </div>
          </motion.div>

          {/* Content */}
          {isMember ? (
            <Tabs defaultValue="chat" className="space-y-6">
              <TabsList className="flex flex-wrap h-auto gap-1">
                <TabsTrigger value="chat" className="flex items-center gap-2">
                  <MessageCircle className="w-4 h-4" />
                  Chat
                </TabsTrigger>
                <TabsTrigger value="discussions" className="flex items-center gap-2">
                  <FileText className="w-4 h-4" />
                  Discussions
                </TabsTrigger>
                <TabsTrigger value="announcements" className="flex items-center gap-2">
                  <Megaphone className="w-4 h-4" />
                  Announcements
                </TabsTrigger>
                <TabsTrigger value="events" className="flex items-center gap-2">
                  <Calendar className="w-4 h-4" />
                  Events
                </TabsTrigger>
                <TabsTrigger value="polls" className="flex items-center gap-2">
                  <BarChart3 className="w-4 h-4" />
                  Polls
                </TabsTrigger>
                <TabsTrigger value="members" className="flex items-center gap-2">
                  <Users className="w-4 h-4" />
                  Members
                </TabsTrigger>
                <TabsTrigger value="activity" className="flex items-center gap-2">
                  <Activity className="w-4 h-4" />
                  Activity
                </TabsTrigger>
              </TabsList>

              <TabsContent value="chat">
                <ClubChat clubId={club.id} />
              </TabsContent>

              <TabsContent value="discussions">
                <ClubDiscussions clubId={club.id} />
              </TabsContent>

              <TabsContent value="announcements">
                <ClubAnnouncements clubId={club.id} isAdmin={isAdmin} />
              </TabsContent>

              <TabsContent value="events">
                <ClubEvents clubId={club.id} />
              </TabsContent>

              <TabsContent value="polls">
                <ClubPolls clubId={club.id} />
              </TabsContent>

              <TabsContent value="members">
                <ClubMembers 
                  clubId={club.id} 
                  members={members} 
                  isAdmin={isAdmin}
                  onRefresh={fetchClubDetails}
                />
              </TabsContent>

              <TabsContent value="activity">
                <ClubActivity clubId={club.id} />
              </TabsContent>
            </Tabs>
          ) : (
            <div className="text-center py-12 bg-muted/30 rounded-lg">
              <Users className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-semibold mb-2">Join to Access Club Features</h3>
              <p className="text-muted-foreground mb-4">
                Members can chat, discuss, create events, and more!
              </p>
              <Button onClick={joinClub} disabled={members.length >= club.max_members}>
                Join Club
              </Button>
            </div>
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default ClubDetail;
