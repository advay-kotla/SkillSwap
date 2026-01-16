import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Zap, TrendingUp } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

interface XpData {
  currentXp: number;
  level: number;
  xpForCurrentLevel: number;
  xpForNextLevel: number;
  progress: number;
}

const calculateXpData = (totalXp: number): XpData => {
  // XP formula: each level requires level * 100 XP
  // Level 1: 100 XP, Level 2: 200 XP, Level 3: 300 XP, etc.
  let level = 1;
  let xpRemaining = totalXp;
  let xpForCurrentLevel = 0;
  
  while (xpRemaining >= level * 100) {
    xpRemaining -= level * 100;
    level++;
  }
  
  xpForCurrentLevel = xpRemaining;
  const xpForNextLevel = level * 100;
  const progress = (xpForCurrentLevel / xpForNextLevel) * 100;
  
  return {
    currentXp: totalXp,
    level,
    xpForCurrentLevel,
    xpForNextLevel,
    progress,
  };
};

const XpProgressBar = () => {
  const { user } = useAuth();
  const [xpData, setXpData] = useState<XpData>({
    currentXp: 0,
    level: 1,
    xpForCurrentLevel: 0,
    xpForNextLevel: 100,
    progress: 0,
  });
  const [isAnimating, setIsAnimating] = useState(false);
  const [showLevelUp, setShowLevelUp] = useState(false);
  const [previousLevel, setPreviousLevel] = useState(1);

  useEffect(() => {
    if (!user) return;

    const calculateTotalXp = async () => {
      // Calculate XP from completed sessions (50 XP each)
      const { count: sessionCount } = await supabase
        .from("sessions")
        .select("*", { count: "exact", head: true })
        .or(`tutor_id.eq.${user.id},student_id.eq.${user.id}`)
        .eq("status", "completed");

      // Calculate XP from reviews given (10 XP each)
      const { count: reviewCount } = await supabase
        .from("reviews")
        .select("*", { count: "exact", head: true })
        .eq("reviewer_id", user.id);

      // Calculate XP from achievements earned (varies)
      const { data: achievements } = await supabase
        .from("user_achievements")
        .select("achievement_id")
        .eq("user_id", user.id);

      const achievementXp = (achievements?.length || 0) * 25;
      
      const totalXp = 
        (sessionCount || 0) * 50 + 
        (reviewCount || 0) * 10 + 
        achievementXp;

      const newXpData = calculateXpData(totalXp);
      
      // Check for level up
      if (newXpData.level > previousLevel && previousLevel > 0) {
        setShowLevelUp(true);
        setTimeout(() => setShowLevelUp(false), 3000);
      }
      
      setPreviousLevel(newXpData.level);
      setXpData(newXpData);
      setIsAnimating(true);
    };

    calculateTotalXp();

    // Subscribe to session changes
    const sessionsChannel = supabase
      .channel("xp-sessions")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "sessions",
        },
        () => calculateTotalXp()
      )
      .subscribe();

    // Subscribe to review changes
    const reviewsChannel = supabase
      .channel("xp-reviews")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "reviews",
        },
        () => calculateTotalXp()
      )
      .subscribe();

    // Subscribe to achievement changes
    const achievementsChannel = supabase
      .channel("xp-achievements")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "user_achievements",
        },
        () => calculateTotalXp()
      )
      .subscribe();

    return () => {
      supabase.removeChannel(sessionsChannel);
      supabase.removeChannel(reviewsChannel);
      supabase.removeChannel(achievementsChannel);
    };
  }, [user, previousLevel]);

  if (!user) return null;

  return (
    <div className="relative">
      <Tooltip>
        <TooltipTrigger asChild>
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="flex items-center gap-2 bg-muted/50 backdrop-blur-sm rounded-full px-3 py-1.5 border border-border/50 cursor-pointer hover:bg-muted/70 transition-colors"
          >
            {/* Level Badge */}
            <motion.div
              className="relative flex items-center justify-center"
              animate={showLevelUp ? { scale: [1, 1.3, 1], rotate: [0, 10, -10, 0] } : {}}
              transition={{ duration: 0.5 }}
            >
              <div className="w-7 h-7 rounded-full gradient-primary flex items-center justify-center shadow-glow relative overflow-hidden">
                <motion.div
                  className="absolute inset-0 bg-gradient-to-r from-transparent via-white/30 to-transparent"
                  animate={{ x: ["-100%", "200%"] }}
                  transition={{ duration: 2, repeat: Infinity, repeatDelay: 3 }}
                />
                <span className="text-xs font-bold text-primary-foreground relative z-10">
                  {xpData.level}
                </span>
              </div>
              
              {/* Pulse ring on level */}
              <motion.div
                className="absolute inset-0 rounded-full border-2 border-primary"
                animate={{ scale: [1, 1.5], opacity: [0.5, 0] }}
                transition={{ duration: 1.5, repeat: Infinity }}
              />
            </motion.div>

            {/* XP Progress Bar */}
            <div className="hidden sm:flex items-center gap-2">
              <div className="relative w-20 h-2 bg-muted rounded-full overflow-hidden">
                {/* Animated background shimmer */}
                <motion.div
                  className="absolute inset-0 bg-gradient-to-r from-transparent via-primary/20 to-transparent"
                  animate={{ x: ["-100%", "200%"] }}
                  transition={{ duration: 3, repeat: Infinity, ease: "linear" }}
                />
                
                {/* Progress fill */}
                <motion.div
                  className="h-full bg-gradient-to-r from-primary via-primary to-accent rounded-full relative overflow-hidden"
                  initial={{ width: 0 }}
                  animate={{ width: `${xpData.progress}%` }}
                  transition={{ duration: 1, ease: "easeOut", delay: 0.2 }}
                >
                  {/* Shine effect on progress */}
                  <motion.div
                    className="absolute inset-0 bg-gradient-to-r from-transparent via-white/40 to-transparent"
                    animate={{ x: ["-100%", "200%"] }}
                    transition={{ duration: 1.5, repeat: Infinity, repeatDelay: 2 }}
                  />
                </motion.div>
                
                {/* Sparkle particles */}
                {isAnimating && (
                  <>
                    <motion.div
                      className="absolute top-0 w-1 h-1 bg-primary rounded-full"
                      style={{ left: `${xpData.progress}%` }}
                      animate={{ 
                        y: [-2, -8, -2],
                        opacity: [0, 1, 0],
                        scale: [0.5, 1, 0.5]
                      }}
                      transition={{ duration: 1, repeat: Infinity, repeatDelay: 1 }}
                    />
                    <motion.div
                      className="absolute bottom-0 w-1 h-1 bg-accent rounded-full"
                      style={{ left: `${xpData.progress - 5}%` }}
                      animate={{ 
                        y: [2, 8, 2],
                        opacity: [0, 1, 0],
                        scale: [0.5, 1, 0.5]
                      }}
                      transition={{ duration: 1.2, repeat: Infinity, repeatDelay: 1.5 }}
                    />
                  </>
                )}
              </div>
              
              {/* XP Text */}
              <div className="flex items-center gap-1 text-xs text-muted-foreground">
                <Zap className="w-3 h-3 text-primary" />
                <span className="font-medium tabular-nums">
                  {xpData.xpForCurrentLevel}
                </span>
                <span className="text-muted-foreground/60">/</span>
                <span className="tabular-nums">{xpData.xpForNextLevel}</span>
              </div>
            </div>

            {/* Mobile: Just show XP count */}
            <div className="sm:hidden flex items-center gap-1 text-xs">
              <Zap className="w-3 h-3 text-primary" />
              <span className="font-medium text-foreground">{xpData.currentXp}</span>
            </div>
          </motion.div>
        </TooltipTrigger>
        <TooltipContent side="bottom" className="p-3">
          <div className="space-y-2">
            <div className="flex items-center gap-2 font-semibold">
              <TrendingUp className="w-4 h-4 text-primary" />
              Level {xpData.level} Progress
            </div>
            <div className="text-sm text-muted-foreground">
              <p>{xpData.xpForCurrentLevel} / {xpData.xpForNextLevel} XP to next level</p>
              <p className="text-xs mt-1">Total XP: {xpData.currentXp}</p>
            </div>
            <div className="text-xs text-muted-foreground/80 border-t border-border pt-2 mt-2">
              <p>🎓 Complete sessions: +50 XP</p>
              <p>⭐ Leave reviews: +10 XP</p>
              <p>🏆 Earn achievements: +25 XP</p>
            </div>
          </div>
        </TooltipContent>
      </Tooltip>

      {/* Level Up Animation */}
      <AnimatePresence>
        {showLevelUp && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.8 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.8 }}
            className="absolute top-full left-1/2 -translate-x-1/2 mt-2 z-50"
          >
            <div className="bg-gradient-to-r from-primary to-accent text-primary-foreground px-4 py-2 rounded-xl shadow-glow whitespace-nowrap font-bold text-sm flex items-center gap-2">
              <motion.span
                animate={{ rotate: [0, 15, -15, 0] }}
                transition={{ duration: 0.5, repeat: 3 }}
              >
                🎉
              </motion.span>
              Level Up! You're now Level {xpData.level}
              <motion.span
                animate={{ rotate: [0, -15, 15, 0] }}
                transition={{ duration: 0.5, repeat: 3 }}
              >
                🎉
              </motion.span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default XpProgressBar;
