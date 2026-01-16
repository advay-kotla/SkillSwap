import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { Plus, Trash2, Clock } from "lucide-react";

interface AvailabilitySlot {
  id: string;
  day_of_week: number;
  start_time: string;
  end_time: string;
  is_recurring: boolean;
}

interface AvailabilityManagerProps {
  userId: string;
}

const DAYS = [
  { value: 0, label: "Sunday" },
  { value: 1, label: "Monday" },
  { value: 2, label: "Tuesday" },
  { value: 3, label: "Wednesday" },
  { value: 4, label: "Thursday" },
  { value: 5, label: "Friday" },
  { value: 6, label: "Saturday" },
];

const TIME_OPTIONS = [
  "08:00", "08:30", "09:00", "09:30", "10:00", "10:30",
  "11:00", "11:30", "12:00", "12:30", "13:00", "13:30",
  "14:00", "14:30", "15:00", "15:30", "16:00", "16:30",
  "17:00", "17:30", "18:00", "18:30", "19:00", "19:30",
  "20:00", "20:30", "21:00",
];

const AvailabilityManager = ({ userId }: AvailabilityManagerProps) => {
  const [slots, setSlots] = useState<AvailabilitySlot[]>([]);
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);
  const [newSlot, setNewSlot] = useState({
    day_of_week: 1,
    start_time: "09:00",
    end_time: "10:00",
  });

  useEffect(() => {
    fetchAvailability();
  }, [userId]);

  const fetchAvailability = async () => {
    const { data, error } = await supabase
      .from("tutor_availability")
      .select("*")
      .eq("tutor_id", userId)
      .order("day_of_week")
      .order("start_time");

    if (error) {
      toast.error("Failed to load availability");
    } else {
      setSlots(data || []);
    }
    setLoading(false);
  };

  const addSlot = async () => {
    if (newSlot.start_time >= newSlot.end_time) {
      toast.error("End time must be after start time");
      return;
    }

    setAdding(true);
    const { error } = await supabase.from("tutor_availability").insert({
      tutor_id: userId,
      day_of_week: newSlot.day_of_week,
      start_time: newSlot.start_time,
      end_time: newSlot.end_time,
      is_recurring: true,
    });

    if (error) {
      toast.error("Failed to add availability slot");
    } else {
      toast.success("Availability added!");
      fetchAvailability();
    }
    setAdding(false);
  };

  const deleteSlot = async (id: string) => {
    const { error } = await supabase
      .from("tutor_availability")
      .delete()
      .eq("id", id);

    if (error) {
      toast.error("Failed to delete slot");
    } else {
      toast.success("Slot removed");
      setSlots((prev) => prev.filter((s) => s.id !== id));
    }
  };

  const formatTime = (time: string) => {
    const [hours, minutes] = time.split(":");
    const hour = parseInt(hours);
    const ampm = hour >= 12 ? "PM" : "AM";
    const displayHour = hour % 12 || 12;
    return `${displayHour}:${minutes} ${ampm}`;
  };

  const groupedSlots = DAYS.map((day) => ({
    ...day,
    slots: slots.filter((s) => s.day_of_week === day.value),
  }));

  if (loading) {
    return (
      <Card className="gradient-card border-border">
        <CardContent className="py-8 flex items-center justify-center">
          <div className="animate-spin w-6 h-6 border-4 border-primary border-t-transparent rounded-full" />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="gradient-card border-border">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Clock className="w-5 h-5 text-primary" />
          Teaching Availability
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Add New Slot */}
        <div className="bg-muted/50 rounded-xl p-4 space-y-4">
          <Label className="text-sm font-medium">Add Available Time Slot</Label>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <Select
              value={newSlot.day_of_week.toString()}
              onValueChange={(v) => setNewSlot({ ...newSlot, day_of_week: parseInt(v) })}
            >
              <SelectTrigger>
                <SelectValue placeholder="Day" />
              </SelectTrigger>
              <SelectContent>
                {DAYS.map((day) => (
                  <SelectItem key={day.value} value={day.value.toString()}>
                    {day.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select
              value={newSlot.start_time}
              onValueChange={(v) => setNewSlot({ ...newSlot, start_time: v })}
            >
              <SelectTrigger>
                <SelectValue placeholder="Start" />
              </SelectTrigger>
              <SelectContent>
                {TIME_OPTIONS.map((time) => (
                  <SelectItem key={time} value={time}>
                    {formatTime(time)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select
              value={newSlot.end_time}
              onValueChange={(v) => setNewSlot({ ...newSlot, end_time: v })}
            >
              <SelectTrigger>
                <SelectValue placeholder="End" />
              </SelectTrigger>
              <SelectContent>
                {TIME_OPTIONS.map((time) => (
                  <SelectItem key={time} value={time}>
                    {formatTime(time)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Button onClick={addSlot} disabled={adding} className="w-full">
              <Plus className="w-4 h-4 mr-2" />
              Add
            </Button>
          </div>
        </div>

        {/* Existing Slots */}
        <div className="space-y-4">
          <Label className="text-sm font-medium">Your Schedule</Label>
          {slots.length === 0 ? (
            <p className="text-muted-foreground text-sm text-center py-4">
              No availability set. Add time slots when you're free to teach!
            </p>
          ) : (
            <div className="space-y-3">
              {groupedSlots
                .filter((day) => day.slots.length > 0)
                .map((day) => (
                  <motion.div
                    key={day.value}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="bg-card rounded-xl border border-border p-4"
                  >
                    <h4 className="font-medium text-foreground mb-3">{day.label}</h4>
                    <div className="flex flex-wrap gap-2">
                      {day.slots.map((slot) => (
                        <div
                          key={slot.id}
                          className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-primary/10 text-primary text-sm group"
                        >
                          <span>
                            {formatTime(slot.start_time)} - {formatTime(slot.end_time)}
                          </span>
                          <button
                            onClick={() => deleteSlot(slot.id)}
                            className="opacity-0 group-hover:opacity-100 hover:bg-destructive/20 rounded-full p-0.5 transition-opacity"
                          >
                            <Trash2 className="w-3 h-3 text-destructive" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </motion.div>
                ))}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
};

export default AvailabilityManager;
