import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import Navbar from "@/components/Navbar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Calendar } from "@/components/ui/calendar";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { format } from "date-fns";
import {
  Search,
  Star,
  MapPin,
  Clock,
  Calendar as CalendarIcon,
  MessageCircle,
  Filter,
  User,
} from "lucide-react";

interface TutorAvailability {
  id: string;
  tutor_id: string;
  day_of_week: number;
  start_time: string;
  end_time: string;
  is_recurring: boolean;
  specific_date: string | null;
}

interface Tutor {
  user_id: string;
  full_name: string;
  bio: string | null;
  avatar_url: string | null;
  skills_offered: string[];
  location: string | null;
  is_available: boolean;
  avg_rating?: number;
  review_count?: number;
  availability?: TutorAvailability[];
}

interface Review {
  reviewee_id: string;
  rating: number;
}

const FindTutors = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [tutors, setTutors] = useState<Tutor[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [skillFilter, setSkillFilter] = useState<string>("all");
  const [locationFilter, setLocationFilter] = useState<string>("all");
  const [allSkills, setAllSkills] = useState<string[]>([]);
  const [allLocations, setAllLocations] = useState<string[]>([]);

  // Booking dialog state
  const [selectedTutor, setSelectedTutor] = useState<Tutor | null>(null);
  const [selectedSlot, setSelectedSlot] = useState<TutorAvailability | null>(null);
  const [bookingOpen, setBookingOpen] = useState(false);
  const [slotBookingOpen, setSlotBookingOpen] = useState(false);
  const [messageOpen, setMessageOpen] = useState(false);
  const [bookingData, setBookingData] = useState({
    skill: "",
    date: new Date(),
    startTime: "09:00",
    endTime: "10:00",
    locationType: "remote",
    notes: "",
  });
  const [slotBookingData, setSlotBookingData] = useState({
    skill: "",
    locationType: "remote",
    notes: "",
  });
  const [messageText, setMessageText] = useState("");

  useEffect(() => {
    fetchTutors();
  }, []);

  const fetchTutors = async () => {
    setLoading(true);
    
    // Fetch tutors
    const { data: profileData, error } = await supabase
      .from("profiles")
      .select("user_id, full_name, bio, avatar_url, skills_offered, location, is_available")
      .eq("is_available", true)
      .not("skills_offered", "is", null);

    // Fetch all reviews to calculate ratings
    const { data: reviewData } = await supabase
      .from("reviews")
      .select("reviewee_id, rating");

    // Fetch tutor availability
    const { data: availabilityData } = await supabase
      .from("tutor_availability")
      .select("*");

    if (profileData) {
      // Calculate average ratings
      const ratingMap = new Map<string, { total: number; count: number }>();
      reviewData?.forEach((review: Review) => {
        const existing = ratingMap.get(review.reviewee_id) || { total: 0, count: 0 };
        ratingMap.set(review.reviewee_id, {
          total: existing.total + review.rating,
          count: existing.count + 1,
        });
      });

      // Group availability by tutor
      const availabilityMap = new Map<string, TutorAvailability[]>();
      availabilityData?.forEach((slot: TutorAvailability) => {
        const existing = availabilityMap.get(slot.tutor_id) || [];
        availabilityMap.set(slot.tutor_id, [...existing, slot]);
      });

      // Filter out current user and add ratings + availability
      const enrichedTutors = (user 
        ? profileData.filter((t) => t.user_id !== user.id)
        : profileData
      ).map((tutor) => {
        const stats = ratingMap.get(tutor.user_id);
        return {
          ...tutor,
          avg_rating: stats ? stats.total / stats.count : 0,
          review_count: stats?.count || 0,
          availability: availabilityMap.get(tutor.user_id) || [],
        };
      });
      
      setTutors(enrichedTutors);
      
      // Extract all unique skills
      const skills = new Set<string>();
      enrichedTutors.forEach((t) => {
        t.skills_offered?.forEach((skill) => skills.add(skill));
      });
      setAllSkills(Array.from(skills).sort());

      // Extract all unique locations
      const locations = new Set<string>();
      enrichedTutors.forEach((t) => {
        if (t.location) locations.add(t.location);
      });
      setAllLocations(Array.from(locations).sort());
    }
    setLoading(false);
  };

  const filteredTutors = tutors.filter((tutor) => {
    const matchesSearch =
      tutor.full_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      tutor.skills_offered?.some((skill) =>
        skill.toLowerCase().includes(searchQuery.toLowerCase())
      ) ||
      tutor.bio?.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesSkill =
      skillFilter === "all" || tutor.skills_offered?.includes(skillFilter);

    const matchesLocation =
      locationFilter === "all" || tutor.location === locationFilter;

    return matchesSearch && matchesSkill && matchesLocation;
  });

  const getNextDateForDay = (dayOfWeek: number) => {
    const today = new Date();
    const currentDay = today.getDay();
    let daysUntil = dayOfWeek - currentDay;
    if (daysUntil <= 0) daysUntil += 7;
    const nextDate = new Date(today);
    nextDate.setDate(today.getDate() + daysUntil);
    return nextDate;
  };

  const handleBookSession = async () => {
    if (!user) {
      toast.error("Please sign in to book a session");
      navigate("/auth");
      return;
    }

    if (!selectedTutor || !bookingData.skill) {
      toast.error("Please select a skill");
      return;
    }

    const { error } = await supabase.from("sessions").insert({
      tutor_id: selectedTutor.user_id,
      student_id: user.id,
      skill: bookingData.skill,
      session_date: format(bookingData.date, "yyyy-MM-dd"),
      start_time: bookingData.startTime,
      end_time: bookingData.endTime,
      location_type: bookingData.locationType,
      notes: bookingData.notes || null,
    });

    if (error) {
      toast.error("Failed to book session");
      console.error(error);
    } else {
      toast.success("Session request sent!");
      setBookingOpen(false);
      setBookingData({
        skill: "",
        date: new Date(),
        startTime: "09:00",
        endTime: "10:00",
        locationType: "remote",
        notes: "",
      });
    }
  };

  const handleInstantBook = async () => {
    if (!user) {
      toast.error("Please sign in to book a session");
      navigate("/auth");
      return;
    }

    if (!selectedTutor || !selectedSlot || !slotBookingData.skill) {
      toast.error("Please select a skill");
      return;
    }

    const sessionDate = getNextDateForDay(selectedSlot.day_of_week);

    const { error } = await supabase.from("sessions").insert({
      tutor_id: selectedTutor.user_id,
      student_id: user.id,
      skill: slotBookingData.skill,
      session_date: format(sessionDate, "yyyy-MM-dd"),
      start_time: selectedSlot.start_time,
      end_time: selectedSlot.end_time,
      location_type: slotBookingData.locationType,
      notes: slotBookingData.notes || null,
      status: "confirmed",
    });

    if (error) {
      toast.error("Failed to book session");
      console.error(error);
    } else {
      toast.success("Session booked instantly! 🎉");
      setSlotBookingOpen(false);
      setSelectedSlot(null);
      setSlotBookingData({
        skill: "",
        locationType: "remote",
        notes: "",
      });
    }
  };

  const handleSendMessage = async () => {
    if (!user) {
      toast.error("Please sign in to send a message");
      navigate("/auth");
      return;
    }

    if (!messageText.trim()) {
      toast.error("Please enter a message");
      return;
    }

    const { error } = await supabase.from("messages").insert({
      sender_id: user.id,
      receiver_id: selectedTutor!.user_id,
      content: messageText.trim(),
    });

    if (error) {
      toast.error("Failed to send message");
      console.error(error);
    } else {
      toast.success("Message sent!");
      setMessageOpen(false);
      setMessageText("");
    }
  };

  const openBooking = (tutor: Tutor) => {
    if (!user) {
      toast.error("Please sign in to book a session");
      navigate("/auth");
      return;
    }
    setSelectedTutor(tutor);
    setBookingData({ ...bookingData, skill: tutor.skills_offered?.[0] || "" });
    setBookingOpen(true);
  };

  const openSlotBooking = (tutor: Tutor, slot: TutorAvailability) => {
    if (!user) {
      toast.error("Please sign in to book a session");
      navigate("/auth");
      return;
    }
    setSelectedTutor(tutor);
    setSelectedSlot(slot);
    setSlotBookingData({ ...slotBookingData, skill: tutor.skills_offered?.[0] || "" });
    setSlotBookingOpen(true);
  };

  const openMessage = (tutor: Tutor) => {
    if (!user) {
      toast.error("Please sign in to send a message");
      navigate("/auth");
      return;
    }
    // Navigate to Messages page with the tutor pre-selected
    navigate(`/messages?with=${tutor.user_id}`);
  };

  const renderStars = (rating: number) => {
    return (
      <div className="flex items-center gap-0.5">
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            className={`w-3.5 h-3.5 ${
              star <= Math.round(rating)
                ? "text-primary fill-primary"
                : "text-muted-foreground/30"
            }`}
          />
        ))}
      </div>
    );
  };

  const getDayName = (day: number) => {
    const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    return days[day];
  };

  const formatTime = (time: string) => {
    const [hours, minutes] = time.split(":");
    const hour = parseInt(hours);
    const ampm = hour >= 12 ? "PM" : "AM";
    const formattedHour = hour % 12 || 12;
    return `${formattedHour}:${minutes} ${ampm}`;
  };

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
          <div className="text-center max-w-3xl mx-auto">
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-foreground mb-4">
              Find Your Perfect <span className="text-gradient">Tutor</span>
            </h1>
            <p className="text-muted-foreground text-lg">
              Browse available tutors and book sessions to learn new skills
            </p>
          </div>

          {/* Search and Filters */}
          <div className="flex flex-col sm:flex-row gap-4 max-w-4xl mx-auto">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
              <Input
                placeholder="Search tutors, skills..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
            <Select value={skillFilter} onValueChange={setSkillFilter}>
              <SelectTrigger className="w-full sm:w-48">
                <Filter className="w-4 h-4 mr-2" />
                <SelectValue placeholder="Filter by skill" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Skills</SelectItem>
                {allSkills.map((skill) => (
                  <SelectItem key={skill} value={skill}>
                    {skill}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={locationFilter} onValueChange={setLocationFilter}>
              <SelectTrigger className="w-full sm:w-48">
                <MapPin className="w-4 h-4 mr-2" />
                <SelectValue placeholder="Filter by location" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Locations</SelectItem>
                {allLocations.map((location) => (
                  <SelectItem key={location} value={location}>
                    {location}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Tutors Grid */}
          {loading ? (
            <div className="flex justify-center py-12">
              <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
            </div>
          ) : filteredTutors.length > 0 ? (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredTutors.map((tutor, index) => (
                <motion.div
                  key={tutor.user_id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05 }}
                >
                  <Card className="gradient-card border-border hover:border-primary/30 transition-all group">
                    <CardContent className="pt-6">
                      <div className="flex items-start gap-4 mb-4">
                        <div className="relative">
                          <div className="w-16 h-16 rounded-xl bg-muted overflow-hidden">
                            {tutor.avatar_url ? (
                              <img
                                src={tutor.avatar_url}
                                alt={tutor.full_name}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center">
                                <User className="w-8 h-8 text-muted-foreground" />
                              </div>
                            )}
                          </div>
                          <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-teal rounded-full border-2 border-card" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <h3 className="font-semibold text-foreground truncate">
                            {tutor.full_name}
                          </h3>
                          <div className="flex items-center gap-2 mt-1">
                            {tutor.review_count && tutor.review_count > 0 ? (
                              <>
                                {renderStars(tutor.avg_rating || 0)}
                                <span className="text-sm text-muted-foreground">
                                  ({tutor.review_count})
                                </span>
                              </>
                            ) : (
                              <span className="text-sm text-muted-foreground">No reviews yet</span>
                            )}
                          </div>
                          {tutor.location && (
                            <p className="text-sm text-muted-foreground flex items-center gap-1 mt-1">
                              <MapPin className="w-3 h-3" />
                              {tutor.location}
                            </p>
                          )}
                        </div>
                      </div>

                      {tutor.bio && (
                        <p className="text-sm text-muted-foreground mb-4 line-clamp-2">
                          {tutor.bio}
                        </p>
                      )}

                      <div className="flex flex-wrap gap-1.5 mb-3">
                        {tutor.skills_offered?.slice(0, 3).map((skill) => (
                          <span
                            key={skill}
                            className="px-2 py-1 text-xs rounded-full bg-primary/10 text-primary"
                          >
                            {skill}
                          </span>
                        ))}
                        {tutor.skills_offered && tutor.skills_offered.length > 3 && (
                          <span className="px-2 py-1 text-xs rounded-full bg-muted text-muted-foreground">
                            +{tutor.skills_offered.length - 3}
                          </span>
                        )}
                      </div>

                      {/* Availability Slots - Clickable for instant booking */}
                      {tutor.availability && tutor.availability.length > 0 && (
                        <div className="mb-4 p-3 rounded-lg bg-teal/5 border border-teal/20">
                          <div className="flex items-center gap-1.5 text-xs font-medium text-teal mb-2">
                            <Clock className="w-3 h-3" />
                            Open Slots — Click to book instantly
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            {tutor.availability.slice(0, 4).map((slot) => (
                              <button
                                key={slot.id}
                                onClick={() => openSlotBooking(tutor, slot)}
                                className="px-2 py-1 text-xs rounded-md bg-teal/10 text-teal-foreground hover:bg-teal/20 transition-colors cursor-pointer"
                              >
                                {getDayName(slot.day_of_week)} {formatTime(slot.start_time)}
                              </button>
                            ))}
                            {tutor.availability.length > 4 && (
                              <span className="px-2 py-1 text-xs rounded-md bg-muted text-muted-foreground">
                                +{tutor.availability.length - 4} more
                              </span>
                            )}
                          </div>
                        </div>
                      )}

                      <div className="flex gap-2">
                        <Button
                          variant="hero"
                          size="sm"
                          className="flex-1"
                          onClick={() => openBooking(tutor)}
                        >
                          <CalendarIcon className="w-4 h-4 mr-1" />
                          Book
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          className="flex-1"
                          onClick={() => openMessage(tutor)}
                        >
                          <MessageCircle className="w-4 h-4 mr-1" />
                          Message
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </div>
          ) : (
            <div className="text-center py-12">
              <p className="text-muted-foreground mb-4">
                {searchQuery || skillFilter !== "all" || locationFilter !== "all"
                  ? "No tutors found matching your criteria"
                  : "No tutors available yet. Be the first to offer your skills!"}
              </p>
              <Button variant="outline" onClick={() => navigate("/profile")}>
                Become a Tutor
              </Button>
            </div>
          )}
        </motion.div>
      </main>

      {/* Booking Dialog */}
      <Dialog open={bookingOpen} onOpenChange={setBookingOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Book Session with {selectedTutor?.full_name}</DialogTitle>
            <DialogDescription>
              Select a skill and time to request a session
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 mt-4">
            <div className="space-y-2">
              <Label>Select Skill</Label>
              <Select
                value={bookingData.skill}
                onValueChange={(value) =>
                  setBookingData({ ...bookingData, skill: value })
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Choose a skill" />
                </SelectTrigger>
                <SelectContent>
                  {selectedTutor?.skills_offered?.map((skill) => (
                    <SelectItem key={skill} value={skill}>
                      {skill}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Date</Label>
              <Calendar
                mode="single"
                selected={bookingData.date}
                onSelect={(date) =>
                  date && setBookingData({ ...bookingData, date })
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
                  value={bookingData.startTime}
                  onChange={(e) =>
                    setBookingData({ ...bookingData, startTime: e.target.value })
                  }
                />
              </div>
              <div className="space-y-2">
                <Label>End Time</Label>
                <Input
                  type="time"
                  value={bookingData.endTime}
                  onChange={(e) =>
                    setBookingData({ ...bookingData, endTime: e.target.value })
                  }
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label>Location Type</Label>
              <Select
                value={bookingData.locationType}
                onValueChange={(value) =>
                  setBookingData({ ...bookingData, locationType: value })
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
                value={bookingData.notes}
                onChange={(e) =>
                  setBookingData({ ...bookingData, notes: e.target.value })
                }
              />
            </div>

            <Button variant="hero" className="w-full" onClick={handleBookSession}>
              Send Booking Request
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Message Dialog */}
      <Dialog open={messageOpen} onOpenChange={setMessageOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Message {selectedTutor?.full_name}</DialogTitle>
            <DialogDescription>
              Send a message to this tutor about their services
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 mt-4">
            <Textarea
              placeholder="Hi! I'm interested in learning..."
              value={messageText}
              onChange={(e) => setMessageText(e.target.value)}
              rows={5}
            />
            <div className="flex gap-3">
              <Button
                variant="outline"
                className="flex-1"
                onClick={() => setMessageOpen(false)}
              >
                Cancel
              </Button>
              <Button variant="hero" className="flex-1" onClick={handleSendMessage}>
                Send Message
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Instant Slot Booking Dialog */}
      <Dialog open={slotBookingOpen} onOpenChange={setSlotBookingOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Instant Book with {selectedTutor?.full_name}</DialogTitle>
            <DialogDescription>
              {selectedSlot && (
                <span className="block mt-1 text-teal font-medium">
                  {getDayName(selectedSlot.day_of_week)}, {format(getNextDateForDay(selectedSlot.day_of_week), "MMM d")} • {formatTime(selectedSlot.start_time)} - {formatTime(selectedSlot.end_time)}
                </span>
              )}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 mt-4">
            <div className="space-y-2">
              <Label>Select Skill</Label>
              <Select
                value={slotBookingData.skill}
                onValueChange={(value) =>
                  setSlotBookingData({ ...slotBookingData, skill: value })
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Choose a skill" />
                </SelectTrigger>
                <SelectContent>
                  {selectedTutor?.skills_offered?.map((skill) => (
                    <SelectItem key={skill} value={skill}>
                      {skill}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Location Type</Label>
              <Select
                value={slotBookingData.locationType}
                onValueChange={(value) =>
                  setSlotBookingData({ ...slotBookingData, locationType: value })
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
                value={slotBookingData.notes}
                onChange={(e) =>
                  setSlotBookingData({ ...slotBookingData, notes: e.target.value })
                }
              />
            </div>

            <Button variant="hero" className="w-full" onClick={handleInstantBook}>
              Book Instantly — No Approval Needed ⚡
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default FindTutors;