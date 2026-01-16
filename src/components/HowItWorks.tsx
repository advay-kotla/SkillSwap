import { motion } from "framer-motion";
import { UserPlus, Search, Calendar, Star } from "lucide-react";

const steps = [
  {
    icon: UserPlus,
    title: "Create Your Profile",
    description: "Sign up and list the skills you can teach or want to learn. Add your availability and preferences.",
    color: "primary",
  },
  {
    icon: Search,
    title: "Find Your Match",
    description: "Browse through talented student tutors or let learners discover you. Filter by skill, rating, and availability.",
    color: "secondary",
  },
  {
    icon: Calendar,
    title: "Schedule Sessions",
    description: "Book sessions that fit your schedule. Connect in-person or virtually - whatever works best for you.",
    color: "accent",
  },
  {
    icon: Star,
    title: "Learn & Review",
    description: "Complete your session and leave feedback. Build your reputation and unlock achievements!",
    color: "teal",
  },
];

const HowItWorks = () => {
  return (
    <section id="how-it-works" className="py-20 lg:py-32 bg-muted/30 relative overflow-hidden">
      {/* Background Elements */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute -top-1/2 -right-1/4 w-96 h-96 bg-primary/5 rounded-full blur-3xl" />
        <div className="absolute -bottom-1/2 -left-1/4 w-96 h-96 bg-secondary/5 rounded-full blur-3xl" />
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
          <span className="inline-block px-4 py-2 rounded-full bg-primary/10 text-primary text-sm font-semibold mb-4">
            Simple Process
          </span>
          <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold text-foreground mb-4">
            How <span className="text-gradient">SkillSwap</span> Works
          </h2>
          <p className="text-lg text-muted-foreground">
            Get started in minutes. Our platform makes it easy to connect, learn, and grow together.
          </p>
        </motion.div>

        {/* Steps */}
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
          {steps.map((step, index) => (
            <motion.div
              key={step.title}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: index * 0.15 }}
              viewport={{ once: true }}
              className="relative"
            >
              {/* Connector Line */}
              {index < steps.length - 1 && (
                <div className="hidden lg:block absolute top-12 left-1/2 w-full h-0.5 bg-gradient-to-r from-border to-transparent" />
              )}

              <div className="relative bg-card rounded-2xl p-6 border border-border hover:border-primary/30 transition-all duration-300 hover:shadow-lg hover:-translate-y-1 group">
                {/* Step Number */}
                <div className="absolute -top-3 -right-3 w-8 h-8 rounded-full gradient-primary flex items-center justify-center text-primary-foreground font-bold text-sm shadow-glow">
                  {index + 1}
                </div>

                {/* Icon */}
                <div
                  className={`w-14 h-14 rounded-xl mb-4 flex items-center justify-center transition-transform group-hover:scale-110 ${
                    step.color === "primary"
                      ? "bg-primary/10"
                      : step.color === "secondary"
                      ? "bg-secondary/10"
                      : step.color === "accent"
                      ? "bg-accent/10"
                      : "bg-teal/10"
                  }`}
                >
                  <step.icon
                    className={`w-7 h-7 ${
                      step.color === "primary"
                        ? "text-primary"
                        : step.color === "secondary"
                        ? "text-secondary"
                        : step.color === "accent"
                        ? "text-accent"
                        : "text-teal"
                    }`}
                  />
                </div>

                <h3 className="font-display text-xl font-semibold text-foreground mb-2">
                  {step.title}
                </h3>
                <p className="text-muted-foreground text-sm">{step.description}</p>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default HowItWorks;
