import { Loader2 } from "lucide-react";
import { Skeleton } from "../../ui/skeleton";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
  BarChart,
  Bar,
} from "recharts";

// Mock data for booking distribution and events
const bookingDistribution = [
  { name: "Sports Hall", value: 35, color: "#0f3460" },
  { name: "Conference Rooms", value: 25, color: "#e53935" },
  { name: "Auditorium", value: 20, color: "#2196f3" },
  { name: "Labs", value: 12, color: "#4caf50" },
  { name: "Others", value: 8, color: "#ff9800" },
];

const eventsPerMonth = [
  { month: "Sep", events: 8 },
  { month: "Oct", events: 12 },
  { month: "Nov", events: 10 },
  { month: "Dec", events: 15 },
  { month: "Jan", events: 7 },
  { month: "Feb", events: 11 },
  { month: "Mar", events: 14 },
];

interface UserGrowth {
  month: string;
  year: number;
  users: number;
}

interface UserDistribution {
  byStatus: { name: string; value: number; color: string }[];
  byRole: { name: string; value: number; color: string }[];
  total: number;
}

interface ChartsSectionProps {
  userGrowth: UserGrowth[];
  distribution: UserDistribution | null;
  isLoading: boolean;
}

const ChartCard = ({ title, subtitle, children }: { title: string; subtitle?: string; children: React.ReactNode }) => (
  <div className="bg-card rounded-2xl p-5 shadow-card border border-border">
    <div className="mb-4">
      <h3 className="font-semibold text-foreground">{title}</h3>
      {subtitle && <p className="text-xs text-muted-foreground mt-0.5">{subtitle}</p>}
    </div>
    {children}
  </div>
);

const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-card border border-border rounded-xl px-3 py-2 shadow-lg">
        <p className="text-xs font-semibold text-foreground">{label}</p>
        {payload.map((entry: any, i: number) => (
          <p key={i} className="text-xs" style={{ color: entry.color }}>
            {entry.name}: {entry.value.toLocaleString()}
          </p>
        ))}
      </div>
    );
  }
  return null;
};

export const ChartsSection = ({ userGrowth, distribution, isLoading }: ChartsSectionProps) => {
  if (isLoading) {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* User Growth chart skeleton — 2/3 width */}
        <div className="lg:col-span-2 bg-card rounded-2xl p-5 shadow-card border border-border">
          <Skeleton className="h-4 w-28 mb-1" />
          <Skeleton className="h-3 w-48 mb-4" />
          <Skeleton className="h-[220px] w-full rounded-xl" />
        </div>
        {/* Distribution pie skeleton — 1/3 width */}
        <div className="bg-card rounded-2xl p-5 shadow-card border border-border">
          <Skeleton className="h-4 w-24 mb-1" />
          <Skeleton className="h-3 w-36 mb-4" />
          <Skeleton className="h-[220px] w-full rounded-xl" />
        </div>
        {/* Events bar chart skeleton — full width */}
        <div className="lg:col-span-3 bg-card rounded-2xl p-5 shadow-card border border-border">
          <Skeleton className="h-4 w-32 mb-1" />
          <Skeleton className="h-3 w-44 mb-4" />
          <Skeleton className="h-[200px] w-full rounded-xl" />
        </div>
      </div>
    );
  }

  // Filter out zero values for pie chart
  const roleData = distribution?.byRole.filter(r => r.value > 0) || [];
  const statusData = distribution?.byStatus.filter(s => s.value > 0) || [];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
      {/* Line Chart – User Growth */}
      <div className="lg:col-span-2">
        <ChartCard title="User Growth" subtitle="Cumulative users over the past 12 months">
          <ResponsiveContainer width="100%" height={220}>
            <LineChart data={userGrowth} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="userGrowthGrad" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="hsl(214, 73%, 22%)" />
                  <stop offset="100%" stopColor="hsl(199, 89%, 48%)" />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(220, 13%, 91%)" vertical={false} />
              <XAxis dataKey="month" tick={{ fontSize: 11, fill: "hsl(220, 9%, 46%)" }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: "hsl(220, 9%, 46%)" }} axisLine={false} tickLine={false} />
              <Tooltip content={<CustomTooltip />} />
              <Line
                type="monotone"
                dataKey="users"
                stroke="url(#userGrowthGrad)"
                strokeWidth={3}
                dot={{ fill: "hsl(214, 73%, 22%)", r: 4, strokeWidth: 2, stroke: "hsl(0, 0%, 100%)" }}
                activeDot={{ r: 6, strokeWidth: 2, stroke: "hsl(0, 0%, 100%)" }}
              />
            </LineChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      {/* Pie Chart – User Distribution by Role */}
      <div>
        <ChartCard title="Users by Role" subtitle="Distribution by membership type">
          <ResponsiveContainer width="100%" height={220}>
            <PieChart>
              <Pie
                data={roleData}
                cx="50%"
                cy="45%"
                innerRadius={55}
                outerRadius={80}
                paddingAngle={4}
                dataKey="value"
              >
                {roleData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} strokeWidth={0} />
                ))}
              </Pie>
              <Tooltip
                formatter={(value) => [value, "users"]}
                contentStyle={{
                  background: "hsl(0, 0%, 100%)",
                  border: "1px solid hsl(220, 13%, 91%)",
                  borderRadius: "12px",
                  fontSize: "11px",
                }}
              />
              <Legend
                iconType="circle"
                iconSize={8}
                wrapperStyle={{ fontSize: "11px", paddingTop: "8px" }}
              />
            </PieChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      {/* Pie Chart – User Status Distribution */}
      <div className="lg:col-span-3">
        <ChartCard title="User Status Overview" subtitle="Active, Blocked, and Pending users">
          <div className="flex items-center justify-center gap-8">
            <ResponsiveContainer width={200} height={180}>
              <PieChart>
                <Pie
                  data={statusData}
                  cx="50%"
                  cy="50%"
                  innerRadius={50}
                  outerRadius={70}
                  paddingAngle={4}
                  dataKey="value"
                >
                  {statusData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} strokeWidth={0} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value) => [value, "users"]}
                  contentStyle={{
                    background: "hsl(0, 0%, 100%)",
                    border: "1px solid hsl(220, 13%, 91%)",
                    borderRadius: "12px",
                    fontSize: "11px",
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="space-y-3">
              {statusData.map((item, i) => (
                <div key={i} className="flex items-center gap-3">
                  <div className="w-3 h-3 rounded-full" style={{ backgroundColor: item.color }} />
                  <div>
                    <p className="text-sm font-semibold text-foreground">{item.value.toLocaleString()}</p>
                    <p className="text-xs text-muted-foreground">{item.name}</p>
                  </div>
                </div>
              ))}
              <div className="pt-2 border-t border-border">
                <p className="text-lg font-bold text-foreground">{distribution?.total?.toLocaleString() || 0}</p>
                <p className="text-xs text-muted-foreground">Total Users</p>
              </div>
            </div>
          </div>
        </ChartCard>
      </div>

      {/* Pie Chart – Booking Distribution */}
      <div>
        <ChartCard title="Booking Distribution" subtitle="By venue type">
          <ResponsiveContainer width="100%" height={220}>
            <PieChart>
              <Pie
                data={bookingDistribution}
                cx="50%"
                cy="45%"
                innerRadius={55}
                outerRadius={80}
                paddingAngle={4}
                dataKey="value"
              >
                {bookingDistribution.map((entry, index) => (
                  <Cell key={`cell-booking-${index}`} fill={entry.color} strokeWidth={0} />
                ))}
              </Pie>
              <Tooltip
                formatter={(value) => [`${value}%`, ""]}
                contentStyle={{
                  background: "hsl(0, 0%, 100%)",
                  border: "1px solid hsl(220, 13%, 91%)",
                  borderRadius: "12px",
                  fontSize: "11px",
                }}
              />
              <Legend
                iconType="circle"
                iconSize={8}
                wrapperStyle={{ fontSize: "11px", paddingTop: "8px" }}
              />
            </PieChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      {/* Bar Chart – Events per Month */}
      <div className="lg:col-span-2">
        <ChartCard title="Events per Month" subtitle="Number of events organised each month">
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={eventsPerMonth} margin={{ top: 5, right: 10, left: -20, bottom: 0 }} barSize={32}>
              <defs>
                <linearGradient id="barGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="hsl(1, 76%, 55%)" />
                  <stop offset="100%" stopColor="hsl(1, 76%, 70%)" />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(220, 13%, 91%)" vertical={false} />
              <XAxis dataKey="month" tick={{ fontSize: 11, fill: "hsl(220, 9%, 46%)" }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: "hsl(220, 9%, 46%)" }} axisLine={false} tickLine={false} />
              <Tooltip content={<CustomTooltip />} />
              <Bar dataKey="events" fill="url(#barGrad)" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>
    </div>
  );
};
