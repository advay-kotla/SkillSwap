import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Star } from "lucide-react";
import { toast } from "sonner";

interface ReviewDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  session: {
    id: string;
    tutor_id: string;
    student_id: string;
    skill: string;
    tutor_profile?: { full_name: string };
    student_profile?: { full_name: string };
  };
  currentUserId: string;
  onReviewSubmitted: () => void;
}

const ReviewDialog = ({
  open,
  onOpenChange,
  session,
  currentUserId,
  onReviewSubmitted,
}: ReviewDialogProps) => {
  const [rating, setRating] = useState(5);
  const [hoveredRating, setHoveredRating] = useState(0);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const revieweeId =
    session.tutor_id === currentUserId ? session.student_id : session.tutor_id;
  const revieweeName =
    session.tutor_id === currentUserId
      ? session.student_profile?.full_name
      : session.tutor_profile?.full_name;

  const handleSubmit = async () => {
    setSubmitting(true);

    const { error } = await supabase.from("reviews").insert({
      session_id: session.id,
      reviewer_id: currentUserId,
      reviewee_id: revieweeId,
      rating,
      comment: comment.trim() || null,
    });

    if (error) {
      if (error.message.includes("duplicate")) {
        toast.error("You've already reviewed this session");
      } else {
        toast.error("Failed to submit review");
      }
    } else {
      onReviewSubmitted();
    }

    setSubmitting(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Review Session</DialogTitle>
          <DialogDescription>
            Share your feedback about this session to help improve the community.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 mt-4">
          <div className="text-center">
            <p className="text-muted-foreground mb-2">
              How was your session on <strong>{session.skill}</strong> with{" "}
              <strong>{revieweeName}</strong>?
            </p>
          </div>

          <div className="space-y-2">
            <Label>Rating</Label>
            <div className="flex justify-center gap-2">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  className="p-1 transition-transform hover:scale-110"
                  onMouseEnter={() => setHoveredRating(star)}
                  onMouseLeave={() => setHoveredRating(0)}
                  onClick={() => setRating(star)}
                >
                  <Star
                    className={`w-8 h-8 transition-colors ${
                      star <= (hoveredRating || rating)
                        ? "text-primary fill-primary"
                        : "text-muted"
                    }`}
                  />
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="comment">Comment (Optional)</Label>
            <Textarea
              id="comment"
              placeholder="Share your experience..."
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              rows={4}
            />
          </div>

          <div className="flex gap-3">
            <Button
              variant="outline"
              className="flex-1"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button
              variant="hero"
              className="flex-1"
              onClick={handleSubmit}
              disabled={submitting}
            >
              {submitting ? "Submitting..." : "Submit Review"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default ReviewDialog;
