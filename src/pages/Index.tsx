import Navbar from "@/components/Navbar";
import HeroSection from "@/components/HeroSection";
import FeaturedSkills from "@/components/FeaturedSkills";
import SkillCategories from "@/components/SkillCategories";
import FeaturesShowcase from "@/components/FeaturesShowcase";
import HowItWorks from "@/components/HowItWorks";
import CTASection from "@/components/CTASection";
import Footer from "@/components/Footer";

const Index = () => {
  return (
    <main className="min-h-screen">
      <Navbar />
      <HeroSection />
      <FeaturedSkills />
      <SkillCategories />
      <FeaturesShowcase />
      <HowItWorks />
      <CTASection />
      <Footer />
    </main>
  );
};

export default Index;
