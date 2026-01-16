import { useState } from "react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { ArrowRight, Play, Sparkles, Users, BookOpen, Star, Zap } from "lucide-react";
import { toast } from "sonner";
import heroImage from "@/assets/hero-illustration.png";
import DemoVideoDialog from "./DemoVideoDialog";
import { FloatingParticles, CountUp, Sparkle } from "@/components/ui/particles";

const HeroSection = () => {
  const [demoOpen, setDemoOpen] = useState(false);

  const handleStartLearning = () => {
    const exploreSection = document.querySelector("#explore");
    if (exploreSection) {
      exploreSection.scrollIntoView({ behavior: "smooth" });
    } else {
      toast.success("Let's find you a tutor!", {
        description: "Browse our featured tutors below.",
      });
    }
  };

  return (
    <>
      <section className="relative min-h-screen gradient-hero overflow-hidden pt-20 lg:pt-0">
        {/* Floating Particles Background */}
        <FloatingParticles count={20} />
        
        {/* Background Elements */}
        <div className="absolute inset-0 overflow-hidden">
          <motion.div 
            className="absolute top-20 left-10 w-72 h-72 bg-primary/10 rounded-full blur-3xl"
            animate={{ 
              scale: [1, 1.2, 1],
              opacity: [0.5, 0.8, 0.5]
            }}
            transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
          />
          <motion.div 
            className="absolute bottom-20 right-10 w-96 h-96 bg-secondary/10 rounded-full blur-3xl"
            animate={{ 
              scale: [1.2, 1, 1.2],
              opacity: [0.5, 0.8, 0.5]
            }}
            transition={{ duration: 5, repeat: Infinity, ease: "easeInOut", delay: 1.5 }}
          />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-accent/5 rounded-full blur-3xl" />
        </div>

        <div className="container mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="grid lg:grid-cols-2 gap-12 items-center min-h-screen py-20">
            {/* Left Content */}
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8 }}
              className="text-center lg:text-left"
            >
              {/* Badge with bounce animation */}
              <motion.div
                initial={{ opacity: 0, scale: 0.5, rotate: -10 }}
                animate={{ opacity: 1, scale: 1, rotate: 0 }}
                transition={{ 
                  delay: 0.2,
                  type: "spring",
                  stiffness: 200,
                  damping: 15
                }}
                whileHover={{ scale: 1.05, rotate: 2 }}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 border border-primary/20 mb-6 cursor-pointer hover-glow"
              >
                <motion.div
                  animate={{ rotate: [0, 15, -15, 0] }}
                  transition={{ duration: 2, repeat: Infinity, repeatDelay: 3 }}
                >
                  <Sparkles className="w-4 h-4 text-primary" />
                </motion.div>
                <span className="text-sm font-medium text-primary">Student Talent Exchange</span>
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ delay: 0.8, type: "spring" }}
                  className="bg-primary text-primary-foreground text-xs px-2 py-0.5 rounded-full font-bold"
                >
                  NEW
                </motion.div>
              </motion.div>

              <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl xl:text-7xl font-bold text-foreground leading-tight mb-6">
                <motion.span
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.3 }}
                >
                  Learn & Teach.
                </motion.span>{" "}
                <Sparkle>
                  <span className="text-gradient">Share Skills.</span>
                </Sparkle>{" "}
                <motion.span
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.5 }}
                >
                  Grow Together.
                </motion.span>
              </h1>

              <motion.p 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.6 }}
                className="text-lg sm:text-xl text-muted-foreground max-w-xl mx-auto lg:mx-0 mb-8"
              >
                Connect with fellow students to share your talents and learn new skills. 
                From math tutoring to music lessons – discover a community of peer learning.
              </motion.p>

              {/* CTA Buttons with enhanced animations */}
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.7 }}
                className="flex flex-col sm:flex-row gap-4 justify-center lg:justify-start mb-12"
              >
                <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
                  <Button variant="hero" size="xl" className="group btn-game animate-glow-pulse" onClick={handleStartLearning}>
                    <Zap className="w-5 h-5 mr-1" />
                    Start Learning
                    <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                  </Button>
                </motion.div>
                <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
                  <Button variant="heroOutline" size="xl" className="group hover-lift" onClick={() => setDemoOpen(true)}>
                    <Play className="w-5 h-5" />
                    Watch Demo
                  </Button>
                </motion.div>
              </motion.div>

              {/* Stats with count-up animation */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.8 }}
                className="flex flex-wrap gap-8 justify-center lg:justify-start"
              >
                <motion.div 
                  className="flex items-center gap-3 hover-lift cursor-pointer"
                  whileHover={{ scale: 1.05 }}
                >
                  <motion.div 
                    className="w-12 h-12 rounded-xl bg-secondary/10 flex items-center justify-center"
                    whileHover={{ rotate: [0, -10, 10, 0] }}
                    transition={{ duration: 0.5 }}
                  >
                    <Users className="w-6 h-6 text-secondary" />
                  </motion.div>
                  <div>
                    <div className="font-display text-2xl font-bold text-foreground">
                      <CountUp end={2500} suffix="+" duration={2.5} />
                    </div>
                    <div className="text-sm text-muted-foreground">Active Students</div>
                  </div>
                </motion.div>
                <motion.div 
                  className="flex items-center gap-3 hover-lift cursor-pointer"
                  whileHover={{ scale: 1.05 }}
                >
                  <motion.div 
                    className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center"
                    whileHover={{ rotate: [0, -10, 10, 0] }}
                    transition={{ duration: 0.5 }}
                  >
                    <BookOpen className="w-6 h-6 text-primary" />
                  </motion.div>
                  <div>
                    <div className="font-display text-2xl font-bold text-foreground">
                      <CountUp end={150} suffix="+" duration={2} />
                    </div>
                    <div className="text-sm text-muted-foreground">Skills Available</div>
                  </div>
                </motion.div>
                <motion.div 
                  className="flex items-center gap-3 hover-lift cursor-pointer"
                  whileHover={{ scale: 1.05 }}
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 1 }}
                >
                  <motion.div 
                    className="w-12 h-12 rounded-xl bg-teal/10 flex items-center justify-center"
                    whileHover={{ rotate: [0, -10, 10, 0] }}
                    transition={{ duration: 0.5 }}
                  >
                    <Star className="w-6 h-6 text-teal" />
                  </motion.div>
                  <div>
                    <div className="font-display text-2xl font-bold text-foreground">
                      <CountUp end={4.9} suffix="" duration={1.5} />
                      <span className="text-primary">/5</span>
                    </div>
                    <div className="text-sm text-muted-foreground">Avg Rating</div>
                  </div>
                </motion.div>
              </motion.div>
            </motion.div>

            {/* Right Content - Hero Image */}
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.8, delay: 0.3 }}
              className="relative"
            >
              <div className="relative animate-float">
                <motion.img
                  src={heroImage}
                  alt="Students collaborating and sharing skills"
                  className="w-full h-auto rounded-3xl shadow-2xl"
                  whileHover={{ scale: 1.02 }}
                  transition={{ type: "spring", stiffness: 300 }}
                />
                {/* Floating Cards with enhanced animations */}
                <motion.div
                  initial={{ opacity: 0, x: -50, rotate: -5 }}
                  animate={{ opacity: 1, x: 0, rotate: 0 }}
                  transition={{ delay: 0.8, type: "spring" }}
                  whileHover={{ scale: 1.1, rotate: 2 }}
                  className="absolute -left-4 sm:-left-8 top-1/4 bg-card p-4 rounded-2xl shadow-lg border border-border hover-glow cursor-pointer"
                >
                  <div className="flex items-center gap-3">
                    <motion.div 
                      className="w-10 h-10 rounded-full gradient-secondary flex items-center justify-center text-secondary-foreground font-bold"
                      animate={{ scale: [1, 1.1, 1] }}
                      transition={{ duration: 2, repeat: Infinity }}
                    >
                      A
                    </motion.div>
                    <div>
                      <div className="font-semibold text-sm">Math Tutoring</div>
                      <div className="text-xs text-muted-foreground flex items-center gap-1">
                        <motion.span 
                          className="w-2 h-2 bg-green-500 rounded-full"
                          animate={{ opacity: [1, 0.5, 1] }}
                          transition={{ duration: 1.5, repeat: Infinity }}
                        />
                        Session starting...
                      </div>
                    </div>
                  </div>
                </motion.div>

                <motion.div
                  initial={{ opacity: 0, x: 50, rotate: 5 }}
                  animate={{ opacity: 1, x: 0, rotate: 0 }}
                  transition={{ delay: 1, type: "spring" }}
                  whileHover={{ scale: 1.1, rotate: -2 }}
                  className="absolute -right-4 sm:-right-8 bottom-1/4 bg-card p-4 rounded-2xl shadow-lg border border-border hover-glow cursor-pointer"
                >
                  <div className="flex items-center gap-2 mb-2">
                    {[1, 2, 3, 4, 5].map((star, i) => (
                      <motion.span 
                        key={star} 
                        className="text-primary text-sm"
                        initial={{ opacity: 0, scale: 0 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ delay: 1.2 + i * 0.1, type: "spring" }}
                      >
                        ★
                      </motion.span>
                    ))}
                  </div>
                  <div className="text-xs text-muted-foreground">"Amazing guitar lesson!"</div>
                </motion.div>

                {/* New floating achievement badge */}
                <motion.div
                  initial={{ opacity: 0, y: 30, scale: 0.5 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ delay: 1.3, type: "spring", stiffness: 200 }}
                  whileHover={{ scale: 1.15, rotate: 10 }}
                  className="absolute -right-2 sm:-right-4 top-10 bg-gradient-to-br from-primary to-primary/80 p-3 rounded-xl shadow-lg hover-glow cursor-pointer level-badge"
                >
                  <div className="flex items-center gap-2 text-primary-foreground">
                    <motion.div
                      animate={{ rotate: 360 }}
                      transition={{ duration: 8, repeat: Infinity, ease: "linear" }}
                    >
                      <Star className="w-5 h-5 fill-current" />
                    </motion.div>
                    <span className="text-sm font-bold">Level 5</span>
                  </div>
                </motion.div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      <DemoVideoDialog open={demoOpen} onOpenChange={setDemoOpen} />
    </>
  );
};

export default HeroSection;
