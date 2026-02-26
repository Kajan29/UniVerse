import { Plus, Image, Video, FileText, Eye, Heart } from "lucide-react";

const posts = [
  { title: "Campus Life: Spring Edition", type: "Photo", author: "Media Team", date: "Feb 18", views: 1240, likes: 89, status: "Published" },
  { title: "Sports Day 2025 Highlights", type: "Video", author: "John Carter", date: "Feb 15", views: 3450, likes: 201, status: "Published" },
  { title: "New Library Wing Opening", type: "Article", author: "Sarah Mills", date: "Feb 14", views: 560, likes: 44, status: "Draft" },
  { title: "Orientation Week Recap", type: "Photo", author: "Media Team", date: "Feb 10", views: 2100, likes: 145, status: "Published" },
];

const typeIcon: Record<string, React.ElementType> = { Photo: Image, Video: Video, Article: FileText };
const typeColor: Record<string, string> = { Photo: "gradient-info", Video: "gradient-red", Article: "gradient-success" };

export const MediaClubPage = () => (
  <div className="space-y-5">
    <div className="flex items-center justify-between">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Media Club</h1>
        <p className="text-sm mt-0.5 text-muted-foreground">Manage posts, media and publications</p>
      </div>
      <button className="flex items-center gap-2 px-4 py-2.5 rounded-xl gradient-red text-white text-sm font-semibold hover:opacity-90 transition-opacity shadow-md">
        <Plus size={16} /> New Post
      </button>
    </div>

    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
      {[
        { label: "Total Posts", value: 567, color: "text-primary" },
        { label: "Published", value: 512, color: "text-green-500" },
        { label: "Drafts", value: 55, color: "text-yellow-500" },
        { label: "Total Views", value: "84K", color: "text-blue-500" },
      ].map(s => (
        <div key={s.label} className="rounded-xl p-4 shadow-card bg-card border border-border">
          <p className="text-xs text-muted-foreground">{s.label}</p>
          <p className={`text-2xl font-bold mt-1 ${s.color}`}>{s.value}</p>
        </div>
      ))}
    </div>

    <div className="rounded-2xl shadow-card bg-card border border-border">
      <div className="p-5 border-b border-border">
        <h3 className="font-semibold text-foreground">Recent Posts</h3>
      </div>
      <div>
        {posts.map((p, i) => {
          const Icon = typeIcon[p.type];
          return (
            <div key={i} className={`flex items-center gap-4 p-4 transition-colors ${i < posts.length - 1 ? 'border-b border-border' : ''}`}>
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-white flex-shrink-0 ${typeColor[p.type]}`}>
                <Icon size={18} />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold truncate text-foreground">{p.title}</p>
                <p className="text-xs text-muted-foreground">{p.author} · {p.date}</p>
              </div>
              <div className="flex items-center gap-4 text-xs flex-shrink-0 text-muted-foreground">
                <span className="flex items-center gap-1"><Eye size={11} />{p.views.toLocaleString()}</span>
                <span className="flex items-center gap-1"><Heart size={11} />{p.likes}</span>
              </div>
              <span className={`text-[10px] px-2.5 py-1 rounded-lg font-semibold border flex-shrink-0 ${p.status === "Published" ? "bg-green-500/10 text-green-500 border-green-500/20" : "bg-yellow-500/10 text-yellow-600 border-yellow-500/20"}`}>{p.status}</span>
            </div>
          );
        })}
      </div>
    </div>
  </div>
);
