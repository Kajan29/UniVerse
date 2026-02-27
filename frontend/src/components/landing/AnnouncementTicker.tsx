const AnnouncementTicker = () => {
  const announcements = [
    "🏆 Inter-University Cricket Finals — March 15",
    "🎨 AI Poster Design Workshop — Register Now",
    "📅 Annual Cultural Fest Registration Open",
    "🏅 Universe Basketball Team Wins Regional Championship",
    "📸 New Gallery: Spring Campus Photography Contest",
    "🎉 Hackathon 2026 — April 5-6",
  ];

  const text = announcements.join("   •   ");

  return (
    <div className="bg-primary overflow-hidden py-3">
      <div className="animate-ticker whitespace-nowrap flex">
        <span className="text-primary-foreground font-semibold text-sm mx-4">📢 {text}   •   </span>
        <span className="text-primary-foreground font-semibold text-sm mx-4">📢 {text}   •   </span>
      </div>
    </div>
  );
};

export default AnnouncementTicker;
