import { motion } from "framer-motion";
import { Star, Clock, MapPin, Sparkles, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";

interface SkillCardProps {
  name: string;
  skill: string;
  description: string;
  rating: number;
  sessions: number;
  avatar: string;
  location: string;
  available: boolean;
  tags: string[];
  index: number;
  onViewProfile?: () => void;
}

const SkillCard = ({
  name,
  skill,
  description,
  rating,
  sessions,
  avatar,
  location,
  available,
  tags,
  index,
  onViewProfile,
}: SkillCardProps) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 30, scale: 0.95 }}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ 
        duration: 0.5, 
        delay: index * 0.1,
        type: "spring",
        stiffness: 100
      }}
      viewport={{ once: true }}
      whileHover={{ 
        y: -8,
        transition: { duration: 0.2 }
      }}
      className="group gradient-card rounded-2xl p-6 border border-border hover:border-primary/30 transition-all duration-300 hover:shadow-xl relative overflow-hidden"
    >
      {/* Shimmer effect on hover */}
      <motion.div
        className="absolute inset-0 bg-gradient-to-r from-transparent via-primary/5 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000"
      />
      
      {/* Header */}
      <div className="flex items-start justify-between mb-4 relative">
        <div className="flex items-center gap-3">
          <motion.div 
            className="relative"
            whileHover={{ scale: 1.1, rotate: 5 }}
            transition={{ type: "spring", stiffness: 300 }}
          >
            <div className="w-14 h-14 rounded-xl overflow-hidden bg-muted ring-2 ring-transparent group-hover:ring-primary/20 transition-all">
              <img src={avatar} alt={name} className="w-full h-full object-cover" />
            </div>
            {available && (
              <motion.div 
                className="absolute -bottom-1 -right-1 w-4 h-4 bg-teal rounded-full border-2 border-card"
                animate={{ scale: [1, 1.2, 1] }}
                transition={{ duration: 2, repeat: Infinity }}
              />
            )}
            {/* XP indicator */}
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ delay: 0.5 + index * 0.1, type: "spring" }}
              className="absolute -top-2 -right-2 bg-primary text-primary-foreground text-[10px] font-bold px-1.5 py-0.5 rounded-full flex items-center gap-0.5"
            >
              <Zap className="w-2.5 h-2.5" />
              {Math.floor(sessions * 10)}
            </motion.div>
          </motion.div>
          <div>
            <h3 className="font-display font-semibold text-foreground group-hover:text-primary transition-colors">
              {name}
            </h3>
            <p className="text-sm text-primary font-medium flex items-center gap-1">
              <Sparkles className="w-3 h-3" />
              {skill}
            </p>
          </div>
        </div>
        <motion.div 
          className="flex items-center gap-1 px-2 py-1 rounded-lg bg-primary/10"
          whileHover={{ scale: 1.1 }}
          transition={{ type: "spring", stiffness: 400 }}
        >
          <motion.div
            animate={{ rotate: [0, 15, -15, 0] }}
            transition={{ duration: 2, repeat: Infinity, repeatDelay: 3 }}
          >
            <Star className="w-4 h-4 text-primary fill-primary" />
          </motion.div>
          <span className="text-sm font-semibold text-primary">{rating}</span>
        </motion.div>
      </div>

      {/* Description */}
      <p className="text-muted-foreground text-sm mb-4 line-clamp-2 relative">{description}</p>

      {/* Tags with stagger animation */}
      <div className="flex flex-wrap gap-2 mb-4">
        {tags.map((tag, tagIndex) => (
          <motion.span
            key={tag}
            initial={{ opacity: 0, scale: 0.8 }}
            whileInView={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.2 + tagIndex * 0.05 }}
            viewport={{ once: true }}
            whileHover={{ scale: 1.1, y: -2 }}
            className="px-3 py-1 rounded-full text-xs font-medium bg-muted text-muted-foreground hover:bg-primary/10 hover:text-primary transition-colors cursor-pointer"
          >
            {tag}
          </motion.span>
        ))}
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between pt-4 border-t border-border relative">
        <div className="flex items-center gap-4 text-sm text-muted-foreground">
          <motion.span 
            className="flex items-center gap-1 hover:text-primary transition-colors cursor-pointer"
            whileHover={{ scale: 1.05 }}
          >
            <Clock className="w-4 h-4" />
            {sessions} sessions
          </motion.span>
          <motion.span 
            className="flex items-center gap-1 hover:text-primary transition-colors cursor-pointer"
            whileHover={{ scale: 1.05 }}
          >
            <MapPin className="w-4 h-4" />
            {location}
          </motion.span>
        </div>
        <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
          <Button 
            variant="ghost" 
            size="sm" 
            className="group-hover:bg-primary group-hover:text-primary-foreground transition-all btn-game"
            onClick={onViewProfile}
          >
            View Profile
          </Button>
        </motion.div>
      </div>
    </motion.div>
  );
};

export default SkillCard;
