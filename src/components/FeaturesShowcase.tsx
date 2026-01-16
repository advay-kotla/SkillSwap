import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import {
  Trophy,
  Users,
  Calendar,
  Shield,
  Clock,
  Star,
  MessageSquare,
  ArrowRight,
  Sparkles,
} from "lucide-react";
import { FloatingParticles } from "@/components/ui/particles";

const features = [
  {
    icon: Trophy,
    title: "Gamified Achievements",
    description: "Earn badges as you learn and teach. Track your progress and unlock rewards for completing sessions, giving reviews, and joining clubs.",
    color: "primary",
    link: "/profile",
    xp: "+500 XP",
  },
  {
    icon: Users,
    title: "Study Clubs",
    description: "Join or create study groups focused on specific skills. Learn together with students who share your interests.",
    color: "secondary",
    link: "/clubs",
    xp: "+300 XP",
  },
  {
    icon: Calendar,
    title: "Calendar Sync",
    description: "Export your sessions to Apple Calendar, Google Calendar, or Outlook. Never miss a tutoring session again.",
    color: "accent",
    link: "/profile",
    xp: "+150 XP",
  },
  {
    icon: Shield,
    title: "Privacy Controls",
    description: "Enhanced privacy settings for all users, with automatic protections for students under 18.",
    color: "teal",
    link: "/profile",
    xp: "+200 XP",
  },
  {
    icon: Clock,
    title: "Flexible Scheduling",
    description: "Set your availability for teaching and book sessions that fit your schedule.",
    color: "primary",
    link: "/profile",
    xp: "+250 XP",
  },
  {
    icon: MessageSquare,
    title: "Direct Messaging",
    description: "Chat with tutors and students to discuss sessions, ask questions, and coordinate meetups.",
    color: "secondary",
    link: "/dashboard",
    xp: "+100 XP",
  },
];

const FeaturesShowcase = () => {
  const navigate = useNavigate();

  return (
    <section className="py-20 lg:py-32 bg-muted/30 relative overflow-hidden">
      {/* Floating Particles */}
      <FloatingParticles count={12} />
      
      {/* Background Elements */}
      <div className="absolute inset-0 overflow-hidden">
        <motion.div 
          className="absolute top-1/4 -left-1/4 w-96 h-96 bg-secondary/5 rounded-full blur-3xl"
          animate={{ 
            x: [0, 50, 0],
            y: [0, 30, 0],
          }}
          transition={{ duration: 10, repeat: Infinity, ease: "easeInOut" }}
        />
        <motion.div 
          className="absolute bottom-1/4 -right-1/4 w-96 h-96 bg-accent/5 rounded-full blur-3xl"
          animate={{ 
            x: [0, -50, 0],
            y: [0, -30, 0],
          }}
          transition={{ duration: 12, repeat: Infinity, ease: "easeInOut" }}
        />
      </div>

      <div className="container mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          viewport={{ once: true }}
          className="text-center max-w-3xl mx-auto mb-16"
        >
          <motion.span 
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-secondary/10 text-secondary text-sm font-semibold mb-4"
            whileHover={{ scale: 1.05 }}
          >
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 4, repeat: Infinity, ease: "linear" }}
            >
              <Sparkles className="w-4 h-4" />
            </motion.div>
            Platform Features
          </motion.span>
          <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold text-foreground mb-4">
            Everything You Need to{" "}
            <span className="text-gradient">Succeed</span>
          </h2>
          <p className="text-lg text-muted-foreground">
            SkillSwap comes packed with features designed to make learning and teaching easier, safer, and more rewarding.
          </p>
        </motion.div>

        {/* Features Grid */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((feature, index) => (
            <motion.div
              key={feature.title}
              initial={{ opacity: 0, y: 30, rotateX: -10 }}
              whileInView={{ opacity: 1, y: 0, rotateX: 0 }}
              transition={{ 
                duration: 0.5, 
                delay: index * 0.1,
                type: "spring",
                stiffness: 100
              }}
              viewport={{ once: true }}
              onClick={() => navigate(feature.link)}
              className="group cursor-pointer perspective-1000"
            >
              <motion.div 
                className="bg-card rounded-2xl p-6 border border-border hover:border-primary/30 transition-all duration-300 h-full relative overflow-hidden"
                whileHover={{ 
                  y: -8,
                  boxShadow: "0 20px 40px -15px rgba(0,0,0,0.15)"
                }}
              >
                {/* XP Badge */}
                <motion.div
                  initial={{ opacity: 0, scale: 0, rotate: -20 }}
                  whileInView={{ opacity: 1, scale: 1, rotate: 0 }}
                  transition={{ delay: 0.3 + index * 0.1, type: "spring" }}
                  viewport={{ once: true }}
                  className="absolute top-4 right-4 bg-gradient-to-r from-primary to-primary/80 text-primary-foreground text-xs font-bold px-2 py-1 rounded-full"
                >
                  {feature.xp}
                </motion.div>

                {/* Shine effect */}
                <motion.div
                  className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-700"
                />

                <motion.div
                  className={`w-12 h-12 rounded-xl mb-4 flex items-center justify-center relative ${
                    feature.color === "primary"
                      ? "bg-primary/10"
                      : feature.color === "secondary"
                      ? "bg-secondary/10"
                      : feature.color === "accent"
                      ? "bg-accent/10"
                      : "bg-teal/10"
                  }`}
                  whileHover={{ 
                    scale: 1.15,
                    rotate: [0, -10, 10, 0],
                  }}
                  transition={{ duration: 0.5 }}
                >
                  <motion.div
                    animate={{ 
                      y: [0, -3, 0],
                    }}
                    transition={{ 
                      duration: 2, 
                      repeat: Infinity,
                      delay: index * 0.2 
                    }}
                  >
                    <feature.icon
                      className={`w-6 h-6 ${
                        feature.color === "primary"
                          ? "text-primary"
                          : feature.color === "secondary"
                          ? "text-secondary"
                          : feature.color === "accent"
                          ? "text-accent"
                          : "text-teal"
                      }`}
                    />
                  </motion.div>
                </motion.div>
                <h3 className="font-display text-lg font-semibold text-foreground mb-2 group-hover:text-primary transition-colors flex items-center gap-2">
                  {feature.title}
                  <motion.div
                    initial={{ opacity: 0, x: -10 }}
                    whileHover={{ opacity: 1, x: 0 }}
                    className="text-primary"
                  >
                    <ArrowRight className="w-4 h-4 opacity-0 group-hover:opacity-100 transition-opacity" />
                  </motion.div>
                </h3>
                <p className="text-muted-foreground text-sm">{feature.description}</p>

                {/* Progress indicator */}
                <motion.div
                  initial={{ scaleX: 0 }}
                  whileInView={{ scaleX: 1 }}
                  transition={{ delay: 0.5 + index * 0.1, duration: 0.8 }}
                  viewport={{ once: true }}
                  className="mt-4 h-1 bg-muted rounded-full overflow-hidden origin-left"
                >
                  <motion.div
                    className={`h-full rounded-full ${
                      feature.color === "primary"
                        ? "bg-primary"
                        : feature.color === "secondary"
                        ? "bg-secondary"
                        : feature.color === "accent"
                        ? "bg-accent"
                        : "bg-teal"
                    }`}
                    initial={{ width: "0%" }}
                    whileInView={{ width: `${60 + index * 8}%` }}
                    transition={{ delay: 0.7 + index * 0.1, duration: 1, ease: "easeOut" }}
                    viewport={{ once: true }}
                  />
                </motion.div>
              </motion.div>
            </motion.div>
          ))}
        </div>

        {/* CTA */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.4 }}
          viewport={{ once: true }}
          className="text-center mt-12"
        >
          <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
            <Button variant="hero" size="lg" onClick={() => navigate("/how-it-works")} className="btn-game">
              <Star className="w-4 h-4 mr-2" />
              Learn More
              <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
};

export default FeaturesShowcase;
