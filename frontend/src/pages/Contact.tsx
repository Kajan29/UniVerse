import { useState } from "react";
import { Link } from "react-router-dom";
import { MapPin, Mail, Phone, ChevronDown, ChevronUp } from "lucide-react";
import { motion } from "framer-motion";
import Navbar from "@/components/landing/Navbar";
import Footer from "@/components/landing/Footer";
import { SectionLabel, SectionHeading } from "@/components/landing/SectionComponents";
import { Button } from "@/components/ui/button";

const faqs = [
  { q: "How do I register for events?", a: "Navigate to the Events page, find the event you're interested in, and click 'Register'. You'll need to be logged in with your student account." },
  { q: "Can I book sports courts online?", a: "Yes! Visit the Sports page and use the Court Booking section to select your sport, date, and preferred time slot." },
  { q: "How do I submit photos to the gallery?", a: "Go to the Gallery page, scroll to the Submit section, fill in the details and upload your image. All submissions are reviewed before publishing." },
  { q: "Is there a mobile app?", a: "Universe is fully responsive and works great on mobile browsers. A dedicated mobile app is planned for future release." },
  { q: "How do I book a study place?", a: "Visit the Home page and scroll to the 'Book Your Study Place' section. Select your preferred space, date, time slot, and number of seats, then confirm your booking." },
];

const Contact = () => {
  const [openFaq, setOpenFaq] = useState<number | null>(null);

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      {/* Hero */}
      <section className="relative pt-24 pb-16 bg-background overflow-hidden">
        <motion.div
          className="absolute -top-20 -right-20 w-96 h-96 bg-primary/10 rounded-full blur-3xl"
          animate={{ scale: [1, 1.1, 1], opacity: [0.5, 0.8, 0.5] }}
          transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
        />
        <motion.div
          className="relative container mx-auto px-4"
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7 }}
        >
          <div className="text-sm text-muted-foreground mb-4">
            <Link to="/" className="hover:text-primary transition-colors">Home</Link> &gt; <span className="text-primary">Contact</span>
          </div>
          <h1 className="text-4xl md:text-5xl font-bold font-display text-foreground mb-4">Get in Touch</h1>
          <p className="text-lg text-muted-foreground max-w-xl">Have questions? We're here to help.</p>
        </motion.div>
      </section>

      {/* Contact Split */}
      <section className="py-16 bg-background">
        <div className="container mx-auto px-4">
          <div className="grid lg:grid-cols-2 gap-12">
            {/* Left: Info */}
            <div className="space-y-6">
              {[
                { icon: MapPin, label: "Address", value: "New Kandy Road, Malabe, Sri Lanka" },
                { icon: Mail, label: "Email", value: "info@universe.edu" },
                { icon: Phone, label: "Phone", value: "+94 11 754 4801" },
              ].map((item) => (
                <div key={item.label} className="flex items-start gap-4 bg-card rounded-xl p-5 shadow-card">
                  <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center flex-shrink-0">
                    <item.icon className="h-5 w-5 text-primary" />
                  </div>
                  <div>
                    <h4 className="font-semibold text-foreground text-sm font-sans">{item.label}</h4>
                    <p className="text-muted-foreground text-sm">{item.value}</p>
                  </div>
                </div>
              ))}
              <div className="bg-surface rounded-xl p-5">
                <h4 className="font-semibold text-foreground text-sm font-sans mb-2">Office Hours</h4>
                <p className="text-muted-foreground text-sm">Monday – Friday: 8:30 AM – 5:00 PM</p>
                <p className="text-muted-foreground text-sm">Saturday: 9:00 AM – 1:00 PM</p>
                <p className="text-muted-foreground text-sm">Sunday: Closed</p>
              </div>
            </div>

            {/* Right: Form */}
            <div className="bg-surface rounded-xl p-8 shadow-card">
              <h3 className="text-xl font-bold font-display text-foreground mb-6">Send a Message</h3>
              <div className="space-y-4">
                <input type="text" placeholder="Your Name" className="w-full bg-card border border-border rounded-lg px-4 py-3 text-sm text-foreground focus:ring-2 focus:ring-primary focus:outline-none transition-all" />
                <input type="email" placeholder="Your Email" className="w-full bg-card border border-border rounded-lg px-4 py-3 text-sm text-foreground focus:ring-2 focus:ring-primary focus:outline-none transition-all" />
                <select className="w-full bg-card border border-border rounded-lg px-4 py-3 text-sm text-foreground focus:ring-2 focus:ring-primary focus:outline-none transition-all">
                  <option>Select Subject</option>
                  <option>General Inquiry</option>
                  <option>Sports & Booking</option>
                  <option>Events</option>
                  <option>Technical Support</option>
                </select>
                <textarea placeholder="Your Message" rows={5} className="w-full bg-card border border-border rounded-lg px-4 py-3 text-sm text-foreground focus:ring-2 focus:ring-primary focus:outline-none transition-all resize-none" />
                <Button className="w-full" size="lg">Send Message →</Button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Map */}
      <section className="py-8">
        <div className="container mx-auto px-4">
          <div className="rounded-xl overflow-hidden shadow-card h-80">
            <iframe
              src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3961.012456!2d79.9710!3d6.9147!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x0%3A0x0!2zNsKwNTQnNTMuMCJOIDc5wrA1OCcxNS42IkU!5e0!3m2!1sen!2slk!4v1234567890"
              width="100%"
              height="100%"
              style={{ border: 0 }}
              allowFullScreen
              loading="lazy"
              title="Campus Map"
            />
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="py-16 bg-surface">
        <div className="container mx-auto px-4 max-w-2xl">
          <div className="text-center mb-10">
            <SectionLabel label="FAQ" />
            <SectionHeading>Frequently Asked Questions</SectionHeading>
          </div>
          <div className="space-y-3">
            {faqs.map((faq, i) => (
              <div key={i} className="bg-card rounded-xl shadow-card overflow-hidden">
                <button
                  onClick={() => setOpenFaq(openFaq === i ? null : i)}
                  className="w-full flex items-center justify-between p-5 text-left"
                >
                  <span className="font-semibold text-foreground text-sm font-sans">{faq.q}</span>
                  {openFaq === i ? <ChevronUp className="h-5 w-5 text-primary" /> : <ChevronDown className="h-5 w-5 text-muted-foreground" />}
                </button>
                {openFaq === i && (
                  <div className="px-5 pb-5 text-sm text-muted-foreground animate-[fade-in_0.2s_ease-out]">
                    {faq.a}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
};

export default Contact;
