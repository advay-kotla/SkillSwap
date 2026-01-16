import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { Calendar, Download, ExternalLink, Upload, Link, School } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

interface CalendarExportProps {
  userId: string;
}

const CalendarExport = ({ userId }: CalendarExportProps) => {
  const [exporting, setExporting] = useState(false);

  const generateICS = async () => {
    setExporting(true);

    // Fetch user's sessions
    const { data: sessions } = await supabase
      .from("sessions")
      .select(`
        *,
        tutor:profiles!sessions_tutor_id_fkey(full_name),
        student:profiles!sessions_student_id_fkey(full_name)
      `)
      .or(`tutor_id.eq.${userId},student_id.eq.${userId}`)
      .in("status", ["confirmed", "pending"]);

    if (!sessions || sessions.length === 0) {
      toast.error("No sessions to export");
      setExporting(false);
      return;
    }

    // Generate ICS content
    const icsEvents = sessions.map((session) => {
      const isTutor = session.tutor_id === userId;
      const otherPerson = isTutor 
        ? (session.student as { full_name: string })?.full_name 
        : (session.tutor as { full_name: string })?.full_name;
      
      const startDate = new Date(`${session.session_date}T${session.start_time}`);
      const endDate = new Date(`${session.session_date}T${session.end_time}`);

      const formatDate = (date: Date) => {
        return date.toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
      };

      return `BEGIN:VEVENT
UID:${session.id}@skillswap
DTSTART:${formatDate(startDate)}
DTEND:${formatDate(endDate)}
SUMMARY:SkillSwap: ${session.skill} ${isTutor ? "Teaching" : "Learning"} Session
DESCRIPTION:${isTutor ? "Teaching" : "Learning"} ${session.skill} with ${otherPerson}\\nStatus: ${session.status}\\nType: ${session.location_type}
LOCATION:${session.location_type === "remote" ? "Online" : "In-person"}
STATUS:${session.status === "confirmed" ? "CONFIRMED" : "TENTATIVE"}
END:VEVENT`;
    });

    const icsContent = `BEGIN:VCALENDAR
VERSION:2.0
PRODID:-//SkillSwap//Calendar Export//EN
CALSCALE:GREGORIAN
METHOD:PUBLISH
X-WR-CALNAME:SkillSwap Sessions
${icsEvents.join("\n")}
END:VCALENDAR`;

    // Download the file
    const blob = new Blob([icsContent], { type: "text/calendar;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "skillswap-sessions.ics";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    toast.success("Calendar exported!");
    setExporting(false);
  };

  const generateGoogleCalendarUrl = async () => {
    // Fetch next upcoming session
    const { data: sessions } = await supabase
      .from("sessions")
      .select(`
        *,
        tutor:profiles!sessions_tutor_id_fkey(full_name),
        student:profiles!sessions_student_id_fkey(full_name)
      `)
      .or(`tutor_id.eq.${userId},student_id.eq.${userId}`)
      .eq("status", "confirmed")
      .gte("session_date", new Date().toISOString().split("T")[0])
      .order("session_date")
      .limit(1)
      .single();

    if (!sessions) {
      toast.error("No upcoming sessions to add");
      return;
    }

    const isTutor = sessions.tutor_id === userId;
    const otherPerson = isTutor 
      ? (sessions.student as { full_name: string })?.full_name 
      : (sessions.tutor as { full_name: string })?.full_name;

    const startDate = new Date(`${sessions.session_date}T${sessions.start_time}`);
    const endDate = new Date(`${sessions.session_date}T${sessions.end_time}`);

    const formatForGoogle = (date: Date) => {
      return date.toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
    };

    const params = new URLSearchParams({
      action: "TEMPLATE",
      text: `SkillSwap: ${sessions.skill} ${isTutor ? "Teaching" : "Learning"} Session`,
      dates: `${formatForGoogle(startDate)}/${formatForGoogle(endDate)}`,
      details: `${isTutor ? "Teaching" : "Learning"} ${sessions.skill} with ${otherPerson}`,
      location: sessions.location_type === "remote" ? "Online" : "In-person",
    });

    window.open(`https://calendar.google.com/calendar/render?${params}`, "_blank");
  };

  const [calendarUrl, setCalendarUrl] = useState("");
  const [importing, setImporting] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);

  const importFromUrl = async () => {
    if (!calendarUrl.trim()) {
      toast.error("Please enter a calendar URL");
      return;
    }

    setImporting(true);
    try {
      // Parse iCal URL and save events
      const response = await fetch(calendarUrl);
      if (!response.ok) throw new Error("Failed to fetch calendar");
      
      const icsData = await response.text();
      const events = parseICSEvents(icsData);
      
      // Save events to calendar_events table
      for (const event of events) {
        await supabase.from("calendar_events").insert({
          user_id: userId,
          title: event.title,
          description: event.description,
          event_date: event.date,
          start_time: event.startTime,
          end_time: event.endTime,
          event_type: "school",
        });
      }

      toast.success(`Imported ${events.length} events from school calendar!`);
      setCalendarUrl("");
      setDialogOpen(false);
    } catch (error) {
      toast.error("Failed to import calendar. Check the URL and try again.");
    } finally {
      setImporting(false);
    }
  };

  const parseICSEvents = (icsData: string) => {
    const events: Array<{
      title: string;
      description: string;
      date: string;
      startTime: string;
      endTime: string;
    }> = [];

    const eventBlocks = icsData.split("BEGIN:VEVENT");
    for (let i = 1; i < eventBlocks.length; i++) {
      const block = eventBlocks[i];
      const endIndex = block.indexOf("END:VEVENT");
      if (endIndex === -1) continue;

      const eventData = block.substring(0, endIndex);
      
      const getField = (field: string) => {
        const regex = new RegExp(`${field}[^:]*:(.+)`, "i");
        const match = eventData.match(regex);
        return match ? match[1].trim() : "";
      };

      const dtStart = getField("DTSTART");
      const dtEnd = getField("DTEND");
      
      if (dtStart) {
        const parseDateTime = (dt: string) => {
          // Handle both date-only and datetime formats
          if (dt.length === 8) {
            return { date: `${dt.slice(0,4)}-${dt.slice(4,6)}-${dt.slice(6,8)}`, time: "09:00:00" };
          }
          const datePart = dt.slice(0, 8);
          const timePart = dt.slice(9, 15);
          return {
            date: `${datePart.slice(0,4)}-${datePart.slice(4,6)}-${datePart.slice(6,8)}`,
            time: `${timePart.slice(0,2)}:${timePart.slice(2,4)}:${timePart.slice(4,6)}`
          };
        };

        const start = parseDateTime(dtStart);
        const end = dtEnd ? parseDateTime(dtEnd) : { date: start.date, time: "10:00:00" };

        events.push({
          title: getField("SUMMARY") || "School Event",
          description: getField("DESCRIPTION") || "",
          date: start.date,
          startTime: start.time,
          endTime: end.time,
        });
      }
    }

    return events.slice(0, 50); // Limit to 50 events
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setImporting(true);
    try {
      const text = await file.text();
      const events = parseICSEvents(text);

      for (const event of events) {
        await supabase.from("calendar_events").insert({
          user_id: userId,
          title: event.title,
          description: event.description,
          event_date: event.date,
          start_time: event.startTime,
          end_time: event.endTime,
          event_type: "school",
        });
      }

      toast.success(`Imported ${events.length} events from calendar file!`);
      setDialogOpen(false);
    } catch (error) {
      toast.error("Failed to parse calendar file");
    } finally {
      setImporting(false);
    }
  };

  const schoolCalendarUrls = [
    { name: "Google Classroom", url: "https://calendar.google.com/calendar/ical/", placeholder: "Paste your Google Calendar iCal URL" },
    { name: "Canvas LMS", url: "From Canvas: Calendar → Calendar Feed", placeholder: "Paste your Canvas calendar feed URL" },
    { name: "Blackboard", url: "From Blackboard: Calendar → Get External Calendar Link", placeholder: "Paste your Blackboard calendar URL" },
    { name: "Schoology", url: "From Schoology: Calendar → iCal Feed", placeholder: "Paste your Schoology iCal feed URL" },
  ];

  return (
    <Card className="gradient-card border-border">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Calendar className="w-5 h-5 text-primary" />
          Calendar Integration
        </CardTitle>
        <CardDescription>
          Sync your sessions with your school or personal calendar
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Export Section */}
        <div className="space-y-3">
          <h4 className="text-sm font-medium flex items-center gap-2">
            <Download className="w-4 h-4" />
            Export Sessions
          </h4>
          <div className="grid gap-2 pl-6">
            <Button
              variant="outline"
              onClick={generateICS}
              disabled={exporting}
              className="justify-start"
              size="sm"
            >
              <Download className="w-4 h-4 mr-2" />
              {exporting ? "Exporting..." : "Download .ics File"}
            </Button>
            <Button
              variant="outline"
              onClick={generateGoogleCalendarUrl}
              className="justify-start"
              size="sm"
            >
              <ExternalLink className="w-4 h-4 mr-2" />
              Add to Google Calendar
            </Button>
          </div>
        </div>

        {/* Import Section */}
        <div className="space-y-3 pt-2 border-t border-border">
          <h4 className="text-sm font-medium flex items-center gap-2">
            <School className="w-4 h-4" />
            Import School Calendar
          </h4>
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button variant="outline" className="justify-start w-full" size="sm">
                <Upload className="w-4 h-4 mr-2" />
                Import School Calendar
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-md">
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  <School className="w-5 h-5" />
                  Import School Calendar
                </DialogTitle>
                <DialogDescription>
                  Sync your school schedule with SkillSwap to avoid booking conflicts
                </DialogDescription>
              </DialogHeader>
              
              <Tabs defaultValue="url" className="mt-4">
                <TabsList className="grid w-full grid-cols-2">
                  <TabsTrigger value="url">
                    <Link className="w-4 h-4 mr-2" />
                    From URL
                  </TabsTrigger>
                  <TabsTrigger value="file">
                    <Upload className="w-4 h-4 mr-2" />
                    Upload File
                  </TabsTrigger>
                </TabsList>
                
                <TabsContent value="url" className="space-y-4 mt-4">
                  <div className="space-y-2">
                    <Label>Calendar Feed URL</Label>
                    <Input
                      placeholder="https://calendar.google.com/calendar/ical/..."
                      value={calendarUrl}
                      onChange={(e) => setCalendarUrl(e.target.value)}
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label className="text-xs text-muted-foreground">Where to find your calendar URL:</Label>
                    <div className="grid gap-1 text-xs">
                      {schoolCalendarUrls.map((cal) => (
                        <div key={cal.name} className="flex items-start gap-2 p-2 rounded bg-muted/50">
                          <span className="font-medium">{cal.name}:</span>
                          <span className="text-muted-foreground">{cal.url}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                  
                  <Button
                    onClick={importFromUrl}
                    disabled={importing || !calendarUrl}
                    className="w-full"
                  >
                    {importing ? "Importing..." : "Import Calendar"}
                  </Button>
                </TabsContent>
                
                <TabsContent value="file" className="space-y-4 mt-4">
                  <div className="space-y-2">
                    <Label>Upload .ics File</Label>
                    <Input
                      type="file"
                      accept=".ics,.ical"
                      onChange={handleFileUpload}
                      disabled={importing}
                    />
                    <p className="text-xs text-muted-foreground">
                      Export your school calendar as an .ics file and upload it here
                    </p>
                  </div>
                </TabsContent>
              </Tabs>
            </DialogContent>
          </Dialog>
          <p className="text-xs text-muted-foreground pl-6">
            Import from Google Classroom, Canvas, Blackboard, or Schoology
          </p>
        </div>
      </CardContent>
    </Card>
  );
};

export default CalendarExport;
