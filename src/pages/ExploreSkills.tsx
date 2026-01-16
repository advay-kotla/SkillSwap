import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Calculator,
  Music,
  Code,
  Camera,
  Palette,
  Languages,
  FlaskConical,
  BookText,
  Dumbbell,
  ChefHat,
  Search,
  Users,
  ArrowRight,
  TrendingUp,
} from "lucide-react";

const categories = [
  { name: "Mathematics", icon: Calculator, color: "primary" },
  { name: "Music", icon: Music, color: "secondary" },
  { name: "Programming", icon: Code, color: "accent" },
  { name: "Photography", icon: Camera, color: "teal" },
  { name: "Art & Design", icon: Palette, color: "primary" },
  { name: "Languages", icon: Languages, color: "secondary" },
  { name: "Science", icon: FlaskConical, color: "accent" },
  { name: "Writing", icon: BookText, color: "teal" },
  { name: "Fitness", icon: Dumbbell, color: "primary" },
  { name: "Cooking", icon: ChefHat, color: "secondary" },
];

const ExploreSkills = () => {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState("");
  const [allSkills, setAllSkills] = useState<{ skill: string; count: number }[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchSkills();
  }, []);

  const fetchSkills = async () => {
    const { data: profiles } = await supabase
      .from("profiles")
      .select("skills_offered");

    if (profiles) {
      const skillCounts: Record<string, number> = {};
      profiles.forEach((profile) => {
        profile.skills_offered?.forEach((skill: string) => {
          skillCounts[skill] = (skillCounts[skill] || 0) + 1;
        });
      });

      const sortedSkills = Object.entries(skillCounts)
        .map(([skill, count]) => ({ skill, count }))
        .sort((a, b) => b.count - a.count);

      setAllSkills(sortedSkills);
    }
    setLoading(false);
  };

  const filteredSkills = allSkills.filter((s) =>
    s.skill.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleCategoryClick = (categoryName: string) => {
    navigate(`/find-tutors?skill=${encodeURIComponent(categoryName)}`);
  };

  const handleSkillClick = (skill: string) => {
    navigate(`/find-tutors?skill=${encodeURIComponent(skill)}`);
  };

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main className="pt-24 pb-16">
        {/* Hero Section */}
        <section className="container mx-auto px-4 sm:px-6 lg:px-8 mb-16">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center max-w-3xl mx-auto"
          >
            <span className="inline-block px-4 py-2 rounded-full bg-primary/10 text-primary text-sm font-semibold mb-4">
              Discover Skills
            </span>
            <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold text-foreground mb-6">
              Explore <span className="text-gradient">Skills</span> to Learn
            </h1>
            <p className="text-lg text-muted-foreground mb-8">
              Browse through hundreds of skills taught by fellow students. From academic subjects 
              to creative arts, find exactly what you want to learn.
            </p>

            {/* Search */}
            <div className="relative max-w-xl mx-auto">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
              <Input
                placeholder="Search for any skill..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-12 h-14 text-lg rounded-2xl"
              />
            </div>
          </motion.div>
        </section>

        {/* Categories */}
        <section className="container mx-auto px-4 sm:px-6 lg:px-8 mb-16">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
          >
            <h2 className="font-display text-2xl font-bold text-foreground mb-6 flex items-center gap-2">
              <TrendingUp className="w-6 h-6 text-primary" />
              Popular Categories
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
              {categories.map((category, index) => (
                <motion.button
                  key={category.name}
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: index * 0.05 }}
                  onClick={() => handleCategoryClick(category.name)}
                  className="group relative bg-card rounded-2xl p-6 border border-border hover:border-primary/30 transition-all duration-300 hover:shadow-lg hover:-translate-y-1 text-center"
                >
                  <div
                    className={`w-14 h-14 rounded-xl mx-auto mb-4 flex items-center justify-center transition-all group-hover:scale-110 ${
                      category.color === "primary"
                        ? "bg-primary/10 group-hover:bg-primary/20"
                        : category.color === "secondary"
                        ? "bg-secondary/10 group-hover:bg-secondary/20"
                        : category.color === "accent"
                        ? "bg-accent/10 group-hover:bg-accent/20"
                        : "bg-teal/10 group-hover:bg-teal/20"
                    }`}
                  >
                    <category.icon
                      className={`w-7 h-7 ${
                        category.color === "primary"
                          ? "text-primary"
                          : category.color === "secondary"
                          ? "text-secondary"
                          : category.color === "accent"
                          ? "text-accent"
                          : "text-teal"
                      }`}
                    />
                  </div>
                  <h3 className="font-semibold text-foreground group-hover:text-primary transition-colors">
                    {category.name}
                  </h3>
                </motion.button>
              ))}
            </div>
          </motion.div>
        </section>

        {/* All Skills */}
        <section className="container mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
          >
            <h2 className="font-display text-2xl font-bold text-foreground mb-6 flex items-center gap-2">
              <Users className="w-6 h-6 text-secondary" />
              All Available Skills
              {!loading && (
                <Badge variant="secondary" className="ml-2">
                  {allSkills.length} skills
                </Badge>
              )}
            </h2>

            {loading ? (
              <div className="flex items-center justify-center py-12">
                <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
              </div>
            ) : filteredSkills.length === 0 ? (
              <div className="text-center py-12 bg-card rounded-2xl border border-border">
                <p className="text-muted-foreground">No skills found matching your search.</p>
              </div>
            ) : (
              <div className="bg-card rounded-2xl border border-border p-6">
                <div className="flex flex-wrap gap-3">
                  {filteredSkills.map((item, index) => (
                    <motion.button
                      key={item.skill}
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ delay: index * 0.02 }}
                      onClick={() => handleSkillClick(item.skill)}
                      className="group inline-flex items-center gap-2 px-4 py-2 rounded-full bg-muted hover:bg-primary/10 border border-border hover:border-primary/30 transition-all"
                    >
                      <span className="text-foreground group-hover:text-primary transition-colors">
                        {item.skill}
                      </span>
                      <span className="text-xs text-muted-foreground bg-background px-2 py-0.5 rounded-full">
                        {item.count} {item.count === 1 ? "tutor" : "tutors"}
                      </span>
                      <ArrowRight className="w-3 h-3 text-muted-foreground group-hover:text-primary opacity-0 group-hover:opacity-100 transition-all" />
                    </motion.button>
                  ))}
                </div>
              </div>
            )}
          </motion.div>
        </section>

        {/* CTA */}
        <section className="container mx-auto px-4 sm:px-6 lg:px-8 mt-16">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="bg-gradient-to-br from-primary/10 via-secondary/5 to-accent/10 rounded-3xl p-8 sm:p-12 text-center border border-border"
          >
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-foreground mb-4">
              Have a skill to share?
            </h2>
            <p className="text-muted-foreground mb-6 max-w-xl mx-auto">
              Join our community of student tutors and start teaching what you love. 
              Set your own schedule and help others learn.
            </p>
            <Button variant="hero" size="lg" onClick={() => navigate("/profile")}>
              Start Teaching
              <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
          </motion.div>
        </section>
      </main>
      <Footer />
    </div>
  );
};

export default ExploreSkills;
