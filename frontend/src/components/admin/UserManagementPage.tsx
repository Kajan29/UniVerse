import { useState } from "react";
import {
  UserPlus, Search, Eye, Pencil, Trash2,
  ChevronLeft, ChevronRight, X, CheckCircle2, XCircle, Clock,
  ShieldCheck, GraduationCap, Briefcase, Users
} from "lucide-react";
import { cn } from "../../utils/cn";
import { mockUsers } from "../../data/adminMockData";
// AdminUser type from "../../types/admin" available if needed

const ROLES = ["All", "Admin", "Student", "Staff", "Faculty"];
const STATUSES = ["All", "Active", "Blocked", "Pending"];
const PAGE_SIZE = 8;

const statusConfig: Record<string, { label: string; icon: React.ElementType; className: string }> = {
  Active: { label: "Active", icon: CheckCircle2, className: "bg-green-500/10 text-green-500 border border-green-500/20" },
  Blocked: { label: "Blocked", icon: XCircle, className: "bg-red-500/10 text-red-500 border border-red-500/20" },
  Pending: { label: "Pending", icon: Clock, className: "bg-yellow-500/10 text-yellow-600 border border-yellow-500/20" },
};

const roleConfig: Record<string, { icon: React.ElementType; className: string }> = {
  Admin: { icon: ShieldCheck, className: "bg-primary/10 text-primary border border-primary/20" },
  Student: { icon: GraduationCap, className: "bg-blue-500/10 text-blue-500 border border-blue-500/20" },
  Staff: { icon: Briefcase, className: "bg-red-500/10 text-red-500 border border-red-500/20" },
  Faculty: { icon: Users, className: "bg-green-500/10 text-green-500 border border-green-500/20" },
};

const avatarGradients = [
  "gradient-primary", "gradient-red", "gradient-info", "gradient-success", "gradient-warning",
];

interface AddUserModalProps {
  onClose: () => void;
}

const AddUserModal = ({ onClose }: AddUserModalProps) => {
  const [form, setForm] = useState({ name: "", email: "", role: "Student", status: "Active" });
  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-card rounded-2xl shadow-lg border border-border w-full max-w-md">
        <div className="flex items-center justify-between p-6 border-b border-border">
          <div>
            <h2 className="font-bold text-foreground text-lg">Add New User</h2>
            <p className="text-xs text-muted-foreground mt-0.5">Register a new university member</p>
          </div>
          <button onClick={onClose} className="w-8 h-8 rounded-xl bg-muted flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors">
            <X size={16} />
          </button>
        </div>
        <div className="p-6 space-y-4">
          {[
            { label: "Full Name", key: "name", placeholder: "e.g. John Smith", type: "text" },
            { label: "Email Address", key: "email", placeholder: "e.g. john@unihub.edu", type: "email" },
          ].map(({ label, key, placeholder, type }) => (
            <div key={key}>
              <label className="text-sm font-medium text-foreground block mb-1.5">{label}</label>
              <input
                type={type}
                placeholder={placeholder}
                value={form[key as keyof typeof form]}
                onChange={(e) => setForm({ ...form, [key]: e.target.value })}
                className="w-full px-3 py-2.5 rounded-xl border border-border bg-muted/50 text-sm text-foreground placeholder:text-muted-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/10 transition-all"
              />
            </div>
          ))}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-sm font-medium text-foreground block mb-1.5">Role</label>
              <select
                value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value })}
                className="w-full px-3 py-2.5 rounded-xl border border-border bg-muted/50 text-sm text-foreground outline-none focus:border-primary transition-all"
              >
                {["Admin", "Student", "Staff", "Faculty"].map(r => <option key={r}>{r}</option>)}
              </select>
            </div>
            <div>
              <label className="text-sm font-medium text-foreground block mb-1.5">Status</label>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
                className="w-full px-3 py-2.5 rounded-xl border border-border bg-muted/50 text-sm text-foreground outline-none focus:border-primary transition-all"
              >
                {["Active", "Blocked", "Pending"].map(s => <option key={s}>{s}</option>)}
              </select>
            </div>
          </div>
        </div>
        <div className="flex gap-3 p-6 pt-0">
          <button onClick={onClose} className="flex-1 px-4 py-2.5 rounded-xl border border-border text-sm font-medium text-foreground hover:bg-muted transition-colors">
            Cancel
          </button>
          <button onClick={onClose} className="flex-1 px-4 py-2.5 rounded-xl gradient-primary text-white text-sm font-semibold hover:opacity-90 transition-opacity shadow-md">
            Add User
          </button>
        </div>
      </div>
    </div>
  );
};

export const UserManagementPage = () => {
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [page, setPage] = useState(1);
  const [showAddModal, setShowAddModal] = useState(false);

  const filtered = mockUsers.filter((u) => {
    const matchSearch = u.name.toLowerCase().includes(search.toLowerCase()) || u.email.toLowerCase().includes(search.toLowerCase());
    const matchRole = roleFilter === "All" || u.role === roleFilter;
    const matchStatus = statusFilter === "All" || u.status === statusFilter;
    return matchSearch && matchRole && matchStatus;
  });

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paginated = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const stats = [
    { label: "Total Users", value: mockUsers.length, color: "text-primary" },
    { label: "Active", value: mockUsers.filter(u => u.status === "Active").length, color: "text-green-500" },
    { label: "Blocked", value: mockUsers.filter(u => u.status === "Blocked").length, color: "text-red-500" },
    { label: "Pending", value: mockUsers.filter(u => u.status === "Pending").length, color: "text-yellow-500" },
  ];

  return (
    <div className="space-y-5">
      {showAddModal && <AddUserModal onClose={() => setShowAddModal(false)} />}

      {/* Page header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">User Management</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Manage all university members and their roles</p>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl gradient-primary text-white text-sm font-semibold hover:opacity-90 transition-opacity shadow-md"
        >
          <UserPlus size={16} />
          Add New User
        </button>
      </div>

      {/* Summary row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {stats.map((s) => (
          <div key={s.label} className="bg-card rounded-xl p-4 border border-border shadow-card">
            <p className="text-xs text-muted-foreground">{s.label}</p>
            <p className={cn("text-2xl font-bold mt-1", s.color)}>{s.value}</p>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="bg-card rounded-2xl border border-border shadow-card">
        <div className="flex flex-col md:flex-row gap-3 p-4 border-b border-border">
          {/* Search */}
          <div className="flex items-center gap-2 px-3 py-2 rounded-xl border border-border bg-muted/50 flex-1">
            <Search size={15} className="text-muted-foreground flex-shrink-0" />
            <input
              type="text"
              placeholder="Search by name or email..."
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              className="bg-transparent border-none outline-none text-sm text-foreground placeholder:text-muted-foreground w-full"
            />
            {search && (
              <button onClick={() => setSearch("")} className="text-muted-foreground hover:text-foreground">
                <X size={14} />
              </button>
            )}
          </div>
          {/* Role filter */}
          <div className="flex gap-1.5 flex-wrap">
            {ROLES.map((r) => (
              <button
                key={r}
                onClick={() => { setRoleFilter(r); setPage(1); }}
                className={cn(
                  "px-3 py-1.5 rounded-xl text-xs font-semibold transition-all border",
                  roleFilter === r
                    ? "gradient-primary text-white border-transparent"
                    : "border-border text-muted-foreground hover:border-primary/40 hover:text-foreground"
                )}
              >
                {r}
              </button>
            ))}
          </div>
          {/* Status filter */}
          <div className="flex gap-1.5 flex-wrap">
            {STATUSES.map((s) => (
              <button
                key={s}
                onClick={() => { setStatusFilter(s); setPage(1); }}
                className={cn(
                  "px-3 py-1.5 rounded-xl text-xs font-semibold transition-all border",
                  statusFilter === s
                    ? "bg-foreground text-background border-transparent"
                    : "border-border text-muted-foreground hover:border-foreground/40 hover:text-foreground"
                )}
              >
                {s}
              </button>
            ))}
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="bg-muted/30">
                {["User", "Role", "Status", "Joined", "Actions"].map(h => (
                  <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider first:pl-5">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {paginated.map((user, i) => {
                const statusCfg = statusConfig[user.status] || statusConfig.Active;
                const StatusIcon = statusCfg.icon;
                const roleCfg = roleConfig[user.role] || roleConfig.Student;
                const RoleIcon = roleCfg.icon;
                return (
                  <tr key={user.id} className="hover:bg-muted/20 transition-colors">
                    <td className="pl-5 pr-4 py-3.5">
                      <div className="flex items-center gap-3">
                        <div className={cn("w-9 h-9 rounded-xl flex items-center justify-center text-white text-xs font-bold flex-shrink-0", avatarGradients[i % avatarGradients.length])}>
                          {user.avatar}
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-foreground">{user.name}</p>
                          <p className="text-xs text-muted-foreground">{user.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <span className={cn("inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-lg border", roleCfg.className)}>
                        <RoleIcon size={11} />{user.role}
                      </span>
                    </td>
                    <td className="px-4 py-3.5">
                      <span className={cn("inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-lg", statusCfg.className)}>
                        <StatusIcon size={11} />{user.status}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-sm text-muted-foreground">{user.joinedDate}</td>
                    <td className="px-4 py-3.5">
                      <div className="flex gap-1.5">
                        <button className="w-7 h-7 rounded-lg bg-muted flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted/80 transition-all"><Eye size={13} /></button>
                        <button className="w-7 h-7 rounded-lg bg-muted flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted/80 transition-all"><Pencil size={13} /></button>
                        <button className="w-7 h-7 rounded-lg bg-red-500/10 flex items-center justify-center text-red-500 hover:bg-red-500 hover:text-white transition-all"><Trash2 size={13} /></button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="flex items-center justify-between p-4 border-t border-border">
          <p className="text-xs text-muted-foreground">
            Showing {paginated.length} of {filtered.length} users
          </p>
          <div className="flex items-center gap-1.5">
            <button
              disabled={page <= 1}
              onClick={() => setPage(p => p - 1)}
              className="w-8 h-8 rounded-lg border border-border flex items-center justify-center text-muted-foreground hover:bg-muted disabled:opacity-40 disabled:cursor-not-allowed transition-all"
            >
              <ChevronLeft size={14} />
            </button>
            <span className="text-xs font-medium text-foreground px-2">{page} / {totalPages}</span>
            <button
              disabled={page >= totalPages}
              onClick={() => setPage(p => p + 1)}
              className="w-8 h-8 rounded-lg border border-border flex items-center justify-center text-muted-foreground hover:bg-muted disabled:opacity-40 disabled:cursor-not-allowed transition-all"
            >
              <ChevronRight size={14} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
