import { motion } from "framer-motion";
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
} from "lucide-react";

const categories = [
  { name: "Mathematics", icon: Calculator, count: 45, color: "primary" },
  { name: "Music", icon: Music, count: 38, color: "secondary" },
  { name: "Programming", icon: Code, count: 52, color: "accent" },
  { name: "Photography", icon: Camera, count: 24, color: "teal" },
  { name: "Art & Design", icon: Palette, count: 31, color: "primary" },
  { name: "Languages", icon: Languages, count: 67, color: "secondary" },
  { name: "Science", icon: FlaskConical, count: 29, color: "accent" },
  { name: "Writing", icon: BookText, count: 33, color: "teal" },
  { name: "Fitness", icon: Dumbbell, count: 18, color: "primary" },
  { name: "Cooking", icon: ChefHat, count: 15, color: "secondary" },
];

const SkillCategories = () => {
  return (
    <section className="py-20 lg:py-32 bg-background">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          viewport={{ once: true }}
          className="text-center max-w-3xl mx-auto mb-16"
        >
          <span className="inline-block px-4 py-2 rounded-full bg-accent/10 text-accent text-sm font-semibold mb-4">
            Explore Categories
          </span>
          <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold text-foreground mb-4">
            What Do You Want to{" "}
            <span className="text-gradient">Learn Today?</span>
          </h2>
          <p className="text-lg text-muted-foreground">
            From academic subjects to creative arts, find tutors across a wide range of skills and interests.
          </p>
        </motion.div>

        {/* Categories Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
          {categories.map((category, index) => (
            <motion.a
              key={category.name}
              href="#"
              initial={{ opacity: 0, scale: 0.95 }}
              whileInView={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.4, delay: index * 0.05 }}
              viewport={{ once: true }}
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
              <h3 className="font-semibold text-foreground mb-1 group-hover:text-primary transition-colors">
                {category.name}
              </h3>
              <p className="text-sm text-muted-foreground">{category.count} tutors</p>
            </motion.a>
          ))}
        </div>
      </div>
    </section>
  );
};

export default SkillCategories;
