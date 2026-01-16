import { motion } from "framer-motion";
import {
  Footprints,
  BookOpen,
  GraduationCap,
  Presentation,
  Star,
  Crown,
  MessageSquare,
  Award,
  Users,
  Heart,
  Layers,
  Sparkles,
  LucideIcon,
} from "lucide-react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

const iconMap: Record<string, LucideIcon> = {
  footprints: Footprints,
  "book-open": BookOpen,
  "graduation-cap": GraduationCap,
  presentation: Presentation,
  star: Star,
  crown: Crown,
  "message-square": MessageSquare,
  award: Award,
  users: Users,
  heart: Heart,
  layers: Layers,
  sparkles: Sparkles,
};

interface Achievement {
  id: string;
  name: string;
  description: string;
  icon: string;
  badge_color: string;
  requirement_type: string;
  requirement_value: number;
}

interface AchievementBadgeProps {
  achievement: Achievement;
  earned?: boolean;
  earnedAt?: string;
  size?: "sm" | "md" | "lg";
  showTooltip?: boolean;
}

const AchievementBadge = ({
  achievement,
  earned = false,
  earnedAt,
  size = "md",
  showTooltip = true,
}: AchievementBadgeProps) => {
  const Icon = iconMap[achievement.icon] || Star;

  const sizeClasses = {
    sm: "w-10 h-10",
    md: "w-14 h-14",
    lg: "w-20 h-20",
  };

  const iconSizes = {
    sm: "w-5 h-5",
    md: "w-7 h-7",
    lg: "w-10 h-10",
  };

  const colorClasses: Record<string, string> = {
    primary: earned ? "bg-primary/20 text-primary border-primary/30" : "bg-muted text-muted-foreground border-border",
    secondary: earned ? "bg-secondary/20 text-secondary border-secondary/30" : "bg-muted text-muted-foreground border-border",
    accent: earned ? "bg-accent/20 text-accent border-accent/30" : "bg-muted text-muted-foreground border-border",
    teal: earned ? "bg-teal/20 text-teal border-teal/30" : "bg-muted text-muted-foreground border-border",
  };

  const badge = (
    <motion.div
      initial={{ scale: 0.9, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      whileHover={earned ? { scale: 1.1 } : undefined}
      className={`
        ${sizeClasses[size]} 
        ${colorClasses[achievement.badge_color] || colorClasses.primary}
        rounded-xl border-2 flex items-center justify-center transition-all
        ${earned ? "shadow-lg" : "opacity-40 grayscale"}
      `}
    >
      <Icon className={iconSizes[size]} />
    </motion.div>
  );

  if (!showTooltip) return badge;

  return (
    <Tooltip>
      <TooltipTrigger asChild>{badge}</TooltipTrigger>
      <TooltipContent side="top" className="max-w-xs">
        <div className="text-center">
          <p className="font-semibold">{achievement.name}</p>
          <p className="text-xs text-muted-foreground">{achievement.description}</p>
          {earned && earnedAt && (
            <p className="text-xs text-primary mt-1">
              Earned {new Date(earnedAt).toLocaleDateString()}
            </p>
          )}
          {!earned && (
            <p className="text-xs text-muted-foreground mt-1">Not yet earned</p>
          )}
        </div>
      </TooltipContent>
    </Tooltip>
  );
};

export default AchievementBadge;
