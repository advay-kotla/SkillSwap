import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Play } from "lucide-react";

interface DemoVideoDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const DemoVideoDialog = ({ open, onOpenChange }: DemoVideoDialogProps) => {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-4xl p-0 overflow-hidden bg-card border-border">
        <DialogHeader className="p-6 pb-0">
          <DialogTitle className="font-display text-xl">How SkillSwap Works</DialogTitle>
        </DialogHeader>
        <div className="p-6">
          <div className="aspect-video bg-muted rounded-xl overflow-hidden">
            <iframe
              className="w-full h-full"
              src="https://www.youtube.com/embed/46M1mtY2bCk?rel=0&modestbranding=1"
              title="SkillSwap Demo Video"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          </div>
          <div className="mt-6 grid grid-cols-3 gap-4 text-center">
            <div className="p-4 rounded-xl bg-muted/50">
              <div className="font-display text-2xl font-bold text-primary mb-1">1</div>
              <div className="text-sm text-muted-foreground">Create Profile</div>
            </div>
            <div className="p-4 rounded-xl bg-muted/50">
              <div className="font-display text-2xl font-bold text-secondary mb-1">2</div>
              <div className="text-sm text-muted-foreground">Find Tutors</div>
            </div>
            <div className="p-4 rounded-xl bg-muted/50">
              <div className="font-display text-2xl font-bold text-teal mb-1">3</div>
              <div className="text-sm text-muted-foreground">Start Learning</div>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default DemoVideoDialog;
