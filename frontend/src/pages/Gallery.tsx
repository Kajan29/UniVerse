import { useState } from "react";
import { Link } from "react-router-dom";
import Navbar from "@/components/landing/Navbar";
import Footer from "@/components/landing/Footer";
import HeroSection from "@/components/landing/HeroSection";
import { SectionLabel, SectionHeading } from "@/components/landing/SectionComponents";
import { Button } from "@/components/ui/button";

const categories = ["All", "Events", "Sports", "Academic", "AI Generated"];

const photos = [
  { img: "/images/gallery-1.jpg", title: "Campus Autumn Walk", category: "Academic" },
  { img: "/images/gallery-2.jpg", title: "Graduation Celebration", category: "Events" },
  { img: "/images/gallery-3.jpg", title: "Robotics Lab Session", category: "Academic" },
  { img: "/images/gallery-4.jpg", title: "Cultural Dance Night", category: "Events" },
  { img: "/images/gallery-5.jpg", title: "Tech Fest AI Poster", category: "AI Generated", ai: true },
  { img: "/images/sports-basketball.jpg", title: "Basketball Championship", category: "Sports" },
  { img: "/images/sports-cricket.jpg", title: "Cricket Match Day", category: "Sports" },
  { img: "/images/hero-campus.jpg", title: "Campus Aerial View", category: "Academic" },
  { img: "/images/events-hero.jpg", title: "Festival Crowd", category: "Events" },
];

const Gallery = () => {
  const [activeTab, setActiveTab] = useState("All");
  const filtered = activeTab === "All" ? photos : photos.filter(p => p.category === activeTab);

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      <HeroSection
        backgroundImage="/images/gallery-hero.jpg"
        overlayClass="bg-gradient-to-br from-primary/80 via-primary-dark/70 to-navy/80"
        title="Campus Gallery"
        subtitle="Explore moments, memories & AI-created artwork"
        breadcrumb={{ label: "Home", current: "Gallery" }}
      />

      {/* Filter Tabs + Grid */}
      <section className="py-16 bg-background">
        <div className="container mx-auto px-4">
          <div className="flex flex-wrap gap-2 mb-10 justify-center">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setActiveTab(cat)}
                className={`px-5 py-2 rounded-full text-sm font-semibold transition-all
                  ${activeTab === cat ? "bg-primary text-primary-foreground" : "bg-surface text-foreground hover:bg-primary/10"}`}
              >
                {cat}
              </button>
            ))}
          </div>
          <div className="columns-1 sm:columns-2 lg:columns-3 gap-4 space-y-4">
            {filtered.map((photo, i) => (
              <div key={i} className="relative group rounded-xl overflow-hidden break-inside-avoid cursor-pointer">
                <img src={photo.img} alt={photo.title} className="w-full object-cover" loading="lazy" />
                <div className="absolute inset-0 bg-primary/0 group-hover:bg-primary/70 transition-all duration-300 flex flex-col items-center justify-center">
                  <span className="text-primary-foreground font-semibold opacity-0 group-hover:opacity-100 transition-opacity text-sm">{photo.title}</span>
                </div>
                {photo.ai && (
                  <span className="absolute top-2 right-2 bg-primary text-primary-foreground text-xs font-bold px-2 py-1 rounded-full">🤖 AI Generated</span>
                )}
                <span className="absolute bottom-2 left-2 bg-navy/80 text-navy-foreground text-xs px-2 py-1 rounded-full">{photo.category}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* AI Showcase */}
      <section className="py-16 bg-navy">
        <div className="container mx-auto px-4 text-center">
          <SectionLabel label="AI Showcase" />
          <SectionHeading className="text-navy-foreground">AI-Generated Campus Art</SectionHeading>
          <p className="text-navy-foreground/60 mt-2 max-w-lg mx-auto text-sm">Powered by Universe AI · OpenAI Integration</p>
          <div className="grid md:grid-cols-3 gap-6 mt-10 max-w-4xl mx-auto">
            {["/images/gallery-5.jpg", "/images/gallery-5.jpg", "/images/gallery-5.jpg"].map((img, i) => (
              <div key={i} className="relative rounded-xl overflow-hidden group">
                <img src={img} alt="AI poster" className="w-full h-72 object-cover" loading="lazy" />
                <span className="absolute top-3 left-3 bg-primary text-primary-foreground text-xs font-bold px-3 py-1 rounded-full">
                  ✨ AI Generated
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Submit */}
      <section className="py-16 bg-surface">
        <div className="container mx-auto px-4 max-w-xl text-center">
          <SectionLabel label="Submit" />
          <SectionHeading>Share Your Moments</SectionHeading>
          <p className="text-muted-foreground mt-2 text-sm">All submissions reviewed before publishing</p>
          <div className="mt-8 bg-card rounded-xl p-8 shadow-card text-left">
            <div className="space-y-4">
              <input type="text" placeholder="Photo Title" className="w-full bg-surface border border-border rounded-lg px-4 py-3 text-sm text-foreground" />
              <select className="w-full bg-surface border border-border rounded-lg px-4 py-3 text-sm text-foreground">
                <option>Select Category</option>
                {categories.filter(c => c !== "All").map(c => <option key={c}>{c}</option>)}
              </select>
              <div className="border-2 border-dashed border-border rounded-lg p-8 text-center text-muted-foreground text-sm cursor-pointer hover:border-primary transition-colors">
                📁 Click to upload image
              </div>
              <Button className="w-full">Submit for Review</Button>
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
};

export default Gallery;
