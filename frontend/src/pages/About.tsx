import { Link } from "react-router-dom";
import { Target, Eye, CheckCircle } from "lucide-react";
import { motion } from "framer-motion";
import Navbar from "@/components/landing/Navbar";
import Footer from "@/components/landing/Footer";
import HeroSection from "@/components/landing/HeroSection";
import { SectionLabel, SectionHeading } from "@/components/landing/SectionComponents";

const features = [
  "Unified university management",
  "Sports & tournament tracking",
  "AI-powered media system",
  "Role-based secure access",
  "Real-time updates via SignalR",
];

const team = [
  { name: "Kavindu Perera", role: "Project Lead", module: "User Management", avatar: "KP" },
  { name: "Sithara Fernando", role: "Full-Stack Dev", module: "Sports Module", avatar: "SF" },
  { name: "Dilshan Jayawardena", role: "AI Engineer", module: "Media & AI", avatar: "DJ" },
  { name: "Nethmi Silva", role: "UI/UX Designer", module: "Events & Gallery", avatar: "NS" },
];

const techStack = [
  { name: "React.js", icon: "⚛️" },
  { name: ".NET 7", icon: "🔷" },
  { name: "SQL Server", icon: "🗄️" },
  { name: "OpenAI", icon: "🤖" },
  { name: "JWT Auth", icon: "🔐" },
  { name: "SignalR", icon: "📡" },
  { name: "Azure", icon: "☁️" },
  { name: "Swagger", icon: "📋" },
];

const About = () => {
  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      <HeroSection
        backgroundImage="/images/about-hero.jpg"
        overlayClass="bg-gradient-to-r from-primary/80 to-navy/80"
        title={<>About <span className="text-primary">Universe</span></>}
        subtitle="More than a platform — it's your campus, connected."
        breadcrumb={{ label: "Home", current: "About" }}
      />

      {/* Mission & Vision */}
      <section className="py-16 bg-background">
        <div className="container mx-auto px-4">
          <div className="grid md:grid-cols-2 gap-8">
            <motion.div
              className="bg-primary rounded-xl p-8 text-primary-foreground"
              initial={{ opacity: 0, x: -30 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6 }}
            >
              <Target className="h-10 w-10 mb-4" />
              <h3 className="text-2xl font-bold font-display mb-4">Our Mission</h3>
              <p className="text-primary-foreground/90 leading-relaxed">
                To provide a unified, intelligent platform that empowers universities to manage sports, events,
                and campus life efficiently while fostering community engagement and student success.
              </p>
            </motion.div>
            <motion.div
              className="bg-navy rounded-xl p-8 text-navy-foreground"
              initial={{ opacity: 0, x: 30 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6, delay: 0.15 }}
            >
              <Eye className="h-10 w-10 mb-4" />
              <h3 className="text-2xl font-bold font-display mb-4">Our Vision</h3>
              <p className="text-navy-foreground/90 leading-relaxed">
                To become the leading university management ecosystem in South Asia, transforming how educational
                institutions operate through technology, AI, and real-time connectivity.
              </p>
            </motion.div>
          </div>
        </div>
      </section>

      {/* What is Universe */}
      <section className="py-16 bg-surface">
        <div className="container mx-auto px-4">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6 }}
            >
              <SectionLabel label="About" />
              <SectionHeading>What is Universe?</SectionHeading>
              <p className="text-muted-foreground mt-4 mb-6 leading-relaxed">
                Universe is a comprehensive university management platform designed for modern campuses. It integrates
                every aspect of campus life into a single, beautiful, and intuitive interface.
              </p>
              <div className="space-y-3">
                {features.map((f, i) => (
                  <motion.div
                    key={f}
                    className="flex items-center gap-3"
                    initial={{ opacity: 0, x: -15 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    viewport={{ once: true }}
                    transition={{ delay: i * 0.1 }}
                  >
                    <CheckCircle className="h-5 w-5 text-primary flex-shrink-0" />
                    <span className="text-foreground text-sm font-medium">{f}</span>
                  </motion.div>
                ))}
              </div>
            </motion.div>
            <motion.div
              className="grid grid-cols-2 gap-4"
              initial={{ opacity: 0, x: 30 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6, delay: 0.2 }}
            >
              <img src="/images/about-hero.jpg" alt="Building" className="rounded-xl w-full h-48 object-cover" />
              <img src="/images/gallery-hero.jpg" alt="Students" className="rounded-xl w-full h-48 object-cover mt-8" />
              <img src="/images/hero-campus.jpg" alt="Campus" className="rounded-xl w-full h-48 object-cover col-span-2" />
            </motion.div>
          </div>
        </div>
      </section>

      {/* Team */}
      <section className="py-16 bg-background">
        <div className="container mx-auto px-4 text-center">
          <SectionLabel label="Team" />
          <SectionHeading>The Team Behind Universe</SectionHeading>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6 mt-10">
            {team.map((member, i) => (
              <motion.div
                key={member.name}
                className="bg-card rounded-xl p-6 shadow-card hover:shadow-card-hover transition-all hover:-translate-y-1"
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
              >
                <div className="w-20 h-20 rounded-full bg-primary/10 border-2 border-primary flex items-center justify-center mx-auto mb-4">
                  <span className="text-xl font-bold text-primary">{member.avatar}</span>
                </div>
                <h4 className="font-semibold text-foreground font-sans">{member.name}</h4>
                <p className="text-sm text-muted-foreground">{member.role}</p>
                <span className="inline-block mt-2 text-xs bg-primary/10 text-primary px-3 py-1 rounded-full font-semibold">
                  {member.module}
                </span>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Tech Stack */}
      <section className="py-16 bg-surface">
        <div className="container mx-auto px-4 text-center">
          <SectionLabel label="Technology" />
          <SectionHeading>Technology Behind Universe</SectionHeading>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-10 max-w-3xl mx-auto">
            {techStack.map((tech, i) => (
              <motion.div
                key={tech.name}
                className="bg-card rounded-xl p-5 shadow-card flex flex-col items-center gap-2 hover:shadow-card-hover transition-all"
                initial={{ opacity: 0, scale: 0.9 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.06 }}
              >
                <span className="text-3xl">{tech.icon}</span>
                <span className="text-sm font-semibold text-foreground">{tech.name}</span>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
};

export default About;
