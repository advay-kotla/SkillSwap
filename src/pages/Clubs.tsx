import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import { 
  Users, 
  Plus, 
  Search, 
  UserPlus, 
  LogOut, 
  Crown, 
  Sparkles, 
  Star, 
  Zap,
  BookOpen,
  Target,
  X
} from "lucide-react";
import { FloatingParticles } from "@/components/ui/particles";

interface Club {
  id: string;
  name: string;
  description: string | null;
  skill_focus: string;
  creator_id: string;
  max_members: number;
  is_public: boolean;
  created_at: string;
  member_count?: number;
  is_member?: boolean;
}

// Floating decoration component
const FloatingElement = ({ 
  children, 
  className = "", 
  delay = 0 
}: { 
  children: React.ReactNode; 
  className?: string; 
  delay?: number;
}) => (
  <motion.div
    className={`absolute pointer-events-none ${className}`}
    animate={{
      y: [0, -15, 0],
      rotate: [0, 5, -5, 0],
    }}
    transition={{
      duration: 4,
      repeat: Infinity,
      ease: "easeInOut",
      delay,
    }}
  >
    {children}
  </motion.div>
);

const Clubs = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [clubs, setClubs] = useState<Club[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [creating, setCreating] = useState(false);
  const [hoveredCard, setHoveredCard] = useState<string | null>(null);
  const [newClub, setNewClub] = useState({
    name: "",
    description: "",
    skill_focus: "",
    max_members: 20,
  });

  useEffect(() => {
    fetchClubs();
  }, [user]);

  const fetchClubs = async () => {
    const { data: clubsData } = await supabase
      .from("clubs")
      .select("*")
      .order("created_at", { ascending: false });

    if (clubsData) {
      const clubsWithCounts = await Promise.all(
        clubsData.map(async (club) => {
          const { count } = await supabase
            .from("club_members")
            .select("*", { count: "exact", head: true })
            .eq("club_id", club.id);

          let isMember = false;
          if (user) {
            const { data: membership } = await supabase
              .from("club_members")
              .select("id")
              .eq("club_id", club.id)
              .eq("user_id", user.id)
              .maybeSingle();
            isMember = !!membership;
          }

          return {
            ...club,
            member_count: count || 0,
            is_member: isMember,
          };
        })
      );
      setClubs(clubsWithCounts);
    }
    setLoading(false);
  };

  const createClub = async () => {
    if (!user) {
      navigate("/auth");
      return;
    }

    if (!newClub.name.trim() || !newClub.skill_focus.trim()) {
      toast.error("Please fill in required fields");
      return;
    }

    setCreating(true);
    const { data: club, error } = await supabase
      .from("clubs")
      .insert({
        name: newClub.name.trim(),
        description: newClub.description.trim() || null,
        skill_focus: newClub.skill_focus.trim(),
        creator_id: user.id,
        max_members: newClub.max_members,
      })
      .select()
      .single();

    if (error) {
      toast.error("Failed to create club");
    } else {
      await supabase.from("club_members").insert({
        club_id: club.id,
        user_id: user.id,
        role: "admin",
      });
      toast.success("Club created!");
      setShowCreateDialog(false);
      setNewClub({ name: "", description: "", skill_focus: "", max_members: 20 });
      fetchClubs();
    }
    setCreating(false);
  };

  const joinClub = async (clubId: string) => {
    if (!user) {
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
      fetchClubs();
    }
  };

  const leaveClub = async (clubId: string) => {
    if (!user) return;

    const { error } = await supabase
      .from("club_members")
      .delete()
      .eq("club_id", clubId)
      .eq("user_id", user.id);

    if (error) {
      toast.error("Failed to leave club");
    } else {
      toast.success("Left club");
      fetchClubs();
    }
  };

  const filteredClubs = clubs.filter(
    (club) =>
      club.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      club.skill_focus.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const getMemberPercentage = (club: Club) => {
    return ((club.member_count || 0) / club.max_members) * 100;
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-muted/20 relative overflow-hidden">
      {/* Background decorations */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <FloatingParticles count={20} />
        <div className="absolute top-40 left-10 w-72 h-72 bg-primary/5 rounded-full blur-3xl" />
        <div className="absolute top-60 right-20 w-96 h-96 bg-accent/5 rounded-full blur-3xl" />
        <div className="absolute bottom-40 left-1/3 w-80 h-80 bg-secondary/5 rounded-full blur-3xl" />
      </div>

      <Navbar />
      
      <main className="pt-24 pb-16 relative z-10">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          {/* Header */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="text-center max-w-3xl mx-auto mb-16 relative"
          >
            {/* Floating decorations around header */}
            <FloatingElement className="top-0 -left-8 text-primary/30" delay={0}>
              <Star className="w-6 h-6" />
            </FloatingElement>
            <FloatingElement className="top-12 -right-4 text-accent/40" delay={0.5}>
              <Sparkles className="w-5 h-5" />
            </FloatingElement>
            <FloatingElement className="bottom-0 left-12 text-secondary/30" delay={1}>
              <Zap className="w-4 h-4" />
            </FloatingElement>

            <motion.span 
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.2 }}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-gradient-to-r from-primary/10 via-accent/10 to-primary/10 text-primary text-sm font-semibold mb-6 border border-primary/20 shadow-lg shadow-primary/5"
            >
              <Users className="w-4 h-4" />
              Study Groups
              <motion.span
                animate={{ scale: [1, 1.2, 1] }}
                transition={{ duration: 2, repeat: Infinity }}
              >
                ✨
              </motion.span>
            </motion.span>

            <motion.h1 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="font-display text-5xl sm:text-6xl font-bold text-foreground mb-6"
            >
              Join{" "}
              <span className="relative inline-block">
                <span className="text-gradient bg-gradient-to-r from-primary via-accent to-primary bg-clip-text text-transparent animate-gradient-shift bg-[length:200%_auto]">
                  Clubs
                </span>
                <motion.span
                  className="absolute -bottom-2 left-0 right-0 h-1 bg-gradient-to-r from-primary/50 via-accent/50 to-primary/50 rounded-full"
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: 1 }}
                  transition={{ delay: 0.6, duration: 0.5 }}
                />
              </span>
            </motion.h1>

            <motion.p 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.4 }}
              className="text-lg text-muted-foreground leading-relaxed"
            >
              Connect with students who share your interests. 
              <span className="text-foreground font-medium"> Learn together, grow together.</span>
            </motion.p>
          </motion.div>

          {/* Actions Bar */}
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
            className="flex flex-col sm:flex-row gap-4 mb-10"
          >
            <div className="relative flex-1 group">
              <div className="absolute inset-0 bg-gradient-to-r from-primary/20 via-accent/20 to-primary/20 rounded-2xl blur-xl opacity-0 group-focus-within:opacity-100 transition-opacity duration-500" />
              <Search className="absolute left-5 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground group-focus-within:text-primary transition-colors z-10" />
              <Input
                placeholder="Search clubs by name or skill..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-14 pr-12 py-6 bg-card/50 backdrop-blur-sm border-border/50 rounded-2xl text-base focus:border-primary/50 focus:ring-2 focus:ring-primary/20 transition-all relative"
              />
              <AnimatePresence>
                {searchQuery && (
                  <motion.button
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.8 }}
                    onClick={() => setSearchQuery("")}
                    className="absolute right-4 top-1/2 -translate-y-1/2 p-1.5 rounded-full bg-muted hover:bg-muted/80 transition-colors z-10"
                  >
                    <X className="w-4 h-4 text-muted-foreground" />
                  </motion.button>
                )}
              </AnimatePresence>
            </div>

            <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
              <DialogTrigger asChild>
                <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
                  <Button variant="hero" size="lg" className="h-14 px-8 rounded-2xl shadow-lg shadow-primary/25">
                    <Plus className="w-5 h-5 mr-2" />
                    Create Club
                    <Sparkles className="w-4 h-4 ml-2 opacity-70" />
                  </Button>
                </motion.div>
              </DialogTrigger>
              <DialogContent className="sm:max-w-md bg-card/95 backdrop-blur-xl border-border/50">
                <DialogHeader>
                  <DialogTitle className="flex items-center gap-3 text-xl">
                    <div className="p-2 rounded-xl bg-gradient-to-br from-primary/20 to-accent/20">
                      <Plus className="w-5 h-5 text-primary" />
                    </div>
                    Create a New Club
                  </DialogTitle>
                </DialogHeader>
                <div className="space-y-5 pt-4">
                  <div className="space-y-2">
                    <Label className="text-sm font-medium">Club Name *</Label>
                    <Input
                      placeholder="e.g., Python Study Group"
                      value={newClub.name}
                      onChange={(e) => setNewClub({ ...newClub, name: e.target.value })}
                      className="bg-muted/30 border-border/50 rounded-xl py-5"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-sm font-medium">Skill Focus *</Label>
                    <Input
                      placeholder="e.g., Python, Data Science"
                      value={newClub.skill_focus}
                      onChange={(e) => setNewClub({ ...newClub, skill_focus: e.target.value })}
                      className="bg-muted/30 border-border/50 rounded-xl py-5"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-sm font-medium">Description</Label>
                    <Textarea
                      placeholder="What will your club focus on?"
                      value={newClub.description}
                      onChange={(e) => setNewClub({ ...newClub, description: e.target.value })}
                      className="bg-muted/30 border-border/50 rounded-xl min-h-[100px] resize-none"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-sm font-medium">Max Members</Label>
                    <Input
                      type="number"
                      min={2}
                      max={100}
                      value={newClub.max_members}
                      onChange={(e) => setNewClub({ ...newClub, max_members: parseInt(e.target.value) || 20 })}
                      className="bg-muted/30 border-border/50 rounded-xl py-5"
                    />
                  </div>
                  <motion.div whileHover={{ scale: 1.01 }} whileTap={{ scale: 0.99 }}>
                    <Button 
                      onClick={createClub} 
                      disabled={creating} 
                      className="w-full h-12 rounded-xl bg-gradient-to-r from-primary to-accent hover:opacity-90 transition-opacity"
                    >
                      {creating ? (
                        <motion.div
                          animate={{ rotate: 360 }}
                          transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                        >
                          <Sparkles className="w-5 h-5" />
                        </motion.div>
                      ) : (
                        <>
                          <Sparkles className="w-4 h-4 mr-2" />
                          Create Club
                        </>
                      )}
                    </Button>
                  </motion.div>
                </div>
              </DialogContent>
            </Dialog>
          </motion.div>

          {/* Stats Bar */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.6 }}
            className="flex flex-wrap gap-4 mb-8"
          >
            <div className="flex items-center gap-2 px-4 py-2 rounded-xl bg-card/50 border border-border/50">
              <Users className="w-4 h-4 text-primary" />
              <span className="text-sm text-muted-foreground">
                <span className="font-semibold text-foreground">{clubs.length}</span> clubs
              </span>
            </div>
            <div className="flex items-center gap-2 px-4 py-2 rounded-xl bg-card/50 border border-border/50">
              <Target className="w-4 h-4 text-accent" />
              <span className="text-sm text-muted-foreground">
                <span className="font-semibold text-foreground">{clubs.filter(c => c.is_member).length}</span> joined
              </span>
            </div>
          </motion.div>

          {/* Clubs Grid */}
          {loading ? (
            <div className="flex flex-col items-center justify-center py-20">
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 1.5, repeat: Infinity, ease: "linear" }}
                className="w-16 h-16 rounded-full border-4 border-primary/20 border-t-primary mb-4"
              />
              <p className="text-muted-foreground">Loading clubs...</p>
            </div>
          ) : filteredClubs.length === 0 ? (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="relative"
            >
              <Card className="text-center py-16 bg-card/50 backdrop-blur-sm border-border/50 overflow-hidden">
                <FloatingElement className="top-8 left-1/4 text-primary/20" delay={0}>
                  <BookOpen className="w-8 h-8" />
                </FloatingElement>
                <FloatingElement className="top-12 right-1/4 text-accent/20" delay={0.5}>
                  <Star className="w-6 h-6" />
                </FloatingElement>
                <FloatingElement className="bottom-8 left-1/3 text-secondary/20" delay={1}>
                  <Zap className="w-7 h-7" />
                </FloatingElement>
                
                <CardContent className="relative z-10">
                  <motion.div
                    animate={{ 
                      y: [0, -10, 0],
                      scale: [1, 1.05, 1]
                    }}
                    transition={{ duration: 3, repeat: Infinity }}
                    className="w-20 h-20 rounded-3xl bg-gradient-to-br from-primary/20 to-accent/20 flex items-center justify-center mx-auto mb-6"
                  >
                    <Users className="w-10 h-10 text-primary" />
                  </motion.div>
                  <h3 className="text-xl font-semibold mb-2">No clubs found</h3>
                  <p className="text-muted-foreground mb-6">Be the first to create one!</p>
                  <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                    <Button 
                      onClick={() => setShowCreateDialog(true)}
                      className="bg-gradient-to-r from-primary to-accent"
                    >
                      <Plus className="w-4 h-4 mr-2" />
                      Create a Club
                    </Button>
                  </motion.div>
                </CardContent>
              </Card>
            </motion.div>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredClubs.map((club, index) => (
                <motion.div
                  key={club.id}
                  initial={{ opacity: 0, y: 30 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05, duration: 0.4 }}
                  onHoverStart={() => setHoveredCard(club.id)}
                  onHoverEnd={() => setHoveredCard(null)}
                >
                  <Card 
                    className="group h-full bg-card/60 backdrop-blur-sm border-border/50 hover:border-primary/40 transition-all duration-300 hover:shadow-xl hover:shadow-primary/10 cursor-pointer overflow-hidden relative"
                    onClick={() => navigate(`/clubs/${club.id}`)}
                  >
                    {/* Gradient overlay on hover */}
                    <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-accent/5 opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                    
                    {/* Shimmer effect */}
                    <div className="absolute inset-0 -translate-x-full group-hover:translate-x-full transition-transform duration-1000 bg-gradient-to-r from-transparent via-white/5 to-transparent" />

                    <CardHeader className="relative">
                      <div className="flex items-start justify-between">
                        <div className="space-y-2">
                          <CardTitle className="flex items-center gap-2 text-lg group-hover:text-primary transition-colors">
                            <motion.span
                              animate={hoveredCard === club.id ? { x: [0, 2, 0] } : {}}
                              transition={{ duration: 0.3 }}
                            >
                              {club.name}
                            </motion.span>
                            {club.creator_id === user?.id && (
                              <motion.div
                                animate={{ rotate: [0, 10, -10, 0] }}
                                transition={{ duration: 2, repeat: Infinity }}
                              >
                                <Crown className="w-4 h-4 text-yellow-500" />
                              </motion.div>
                            )}
                          </CardTitle>
                          <Badge 
                            variant="secondary" 
                            className="bg-gradient-to-r from-primary/10 to-accent/10 border-primary/20 text-primary font-medium"
                          >
                            <BookOpen className="w-3 h-3 mr-1" />
                            {club.skill_focus}
                          </Badge>
                        </div>
                        
                        {club.is_member && (
                          <motion.div
                            initial={{ scale: 0 }}
                            animate={{ scale: 1 }}
                            className="px-2 py-1 rounded-full bg-green-500/10 border border-green-500/20"
                          >
                            <span className="text-xs font-medium text-green-600 dark:text-green-400">
                              Joined
                            </span>
                          </motion.div>
                        )}
                      </div>
                    </CardHeader>

                    <CardContent className="space-y-4 relative">
                      {club.description && (
                        <p className="text-sm text-muted-foreground line-clamp-2 group-hover:text-muted-foreground/80 transition-colors">
                          {club.description}
                        </p>
                      )}

                      {/* Member progress bar */}
                      <div className="space-y-2">
                        <div className="flex items-center justify-between text-sm">
                          <span className="text-muted-foreground flex items-center gap-1.5">
                            <Users className="w-4 h-4" />
                            {club.member_count} / {club.max_members}
                          </span>
                          <span className="text-xs text-muted-foreground">
                            {Math.round(getMemberPercentage(club))}% full
                          </span>
                        </div>
                        <div className="h-2 bg-muted/50 rounded-full overflow-hidden">
                          <motion.div
                            initial={{ width: 0 }}
                            animate={{ width: `${getMemberPercentage(club)}%` }}
                            transition={{ delay: 0.3 + index * 0.05, duration: 0.6 }}
                            className={`h-full rounded-full ${
                              getMemberPercentage(club) >= 90 
                                ? 'bg-gradient-to-r from-red-500 to-orange-500' 
                                : getMemberPercentage(club) >= 70 
                                  ? 'bg-gradient-to-r from-yellow-500 to-orange-500'
                                  : 'bg-gradient-to-r from-primary to-accent'
                            }`}
                          />
                        </div>
                      </div>

                      {/* Action button */}
                      <div className="pt-2">
                        {club.is_member ? (
                          <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
                            <Button
                              variant="outline"
                              size="sm"
                              className="w-full rounded-xl border-border/50 hover:border-red-500/50 hover:text-red-500 hover:bg-red-500/5 transition-all"
                              onClick={(e) => {
                                e.stopPropagation();
                                leaveClub(club.id);
                              }}
                              disabled={club.creator_id === user?.id}
                            >
                              <LogOut className="w-4 h-4 mr-2" />
                              {club.creator_id === user?.id ? "Owner" : "Leave Club"}
                            </Button>
                          </motion.div>
                        ) : (
                          <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
                            <Button
                              size="sm"
                              className="w-full rounded-xl bg-gradient-to-r from-primary to-accent hover:opacity-90 transition-opacity shadow-lg shadow-primary/20"
                              onClick={(e) => {
                                e.stopPropagation();
                                joinClub(club.id);
                              }}
                              disabled={(club.member_count || 0) >= club.max_members}
                            >
                              {(club.member_count || 0) >= club.max_members ? (
                                <>
                                  <Users className="w-4 h-4 mr-2" />
                                  Club Full
                                </>
                              ) : (
                                <>
                                  <UserPlus className="w-4 h-4 mr-2" />
                                  Join Club
                                  <Sparkles className="w-3 h-3 ml-2 opacity-70" />
                                </>
                              )}
                            </Button>
                          </motion.div>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </div>
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default Clubs;
