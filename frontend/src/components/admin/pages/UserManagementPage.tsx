import React, { useState, useRef, useCallback, useEffect } from "react";
import {
  UserPlus, Search, Eye, Trash2,
  ChevronLeft, ChevronRight, X, CheckCircle2, XCircle, Clock,
  GraduationCap, Briefcase, Users, Upload, FileSpreadsheet,
  Download, Mail, AlertCircle, Loader2, FileText, Check, Copy, RefreshCw, Lock, LockOpen, Crown, Award, Shield, Plus
} from "lucide-react";
import { cn } from "../../../utils/cn";
import { useToast } from "../../../hooks";

// API base URL
const API_BASE = "/api/admin";

// Club membership interface
interface ClubMembership {
  id: number;
  clubType: string;
  position: string;
  joinedAt: string;
  isActive: boolean;
}

// User interface matching backend UserListDto
interface UserData {
  id: number;
  email: string;
  username: string;
  firstName: string;
  lastName: string;
  userType: string;
  role: string;
  clubPosition: string;
  department?: string;
  studentId?: string;
  phoneNumber?: string;
  isActive: boolean;
  accountLocked: boolean;
  failedLoginAttempts: number;
  lastLoginAt?: string;
  createdAt: string;
  clubMemberships?: ClubMembership[];
}

// Club types matching backend
const CLUB_TYPES = [
  { value: "MediaClub", label: "Media Club", icon: FileText, color: "bg-purple-500/10 text-purple-600" },
  { value: "SportsClub", label: "Sports Club", icon: Briefcase, color: "bg-green-500/10 text-green-600" },
  { value: "EventManagement", label: "Event Management", icon: Users, color: "bg-orange-500/10 text-orange-600" },
];

// User roles matching backend - only these two values are valid
const USER_ROLES = [
  { value: "NormalStudent", label: "Normal Student", icon: GraduationCap, color: "bg-blue-500/10 text-blue-600" },
  { value: "ClubMember", label: "Club Member", icon: Users, color: "bg-purple-500/10 text-purple-600" },
];

// Available clubs for club members
const AVAILABLE_CLUBS = [
  { value: "MediaClub", label: "Media Club", icon: FileText, color: "bg-purple-500/10 text-purple-600" },
  { value: "SportsClub", label: "Sports Club", icon: Briefcase, color: "bg-green-500/10 text-green-600" },
  { value: "EventManagement", label: "Event Management", icon: Users, color: "bg-orange-500/10 text-orange-600" },
];

// Club positions
const CLUB_POSITIONS = [
  { value: "None", label: "None", icon: Users },
  { value: "Member", label: "Member", icon: Users },
  { value: "Treasurer", label: "Treasurer", icon: Award },
  { value: "Secretary", label: "Secretary", icon: FileText },
  { value: "VicePresident", label: "Vice President", icon: Shield },
  { value: "President", label: "President", icon: Crown },
];

const positionConfig: Record<string, { icon: React.ElementType; className: string; label: string }> = {
  None: { icon: Users, className: "bg-gray-500/10 text-gray-500 border border-gray-500/20", label: "None" },
  Member: { icon: Users, className: "bg-slate-500/10 text-slate-500 border border-slate-500/20", label: "Member" },
  Treasurer: { icon: Award, className: "bg-emerald-500/10 text-emerald-500 border border-emerald-500/20", label: "Treasurer" },
  Secretary: { icon: FileText, className: "bg-cyan-500/10 text-cyan-500 border border-cyan-500/20", label: "Secretary" },
  VicePresident: { icon: Shield, className: "bg-indigo-500/10 text-indigo-500 border border-indigo-500/20", label: "Vice President" },
  President: { icon: Crown, className: "bg-amber-500/10 text-amber-500 border border-amber-500/20", label: "President" },
};

// User roles for filters - supports both base roles and club names
const ROLES = ["All", "NormalStudent", "ClubMember", "MediaClub", "SportsClub", "EventManagement"];
const ROLE_LABELS: Record<string, string> = {
  All: "All Users",
  NormalStudent: "Normal Students",
  ClubMember: "All Club Members",
  MediaClub: "Media Club",
  SportsClub: "Sports Club",
  EventManagement: "Event Management",
};
const STATUSES = ["All", "Active", "Blocked", "Pending"];
const PAGE_SIZE = 10;

const statusConfig: Record<string, { label: string; icon: React.ElementType; className: string }> = {
  Active: { label: "Active", icon: CheckCircle2, className: "bg-green-500/10 text-green-500 border border-green-500/20" },
  Blocked: { label: "Blocked", icon: XCircle, className: "bg-red-500/10 text-red-500 border border-red-500/20" },
  Pending: { label: "Pending", icon: Clock, className: "bg-yellow-500/10 text-yellow-600 border border-yellow-500/20" },
};

const roleConfig: Record<string, { icon: React.ElementType; className: string }> = {
  NormalStudent: { icon: GraduationCap, className: "bg-blue-500/10 text-blue-500 border border-blue-500/20" },
  ClubMember: { icon: Users, className: "bg-teal-500/10 text-teal-500 border border-teal-500/20" },
  MediaClub: { icon: FileText, className: "bg-purple-500/10 text-purple-500 border border-purple-500/20" },
  SportsClub: { icon: Briefcase, className: "bg-green-500/10 text-green-500 border border-green-500/20" },
  EventManagement: { icon: Users, className: "bg-orange-500/10 text-orange-500 border border-orange-500/20" },
};

const clubTypeConfig: Record<string, { icon: React.ElementType; className: string; label: string }> = {
  MediaClub: { icon: FileText, className: "bg-purple-500/10 text-purple-500 border border-purple-500/20", label: "Media Club" },
  SportsClub: { icon: Briefcase, className: "bg-green-500/10 text-green-500 border border-green-500/20", label: "Sports Club" },
  EventManagement: { icon: Users, className: "bg-orange-500/10 text-orange-500 border border-orange-500/20", label: "Event Management" },
};

const avatarGradients = [
  "gradient-primary", "gradient-red", "gradient-info", "gradient-success", "gradient-warning",
];

// Interface for form data
interface CreateUserForm {
  email: string;
  username: string;
  firstName: string;
  lastName: string;
  role: string;
  clubPosition: string;
  selectedClubs: string[]; // For ClubMember role - which clubs to join
  department: string;
  phoneNumber: string;
  address: string;
}

// Interface for imported users
interface ImportedUser {
  studentId: string;
  fullName: string;
  email: string;
  username: string;
  generatedPassword: string;
  emailSent: boolean;
}

interface ImportResult {
  totalRecords: number;
  successCount: number;
  failedCount: number;
  errors: string[];
  importedUsers: ImportedUser[];
}

// =====================================
// ADD USER MODAL COMPONENT
// =====================================
interface AddUserModalProps {
  onClose: () => void;
  onUserCreated?: () => void;
}

const AddUserModal = ({ onClose, onUserCreated }: AddUserModalProps) => {
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState<"manual" | "import">("manual");
  const [isLoading, setIsLoading] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [importResult, setImportResult] = useState<ImportResult | null>(null);
  const [showCredentials, setShowCredentials] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [form, setForm] = useState<CreateUserForm>({
    email: "",
    username: "",
    firstName: "",
    lastName: "",
    role: "NormalStudent",
    clubPosition: "None",
    selectedClubs: [],
    department: "",
    phoneNumber: "",
    address: "",
  });

  const [errors, setErrors] = useState<Partial<CreateUserForm>>({});

  // Validate form
  const validateForm = (): boolean => {
    const newErrors: Partial<CreateUserForm> = {};
    
    if (!form.email) newErrors.email = "Email is required";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) newErrors.email = "Invalid email format";
    
    if (!form.username) newErrors.username = "Username is required";
    else if (form.username.length < 3) newErrors.username = "Username must be at least 3 characters";
    
    if (!form.firstName) newErrors.firstName = "First name is required";
    if (!form.lastName) newErrors.lastName = "Last name is required";
    if (!form.role) newErrors.role = "Role is required";
    
    // Validate clubs selection for ClubMember role
    if (form.role === "ClubMember" && form.selectedClubs.length === 0) {
      newErrors.role = "Please select at least one club";
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // Handle manual user creation
  const handleCreateUser = async () => {
    if (!validateForm()) return;

    setIsLoading(true);
    try {
      // Build the request body based on role
      const requestBody: Record<string, unknown> = {
        email: form.email,
        username: form.username,
        firstName: form.firstName,
        lastName: form.lastName,
        role: form.role,
        department: form.department,
        phoneNumber: form.phoneNumber,
        address: form.address,
      };

      // Add club memberships if role is ClubMember
      if (form.role === "ClubMember" && form.selectedClubs.length > 0) {
        requestBody.clubMemberships = form.selectedClubs.map(club => ({
          clubType: club,
          position: form.clubPosition || "Member"
        }));
      }

      const response = await fetch("/api/admin/users", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${localStorage.getItem("accessToken")}`,
        },
        body: JSON.stringify(requestBody),
      });

      const data = await response.json();

      if (response.ok) {
        toast({
          title: "User Created Successfully",
          description: `Account created for ${form.firstName} ${form.lastName}. Credentials sent to their email.`,
          type: "success"
        });
        onUserCreated?.();
        handleClose();
      } else {
        toast({
          title: "Failed to Create User",
          description: data.message || "An error occurred",
          type: "error"
        });
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to connect to server",
        type: "error"
      });
    } finally {
      setIsLoading(false);
    }
  };

  // Handle file drag events
  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  }, []);

  // Handle file drop
  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileSelect(e.dataTransfer.files[0]);
    }
  }, []);

  // Handle file selection
  const handleFileSelect = (file: File) => {
    const validExtensions = [".csv", ".xlsx", ".xls"];
    const extension = file.name.toLowerCase().substring(file.name.lastIndexOf("."));
    
    if (!validExtensions.includes(extension)) {
      toast({
        title: "Invalid File Type",
        description: "Please upload a CSV or Excel file (.csv, .xlsx, .xls)",
        type: "error"
      });
      return;
    }

    setSelectedFile(file);
    setImportResult(null);
  };

  // Handle file input change
  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      handleFileSelect(e.target.files[0]);
    }
  };

  // Handle file import
  const handleImportUsers = async () => {
    if (!selectedFile) return;

    setIsLoading(true);
    try {
      const formData = new FormData();
      formData.append("ExcelFile", selectedFile);

      const response = await fetch("/api/admin/import-students", {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${localStorage.getItem("accessToken")}`,
        },
        body: formData,
      });

      const data = await response.json();

      if (response.ok) {
        setImportResult(data.result);
        setShowCredentials(true);
        toast({
          title: "Import Completed",
          description: `Successfully imported ${data.result.successCount} user(s). ${data.result.failedCount} failed.`,
          type: "success"
        });
        onUserCreated?.();
      } else {
        toast({
          title: "Import Failed",
          description: data.message || "An error occurred during import",
          type: "error"
        });
        if (data.result) {
          setImportResult(data.result);
        }
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to connect to server",
        type: "error"
      });
    } finally {
      setIsLoading(false);
    }
  };

  // Download template
  const handleDownloadTemplate = async (format: "csv" | "xlsx") => {
    try {
      const response = await fetch(`/api/admin/download-template?format=${format}`, {
        headers: {
          "Authorization": `Bearer ${localStorage.getItem("accessToken")}`,
        },
      });

      if (response.ok) {
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `student_import_template.${format}`;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        a.remove();
      }
    } catch (error) {
      toast({
        title: "Download Failed",
        description: "Failed to download template",
        type: "error"
      });
    }
  };

  // Copy credentials to clipboard
  const copyCredentials = (user: ImportedUser) => {
    const text = `Username: ${user.username}\nPassword: ${user.generatedPassword}`;
    navigator.clipboard.writeText(text);
    toast({
      title: "Copied",
      description: "Credentials copied to clipboard",
      type: "success"
    });
  };

  // Reset and close
  const handleClose = () => {
    setForm({
      email: "",
      username: "",
      firstName: "",
      lastName: "",
      role: "NormalStudent",
      clubPosition: "None",
      selectedClubs: [],
      department: "",
      phoneNumber: "",
      address: "",
    });
    setErrors({});
    setSelectedFile(null);
    setImportResult(null);
    setShowCredentials(false);
    setActiveTab("manual");
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-card rounded-2xl shadow-lg border border-border w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-border sticky top-0 bg-card z-10">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl gradient-primary flex items-center justify-center">
              <UserPlus className="h-5 w-5 text-white" />
            </div>
            <div>
              <h2 className="font-bold text-foreground text-lg">Add New Users</h2>
              <p className="text-xs text-muted-foreground">Create users manually or import from file</p>
            </div>
          </div>
          <button onClick={handleClose} className="w-8 h-8 rounded-xl bg-muted flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors">
            <X size={16} />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 p-4 border-b border-border bg-muted/30">
          <button
            onClick={() => setActiveTab("manual")}
            className={cn(
              "flex-1 flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-semibold transition-all",
              activeTab === "manual"
                ? "gradient-primary text-white shadow-md"
                : "bg-card border border-border text-muted-foreground hover:text-foreground"
            )}
          >
            <UserPlus size={16} />
            Manual Entry
          </button>
          <button
            onClick={() => setActiveTab("import")}
            className={cn(
              "flex-1 flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-semibold transition-all",
              activeTab === "import"
                ? "gradient-primary text-white shadow-md"
                : "bg-card border border-border text-muted-foreground hover:text-foreground"
            )}
          >
            <Upload size={16} />
            Bulk Import
          </button>
        </div>

        {/* Manual Entry Tab */}
        {activeTab === "manual" && (
          <div className="p-6 space-y-5">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium text-foreground block mb-1.5">First Name *</label>
                <input
                  type="text"
                  placeholder="John"
                  value={form.firstName}
                  onChange={(e) => setForm({ ...form, firstName: e.target.value })}
                  className={cn(
                    "w-full px-3 py-2.5 rounded-xl border bg-muted/50 text-sm text-foreground placeholder:text-muted-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/10 transition-all",
                    errors.firstName ? "border-red-500" : "border-border"
                  )}
                />
                {errors.firstName && <p className="text-xs text-red-500 mt-1">{errors.firstName}</p>}
              </div>
              <div>
                <label className="text-sm font-medium text-foreground block mb-1.5">Last Name *</label>
                <input
                  type="text"
                  placeholder="Doe"
                  value={form.lastName}
                  onChange={(e) => setForm({ ...form, lastName: e.target.value })}
                  className={cn(
                    "w-full px-3 py-2.5 rounded-xl border bg-muted/50 text-sm text-foreground placeholder:text-muted-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/10 transition-all",
                    errors.lastName ? "border-red-500" : "border-border"
                  )}
                />
                {errors.lastName && <p className="text-xs text-red-500 mt-1">{errors.lastName}</p>}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium text-foreground block mb-1.5">Email Address *</label>
                <input
                  type="email"
                  placeholder="john.doe@university.edu"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className={cn(
                    "w-full px-3 py-2.5 rounded-xl border bg-muted/50 text-sm text-foreground placeholder:text-muted-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/10 transition-all",
                    errors.email ? "border-red-500" : "border-border"
                  )}
                />
                {errors.email && <p className="text-xs text-red-500 mt-1">{errors.email}</p>}
              </div>
              <div>
                <label className="text-sm font-medium text-foreground block mb-1.5">Username *</label>
                <input
                  type="text"
                  placeholder="johndoe"
                  value={form.username}
                  onChange={(e) => setForm({ ...form, username: e.target.value })}
                  className={cn(
                    "w-full px-3 py-2.5 rounded-xl border bg-muted/50 text-sm text-foreground placeholder:text-muted-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/10 transition-all",
                    errors.username ? "border-red-500" : "border-border"
                  )}
                />
                {errors.username && <p className="text-xs text-red-500 mt-1">{errors.username}</p>}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium text-foreground block mb-1.5">Role *</label>
                <select
                  value={form.role}
                  onChange={(e) => {
                    const newRole = e.target.value;
                    setForm({ 
                      ...form, 
                      role: newRole,
                      clubPosition: newRole === "NormalStudent" ? "None" : (form.clubPosition === "None" ? "Member" : form.clubPosition),
                      selectedClubs: newRole === "NormalStudent" ? [] : form.selectedClubs
                    });
                  }}
                  className={cn(
                    "w-full px-3 py-2.5 rounded-xl border bg-muted/50 text-sm text-foreground outline-none focus:border-primary transition-all",
                    errors.role ? "border-red-500" : "border-border"
                  )}
                >
                  {USER_ROLES.map((role) => (
                    <option key={role.value} value={role.value}>{role.label}</option>
                  ))}
                </select>
                {errors.role && <p className="text-xs text-red-500 mt-1">{errors.role}</p>}
              </div>
              {form.role === "ClubMember" && (
                <div>
                  <label className="text-sm font-medium text-foreground block mb-1.5">Club Position *</label>
                  <select
                    value={form.clubPosition}
                    onChange={(e) => setForm({ ...form, clubPosition: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl border border-border bg-muted/50 text-sm text-foreground outline-none focus:border-primary transition-all"
                  >
                    {CLUB_POSITIONS.filter(p => p.value !== "None").map((pos) => (
                      <option key={pos.value} value={pos.value}>{pos.label}</option>
                    ))}
                  </select>
                </div>
              )}
              {form.role === "NormalStudent" && (
                <div>
                  <label className="text-sm font-medium text-foreground block mb-1.5">Department</label>
                  <input
                    type="text"
                    placeholder="Computer Science"
                    value={form.department}
                    onChange={(e) => setForm({ ...form, department: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl border border-border bg-muted/50 text-sm text-foreground placeholder:text-muted-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/10 transition-all"
                  />
                </div>
              )}
            </div>

            {form.role === "ClubMember" && (
              <>
                {/* Club Selection */}
                <div>
                  <label className="text-sm font-medium text-foreground block mb-2">Select Clubs *</label>
                  <div className="grid grid-cols-1 gap-2">
                    {AVAILABLE_CLUBS.map((club) => (
                      <label
                        key={club.value}
                        className={cn(
                          "flex items-center gap-3 p-3 rounded-xl border cursor-pointer transition-all",
                          form.selectedClubs.includes(club.value)
                            ? "border-primary bg-primary/5"
                            : "border-border bg-muted/30 hover:border-primary/50"
                        )}
                      >
                        <input
                          type="checkbox"
                          checked={form.selectedClubs.includes(club.value)}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setForm({ ...form, selectedClubs: [...form.selectedClubs, club.value] });
                            } else {
                              setForm({ ...form, selectedClubs: form.selectedClubs.filter(c => c !== club.value) });
                            }
                          }}
                          className="w-4 h-4 text-primary border-border rounded focus:ring-primary/20"
                        />
                        <club.icon className="w-4 h-4 text-muted-foreground" />
                        <span className="text-sm font-medium text-foreground">{club.label}</span>
                      </label>
                    ))}
                  </div>
                </div>
                {/* Department for ClubMember */}
                <div>
                  <label className="text-sm font-medium text-foreground block mb-1.5">Department</label>
                  <input
                    type="text"
                    placeholder="Computer Science"
                    value={form.department}
                    onChange={(e) => setForm({ ...form, department: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl border border-border bg-muted/50 text-sm text-foreground placeholder:text-muted-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/10 transition-all"
                  />
                </div>
              </>
            )}

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium text-foreground block mb-1.5">Phone Number</label>
                <input
                  type="text"
                  placeholder="+1234567890"
                  value={form.phoneNumber}
                  onChange={(e) => setForm({ ...form, phoneNumber: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-xl border border-border bg-muted/50 text-sm text-foreground placeholder:text-muted-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/10 transition-all"
                />
              </div>
              <div>
                <label className="text-sm font-medium text-foreground block mb-1.5">Address</label>
                <input
                  type="text"
                  placeholder="123 University St"
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-xl border border-border bg-muted/50 text-sm text-foreground placeholder:text-muted-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/10 transition-all"
                />
              </div>
            </div>

            {/* Info box */}
            <div className="bg-blue-50 dark:bg-blue-950/30 rounded-xl p-4 flex items-start gap-3">
              <Mail className="h-5 w-5 text-blue-600 mt-0.5 flex-shrink-0" />
              <div>
                <p className="text-sm font-medium text-blue-900 dark:text-blue-100">Automatic Notification</p>
                <p className="text-xs text-blue-700 dark:text-blue-300 mt-1">
                  A secure password will be generated automatically and sent to the user's email address along with their login credentials.
                </p>
              </div>
            </div>

            {/* Actions */}
            <div className="flex gap-3 pt-2">
              <button onClick={handleClose} className="flex-1 px-4 py-2.5 rounded-xl border border-border text-sm font-medium text-foreground hover:bg-muted transition-colors">
                Cancel
              </button>
              <button
                onClick={handleCreateUser}
                disabled={isLoading}
                className="flex-1 px-4 py-2.5 rounded-xl gradient-primary text-white text-sm font-semibold hover:opacity-90 transition-opacity shadow-md flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Creating...
                  </>
                ) : (
                  <>
                    <UserPlus size={16} />
                    Create User
                  </>
                )}
              </button>
            </div>
          </div>
        )}

        {/* Bulk Import Tab */}
        {activeTab === "import" && (
          <div className="p-6 space-y-5">
            {!showCredentials ? (
              <>
                {/* Download templates */}
                <div className="flex items-center justify-between p-4 bg-muted/30 rounded-xl border border-border">
                  <div>
                    <p className="text-sm font-medium text-foreground">Download Template</p>
                    <p className="text-xs text-muted-foreground">Use our template to ensure correct format</p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleDownloadTemplate("csv")}
                      className="px-3 py-2 rounded-lg border border-border text-sm font-medium text-foreground hover:bg-muted transition-colors flex items-center gap-2"
                    >
                      <Download size={14} />
                      CSV
                    </button>
                    <button
                      onClick={() => handleDownloadTemplate("xlsx")}
                      className="px-3 py-2 rounded-lg border border-border text-sm font-medium text-foreground hover:bg-muted transition-colors flex items-center gap-2"
                    >
                      <Download size={14} />
                      Excel
                    </button>
                  </div>
                </div>

                {/* File drop zone */}
                <div
                  className={cn(
                    "border-2 border-dashed rounded-xl p-8 text-center transition-all",
                    dragActive ? "border-primary bg-primary/5" : "border-border",
                    selectedFile && "border-green-500 bg-green-50 dark:bg-green-950/20"
                  )}
                  onDragEnter={handleDrag}
                  onDragLeave={handleDrag}
                  onDragOver={handleDrag}
                  onDrop={handleDrop}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".csv,.xlsx,.xls"
                    onChange={handleFileInputChange}
                    className="hidden"
                  />

                  {selectedFile ? (
                    <div className="space-y-3">
                      <div className="w-16 h-16 mx-auto rounded-xl bg-green-100 dark:bg-green-900/30 flex items-center justify-center">
                        <FileSpreadsheet className="h-8 w-8 text-green-600" />
                      </div>
                      <div>
                        <p className="font-medium text-foreground">{selectedFile.name}</p>
                        <p className="text-sm text-muted-foreground">
                          {(selectedFile.size / 1024).toFixed(1)} KB
                        </p>
                      </div>
                      <button
                        onClick={() => setSelectedFile(null)}
                        className="px-3 py-1.5 rounded-lg text-sm text-red-500 hover:bg-red-50 dark:hover:bg-red-950/20 flex items-center gap-1 mx-auto"
                      >
                        <X size={14} />
                        Remove
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <div className="w-16 h-16 mx-auto rounded-xl bg-muted flex items-center justify-center">
                        <Upload className="h-8 w-8 text-muted-foreground" />
                      </div>
                      <div>
                        <p className="font-medium text-foreground">Drop your file here</p>
                        <p className="text-sm text-muted-foreground">or click to browse</p>
                      </div>
                      <button
                        onClick={() => fileInputRef.current?.click()}
                        className="px-4 py-2 rounded-xl bg-muted text-sm font-medium text-foreground hover:bg-muted/80 transition-colors"
                      >
                        Select File
                      </button>
                      <p className="text-xs text-muted-foreground">
                        Supports CSV, XLSX, XLS files
                      </p>
                    </div>
                  )}
                </div>

                {/* Format info */}
                <div className="bg-amber-50 dark:bg-amber-950/30 rounded-xl p-4 border border-amber-200 dark:border-amber-800">
                  <div className="flex items-start gap-3">
                    <AlertCircle className="h-5 w-5 text-amber-600 mt-0.5 flex-shrink-0" />
                    <div>
                      <p className="text-sm font-medium text-amber-900 dark:text-amber-100">File Format Requirements</p>
                      <p className="text-xs text-amber-700 dark:text-amber-300 mt-1">
                        Columns: StudentId, FirstName, LastName, Email, PhoneNumber, Department, Role
                      </p>
                      <p className="text-xs text-amber-700 dark:text-amber-300 mt-1">
                        Valid Roles: NormalStudent, MediaClub, SportsClub, EventManagement
                      </p>
                    </div>
                  </div>
                </div>

                {/* Errors from previous import */}
                {importResult && importResult.errors.length > 0 && (
                  <div className="bg-red-50 dark:bg-red-950/20 rounded-xl p-4 max-h-32 overflow-y-auto border border-red-200 dark:border-red-800">
                    <p className="text-sm font-medium text-red-600 flex items-center gap-2 mb-2">
                      <XCircle className="h-4 w-4" />
                      Import Errors
                    </p>
                    <ul className="text-xs text-red-600 space-y-1">
                      {importResult.errors.map((error: string, i: number) => (
                        <li key={i}>• {error}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Actions */}
                <div className="flex gap-3 pt-2">
                  <button onClick={handleClose} className="flex-1 px-4 py-2.5 rounded-xl border border-border text-sm font-medium text-foreground hover:bg-muted transition-colors">
                    Cancel
                  </button>
                  <button
                    onClick={handleImportUsers}
                    disabled={!selectedFile || isLoading}
                    className="flex-1 px-4 py-2.5 rounded-xl gradient-primary text-white text-sm font-semibold hover:opacity-90 transition-opacity shadow-md flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    {isLoading ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Importing...
                      </>
                    ) : (
                      <>
                        <Upload size={16} />
                        Import Users
                      </>
                    )}
                  </button>
                </div>
              </>
            ) : (
              /* Import Results */
              <div className="space-y-5">
                {/* Summary */}
                <div className="grid grid-cols-3 gap-4">
                  <div className="bg-muted/30 rounded-xl p-4 text-center border border-border">
                    <p className="text-2xl font-bold text-foreground">{importResult?.totalRecords || 0}</p>
                    <p className="text-xs text-muted-foreground">Total Records</p>
                  </div>
                  <div className="bg-green-50 dark:bg-green-950/30 rounded-xl p-4 text-center border border-green-200 dark:border-green-800">
                    <p className="text-2xl font-bold text-green-600">{importResult?.successCount || 0}</p>
                    <p className="text-xs text-green-600">Successful</p>
                  </div>
                  <div className="bg-red-50 dark:bg-red-950/30 rounded-xl p-4 text-center border border-red-200 dark:border-red-800">
                    <p className="text-2xl font-bold text-red-600">{importResult?.failedCount || 0}</p>
                    <p className="text-xs text-red-600">Failed</p>
                  </div>
                </div>

                {/* Imported users with credentials */}
                {importResult?.importedUsers && importResult.importedUsers.length > 0 && (
                  <div className="border border-border rounded-xl overflow-hidden">
                    <div className="bg-muted/30 px-4 py-3 border-b border-border">
                      <p className="text-sm font-semibold text-foreground">Created Users & Credentials</p>
                    </div>
                    <div className="max-h-64 overflow-y-auto">
                      <table className="w-full">
                        <thead className="bg-muted/30 sticky top-0">
                          <tr>
                            <th className="text-left px-4 py-2 text-xs font-medium text-muted-foreground">Name</th>
                            <th className="text-left px-4 py-2 text-xs font-medium text-muted-foreground">Username</th>
                            <th className="text-left px-4 py-2 text-xs font-medium text-muted-foreground">Password</th>
                            <th className="text-left px-4 py-2 text-xs font-medium text-muted-foreground">Email</th>
                            <th className="text-left px-4 py-2 text-xs font-medium text-muted-foreground"></th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border">
                          {importResult.importedUsers.map((user: ImportedUser, i: number) => (
                            <tr key={i} className="hover:bg-muted/20">
                              <td className="px-4 py-2.5">
                                <p className="text-sm font-medium text-foreground">{user.fullName}</p>
                                <p className="text-xs text-muted-foreground">{user.email}</p>
                              </td>
                              <td className="px-4 py-2.5 font-mono text-sm text-foreground">{user.username}</td>
                              <td className="px-4 py-2.5 font-mono text-sm text-primary">{user.generatedPassword}</td>
                              <td className="px-4 py-2.5">
                                {user.emailSent ? (
                                  <span className="inline-flex items-center gap-1 text-xs font-medium px-2 py-1 rounded-lg bg-green-100 text-green-600 dark:bg-green-900/30">
                                    <Check size={12} />
                                    Sent
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1 text-xs font-medium px-2 py-1 rounded-lg bg-amber-100 text-amber-600 dark:bg-amber-900/30">
                                    <AlertCircle size={12} />
                                    Pending
                                  </span>
                                )}
                              </td>
                              <td className="px-4 py-2.5">
                                <button
                                  onClick={() => copyCredentials(user)}
                                  className="w-7 h-7 rounded-lg bg-muted flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted/80 transition-all"
                                >
                                  <Copy size={13} />
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {/* Errors */}
                {importResult?.errors && importResult.errors.length > 0 && (
                  <div className="bg-red-50 dark:bg-red-950/20 rounded-xl p-4 max-h-32 overflow-y-auto border border-red-200 dark:border-red-800">
                    <p className="text-sm font-medium text-red-600 flex items-center gap-2 mb-2">
                      <XCircle className="h-4 w-4" />
                      Errors ({importResult.errors.length})
                    </p>
                    <ul className="text-xs text-red-600 space-y-1">
                      {importResult.errors.map((error: string, i: number) => (
                        <li key={i}>• {error}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Actions */}
                <div className="flex gap-3 pt-2">
                  <button
                    onClick={() => { setShowCredentials(false); setSelectedFile(null); setImportResult(null); }}
                    className="flex-1 px-4 py-2.5 rounded-xl border border-border text-sm font-medium text-foreground hover:bg-muted transition-colors"
                  >
                    Import More
                  </button>
                  <button
                    onClick={handleClose}
                    className="flex-1 px-4 py-2.5 rounded-xl gradient-primary text-white text-sm font-semibold hover:opacity-90 transition-opacity shadow-md"
                  >
                    Done
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

// =====================================
// USER DETAIL MODAL WITH MULTI-CLUB MANAGEMENT
// =====================================
interface UserDetailModalProps {
  user: UserData;
  onClose: () => void;
  onStatusToggle: (userId: number, isActive: boolean) => void;
  onUnlock: (userId: number) => void;
  onDelete: (userId: number) => void;
  onRolePositionUpdate: () => void;
  getUserStatus: (user: UserData) => string;
  getInitials: (user: UserData) => string;
  formatDate: (dateStr?: string) => string;
}

const UserDetailModal = ({
  user,
  onClose,
  onStatusToggle,
  onUnlock,
  onDelete,
  onRolePositionUpdate,
  getUserStatus,
  getInitials,
  formatDate,
}: UserDetailModalProps) => {
  const { toast } = useToast();
  const [memberships, setMemberships] = useState<ClubMembership[]>([]);
  const [isLoadingMemberships, setIsLoadingMemberships] = useState(true);
  const [isAddingClub, setIsAddingClub] = useState(false);
  const [newClubType, setNewClubType] = useState("");
  const [newPosition, setNewPosition] = useState("Member");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [editingMembershipId, setEditingMembershipId] = useState<number | null>(null);
  const [editPosition, setEditPosition] = useState("");

  const userStatus = getUserStatus(user);

  // Fetch user's club memberships
  useEffect(() => {
    const fetchMemberships = async () => {
      setIsLoadingMemberships(true);
      try {
        const response = await fetch(`${API_BASE}/users/${user.id}/memberships`, {
          headers: {
            "Authorization": `Bearer ${localStorage.getItem("accessToken")}`,
          },
        });
        if (response.ok) {
          const data = await response.json();
          // The API returns UserWithMembershipsDto which has clubMemberships property
          setMemberships(data.clubMemberships || []);
        }
      } catch (error) {
        console.error("Failed to fetch memberships:", error);
      } finally {
        setIsLoadingMemberships(false);
      }
    };
    fetchMemberships();
  }, [user.id]);

  // Get available clubs (not already joined)
  const availableClubs = CLUB_TYPES.filter(
    (club) => !memberships.some((m) => m.clubType === club.value && m.isActive)
  );

  // Check if user has a leadership position
  const hasLeadershipPosition = memberships.some(
    (m) => m.isActive && ["President", "VicePresident", "Secretary", "Treasurer"].includes(m.position)
  );

  // Add club membership
  const handleAddClub = async () => {
    if (!newClubType) {
      toast({ title: "Error", description: "Please select a club", type: "error" });
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await fetch(`${API_BASE}/users/${user.id}/memberships`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${localStorage.getItem("accessToken")}`,
        },
        body: JSON.stringify({ clubType: newClubType, position: newPosition }),
      });

      if (response.ok) {
        const data = await response.json();
        setMemberships([...memberships, data]);
        setIsAddingClub(false);
        setNewClubType("");
        setNewPosition("Member");
        toast({ title: "Success", description: "Club membership added", type: "success" });
        onRolePositionUpdate();
      } else {
        const data = await response.json();
        toast({ title: "Error", description: data.message || "Failed to add membership", type: "error" });
      }
    } catch (error) {
      toast({ title: "Error", description: "Failed to connect to server", type: "error" });
    } finally {
      setIsSubmitting(false);
    }
  };

  // Update membership position
  const handleUpdatePosition = async (membershipId: number) => {
    setIsSubmitting(true);
    try {
      const response = await fetch(`${API_BASE}/memberships/${membershipId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${localStorage.getItem("accessToken")}`,
        },
        body: JSON.stringify({ position: editPosition }),
      });

      if (response.ok) {
        setMemberships(memberships.map((m) => 
          m.id === membershipId ? { ...m, position: editPosition } : m
        ));
        setEditingMembershipId(null);
        toast({ title: "Success", description: "Position updated", type: "success" });
        onRolePositionUpdate();
      } else {
        const data = await response.json();
        toast({ title: "Error", description: data.message || "Failed to update position", type: "error" });
      }
    } catch (error) {
      toast({ title: "Error", description: "Failed to connect to server", type: "error" });
    } finally {
      setIsSubmitting(false);
    }
  };

  // Remove membership
  const handleRemoveMembership = async (membershipId: number) => {
    if (!confirm("Are you sure you want to remove this club membership?")) return;

    try {
      const response = await fetch(`${API_BASE}/memberships/${membershipId}`, {
        method: "DELETE",
        headers: {
          "Authorization": `Bearer ${localStorage.getItem("accessToken")}`,
        },
      });

      if (response.ok) {
        setMemberships(memberships.filter((m) => m.id !== membershipId));
        toast({ title: "Success", description: "Membership removed", type: "success" });
        onRolePositionUpdate();
      } else {
        toast({ title: "Error", description: "Failed to remove membership", type: "error" });
      }
    } catch (error) {
      toast({ title: "Error", description: "Failed to connect to server", type: "error" });
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-card rounded-2xl shadow-lg border border-border w-full max-w-lg max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-5 border-b border-border sticky top-0 bg-card">
          <h2 className="font-bold text-foreground">User Details</h2>
          <button onClick={onClose} className="w-8 h-8 rounded-xl bg-muted flex items-center justify-center text-muted-foreground hover:text-foreground">
            <X size={16} />
          </button>
        </div>
        <div className="p-5">
          {/* User Avatar and Name */}
          <div className="flex items-center gap-4 mb-5">
            <div className="w-14 h-14 rounded-2xl gradient-primary flex items-center justify-center text-white text-lg font-bold">
              {getInitials(user)}
            </div>
            <div>
              <p className="font-bold text-foreground text-lg">{user.firstName} {user.lastName}</p>
              <p className="text-sm text-muted-foreground">{user.email}</p>
            </div>
          </div>

          {/* Club Memberships Section */}
          <div className="mb-5 p-4 bg-muted/30 rounded-xl border border-border">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
                <Users size={14} />
                Club Memberships
              </h3>
              {availableClubs.length > 0 && !isAddingClub && (
                <button
                  onClick={() => setIsAddingClub(true)}
                  className="text-xs text-primary hover:underline font-medium flex items-center gap-1"
                >
                  <Plus size={12} /> Add Club
                </button>
              )}
            </div>

            {isLoadingMemberships ? (
              <div className="flex items-center justify-center py-4">
                <Loader2 size={20} className="animate-spin text-muted-foreground" />
              </div>
            ) : (
              <>
                {/* Existing memberships */}
                {memberships.length === 0 ? (
                  <p className="text-sm text-muted-foreground py-2">No club memberships</p>
                ) : (
                  <div className="space-y-2">
                    {memberships.filter((m) => m.isActive).map((membership) => {
                      const clubCfg = clubTypeConfig[membership.clubType];
                      const posCfg = positionConfig[membership.position] || positionConfig.Member;
                      const isEditing = editingMembershipId === membership.id;

                      return (
                        <div key={membership.id} className="flex items-center justify-between p-2.5 bg-card rounded-lg border border-border">
                          <div className="flex items-center gap-2">
                            <span className={cn("inline-flex items-center gap-1 text-xs font-semibold px-2 py-1 rounded-lg", clubCfg?.className || "")}>
                              {clubCfg && React.createElement(clubCfg.icon, { size: 11 })}
                              {clubCfg?.label || membership.clubType}
                            </span>
                            {isEditing ? (
                              <select
                                value={editPosition}
                                onChange={(e) => setEditPosition(e.target.value)}
                                className="text-xs px-2 py-1 rounded-lg border border-border bg-card outline-none focus:border-primary"
                              >
                                {CLUB_POSITIONS.filter((p) => p.value !== "None").map((pos) => (
                                  <option 
                                    key={pos.value} 
                                    value={pos.value}
                                    disabled={
                                      pos.value !== "Member" && 
                                      hasLeadershipPosition && 
                                      !["President", "VicePresident", "Secretary", "Treasurer"].includes(membership.position)
                                    }
                                  >
                                    {pos.label}
                                  </option>
                                ))}
                              </select>
                            ) : (
                              <span className={cn("inline-flex items-center gap-1 text-xs font-medium px-2 py-1 rounded-lg", posCfg.className)}>
                                {React.createElement(posCfg.icon, { size: 10 })}
                                {posCfg.label}
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-1">
                            {isEditing ? (
                              <>
                                <button
                                  onClick={() => handleUpdatePosition(membership.id)}
                                  disabled={isSubmitting}
                                  className="w-6 h-6 rounded-lg bg-green-500/10 text-green-500 flex items-center justify-center hover:bg-green-500 hover:text-white transition-colors"
                                >
                                  {isSubmitting ? <Loader2 size={12} className="animate-spin" /> : <Check size={12} />}
                                </button>
                                <button
                                  onClick={() => setEditingMembershipId(null)}
                                  className="w-6 h-6 rounded-lg bg-muted text-muted-foreground flex items-center justify-center hover:text-foreground transition-colors"
                                >
                                  <X size={12} />
                                </button>
                              </>
                            ) : (
                              <>
                                <button
                                  onClick={() => {
                                    setEditingMembershipId(membership.id);
                                    setEditPosition(membership.position);
                                  }}
                                  className="text-xs text-primary hover:underline px-1"
                                >
                                  Edit
                                </button>
                                <button
                                  onClick={() => handleRemoveMembership(membership.id)}
                                  className="w-6 h-6 rounded-lg bg-red-500/10 text-red-500 flex items-center justify-center hover:bg-red-500 hover:text-white transition-colors"
                                >
                                  <Trash2 size={12} />
                                </button>
                              </>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Add new club form */}
                {isAddingClub && (
                  <div className="mt-3 p-3 border border-dashed border-primary/50 rounded-lg bg-primary/5">
                    <div className="space-y-2">
                      <select
                        value={newClubType}
                        onChange={(e) => setNewClubType(e.target.value)}
                        className="w-full text-sm px-3 py-2 rounded-lg border border-border bg-card outline-none focus:border-primary"
                      >
                        <option value="">Select Club...</option>
                        {availableClubs.map((club) => (
                          <option key={club.value} value={club.value}>{club.label}</option>
                        ))}
                      </select>
                      <select
                        value={newPosition}
                        onChange={(e) => setNewPosition(e.target.value)}
                        className="w-full text-sm px-3 py-2 rounded-lg border border-border bg-card outline-none focus:border-primary"
                      >
                        {CLUB_POSITIONS.filter((p) => p.value !== "None").map((pos) => (
                          <option 
                            key={pos.value} 
                            value={pos.value}
                            disabled={pos.value !== "Member" && hasLeadershipPosition}
                          >
                            {pos.label} {pos.value !== "Member" && hasLeadershipPosition ? "(Already has leadership role)" : ""}
                          </option>
                        ))}
                      </select>
                      <div className="flex gap-2">
                        <button
                          onClick={handleAddClub}
                          disabled={isSubmitting || !newClubType}
                          className="flex-1 px-3 py-2 rounded-lg gradient-primary text-white text-sm font-medium disabled:opacity-50 flex items-center justify-center gap-1"
                        >
                          {isSubmitting ? <Loader2 size={14} className="animate-spin" /> : <Plus size={14} />}
                          Add
                        </button>
                        <button
                          onClick={() => { setIsAddingClub(false); setNewClubType(""); setNewPosition("Member"); }}
                          className="px-3 py-2 rounded-lg bg-muted text-muted-foreground text-sm font-medium hover:text-foreground"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {/* Hint about leadership restriction */}
                {hasLeadershipPosition && (
                  <p className="text-xs text-muted-foreground mt-2 flex items-center gap-1">
                    <AlertCircle size={12} />
                    Leadership position in one club; can only be Member in others.
                  </p>
                )}
              </>
            )}
          </div>

          {/* Other User Details */}
          <div className="space-y-3">
            {[
              { label: "Username", value: user.username },
              { label: "Department", value: user.department || "N/A" },
              { label: "Student ID", value: user.studentId || "N/A" },
              { label: "Phone", value: user.phoneNumber || "N/A" },
              { label: "Status", value: userStatus },
              { label: "Last Login", value: formatDate(user.lastLoginAt) },
              { label: "Joined", value: formatDate(user.createdAt) },
              { label: "User ID", value: `#${user.id}` },
            ].map(({ label, value }) => (
              <div key={label} className="flex items-center justify-between py-2 border-b border-border last:border-0">
                <span className="text-sm text-muted-foreground">{label}</span>
                <span className="text-sm font-semibold text-foreground">{value}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex gap-2 p-5 pt-0">
          {user.accountLocked ? (
            <button
              onClick={() => onUnlock(user.id)}
              className="flex-1 px-3 py-2 rounded-xl bg-yellow-500/10 text-yellow-600 text-sm font-medium flex items-center justify-center gap-1.5 hover:bg-yellow-500 hover:text-white transition-all"
            >
              <LockOpen size={13} /> Unlock
            </button>
          ) : (
            <button
              onClick={() => onStatusToggle(user.id, user.isActive)}
              className={cn(
                "flex-1 px-3 py-2 rounded-xl text-sm font-medium flex items-center justify-center gap-1.5 transition-all",
                user.isActive
                  ? "bg-orange-500/10 text-orange-500 hover:bg-orange-500 hover:text-white"
                  : "bg-green-500/10 text-green-500 hover:bg-green-500 hover:text-white"
              )}
            >
              {user.isActive ? <><Lock size={13} /> Deactivate</> : <><CheckCircle2 size={13} /> Activate</>}
            </button>
          )}
          <button
            onClick={() => onDelete(user.id)}
            className="flex-1 px-3 py-2 rounded-xl bg-red-500/10 text-red-500 text-sm font-medium flex items-center justify-center gap-1.5 hover:bg-red-500 hover:text-white transition-all"
          >
            <Trash2 size={13} /> Delete
          </button>
        </div>
      </div>
    </div>
  );
};

// =====================================
// MAIN USER MANAGEMENT PAGE
// =====================================
export const UserManagementPage = () => {
  const { toast } = useToast();
  const [users, setUsers] = useState<UserData[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [page, setPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedUser, setSelectedUser] = useState<UserData | null>(null);
  const [actionLoading, setActionLoading] = useState<number | null>(null);

  // Stats state
  const [stats, setStats] = useState({
    total: 0,
    active: 0,
    blocked: 0,
    pending: 0,
  });

  // Fetch users from API
  const fetchUsers = useCallback(async () => {
    setIsLoading(true);
    try {
      const params = new URLSearchParams({
        page: page.toString(),
        pageSize: PAGE_SIZE.toString(),
      });

      if (search) params.append("search", search);
      if (roleFilter !== "All") params.append("role", roleFilter);
      if (statusFilter === "Active") params.append("isActive", "true");
      if (statusFilter === "Blocked") params.append("isActive", "false");

      const response = await fetch(`${API_BASE}/users?${params}`, {
        headers: {
          "Authorization": `Bearer ${localStorage.getItem("accessToken")}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        setUsers(data.users);
        setTotalCount(data.pagination.totalCount);
        setTotalPages(data.pagination.totalPages);
        
        // Update stats from backend (global stats, not filtered)
        if (data.stats) {
          setStats({
            total: data.stats.total,
            active: data.stats.active,
            blocked: data.stats.blocked,
            pending: data.stats.pending,
          });
        }
      } else {
        toast({
          title: "Error",
          description: "Failed to load users",
          type: "error"
        });
      }
    } catch (error) {
      console.error("Failed to fetch users:", error);
      toast({
        title: "Error",
        description: "Failed to connect to server",
        type: "error"
      });
    } finally {
      setIsLoading(false);
    }
  }, [page, search, roleFilter, statusFilter, toast]);

  // Fetch users on mount and when filters change
  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  // Handle user status toggle
  const handleToggleStatus = async (userId: number, currentlyActive: boolean) => {
    setActionLoading(userId);
    try {
      const response = await fetch(`${API_BASE}/users/${userId}/status`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${localStorage.getItem("accessToken")}`,
        },
        body: JSON.stringify({ isActive: !currentlyActive }),
      });

      if (response.ok) {
        toast({
          title: "Success",
          description: `User ${currentlyActive ? "deactivated" : "activated"} successfully`,
          type: "success"
        });
        fetchUsers();
      } else {
        const data = await response.json();
        toast({
          title: "Error",
          description: data.message || "Failed to update user status",
          type: "error"
        });
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to connect to server",
        type: "error"
      });
    } finally {
      setActionLoading(null);
    }
  };

  // Handle unlock user
  const handleUnlockUser = async (userId: number) => {
    setActionLoading(userId);
    try {
      const response = await fetch(`${API_BASE}/users/${userId}/unlock`, {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${localStorage.getItem("accessToken")}`,
        },
      });

      if (response.ok) {
        toast({
          title: "Success",
          description: "User account unlocked successfully",
          type: "success"
        });
        fetchUsers();
      } else {
        const data = await response.json();
        toast({
          title: "Error",
          description: data.message || "Failed to unlock user",
          type: "error"
        });
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to connect to server",
        type: "error"
      });
    } finally {
      setActionLoading(null);
    }
  };

  // Handle delete user
  const handleDeleteUser = async (userId: number) => {
    if (!confirm("Are you sure you want to delete this user? This action cannot be undone.")) {
      return;
    }

    setActionLoading(userId);
    try {
      const response = await fetch(`${API_BASE}/users/${userId}`, {
        method: "DELETE",
        headers: {
          "Authorization": `Bearer ${localStorage.getItem("accessToken")}`,
        },
      });

      if (response.ok) {
        toast({
          title: "Success",
          description: "User deleted successfully",
          type: "success"
        });
        setSelectedUser(null);
        fetchUsers();
      } else {
        const data = await response.json();
        toast({
          title: "Error",
          description: data.message || "Failed to delete user",
          type: "error"
        });
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to connect to server",
        type: "error"
      });
    } finally {
      setActionLoading(null);
    }
  };

  // Get user status display
  const getUserStatus = (user: UserData): string => {
    if (user.accountLocked) return "Blocked";
    if (!user.isActive) return "Pending";
    return "Active";
  };

  // Get user initials for avatar
  const getInitials = (user: UserData): string => {
    return `${user.firstName?.charAt(0) || ""}${user.lastName?.charAt(0) || ""}`.toUpperCase() || "?";
  };

  // Format date
  const formatDate = (dateStr?: string): string => {
    if (!dateStr) return "N/A";
    return new Date(dateStr).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  const statsDisplay = [
    { label: "Total Users", value: stats.total, color: "text-primary", bgColor: "bg-primary/10" },
    { label: "Active", value: stats.active, color: "text-green-500", bgColor: "bg-green-500/10" },
    { label: "Blocked", value: stats.blocked, color: "text-red-500", bgColor: "bg-red-500/10" },
    { label: "Pending", value: stats.pending, color: "text-yellow-500", bgColor: "bg-yellow-500/10" },
  ];

  return (
    <div className="space-y-5">
      {showAddModal && <AddUserModal onClose={() => setShowAddModal(false)} onUserCreated={fetchUsers} />}

      {/* Page header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">User Management</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Manage university members, create accounts, and import users in bulk</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={fetchUsers}
            disabled={isLoading}
            className="flex items-center gap-2 px-3 py-2.5 rounded-xl border border-border text-sm font-medium text-foreground hover:bg-muted transition-colors"
          >
            <RefreshCw size={16} className={isLoading ? "animate-spin" : ""} />
            Refresh
          </button>
          <button
            onClick={() => setShowAddModal(true)}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl gradient-primary text-white text-sm font-semibold hover:opacity-90 transition-opacity shadow-md"
          >
            <UserPlus size={16} />
            Add New Users
          </button>
        </div>
      </div>

      {/* Summary row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {statsDisplay.map((s) => (
          <div key={s.label} className="bg-card rounded-xl p-4 border border-border shadow-card">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground">{s.label}</p>
                <p className={cn("text-2xl font-bold mt-1", s.color)}>{s.value}</p>
              </div>
              <div className={cn("w-10 h-10 rounded-xl flex items-center justify-center", s.bgColor)}>
                <Users className={cn("h-5 w-5", s.color)} />
              </div>
            </div>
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
                {ROLE_LABELS[r] || r}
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
                {["#", "User", "Role / Position", "Status", "Joined", "Actions"].map(h => (
                  <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider first:pl-5">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="py-16 text-center">
                    <div className="flex flex-col items-center gap-3">
                      <Loader2 className="h-8 w-8 animate-spin text-primary" />
                      <p className="text-sm text-muted-foreground">Loading users...</p>
                    </div>
                  </td>
                </tr>
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-16 text-center">
                    <div className="flex flex-col items-center gap-3 text-muted-foreground">
                      <div className="w-14 h-14 rounded-2xl bg-muted flex items-center justify-center">
                        <Users size={24} className="opacity-40" />
                      </div>
                      <p className="font-medium">No users found</p>
                      <p className="text-sm">Try adjusting your search or filters</p>
                    </div>
                  </td>
                </tr>
              ) : (
                users.map((user: UserData, i: number) => {
                  const userStatus = getUserStatus(user);
                  const statusCfg = statusConfig[userStatus] || statusConfig.Active;
                  const StatusIcon = statusCfg.icon;
                  const roleCfg = roleConfig[user.role] || roleConfig.NormalStudent;
                  const RoleIcon = roleCfg.icon;
                  const posCfg = positionConfig[user.clubPosition] || positionConfig.None;
                  const PosIcon = posCfg.icon;
                  const isActionLoading = actionLoading === user.id;
                  const isClubMember = user.role !== "NormalStudent";
                  return (
                    <tr key={user.id} className="hover:bg-muted/20 transition-colors">
                      <td className="pl-5 pr-2 py-3.5 text-xs text-muted-foreground font-mono">
                        {String((page - 1) * PAGE_SIZE + i + 1).padStart(2, "0")}
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-3">
                          <div className={cn("w-9 h-9 rounded-xl flex items-center justify-center text-white text-xs font-bold flex-shrink-0", avatarGradients[i % avatarGradients.length])}>
                            {getInitials(user)}
                          </div>
                          <div>
                            <p className="text-sm font-semibold text-foreground">{user.firstName} {user.lastName}</p>
                            <p className="text-xs text-muted-foreground">{user.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex flex-col gap-1">
                          <span className={cn("inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-lg border w-fit", roleCfg.className)}>
                            <RoleIcon size={11} />{user.role}
                          </span>
                          {isClubMember && user.clubPosition && user.clubPosition !== "None" && (
                            <span className={cn("inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-lg w-fit", posCfg.className)}>
                              <PosIcon size={11} />{posCfg.label}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <span className={cn("inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-lg", statusCfg.className)}>
                          <StatusIcon size={11} />{userStatus}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-sm text-muted-foreground">{formatDate(user.createdAt)}</td>
                      <td className="px-4 py-3.5">
                        <div className="flex gap-1.5">
                          <button
                            onClick={() => setSelectedUser(user)}
                            className="w-7 h-7 rounded-lg bg-primary/10 flex items-center justify-center text-primary hover:bg-primary hover:text-white transition-all"
                            title="View Details"
                          >
                            <Eye size={13} />
                          </button>
                          {user.accountLocked ? (
                            <button
                              onClick={() => handleUnlockUser(user.id)}
                              disabled={isActionLoading}
                              className="w-7 h-7 rounded-lg bg-yellow-500/10 flex items-center justify-center text-yellow-600 hover:bg-yellow-500 hover:text-white transition-all disabled:opacity-50"
                              title="Unlock Account"
                            >
                              {isActionLoading ? <Loader2 size={13} className="animate-spin" /> : <LockOpen size={13} />}
                            </button>
                          ) : (
                            <button
                              onClick={() => handleToggleStatus(user.id, user.isActive)}
                              disabled={isActionLoading}
                              className={cn(
                                "w-7 h-7 rounded-lg flex items-center justify-center transition-all disabled:opacity-50",
                                user.isActive
                                  ? "bg-orange-500/10 text-orange-500 hover:bg-orange-500 hover:text-white"
                                  : "bg-green-500/10 text-green-500 hover:bg-green-500 hover:text-white"
                              )}
                              title={user.isActive ? "Deactivate" : "Activate"}
                            >
                              {isActionLoading ? <Loader2 size={13} className="animate-spin" /> : user.isActive ? <Lock size={13} /> : <CheckCircle2 size={13} />}
                            </button>
                          )}
                          <button
                            onClick={() => handleDeleteUser(user.id)}
                            disabled={isActionLoading}
                            className="w-7 h-7 rounded-lg bg-red-500/10 flex items-center justify-center text-red-500 hover:bg-red-500 hover:text-white transition-all disabled:opacity-50"
                            title="Delete User"
                          >
                            {isActionLoading ? <Loader2 size={13} className="animate-spin" /> : <Trash2 size={13} />}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="flex items-center justify-between p-4 border-t border-border">
          <p className="text-xs text-muted-foreground">
            {totalCount === 0 ? "No results" : `Showing ${Math.min((page - 1) * PAGE_SIZE + 1, totalCount)}–${Math.min(page * PAGE_SIZE, totalCount)} of ${totalCount} users`}
          </p>
          <div className="flex items-center gap-1.5">
            <button
              disabled={page <= 1}
              onClick={() => setPage(p => p - 1)}
              className="w-8 h-8 rounded-lg border border-border flex items-center justify-center text-muted-foreground hover:bg-muted disabled:opacity-40 disabled:cursor-not-allowed transition-all"
            >
              <ChevronLeft size={14} />
            </button>
            {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => (
              <button
                key={i + 1}
                onClick={() => setPage(i + 1)}
                className={cn(
                  "w-8 h-8 rounded-lg text-xs font-semibold transition-all",
                  page === i + 1 ? "gradient-primary text-white" : "border border-border text-muted-foreground hover:bg-muted"
                )}
              >
                {i + 1}
              </button>
            ))}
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

      {/* User Detail Modal */}
      {selectedUser && (
        <UserDetailModal 
          user={selectedUser}
          onClose={() => setSelectedUser(null)}
          onStatusToggle={(userId, isActive) => {
            handleToggleStatus(userId, isActive);
            setSelectedUser(null);
          }}
          onUnlock={(userId) => {
            handleUnlockUser(userId);
            setSelectedUser(null);
          }}
          onDelete={(userId) => {
            handleDeleteUser(userId);
          }}
          onRolePositionUpdate={() => {
            fetchUsers();
            setSelectedUser(null);
          }}
          getUserStatus={getUserStatus}
          getInitials={getInitials}
          formatDate={formatDate}
        />
      )}
    </div>
  );
};
