import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import Navbar from "@/components/Navbar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Calendar,
  Clock,
  Users,
  Star,
  BookOpen,
  Plus,
  Settings,
  MessageCircle,
  CheckCircle,
  XCircle,
  Send,
  User,
} from "lucide-react";
import { toast } from "sonner";
import { format } from "date-fns";

interface Profile {
  user_id: string;
  full_name: string;
  bio: string | null;
  skills_offered: string[];
  skills_sought: string[];
  is_available: boolean;
  avatar_url: string | null;
}

interface Session {
  id: string;
  skill: string;
  session_date: string;
  start_time: string;
  end_time: string;
  status: string;
  tutor_id: string;
  student_id: string;
  notes: string | null;
  location_type: string;
}

interface Message {
  id: string;
  sender_id: string;
  receiver_id: string;
  content: string;
  is_read: boolean;
  created_at: string;
  sender_profile?: Profile;
  receiver_profile?: Profile;
}

interface Review {
  id: string;
  session_id: string;
  reviewer_id: string;
  reviewee_id: string;
  rating: number;
  comment: string | null;
  created_at: string;
}

const Dashboard = () => {
  const { user, loading, isAdmin } = useAuth();
  const navigate = useNavigate();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [conversations, setConversations] = useState<Map<string, Message[]>>(new Map());
  const [profiles, setProfiles] = useState<Map<string, Profile>>(new Map());
  const [stats, setStats] = useState({ totalSessions: 0, avgRating: 0, skillsOffered: 0 });
  const [activeTab, setActiveTab] = useState("appointments");
  
  // Review dialog state
  const [reviewOpen, setReviewOpen] = useState(false);
  const [reviewSession, setReviewSession] = useState<Session | null>(null);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState("");
  const [existingReviews, setExistingReviews] = useState<Set<string>>(new Set());

  // Message dialog state
  const [messageDialogOpen, setMessageDialogOpen] = useState(false);
  const [selectedConversation, setSelectedConversation] = useState<string | null>(null);
  const [newMessage, setNewMessage] = useState("");

  useEffect(() => {
    if (!loading && !user) {
      navigate("/auth");
    }
  }, [user, loading, navigate]);

  useEffect(() => {
    if (user) {
      fetchProfile();
      fetchSessions();
      fetchMessages();
      fetchExistingReviews();
    }
  }, [user]);

  const fetchProfile = async () => {
    const { data, error } = await supabase
      .from("profiles")
      .select("*")
      .eq("user_id", user!.id)
      .maybeSingle();

    if (data) {
      setProfile(data);
      setStats((prev) => ({
        ...prev,
        skillsOffered: data.skills_offered?.length || 0,
      }));
    }
  };

  const fetchSessions = async () => {
    const { data, error } = await supabase
      .from("sessions")
      .select("*")
      .or(`tutor_id.eq.${user!.id},student_id.eq.${user!.id}`)
      .order("session_date", { ascending: true });

    if (data) {
      setSessions(data);
      setStats((prev) => ({ ...prev, totalSessions: data.length }));
      
      // Fetch profiles for all participants
      const userIds = new Set<string>();
      data.forEach((s) => {
        userIds.add(s.tutor_id);
        userIds.add(s.student_id);
      });
      fetchProfiles(Array.from(userIds));
    }
  };

  const fetchMessages = async () => {
    const { data, error } = await supabase
      .from("messages")
      .select("*")
      .or(`sender_id.eq.${user!.id},receiver_id.eq.${user!.id}`)
      .order("created_at", { ascending: true });

    if (data) {
      setMessages(data as Message[]);
      
      // Group messages by conversation partner
      const convos = new Map<string, Message[]>();
      const userIds = new Set<string>();
      
      data.forEach((msg: Message) => {
        const partnerId = msg.sender_id === user!.id ? msg.receiver_id : msg.sender_id;
        userIds.add(partnerId);
        
        if (!convos.has(partnerId)) {
          convos.set(partnerId, []);
        }
        convos.get(partnerId)!.push(msg);
      });
      
      setConversations(convos);
      fetchProfiles(Array.from(userIds));
    }
  };

  const fetchExistingReviews = async () => {
    const { data } = await supabase
      .from("reviews")
      .select("session_id")
      .eq("reviewer_id", user!.id);
    
    if (data) {
      setExistingReviews(new Set(data.map((r) => r.session_id)));
    }
  };

  const fetchProfiles = async (userIds: string[]) => {
    if (userIds.length === 0) return;
    
    const { data } = await supabase
      .from("profiles")
      .select("*")
      .in("user_id", userIds);
    
    if (data) {
      const profileMap = new Map(profiles);
      data.forEach((p) => profileMap.set(p.user_id, p));
      setProfiles(profileMap);
    }
  };

  const handleSubmitReview = async () => {
    if (!reviewSession || !user) return;
    
    const revieweeId = reviewSession.tutor_id === user.id 
      ? reviewSession.student_id 
      : reviewSession.tutor_id;
    
    const { error } = await supabase.from("reviews").insert({
      session_id: reviewSession.id,
      reviewer_id: user.id,
      reviewee_id: revieweeId,
      rating: reviewRating,
      comment: reviewComment || null,
    });

    if (error) {
      toast.error("Failed to submit review");
      console.error(error);
    } else {
      toast.success("Review submitted!");
      setReviewOpen(false);
      setReviewRating(5);
      setReviewComment("");
      fetchExistingReviews();
    }
  };

  const handleSendMessage = async () => {
    if (!selectedConversation || !newMessage.trim() || !user) return;

    const { error } = await supabase.from("messages").insert({
      sender_id: user.id,
      receiver_id: selectedConversation,
      content: newMessage.trim(),
    });

    if (error) {
      toast.error("Failed to send message");
    } else {
      setNewMessage("");
      fetchMessages();
    }
  };

  const openReviewDialog = (session: Session) => {
    setReviewSession(session);
    setReviewOpen(true);
  };

  const openConversation = (partnerId: string) => {
    setSelectedConversation(partnerId);
    setMessageDialogOpen(true);
    
    // Mark messages as read
    supabase
      .from("messages")
      .update({ is_read: true })
      .eq("sender_id", partnerId)
      .eq("receiver_id", user!.id)
      .then(() => fetchMessages());
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  const upcomingSessions = sessions.filter(
    (s) => s.status === "confirmed" && new Date(s.session_date) >= new Date()
  );
  const pendingSessions = sessions.filter((s) => s.status === "pending");
  const completedSessions = sessions.filter((s) => s.status === "completed");
  
  const unreadCount = messages.filter(
    (m) => m.receiver_id === user?.id && !m.is_read
  ).length;

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main className="container mx-auto px-4 pt-24 pb-12">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-8"
        >
          {/* Header */}
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div>
              <h1 className="font-display text-3xl font-bold text-foreground">
                Welcome back, {profile?.full_name?.split(" ")[0] || "there"}!
              </h1>
              <p className="text-muted-foreground mt-1">
                Here's what's happening with your learning journey
              </p>
            </div>
            <div className="flex gap-3">
              <Button variant="outline" onClick={() => navigate("/profile")}>
                <Settings className="w-4 h-4 mr-2" />
                Edit Profile
              </Button>
              {isAdmin && (
                <Button variant="hero" onClick={() => navigate("/admin")}>
                  Admin Panel
                </Button>
              )}
            </div>
          </div>

          {/* Stats Grid */}
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card className="gradient-card border-border">
              <CardContent className="pt-6">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center">
                    <Calendar className="w-6 h-6 text-primary" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold text-foreground">{stats.totalSessions}</p>
                    <p className="text-sm text-muted-foreground">Total Sessions</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="gradient-card border-border">
              <CardContent className="pt-6">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-xl bg-secondary/10 flex items-center justify-center">
                    <Clock className="w-6 h-6 text-secondary" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold text-foreground">{upcomingSessions.length}</p>
                    <p className="text-sm text-muted-foreground">Upcoming</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="gradient-card border-border">
              <CardContent className="pt-6">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-xl bg-teal/10 flex items-center justify-center">
                    <BookOpen className="w-6 h-6 text-teal" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold text-foreground">{stats.skillsOffered}</p>
                    <p className="text-sm text-muted-foreground">Skills Offered</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="gradient-card border-border">
              <CardContent className="pt-6">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center">
                    <MessageCircle className="w-6 h-6 text-primary" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold text-foreground">{unreadCount}</p>
                    <p className="text-sm text-muted-foreground">Unread Messages</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Tabs */}
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className="grid w-full grid-cols-2 lg:w-auto lg:inline-grid">
              <TabsTrigger value="appointments" className="gap-2">
                <Calendar className="w-4 h-4" />
                Appointments
                {pendingSessions.length > 0 && (
                  <span className="ml-1 px-2 py-0.5 text-xs rounded-full bg-primary text-primary-foreground">
                    {pendingSessions.length}
                  </span>
                )}
              </TabsTrigger>
              <TabsTrigger value="messages" className="gap-2">
                <MessageCircle className="w-4 h-4" />
                Messages
                {unreadCount > 0 && (
                  <span className="ml-1 px-2 py-0.5 text-xs rounded-full bg-primary text-primary-foreground">
                    {unreadCount}
                  </span>
                )}
              </TabsTrigger>
            </TabsList>

            {/* Appointments Tab */}
            <TabsContent value="appointments" className="mt-6 space-y-6">
              {/* Pending Requests */}
              <Card className="gradient-card border-border">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Clock className="w-5 h-5 text-secondary" />
                    Pending Requests
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {pendingSessions.length > 0 ? (
                    <div className="space-y-3">
                      {pendingSessions.map((session) => {
                        const isStudent = session.student_id === user?.id;
                        const partnerId = isStudent ? session.tutor_id : session.student_id;
                        const partner = profiles.get(partnerId);
                        
                        return (
                          <div
                            key={session.id}
                            className="flex items-center justify-between p-4 rounded-xl bg-muted/50"
                          >
                            <div className="flex items-center gap-3">
                              <div className="w-10 h-10 rounded-full bg-muted overflow-hidden">
                                {partner?.avatar_url ? (
                                  <img src={partner.avatar_url} alt="" className="w-full h-full object-cover" />
                                ) : (
                                  <div className="w-full h-full flex items-center justify-center">
                                    <User className="w-5 h-5 text-muted-foreground" />
                                  </div>
                                )}
                              </div>
                              <div>
                                <p className="font-medium text-foreground">{session.skill}</p>
                                <p className="text-sm text-muted-foreground">
                                  {isStudent ? "Request to" : "Request from"} {partner?.full_name || "Unknown"} •{" "}
                                  {new Date(session.session_date).toLocaleDateString()} at {session.start_time}
                                </p>
                              </div>
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="px-2 py-1 text-xs rounded-full bg-secondary/10 text-secondary">
                                {isStudent ? "Awaiting Response" : "Pending"}
                              </span>
                              {!isStudent && (
                                <>
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    className="text-teal hover:bg-teal/10"
                                    onClick={async () => {
                                      await supabase
                                        .from("sessions")
                                        .update({ status: "confirmed" })
                                        .eq("id", session.id);
                                      toast.success("Session confirmed!");
                                      fetchSessions();
                                    }}
                                  >
                                    <CheckCircle className="w-4 h-4" />
                                  </Button>
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    className="text-destructive hover:bg-destructive/10"
                                    onClick={async () => {
                                      await supabase
                                        .from("sessions")
                                        .update({ status: "cancelled" })
                                        .eq("id", session.id);
                                      toast.info("Session declined");
                                      fetchSessions();
                                    }}
                                  >
                                    <XCircle className="w-4 h-4" />
                                  </Button>
                                </>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="text-center text-muted-foreground py-4">No pending requests</p>
                  )}
                </CardContent>
              </Card>

              {/* Confirmed Sessions */}
              <Card className="gradient-card border-border">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <CheckCircle className="w-5 h-5 text-teal" />
                    Confirmed Sessions
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {upcomingSessions.length > 0 ? (
                    <div className="space-y-3">
                      {upcomingSessions.map((session) => {
                        const isStudent = session.student_id === user?.id;
                        const partnerId = isStudent ? session.tutor_id : session.student_id;
                        const partner = profiles.get(partnerId);
                        
                        return (
                          <div
                            key={session.id}
                            className="flex items-center justify-between p-4 rounded-xl bg-muted/50"
                          >
                            <div className="flex items-center gap-3">
                              <div className="w-10 h-10 rounded-full bg-muted overflow-hidden">
                                {partner?.avatar_url ? (
                                  <img src={partner.avatar_url} alt="" className="w-full h-full object-cover" />
                                ) : (
                                  <div className="w-full h-full flex items-center justify-center">
                                    <User className="w-5 h-5 text-muted-foreground" />
                                  </div>
                                )}
                              </div>
                              <div>
                                <p className="font-medium text-foreground">{session.skill}</p>
                                <p className="text-sm text-muted-foreground">
                                  {isStudent ? "Learning from" : "Teaching"} {partner?.full_name || "Unknown"} •{" "}
                                  {new Date(session.session_date).toLocaleDateString()} at {session.start_time}
                                </p>
                              </div>
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="px-2 py-1 text-xs rounded-full bg-teal/10 text-teal">
                                Confirmed
                              </span>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={async () => {
                                  await supabase
                                    .from("sessions")
                                    .update({ status: "completed" })
                                    .eq("id", session.id);
                                  toast.success("Session marked as completed!");
                                  fetchSessions();
                                }}
                              >
                                Complete
                              </Button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="text-center py-4">
                      <p className="text-muted-foreground mb-4">No upcoming sessions</p>
                      <Button variant="outline" onClick={() => navigate("/find-tutors")}>
                        <Plus className="w-4 h-4 mr-2" />
                        Find a Tutor
                      </Button>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Completed Sessions (with review option) */}
              {completedSessions.length > 0 && (
                <Card className="gradient-card border-border">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Star className="w-5 h-5 text-primary" />
                      Completed Sessions
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      {completedSessions.slice(0, 5).map((session) => {
                        const isStudent = session.student_id === user?.id;
                        const partnerId = isStudent ? session.tutor_id : session.student_id;
                        const partner = profiles.get(partnerId);
                        const hasReviewed = existingReviews.has(session.id);
                        
                        return (
                          <div
                            key={session.id}
                            className="flex items-center justify-between p-4 rounded-xl bg-muted/50"
                          >
                            <div className="flex items-center gap-3">
                              <div className="w-10 h-10 rounded-full bg-muted overflow-hidden">
                                {partner?.avatar_url ? (
                                  <img src={partner.avatar_url} alt="" className="w-full h-full object-cover" />
                                ) : (
                                  <div className="w-full h-full flex items-center justify-center">
                                    <User className="w-5 h-5 text-muted-foreground" />
                                  </div>
                                )}
                              </div>
                              <div>
                                <p className="font-medium text-foreground">{session.skill}</p>
                                <p className="text-sm text-muted-foreground">
                                  with {partner?.full_name || "Unknown"} •{" "}
                                  {new Date(session.session_date).toLocaleDateString()}
                                </p>
                              </div>
                            </div>
                            {!hasReviewed ? (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => openReviewDialog(session)}
                              >
                                <Star className="w-4 h-4 mr-1" />
                                Rate
                              </Button>
                            ) : (
                              <span className="text-sm text-muted-foreground">Reviewed</span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </CardContent>
                </Card>
              )}
            </TabsContent>

            {/* Messages Tab */}
            <TabsContent value="messages" className="mt-6">
              <Card className="gradient-card border-border">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <MessageCircle className="w-5 h-5 text-primary" />
                    Conversations
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {conversations.size > 0 ? (
                    <div className="space-y-2">
                      {Array.from(conversations.entries()).map(([partnerId, msgs]) => {
                        const partner = profiles.get(partnerId);
                        const lastMessage = msgs[msgs.length - 1];
                        const unread = msgs.filter(
                          (m) => m.sender_id === partnerId && !m.is_read
                        ).length;
                        
                        return (
                          <div
                            key={partnerId}
                            className="flex items-center gap-3 p-4 rounded-xl bg-muted/50 hover:bg-muted cursor-pointer transition-colors"
                            onClick={() => openConversation(partnerId)}
                          >
                            <div className="w-12 h-12 rounded-full bg-muted overflow-hidden">
                              {partner?.avatar_url ? (
                                <img src={partner.avatar_url} alt="" className="w-full h-full object-cover" />
                              ) : (
                                <div className="w-full h-full flex items-center justify-center bg-primary/10">
                                  <User className="w-6 h-6 text-muted-foreground" />
                                </div>
                              )}
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center justify-between">
                                <p className="font-medium text-foreground">{partner?.full_name || "Unknown"}</p>
                                <span className="text-xs text-muted-foreground">
                                  {format(new Date(lastMessage.created_at), "MMM d")}
                                </span>
                              </div>
                              <p className="text-sm text-muted-foreground truncate">
                                {lastMessage.sender_id === user?.id ? "You: " : ""}
                                {lastMessage.content}
                              </p>
                            </div>
                            {unread > 0 && (
                              <span className="px-2 py-1 text-xs rounded-full bg-primary text-primary-foreground">
                                {unread}
                              </span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="text-center py-8">
                      <MessageCircle className="w-12 h-12 mx-auto mb-4 text-muted-foreground/50" />
                      <p className="text-muted-foreground mb-4">No messages yet</p>
                      <Button variant="outline" onClick={() => navigate("/find-tutors")}>
                        Find Tutors to Message
                      </Button>
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>

          {/* Navigation Cards */}
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <Card
              className="gradient-card border-border cursor-pointer hover:border-primary/30 transition-all hover:-translate-y-1"
              onClick={() => navigate("/sessions")}
            >
              <CardContent className="pt-6 text-center">
                <Calendar className="w-10 h-10 mx-auto mb-3 text-primary" />
                <h3 className="font-semibold text-foreground">My Sessions</h3>
                <p className="text-sm text-muted-foreground mt-1">View and manage your sessions</p>
              </CardContent>
            </Card>

            <Card
              className="gradient-card border-border cursor-pointer hover:border-primary/30 transition-all hover:-translate-y-1"
              onClick={() => navigate("/profile")}
            >
              <CardContent className="pt-6 text-center">
                <Users className="w-10 h-10 mx-auto mb-3 text-secondary" />
                <h3 className="font-semibold text-foreground">My Profile</h3>
                <p className="text-sm text-muted-foreground mt-1">Update your skills and availability</p>
              </CardContent>
            </Card>

            <Card
              className="gradient-card border-border cursor-pointer hover:border-primary/30 transition-all hover:-translate-y-1"
              onClick={() => navigate("/find-tutors")}
            >
              <CardContent className="pt-6 text-center">
                <BookOpen className="w-10 h-10 mx-auto mb-3 text-teal" />
                <h3 className="font-semibold text-foreground">Find Tutors</h3>
                <p className="text-sm text-muted-foreground mt-1">Browse available tutors</p>
              </CardContent>
            </Card>
          </div>
        </motion.div>
      </main>

      {/* Review Dialog */}
      <Dialog open={reviewOpen} onOpenChange={setReviewOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Rate Your Session</DialogTitle>
            <DialogDescription>
              How was your {reviewSession?.skill} session?
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 mt-4">
            <div className="flex justify-center gap-2">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  onClick={() => setReviewRating(star)}
                  className="p-1 transition-transform hover:scale-110"
                >
                  <Star
                    className={`w-8 h-8 ${
                      star <= reviewRating
                        ? "text-primary fill-primary"
                        : "text-muted-foreground"
                    }`}
                  />
                </button>
              ))}
            </div>
            <Textarea
              placeholder="Share your experience (optional)"
              value={reviewComment}
              onChange={(e) => setReviewComment(e.target.value)}
              rows={4}
            />
            <Button variant="hero" className="w-full" onClick={handleSubmitReview}>
              Submit Review
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Message Dialog */}
      <Dialog open={messageDialogOpen} onOpenChange={setMessageDialogOpen}>
        <DialogContent className="sm:max-w-lg max-h-[80vh] flex flex-col">
          <DialogHeader>
            <DialogTitle>
              {profiles.get(selectedConversation || "")?.full_name || "Conversation"}
            </DialogTitle>
          </DialogHeader>
          <div className="flex-1 overflow-y-auto space-y-3 py-4 min-h-[300px]">
            {selectedConversation && conversations.get(selectedConversation)?.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${msg.sender_id === user?.id ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-[80%] rounded-xl px-4 py-2 ${
                    msg.sender_id === user?.id
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted"
                  }`}
                >
                  <p className="text-sm">{msg.content}</p>
                  <p className={`text-xs mt-1 ${
                    msg.sender_id === user?.id ? "text-primary-foreground/70" : "text-muted-foreground"
                  }`}>
                    {format(new Date(msg.created_at), "HH:mm")}
                  </p>
                </div>
              </div>
            ))}
          </div>
          <div className="flex gap-2 pt-4 border-t">
            <Input
              placeholder="Type a message..."
              value={newMessage}
              onChange={(e) => setNewMessage(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSendMessage()}
            />
            <Button variant="hero" size="icon" onClick={handleSendMessage}>
              <Send className="w-4 h-4" />
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Dashboard;