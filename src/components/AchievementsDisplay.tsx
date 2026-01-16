import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import AchievementBadge from "./AchievementBadge";
import { Trophy } from "lucide-react";

interface Achievement {
  id: string;
  name: string;
  description: string;
  icon: string;
  badge_color: string;
  requirement_type: string;
  requirement_value: number;
}

interface UserAchievement {
  achievement_id: string;
  earned_at: string;
}

interface AchievementsDisplayProps {
  userId: string;
  compact?: boolean;
}

const AchievementsDisplay = ({ userId, compact = false }: AchievementsDisplayProps) => {
  const [achievements, setAchievements] = useState<Achievement[]>([]);
  const [userAchievements, setUserAchievements] = useState<UserAchievement[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAchievements();
  }, [userId]);

  const fetchAchievements = async () => {
    const [{ data: allAchievements }, { data: earned }] = await Promise.all([
      supabase.from("achievements").select("*").order("requirement_value"),
      supabase.from("user_achievements").select("achievement_id, earned_at").eq("user_id", userId),
    ]);

    setAchievements(allAchievements || []);
    setUserAchievements(earned || []);
    setLoading(false);
  };

  const isEarned = (achievementId: string) =>
    userAchievements.some((ua) => ua.achievement_id === achievementId);

  const getEarnedAt = (achievementId: string) =>
    userAchievements.find((ua) => ua.achievement_id === achievementId)?.earned_at;

  const earnedCount = userAchievements.length;

  if (loading) {
    return (
      <Card className="gradient-card border-border">
        <CardContent className="py-8 flex items-center justify-center">
          <div className="animate-spin w-6 h-6 border-4 border-primary border-t-transparent rounded-full" />
        </CardContent>
      </Card>
    );
  }

  if (compact) {
    const earnedAchievements = achievements.filter((a) => isEarned(a.id));
    return (
      <div className="flex items-center gap-2">
        {earnedAchievements.slice(0, 5).map((achievement) => (
          <AchievementBadge
            key={achievement.id}
            achievement={achievement}
            earned
            earnedAt={getEarnedAt(achievement.id)}
            size="sm"
          />
        ))}
        {earnedAchievements.length > 5 && (
          <Badge variant="secondary" className="text-xs">
            +{earnedAchievements.length - 5} more
          </Badge>
        )}
        {earnedAchievements.length === 0 && (
          <span className="text-sm text-muted-foreground">No achievements yet</span>
        )}
      </div>
    );
  }

  return (
    <Card className="gradient-card border-border">
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <span className="flex items-center gap-2">
            <Trophy className="w-5 h-5 text-primary" />
            Achievements
          </span>
          <Badge variant="secondary">
            {earnedCount} / {achievements.length}
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-4 sm:grid-cols-6 gap-4">
          {achievements.map((achievement, index) => (
            <motion.div
              key={achievement.id}
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: index * 0.05 }}
            >
              <AchievementBadge
                achievement={achievement}
                earned={isEarned(achievement.id)}
                earnedAt={getEarnedAt(achievement.id)}
              />
            </motion.div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
};

export default AchievementsDisplay;
