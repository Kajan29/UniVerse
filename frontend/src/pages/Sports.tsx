import { Link } from "react-router-dom";
import Navbar from "@/components/landing/Navbar";
import Footer from "@/components/landing/Footer";
import HeroSection from "@/components/landing/HeroSection";
import { SectionLabel, SectionHeading, ViewAllButton } from "@/components/landing/SectionComponents";
import { Button } from "@/components/ui/button";

const sports = [
  { name: "Cricket", icon: "🏏", teams: 8 },
  { name: "Football", icon: "⚽", teams: 6 },
  { name: "Basketball", icon: "🏀", teams: 4 },
  { name: "Volleyball", icon: "🏐", teams: 5 },
  { name: "Badminton", icon: "🏸", teams: 6 },
  { name: "Swimming", icon: "🏊", teams: 3 },
];

const leaderboard = [
  { rank: 1, team: "Universe XI", matches: 12, record: "10/1/1", points: 31, border: "border-l-accent" },
  { rank: 2, team: "Royal Lions", matches: 12, record: "8/3/1", points: 25, border: "border-l-muted-foreground" },
  { rank: 3, team: "City Eagles", matches: 12, record: "7/4/1", points: 22, border: "border-l-primary-dark" },
  { rank: 4, team: "Thunder Hawks", matches: 12, record: "6/5/1", points: 19, border: "" },
  { rank: 5, team: "Storm Riders", matches: 12, record: "5/6/1", points: 16, border: "" },
];

const Sports = () => {
  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      <HeroSection
        backgroundImage="/images/sports-hero.jpg"
        title={<>Sports at <span className="text-primary">Universe</span></>}
        subtitle="Real-time tournaments, court booking & team management"
        breadcrumb={{ label: "Home", current: "Sports" }}
        minHeight="min-h-[60vh]"
        badge={
          <span className="inline-flex items-center gap-2 bg-success/20 text-success text-sm font-semibold px-4 py-2 rounded-full">
            <span className="w-2 h-2 bg-success rounded-full animate-live-pulse" /> Live Tournaments Active
          </span>
        }
      />

      {/* Sports Categories */}
      <section className="py-16 bg-background">
        <div className="container mx-auto px-4">
          <SectionLabel label="Categories" />
          <SectionHeading>Choose Your Sport</SectionHeading>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 mt-8">
            {sports.map((sport) => (
              <div key={sport.name} className="bg-card rounded-xl p-6 text-center shadow-card hover:shadow-card-hover hover:-translate-y-1 transition-all cursor-pointer">
                <div className="w-14 h-14 bg-primary/10 rounded-full flex items-center justify-center mx-auto text-2xl mb-3">
                  {sport.icon}
                </div>
                <h4 className="font-semibold text-foreground text-sm font-sans">{sport.name}</h4>
                <p className="text-xs text-muted-foreground mt-1">{sport.teams} active teams</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Featured Tournament */}
      <section className="py-16 bg-surface">
        <div className="container mx-auto px-4">
          <SectionLabel label="Featured" />
          <SectionHeading>Inter-University Cricket Tournament 2026</SectionHeading>
          <div className="mt-8 bg-card rounded-xl overflow-hidden shadow-card border-t-4 border-t-primary">
            <div className="grid md:grid-cols-2">
              <div className="relative h-64 md:h-auto bg-cover bg-center" style={{ backgroundImage: "url('/images/sports-cricket.jpg')" }}>
                <div className="absolute top-4 left-4 flex items-center gap-2 bg-success text-success-foreground text-xs font-bold px-3 py-1.5 rounded-full">
                  <span className="w-2 h-2 bg-success-foreground rounded-full animate-live-pulse" /> LIVE
                </div>
              </div>
              <div className="p-8">
                <h3 className="text-xl font-bold font-sans text-foreground mb-6">Semi-Final Match</h3>
                <div className="flex items-center justify-between bg-surface rounded-lg p-6">
                  <div className="text-center">
                    <div className="text-sm font-bold text-foreground">Universe XI</div>
                    <div className="text-3xl font-bold text-primary font-display mt-2">245/6</div>
                    <div className="text-xs text-muted-foreground mt-1">48.3 overs</div>
                  </div>
                  <div className="text-lg font-bold text-muted-foreground">VS</div>
                  <div className="text-center">
                    <div className="text-sm font-bold text-foreground">Royal Lions</div>
                    <div className="text-3xl font-bold text-foreground/50 font-display mt-2">198/10</div>
                    <div className="text-xs text-muted-foreground mt-1">45.2 overs</div>
                  </div>
                </div>
                <p className="text-sm text-success font-semibold mt-4">Universe XI won by 47 runs 🎉</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Court Booking */}
      <section className="py-16 bg-surface">
        <div className="container mx-auto px-4 text-center">
          <SectionLabel label="Booking" />
          <SectionHeading>Book Your Court</SectionHeading>
          <p className="text-muted-foreground mt-2 max-w-md mx-auto">Reserve your preferred court and time slot for practice sessions.</p>
          <div className="mt-8 bg-card rounded-xl p-8 shadow-card max-w-2xl mx-auto">
            <div className="grid md:grid-cols-3 gap-4">
              <select className="bg-surface border border-border rounded-lg px-4 py-3 text-sm text-foreground font-sans">
                <option>Select Sport</option>
                {sports.map(s => <option key={s.name}>{s.name}</option>)}
              </select>
              <input type="date" className="bg-surface border border-border rounded-lg px-4 py-3 text-sm text-foreground font-sans" />
              <select className="bg-surface border border-border rounded-lg px-4 py-3 text-sm text-foreground font-sans">
                <option>Select Time</option>
                <option>8:00 AM - 10:00 AM</option>
                <option>10:00 AM - 12:00 PM</option>
                <option>2:00 PM - 4:00 PM</option>
                <option>4:00 PM - 6:00 PM</option>
              </select>
            </div>
            <Button className="mt-6 w-full md:w-auto" size="lg">Book Now →</Button>
          </div>
        </div>
      </section>

      {/* Leaderboard */}
      <section className="py-16 bg-background">
        <div className="container mx-auto px-4">
          <SectionLabel label="Rankings" />
          <SectionHeading>Live Leaderboard</SectionHeading>
          <div className="mt-8 bg-card rounded-xl overflow-hidden shadow-card">
            <div className="bg-primary text-primary-foreground grid grid-cols-5 px-6 py-3 text-sm font-semibold font-sans">
              <span>Rank</span><span>Team</span><span>Matches</span><span>W/L/D</span><span>Points</span>
            </div>
            {leaderboard.map((row) => (
              <div key={row.rank} className={`grid grid-cols-5 px-6 py-4 text-sm border-b border-border last:border-0 ${row.border ? `border-l-4 ${row.border}` : ""}`}>
                <span className="font-bold text-foreground">#{row.rank}</span>
                <span className="font-semibold text-foreground">{row.team}</span>
                <span className="text-muted-foreground">{row.matches}</span>
                <span className="text-muted-foreground">{row.record}</span>
                <span className="font-bold text-primary">{row.points}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
};

export default Sports;
