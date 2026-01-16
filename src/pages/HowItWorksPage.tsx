import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import {
  UserPlus,
  Search,
  Calendar,
  Star,
  MessageCircle,
  Clock,
  Shield,
  Award,
  ArrowRight,
  CheckCircle2,
} from "lucide-react";

const steps = [
  {
    icon: UserPlus,
    title: "1. Create Your Profile",
    description:
      "Sign up with your email and set up your profile. Add the skills you can teach and the ones you want to learn.",
    details: [
      "Add your name, photo, and bio",
      "List skills you can teach others",
      "Specify skills you want to learn",
      "Set your location for local sessions",
    ],
    color: "primary",
  },
  {
    icon: Search,
    title: "2. Find Your Match",
    description:
      "Browse through our community of student tutors or let learners discover you based on your skills.",
    details: [
      "Search by skill, location, or rating",
      "View tutor profiles and reviews",
      "Check availability before booking",
      "Filter by experience and expertise",
    ],
    color: "secondary",
  },
  {
    icon: Calendar,
    title: "3. Schedule Sessions",
    description:
      "Book sessions that fit your schedule. Connect in-person or virtually - whatever works best for you.",
    details: [
      "View tutor availability",
      "Choose your preferred time slot",
      "Select remote or in-person",
      "Add notes for your tutor",
    ],
    color: "accent",
  },
  {
    icon: Star,
    title: "4. Learn & Review",
    description:
      "Complete your session and leave feedback. Build your reputation and help others find great tutors!",
    details: [
      "Attend your scheduled session",
      "Rate your experience (1-5 stars)",
      "Write a helpful review",
      "Build your tutoring reputation",
    ],
    color: "teal",
  },
];

const features = [
  {
    icon: MessageCircle,
    title: "Direct Messaging",
    description: "Chat with tutors before booking to discuss your learning goals.",
  },
  {
    icon: Clock,
    title: "Flexible Scheduling",
    description: "Tutors set their own availability - find times that work for you.",
  },
  {
    icon: Shield,
    title: "Verified Students",
    description: "All users are verified students ensuring a safe learning environment.",
  },
  {
    icon: Award,
    title: "Skill Badges",
    description: "Earn badges and build your reputation as you help others learn.",
  },
];

const faqs = [
  {
    question: "Is SkillSwap free to use?",
    answer:
      "Yes! SkillSwap is completely free for students. We believe in peer-to-peer learning without financial barriers.",
  },
  {
    question: "How do I become a tutor?",
    answer:
      "Simply create an account and add the skills you can teach to your profile. Enable your availability and students can start booking sessions with you!",
  },
  {
    question: "Can I do both learning and teaching?",
    answer:
      "Absolutely! You can list skills you want to learn AND skills you can teach. Many users do both.",
  },
  {
    question: "Are sessions in-person or online?",
    answer:
      "Both! When booking, you can choose between remote (video call) or in-person sessions based on what works best.",
  },
  {
    question: "How do ratings work?",
    answer:
      "After each completed session, both the student and tutor can rate and review each other. This helps build trust in the community.",
  },
];

const HowItWorksPage = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main className="pt-24 pb-16">
        {/* Hero */}
        <section className="container mx-auto px-4 sm:px-6 lg:px-8 mb-20">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center max-w-3xl mx-auto"
          >
            <span className="inline-block px-4 py-2 rounded-full bg-primary/10 text-primary text-sm font-semibold mb-4">
              Getting Started
            </span>
            <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold text-foreground mb-6">
              How <span className="text-gradient">SkillSwap</span> Works
            </h1>
            <p className="text-lg text-muted-foreground">
              Learn new skills from fellow students or share your expertise with others. 
              Our platform makes peer-to-peer learning simple and accessible.
            </p>
          </motion.div>
        </section>

        {/* Steps */}
        <section className="container mx-auto px-4 sm:px-6 lg:px-8 mb-20">
          <div className="space-y-12 lg:space-y-0 lg:grid lg:grid-cols-2 lg:gap-8">
            {steps.map((step, index) => (
              <motion.div
                key={step.title}
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                className="relative"
              >
                <div className="bg-card rounded-2xl p-6 sm:p-8 border border-border hover:border-primary/30 transition-all duration-300 hover:shadow-lg h-full">
                  <div className="flex items-start gap-4">
                    <div
                      className={`w-14 h-14 rounded-xl flex-shrink-0 flex items-center justify-center ${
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
                    <div>
                      <h3 className="font-display text-xl font-semibold text-foreground mb-2">
                        {step.title}
                      </h3>
                      <p className="text-muted-foreground mb-4">{step.description}</p>
                      <ul className="space-y-2">
                        {step.details.map((detail) => (
                          <li key={detail} className="flex items-center gap-2 text-sm text-muted-foreground">
                            <CheckCircle2 className="w-4 h-4 text-primary flex-shrink-0" />
                            {detail}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </section>

        {/* Features */}
        <section className="bg-muted/30 py-20">
          <div className="container mx-auto px-4 sm:px-6 lg:px-8">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="text-center mb-12"
            >
              <h2 className="font-display text-3xl font-bold text-foreground mb-4">
                Platform Features
              </h2>
              <p className="text-muted-foreground max-w-xl mx-auto">
                Everything you need to connect, learn, and grow together.
              </p>
            </motion.div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {features.map((feature, index) => (
                <motion.div
                  key={feature.title}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: index * 0.1 }}
                  className="bg-card rounded-xl p-6 border border-border text-center"
                >
                  <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center mx-auto mb-4">
                    <feature.icon className="w-6 h-6 text-primary" />
                  </div>
                  <h3 className="font-semibold text-foreground mb-2">{feature.title}</h3>
                  <p className="text-sm text-muted-foreground">{feature.description}</p>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section className="container mx-auto px-4 sm:px-6 lg:px-8 py-20">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-12"
          >
            <h2 className="font-display text-3xl font-bold text-foreground mb-4">
              Frequently Asked Questions
            </h2>
          </motion.div>

          <div className="max-w-3xl mx-auto space-y-4">
            {faqs.map((faq, index) => (
              <motion.div
                key={faq.question}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.05 }}
                className="bg-card rounded-xl p-6 border border-border"
              >
                <h3 className="font-semibold text-foreground mb-2">{faq.question}</h3>
                <p className="text-muted-foreground">{faq.answer}</p>
              </motion.div>
            ))}
          </div>
        </section>

        {/* CTA */}
        <section className="container mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="bg-gradient-to-br from-primary/10 via-secondary/5 to-accent/10 rounded-3xl p-8 sm:p-12 text-center border border-border"
          >
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-foreground mb-4">
              Ready to Get Started?
            </h2>
            <p className="text-muted-foreground mb-6 max-w-xl mx-auto">
              Join thousands of students already learning and teaching on SkillSwap.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Button variant="hero" size="lg" onClick={() => navigate("/auth")}>
                Create Account
                <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
              <Button variant="outline" size="lg" onClick={() => navigate("/find-tutors")}>
                Browse Tutors
              </Button>
            </div>
          </motion.div>
        </section>
      </main>
      <Footer />
    </div>
  );
};

export default HowItWorksPage;
