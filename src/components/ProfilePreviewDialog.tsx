import { useNavigate } from "react-router-dom";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Star, Clock, MapPin, Calendar, MessageCircle, Award } from "lucide-react";
import { toast } from "sonner";

interface ProfilePreviewDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  tutor: {
    name: string;
    skill: string;
    description: string;
    rating: number;
    sessions: number;
    avatar: string;
    location: string;
    available: boolean;
    tags: string[];
  } | null;
}

const ProfilePreviewDialog = ({ open, onOpenChange, tutor }: ProfilePreviewDialogProps) => {
  const navigate = useNavigate();

  if (!tutor) return null;

  const handleBookSession = () => {
    onOpenChange(false);
    navigate("/find-tutors");
    toast.info("Find this tutor to book a session!");
  };

  const handleSendMessage = () => {
    onOpenChange(false);
    navigate("/find-tutors");
    toast.info("Find this tutor to send a message!");
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg bg-card border-border">
        <DialogHeader>
          <DialogTitle className="font-display text-xl">Tutor Profile</DialogTitle>
          <DialogDescription>
            View tutor details and book a session
          </DialogDescription>
        </DialogHeader>
        
        <div className="space-y-6">
          {/* Profile Header */}
          <div className="flex items-start gap-4">
            <div className="relative">
              <div className="w-20 h-20 rounded-2xl overflow-hidden bg-muted">
                <img src={tutor.avatar} alt={tutor.name} className="w-full h-full object-cover" />
              </div>
              {tutor.available && (
                <div className="absolute -bottom-1 -right-1 w-5 h-5 bg-teal rounded-full border-2 border-card flex items-center justify-center">
                  <div className="w-2 h-2 bg-card rounded-full" />
                </div>
              )}
            </div>
            <div className="flex-1">
              <h3 className="font-display text-xl font-bold text-foreground">{tutor.name}</h3>
              <p className="text-primary font-medium">{tutor.skill}</p>
              <div className="flex items-center gap-3 mt-2">
                <div className="flex items-center gap-1">
                  <Star className="w-4 h-4 text-primary fill-primary" />
                  <span className="font-semibold text-foreground">{tutor.rating}</span>
                </div>
                <div className="flex items-center gap-1 text-muted-foreground text-sm">
                  <Clock className="w-4 h-4" />
                  <span>{tutor.sessions} sessions</span>
                </div>
                <div className="flex items-center gap-1 text-muted-foreground text-sm">
                  <MapPin className="w-4 h-4" />
                  <span>{tutor.location}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Description */}
          <div>
            <h4 className="font-semibold text-foreground mb-2">About</h4>
            <p className="text-muted-foreground">{tutor.description}</p>
          </div>

          {/* Tags */}
          <div>
            <h4 className="font-semibold text-foreground mb-2">Skills & Topics</h4>
            <div className="flex flex-wrap gap-2">
              {tutor.tags.map((tag) => (
                <span
                  key={tag}
                  className="px-3 py-1.5 rounded-full text-sm font-medium bg-primary/10 text-primary"
                >
                  {tag}
                </span>
              ))}
            </div>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-3 gap-3">
            <div className="p-3 rounded-xl bg-muted/50 text-center">
              <Award className="w-5 h-5 mx-auto mb-1 text-primary" />
              <div className="text-xs text-muted-foreground">Top Rated</div>
            </div>
            <div className="p-3 rounded-xl bg-muted/50 text-center">
              <Calendar className="w-5 h-5 mx-auto mb-1 text-secondary" />
              <div className="text-xs text-muted-foreground">Flexible Hours</div>
            </div>
            <div className="p-3 rounded-xl bg-muted/50 text-center">
              <MessageCircle className="w-5 h-5 mx-auto mb-1 text-teal" />
              <div className="text-xs text-muted-foreground">Quick Reply</div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex gap-3 pt-2">
            <Button variant="hero" className="flex-1" onClick={handleBookSession}>
              Book Session
            </Button>
            <Button variant="outline" className="flex-1" onClick={handleSendMessage}>
              Send Message
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default ProfilePreviewDialog;
