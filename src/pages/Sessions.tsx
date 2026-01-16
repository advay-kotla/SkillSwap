import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import Navbar from "@/components/Navbar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Calendar } from "@/components/ui/calendar";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { format } from "date-fns";
import {
  ArrowLeft,
  Plus,
  Calendar as CalendarIcon,
  Clock,
  MapPin,
  Star,
  CheckCircle,
  XCircle,
  AlertCircle,
} from "lucide-react";
import ReviewDialog from "@/components/ReviewDialog";

interface Session {
  id: string;
  tutor_id: string;
  student_id: string;
  skill: string;
  session_date: string;
  start_time: string;
  end_time: string;
  status: string;
  location_type: string;
  notes: string | null;
  tutor_profile?: { full_name: string; avatar_url: string | null };
  student_profile?: { full_name: string; avatar_url: string | null };
}

interface Tutor {
  user_id: string;
  full_name: string;
  skills_offered: string[];
  is_available: boolean;
}

const Sessions = () => {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [sessions, setSessions] = useState<Session[]>([]);
  const [tutors, setTutors] = useState<Tutor[]>([]);
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(new Date());
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [reviewSession, setReviewSession] = useState<Session | null>(null);

  // New session form state
  const [newSession, setNewSession] = useState({
    tutorId: "",
    skill: "",
    date: new Date(),
    startTime: "09:00",
    endTime: "10:00",
    locationType: "remote",
    notes: "",
  });

  useEffect(() => {
    if (!loading && !user) {
      navigate("/auth");
    }
  }, [user, loading, navigate]);

  useEffect(() => {
    if (user) {
      fetchSessions();
      fetchTutors();
    }
  }, [user]);

  const fetchSessions = async () => {
    const { data, error } = await supabase
      .from("sessions")
      .select(`
        *,
        tutor_profile:profiles!sessions_tutor_id_fkey(full_name, avatar_url),
        student_profile:profiles!sessions_student_id_fkey(full_name, avatar_url)
      `)
      .or(`tutor_id.eq.${user!.id},student_id.eq.${user!.id}`)
      .order("session_date", { ascending: true });

    if (data) {
      setSessions(data);
    }
  };

  const fetchTutors = async () => {
    const { data, error } = await supabase
      .from("profiles")
      .select("user_id, full_name, skills_offered, is_available")
      .eq("is_available", true)
      .neq("user_id", user!.id);

    if (data) {
      setTutors(data);
    }
  };

  const handleCreateSession = async () => {
    if (!newSession.tutorId || !newSession.skill) {
      toast.error("Please select a tutor and skill");
      return;
    }

    const { error } = await supabase.from("sessions").insert({
      tutor_id: newSession.tutorId,
      student_id: user!.id,
      skill: newSession.skill,
      session_date: format(newSession.date, "yyyy-MM-dd"),
      start_time: newSession.startTime,
      end_time: newSession.endTime,
      location_type: newSession.locationType,
      notes: newSession.notes || null,
    });

    if (error) {
      toast.error("Failed to create session request");
    } else {
      toast.success("Session request sent!");
      setIsCreateOpen(false);
      fetchSessions();
      setNewSession({
        tutorId: "",
        skill: "",
        date: new Date(),
        startTime: "09:00",
        endTime: "10:00",
        locationType: "remote",
        notes: "",
      });
    }
  };

  const updateSessionStatus = async (sessionId: string, status: string) => {
    const { error } = await supabase
      .from("sessions")
      .update({ status })
      .eq("id", sessionId);

    if (error) {
      toast.error("Failed to update session");
    } else {
      toast.success(`Session ${status}!`);
      fetchSessions();
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  const selectedTutor = tutors.find((t) => t.user_id === newSession.tutorId);

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "confirmed":
        return <CheckCircle className="w-4 h-4 text-teal" />;
      case "cancelled":
        return <XCircle className="w-4 h-4 text-destructive" />;
      case "completed":
        return <Star className="w-4 h-4 text-primary" />;
      default:
        return <AlertCircle className="w-4 h-4 text-yellow-500" />;
    }
  };

  const sessionsOnSelectedDate = sessions.filter(
    (s) => selectedDate && s.session_date === format(selectedDate, "yyyy-MM-dd")
  );

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main className="container mx-auto px-4 pt-24 pb-12">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-6"
        >
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-4">
              <Button variant="ghost" onClick={() => navigate("/dashboard")} className="gap-2">
                <ArrowLeft className="w-4 h-4" />
                Back
              </Button>
              <h1 className="font-display text-3xl font-bold text-foreground">My Sessions</h1>
            </div>
            <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
              <DialogTrigger asChild>
                <Button variant="hero">
                  <Plus className="w-4 h-4 mr-2" />
                  Request Session
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-lg">
                <DialogHeader>
                  <DialogTitle>Request a Session</DialogTitle>
                  <DialogDescription>
                    Select a tutor and schedule a session to learn a new skill.
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4 mt-4">
                  <div className="space-y-2">
                    <Label>Select Tutor</Label>
                    <Select
                      value={newSession.tutorId}
                      onValueChange={(value) =>
                        setNewSession({ ...newSession, tutorId: value, skill: "" })
                      }
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Choose a tutor" />
                      </SelectTrigger>
                      <SelectContent>
                        {tutors.map((tutor) => (
                          <SelectItem key={tutor.user_id} value={tutor.user_id}>
                            {tutor.full_name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  {selectedTutor && (
                    <div className="space-y-2">
                      <Label>Select Skill</Label>
                      <Select
                        value={newSession.skill}
                        onValueChange={(value) =>
                          setNewSession({ ...newSession, skill: value })
                        }
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Choose a skill" />
                        </SelectTrigger>
                        <SelectContent>
                          {selectedTutor.skills_offered?.map((skill) => (
                            <SelectItem key={skill} value={skill}>
                              {skill}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  )}

                  <div className="space-y-2">
                    <Label>Date</Label>
                    <Calendar
                      mode="single"
                      selected={newSession.date}
                      onSelect={(date) =>
                        date && setNewSession({ ...newSession, date })
                      }
                      disabled={(date) => date < new Date()}
                      className="rounded-md border pointer-events-auto"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Start Time</Label>
                      <Input
                        type="time"
                        value={newSession.startTime}
                        onChange={(e) =>
                          setNewSession({ ...newSession, startTime: e.target.value })
                        }
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>End Time</Label>
                      <Input
                        type="time"
                        value={newSession.endTime}
                        onChange={(e) =>
                          setNewSession({ ...newSession, endTime: e.target.value })
                        }
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label>Location Type</Label>
                    <Select
                      value={newSession.locationType}
                      onValueChange={(value) =>
                        setNewSession({ ...newSession, locationType: value })
                      }
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="remote">Remote</SelectItem>
                        <SelectItem value="in-person">In-Person</SelectItem>
                        <SelectItem value="hybrid">Hybrid</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label>Notes (Optional)</Label>
                    <Textarea
                      placeholder="Any specific topics or questions..."
                      value={newSession.notes}
                      onChange={(e) =>
                        setNewSession({ ...newSession, notes: e.target.value })
                      }
                    />
                  </div>

                  <Button variant="hero" className="w-full" onClick={handleCreateSession}>
                    Send Request
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          </div>

          <div className="grid lg:grid-cols-3 gap-6">
            {/* Calendar */}
            <Card className="gradient-card border-border lg:col-span-1">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <CalendarIcon className="w-5 h-5 text-primary" />
                  Calendar
                </CardTitle>
              </CardHeader>
              <CardContent>
                <Calendar
                  mode="single"
                  selected={selectedDate}
                  onSelect={setSelectedDate}
                  className="rounded-md border pointer-events-auto"
                  modifiers={{
                    hasSession: sessions.map((s) => new Date(s.session_date)),
                  }}
                  modifiersStyles={{
                    hasSession: {
                      backgroundColor: "hsl(var(--primary) / 0.1)",
                      color: "hsl(var(--primary))",
                      fontWeight: "bold",
                    },
                  }}
                />
              </CardContent>
            </Card>

            {/* Sessions List */}
            <div className="lg:col-span-2 space-y-4">
              {selectedDate && (
                <h2 className="font-semibold text-foreground">
                  Sessions on {format(selectedDate, "MMMM d, yyyy")}
                </h2>
              )}

              {sessionsOnSelectedDate.length > 0 ? (
                sessionsOnSelectedDate.map((session) => (
                  <Card key={session.id} className="gradient-card border-border">
                    <CardContent className="pt-6">
                      <div className="flex items-start justify-between">
                        <div className="space-y-2">
                          <div className="flex items-center gap-2">
                            {getStatusIcon(session.status)}
                            <span className="font-semibold text-foreground">
                              {session.skill}
                            </span>
                            <span className="text-xs px-2 py-0.5 rounded-full bg-muted text-muted-foreground capitalize">
                              {session.status}
                            </span>
                          </div>
                          <div className="flex items-center gap-4 text-sm text-muted-foreground">
                            <span className="flex items-center gap-1">
                              <Clock className="w-4 h-4" />
                              {session.start_time} - {session.end_time}
                            </span>
                            <span className="flex items-center gap-1">
                              <MapPin className="w-4 h-4" />
                              {session.location_type}
                            </span>
                          </div>
                          <p className="text-sm text-muted-foreground">
                            {session.tutor_id === user?.id
                              ? `Student: ${session.student_profile?.full_name}`
                              : `Tutor: ${session.tutor_profile?.full_name}`}
                          </p>
                        </div>

                        <div className="flex gap-2">
                          {session.status === "pending" && session.tutor_id === user?.id && (
                            <>
                              <Button
                                size="sm"
                                variant="ghost"
                                className="text-teal hover:bg-teal/10"
                                onClick={() => updateSessionStatus(session.id, "confirmed")}
                              >
                                Accept
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                className="text-destructive hover:bg-destructive/10"
                                onClick={() => updateSessionStatus(session.id, "cancelled")}
                              >
                                Decline
                              </Button>
                            </>
                          )}
                          {session.status === "confirmed" && (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => updateSessionStatus(session.id, "completed")}
                            >
                              Mark Complete
                            </Button>
                          )}
                          {session.status === "completed" && (
                            <Button
                              size="sm"
                              variant="ghost"
                              className="text-primary"
                              onClick={() => setReviewSession(session)}
                            >
                              <Star className="w-4 h-4 mr-1" />
                              Review
                            </Button>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))
              ) : (
                <Card className="gradient-card border-border">
                  <CardContent className="py-12 text-center">
                    <p className="text-muted-foreground">No sessions on this date</p>
                  </CardContent>
                </Card>
              )}

              <h2 className="font-semibold text-foreground mt-8">All Upcoming Sessions</h2>
              {sessions
                .filter(
                  (s) =>
                    (s.status === "pending" || s.status === "confirmed") &&
                    new Date(s.session_date) >= new Date()
                )
                .map((session) => (
                  <Card key={session.id} className="gradient-card border-border">
                    <CardContent className="pt-6">
                      <div className="flex items-start justify-between">
                        <div className="space-y-2">
                          <div className="flex items-center gap-2">
                            {getStatusIcon(session.status)}
                            <span className="font-semibold text-foreground">
                              {session.skill}
                            </span>
                            <span className="text-xs px-2 py-0.5 rounded-full bg-muted text-muted-foreground capitalize">
                              {session.status}
                            </span>
                          </div>
                          <div className="flex items-center gap-4 text-sm text-muted-foreground">
                            <span className="flex items-center gap-1">
                              <CalendarIcon className="w-4 h-4" />
                              {format(new Date(session.session_date), "MMM d, yyyy")}
                            </span>
                            <span className="flex items-center gap-1">
                              <Clock className="w-4 h-4" />
                              {session.start_time}
                            </span>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
            </div>
          </div>
        </motion.div>
      </main>

      {reviewSession && (
        <ReviewDialog
          open={!!reviewSession}
          onOpenChange={(open) => !open && setReviewSession(null)}
          session={reviewSession}
          currentUserId={user?.id || ""}
          onReviewSubmitted={() => {
            setReviewSession(null);
            toast.success("Review submitted!");
          }}
        />
      )}
    </div>
  );
};

export default Sessions;
