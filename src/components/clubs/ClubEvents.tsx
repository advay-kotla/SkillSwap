import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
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
import { Plus, Calendar, MapPin, Clock, Users, Check, X } from "lucide-react";
import { format } from "date-fns";

interface ClubEvent {
  id: string;
  title: string;
  description: string | null;
  event_date: string;
  start_time: string;
  end_time: string;
  location: string | null;
  event_type: string;
  max_attendees: number | null;
  creator_id: string;
  rsvp_count?: number;
  user_rsvp?: string | null;
}

interface ClubEventsProps {
  clubId: string;
}

const ClubEvents = ({ clubId }: ClubEventsProps) => {
  const { user } = useAuth();
  const [events, setEvents] = useState<ClubEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [showNewDialog, setShowNewDialog] = useState(false);
  const [creating, setCreating] = useState(false);
  const [newEvent, setNewEvent] = useState({
    title: "",
    description: "",
    event_date: "",
    start_time: "",
    end_time: "",
    location: "",
    event_type: "study_session",
    max_attendees: "",
  });

  useEffect(() => {
    fetchEvents();
  }, [clubId]);

  const fetchEvents = async () => {
    const { data } = await supabase
      .from("club_events")
      .select("*")
      .eq("club_id", clubId)
      .gte("event_date", new Date().toISOString().split("T")[0])
      .order("event_date", { ascending: true })
      .order("start_time", { ascending: true });

    if (data) {
      // Get RSVP counts and user RSVPs
      const eventsWithRsvps = await Promise.all(
        data.map(async (event) => {
          const { count } = await supabase
            .from("club_event_rsvps")
            .select("*", { count: "exact", head: true })
            .eq("event_id", event.id)
            .eq("status", "going");

          let userRsvp = null;
          if (user) {
            const { data: rsvp } = await supabase
              .from("club_event_rsvps")
              .select("status")
              .eq("event_id", event.id)
              .eq("user_id", user.id)
              .maybeSingle();
            userRsvp = rsvp?.status || null;
          }

          return {
            ...event,
            rsvp_count: count || 0,
            user_rsvp: userRsvp,
          };
        })
      );

      setEvents(eventsWithRsvps);
    }
    setLoading(false);
  };

  const createEvent = async () => {
    if (!user || !newEvent.title.trim() || !newEvent.event_date || !newEvent.start_time || !newEvent.end_time) {
      toast.error("Please fill in required fields");
      return;
    }

    setCreating(true);
    const { error } = await supabase.from("club_events").insert({
      club_id: clubId,
      creator_id: user.id,
      title: newEvent.title.trim(),
      description: newEvent.description.trim() || null,
      event_date: newEvent.event_date,
      start_time: newEvent.start_time,
      end_time: newEvent.end_time,
      location: newEvent.location.trim() || null,
      event_type: newEvent.event_type,
      max_attendees: newEvent.max_attendees ? parseInt(newEvent.max_attendees) : null,
    });

    if (error) {
      toast.error("Failed to create event");
    } else {
      toast.success("Event created!");
      setShowNewDialog(false);
      setNewEvent({
        title: "",
        description: "",
        event_date: "",
        start_time: "",
        end_time: "",
        location: "",
        event_type: "study_session",
        max_attendees: "",
      });
      fetchEvents();
      // Track activity
      await supabase.from("club_member_activity").insert({
        club_id: clubId,
        user_id: user.id,
        activity_type: "event_created",
        activity_data: { title: newEvent.title.trim() },
      });
    }
    setCreating(false);
  };

  const rsvp = async (eventId: string, status: string) => {
    if (!user) return;

    // Check if already has RSVP
    const { data: existing } = await supabase
      .from("club_event_rsvps")
      .select("id")
      .eq("event_id", eventId)
      .eq("user_id", user.id)
      .maybeSingle();

    if (existing) {
      // Update existing
      await supabase
        .from("club_event_rsvps")
        .update({ status })
        .eq("id", existing.id);
    } else {
      // Create new
      await supabase.from("club_event_rsvps").insert({
        event_id: eventId,
        user_id: user.id,
        status,
      });
    }

    fetchEvents();
    toast.success(status === "going" ? "You're going!" : "RSVP updated");
  };

  const getEventTypeLabel = (type: string) => {
    const labels: Record<string, string> = {
      study_session: "Study Session",
      workshop: "Workshop",
      meetup: "Meetup",
      general: "General",
    };
    return labels[type] || type;
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h3 className="text-lg font-semibold">Upcoming Events</h3>
        <Dialog open={showNewDialog} onOpenChange={setShowNewDialog}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="w-4 h-4 mr-2" />
              Create Event
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>Create Event</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 pt-4 max-h-[60vh] overflow-y-auto">
              <div className="space-y-2">
                <Label>Event Title *</Label>
                <Input
                  placeholder="e.g., Weekly Study Session"
                  value={newEvent.title}
                  onChange={(e) => setNewEvent({ ...newEvent, title: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label>Event Type</Label>
                <Select
                  value={newEvent.event_type}
                  onValueChange={(value) => setNewEvent({ ...newEvent, event_type: value })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="study_session">Study Session</SelectItem>
                    <SelectItem value="workshop">Workshop</SelectItem>
                    <SelectItem value="meetup">Meetup</SelectItem>
                    <SelectItem value="general">General</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label>Date *</Label>
                  <Input
                    type="date"
                    value={newEvent.event_date}
                    min={new Date().toISOString().split("T")[0]}
                    onChange={(e) => setNewEvent({ ...newEvent, event_date: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Start Time *</Label>
                  <Input
                    type="time"
                    value={newEvent.start_time}
                    onChange={(e) => setNewEvent({ ...newEvent, start_time: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label>End Time *</Label>
                  <Input
                    type="time"
                    value={newEvent.end_time}
                    onChange={(e) => setNewEvent({ ...newEvent, end_time: e.target.value })}
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label>Location</Label>
                <Input
                  placeholder="e.g., Online via Zoom, Library Room 101"
                  value={newEvent.location}
                  onChange={(e) => setNewEvent({ ...newEvent, location: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label>Max Attendees (optional)</Label>
                <Input
                  type="number"
                  min={1}
                  placeholder="Leave empty for unlimited"
                  value={newEvent.max_attendees}
                  onChange={(e) => setNewEvent({ ...newEvent, max_attendees: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label>Description</Label>
                <Textarea
                  placeholder="What will happen at this event?"
                  value={newEvent.description}
                  onChange={(e) => setNewEvent({ ...newEvent, description: e.target.value })}
                />
              </div>
              <Button onClick={createEvent} disabled={creating} className="w-full">
                {creating ? "Creating..." : "Create Event"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-12">
          <div className="animate-spin w-6 h-6 border-2 border-primary border-t-transparent rounded-full" />
        </div>
      ) : events.length === 0 ? (
        <Card className="text-center py-12">
          <CardContent>
            <Calendar className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
            <p className="text-muted-foreground">No upcoming events. Create one!</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid sm:grid-cols-2 gap-4">
          {events.map((event) => (
            <Card key={event.id} className="overflow-hidden">
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                  <div>
                    <Badge variant="secondary" className="mb-2">
                      {getEventTypeLabel(event.event_type)}
                    </Badge>
                    <CardTitle className="text-lg">{event.title}</CardTitle>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Calendar className="w-4 h-4" />
                  {format(new Date(event.event_date), "EEEE, MMMM d, yyyy")}
                </div>
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Clock className="w-4 h-4" />
                  {event.start_time.slice(0, 5)} - {event.end_time.slice(0, 5)}
                </div>
                {event.location && (
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <MapPin className="w-4 h-4" />
                    {event.location}
                  </div>
                )}
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Users className="w-4 h-4" />
                  {event.rsvp_count} going
                  {event.max_attendees && ` / ${event.max_attendees} max`}
                </div>
                {event.description && (
                  <p className="text-sm text-muted-foreground line-clamp-2">
                    {event.description}
                  </p>
                )}
                <div className="flex gap-2 pt-2">
                  <Button
                    size="sm"
                    variant={event.user_rsvp === "going" ? "default" : "outline"}
                    onClick={() => rsvp(event.id, "going")}
                    disabled={
                      event.max_attendees !== null &&
                      event.rsvp_count >= event.max_attendees &&
                      event.user_rsvp !== "going"
                    }
                  >
                    <Check className="w-4 h-4 mr-1" />
                    Going
                  </Button>
                  <Button
                    size="sm"
                    variant={event.user_rsvp === "not_going" ? "destructive" : "outline"}
                    onClick={() => rsvp(event.id, "not_going")}
                  >
                    <X className="w-4 h-4 mr-1" />
                    Can't Go
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};

export default ClubEvents;
