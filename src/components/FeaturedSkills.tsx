import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import SkillCard from "./SkillCard";
import { Button } from "@/components/ui/button";
import { ArrowRight, Search } from "lucide-react";
import ProfilePreviewDialog from "./ProfilePreviewDialog";

const featuredTutors = [
  {
    name: "Alex Chen",
    skill: "Mathematics Tutor",
    description: "Specializing in calculus, algebra, and statistics. I make complex concepts easy to understand!",
    rating: 4.9,
    sessions: 48,
    avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&h=200&fit=crop&crop=face",
    location: "Remote",
    available: true,
    tags: ["Calculus", "Algebra", "SAT Prep"],
  },
  {
    name: "Maya Rodriguez",
    skill: "Guitar Instructor",
    description: "Learn acoustic or electric guitar from beginner to advanced. Focus on your favorite genres!",
    rating: 5.0,
    sessions: 72,
    avatar: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=200&h=200&fit=crop&crop=face",
    location: "In-Person",
    available: true,
    tags: ["Acoustic", "Electric", "Music Theory"],
  },
  {
    name: "Jordan Smith",
    skill: "Coding Mentor",
    description: "Python, JavaScript, and web development. Build real projects while learning to code.",
    rating: 4.8,
    sessions: 35,
    avatar: "https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=200&h=200&fit=crop&crop=face",
    location: "Remote",
    available: false,
    tags: ["Python", "JavaScript", "Web Dev"],
  },
  {
    name: "Emily Nguyen",
    skill: "Photography Coach",
    description: "Master portrait and landscape photography. Learn editing with Lightroom and Photoshop.",
    rating: 4.9,
    sessions: 56,
    avatar: "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=200&h=200&fit=crop&crop=face",
    location: "Hybrid",
    available: true,
    tags: ["Portrait", "Editing", "Composition"],
  },
  {
    name: "Marcus Johnson",
    skill: "Essay Writing Help",
    description: "Improve your academic writing skills. Get help with college applications and essays.",
    rating: 4.7,
    sessions: 41,
    avatar: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=200&h=200&fit=crop&crop=face",
    location: "Remote",
    available: true,
    tags: ["Essays", "College Apps", "Research"],
  },
  {
    name: "Sophie Park",
    skill: "Language Exchange",
    description: "Native Korean speaker offering language exchange. Also fluent in Japanese and Mandarin!",
    rating: 5.0,
    sessions: 89,
    avatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&h=200&fit=crop&crop=face",
    location: "Remote",
    available: true,
    tags: ["Korean", "Japanese", "Mandarin"],
  },
];

const FeaturedSkills = () => {
  const navigate = useNavigate();
  const [selectedTutor, setSelectedTutor] = useState<typeof featuredTutors[0] | null>(null);
  const [profileOpen, setProfileOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  const handleViewProfile = (tutor: typeof featuredTutors[0]) => {
    setSelectedTutor(tutor);
    setProfileOpen(true);
  };

  const handleBrowseAll = () => {
    navigate("/find-tutors");
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/find-tutors?search=${encodeURIComponent(searchQuery)}`);
    } else {
      navigate("/find-tutors");
    }
  };

  return (
    <>
      <section id="explore" className="py-20 lg:py-32 bg-background relative">
        {/* Background Pattern */}
        <div className="absolute inset-0 overflow-hidden opacity-30">
          <div className="absolute top-0 left-0 w-full h-px bg-gradient-to-r from-transparent via-border to-transparent" />
          <div className="absolute bottom-0 left-0 w-full h-px bg-gradient-to-r from-transparent via-border to-transparent" />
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
            <span className="inline-block px-4 py-2 rounded-full bg-secondary/10 text-secondary text-sm font-semibold mb-4">
              Featured Tutors
            </span>
            <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold text-foreground mb-4">
              Discover Amazing{" "}
              <span className="text-gradient">Student Tutors</span>
            </h2>
            <p className="text-lg text-muted-foreground">
              Connect with talented peers who are ready to share their knowledge and help you master new skills.
            </p>
          </motion.div>

          {/* Search Bar */}
          <motion.form
            onSubmit={handleSearch}
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            viewport={{ once: true }}
            className="max-w-2xl mx-auto mb-12"
          >
            <div className="relative">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search for skills, subjects, or tutors..."
                className="w-full pl-12 pr-4 py-4 rounded-2xl border border-border bg-card text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
              />
            </div>
          </motion.form>

          {/* Skills Grid */}
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 mb-12">
            {featuredTutors.map((tutor, index) => (
              <SkillCard 
                key={tutor.name} 
                {...tutor} 
                index={index}
                onViewProfile={() => handleViewProfile(tutor)}
              />
            ))}
          </div>

          {/* CTA */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            viewport={{ once: true }}
            className="text-center"
          >
            <Button variant="hero" size="lg" className="group" onClick={handleBrowseAll}>
              Browse All Tutors
              <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
            </Button>
          </motion.div>
        </div>
      </section>

      <ProfilePreviewDialog
        open={profileOpen}
        onOpenChange={setProfileOpen}
        tutor={selectedTutor}
      />
    </>
  );
};

export default FeaturedSkills;
