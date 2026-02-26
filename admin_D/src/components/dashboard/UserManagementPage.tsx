import { useState, useRef, useCallback } from "react";
import {
  UserPlus, Search, Filter, Eye, Pencil, Trash2,
  ChevronLeft, ChevronRight, X, CheckCircle2, XCircle, Clock,
  ShieldCheck, GraduationCap, Briefcase, Users, Upload, FileSpreadsheet,
  Download, Mail, AlertCircle, Loader2, FileText, Check, Copy
} from "lucide-react";
import { cn } from "@/lib/utils";
import { mockUsers } from "@/data/mockData";
import type { User } from "@/types/dashboard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";

// User roles matching backend
const USER_ROLES = [
  { value: "NormalStudent", label: "Normal Student", icon: GraduationCap, color: "bg-blue-500/10 text-blue-600" },
  { value: "MediaClub", label: "Media Club", icon: FileText, color: "bg-purple-500/10 text-purple-600" },
  { value: "SportsClub", label: "Sports Club", icon: Briefcase, color: "bg-green-500/10 text-green-600" },
  { value: "EventManagement", label: "Event Management", icon: Users, color: "bg-orange-500/10 text-orange-600" },
];

const ROLES = ["All", "Admin", "Student", "Staff", "Faculty"];
const STATUSES = ["All", "Active", "Blocked", "Pending"];
const PAGE_SIZE = 8;

const statusConfig: Record<User["status"], { label: string; icon: React.ElementType; className: string }> = {
  Active: { label: "Active", icon: CheckCircle2, className: "bg-success/10 text-success border border-success/20" },
  Blocked: { label: "Blocked", icon: XCircle, className: "bg-destructive/10 text-destructive border border-destructive/20" },
  Pending: { label: "Pending", icon: Clock, className: "bg-warning/10 text-warning-foreground border border-warning/20" },
};

const roleConfig: Record<User["role"], { icon: React.ElementType; className: string }> = {
  Admin: { icon: ShieldCheck, className: "bg-primary/10 text-primary border border-primary/20" },
  Student: { icon: GraduationCap, className: "bg-info/10 text-info border border-info/20" },
  Staff: { icon: Briefcase, className: "bg-accent-red/10 text-accent-red border border-accent-red/20" },
  Faculty: { icon: Users, className: "bg-success/10 text-success border border-success/20" },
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
  open: boolean;
  onClose: () => void;
  onUserCreated?: () => void;
}

const AddUserModal = ({ open, onClose, onUserCreated }: AddUserModalProps) => {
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
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // Handle manual user creation
  const handleCreateUser = async () => {
    if (!validateForm()) return;

    setIsLoading(true);
    try {
      // API call to create user
      const response = await fetch("/api/admin/users", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${localStorage.getItem("token")}`,
        },
        body: JSON.stringify(form),
      });

      const data = await response.json();

      if (response.ok) {
        toast({
          title: "User Created Successfully",
          description: `Account created for ${form.firstName} ${form.lastName}. Credentials sent to their email.`,
        });
        onUserCreated?.();
        handleClose();
      } else {
        toast({
          title: "Failed to Create User",
          description: data.message || "An error occurred",
          variant: "destructive",
        });
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to connect to server",
        variant: "destructive",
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
        variant: "destructive",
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
          "Authorization": `Bearer ${localStorage.getItem("token")}`,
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
        });
        onUserCreated?.();
      } else {
        toast({
          title: "Import Failed",
          description: data.message || "An error occurred during import",
          variant: "destructive",
        });
        if (data.result) {
          setImportResult(data.result);
        }
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to connect to server",
        variant: "destructive",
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
          "Authorization": `Bearer ${localStorage.getItem("token")}`,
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
        variant: "destructive",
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
    <Dialog open={open} onOpenChange={(open) => !open && handleClose()}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-xl">
            <UserPlus className="h-5 w-5 text-primary" />
            Add New Users
          </DialogTitle>
          <DialogDescription>
            Create users manually or import multiple users from CSV/Excel file
          </DialogDescription>
        </DialogHeader>

        <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as "manual" | "import")} className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="manual" className="flex items-center gap-2">
              <UserPlus size={16} />
              Manual Entry
            </TabsTrigger>
            <TabsTrigger value="import" className="flex items-center gap-2">
              <Upload size={16} />
              Bulk Import
            </TabsTrigger>
          </TabsList>

          {/* Manual Entry Tab */}
          <TabsContent value="manual" className="space-y-4 mt-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="firstName">First Name *</Label>
                <Input
                  id="firstName"
                  placeholder="John"
                  value={form.firstName}
                  onChange={(e) => setForm({ ...form, firstName: e.target.value })}
                  className={errors.firstName ? "border-destructive" : ""}
                />
                {errors.firstName && <p className="text-xs text-destructive">{errors.firstName}</p>}
              </div>
              <div className="space-y-2">
                <Label htmlFor="lastName">Last Name *</Label>
                <Input
                  id="lastName"
                  placeholder="Doe"
                  value={form.lastName}
                  onChange={(e) => setForm({ ...form, lastName: e.target.value })}
                  className={errors.lastName ? "border-destructive" : ""}
                />
                {errors.lastName && <p className="text-xs text-destructive">{errors.lastName}</p>}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="email">Email Address *</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="john.doe@university.edu"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className={errors.email ? "border-destructive" : ""}
                />
                {errors.email && <p className="text-xs text-destructive">{errors.email}</p>}
              </div>
              <div className="space-y-2">
                <Label htmlFor="username">Username *</Label>
                <Input
                  id="username"
                  placeholder="johndoe"
                  value={form.username}
                  onChange={(e) => setForm({ ...form, username: e.target.value })}
                  className={errors.username ? "border-destructive" : ""}
                />
                {errors.username && <p className="text-xs text-destructive">{errors.username}</p>}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="role">Role *</Label>
                <Select
                  value={form.role}
                  onValueChange={(value) => setForm({ ...form, role: value })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select role" />
                  </SelectTrigger>
                  <SelectContent>
                    {USER_ROLES.map((role) => (
                      <SelectItem key={role.value} value={role.value}>
                        <div className="flex items-center gap-2">
                          <role.icon size={14} />
                          {role.label}
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="department">Department</Label>
                <Input
                  id="department"
                  placeholder="Computer Science"
                  value={form.department}
                  onChange={(e) => setForm({ ...form, department: e.target.value })}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="phoneNumber">Phone Number</Label>
                <Input
                  id="phoneNumber"
                  placeholder="+1234567890"
                  value={form.phoneNumber}
                  onChange={(e) => setForm({ ...form, phoneNumber: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="address">Address</Label>
                <Input
                  id="address"
                  placeholder="123 University St"
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                />
              </div>
            </div>

            {/* Info box */}
            <div className="bg-blue-50 dark:bg-blue-950/30 rounded-lg p-4 flex items-start gap-3">
              <Mail className="h-5 w-5 text-blue-600 mt-0.5" />
              <div>
                <p className="text-sm font-medium text-blue-900 dark:text-blue-100">Automatic Notification</p>
                <p className="text-xs text-blue-700 dark:text-blue-300 mt-1">
                  A secure password will be generated automatically and sent to the user's email address along with their login credentials.
                </p>
              </div>
            </div>

            <DialogFooter>
              <Button variant="outline" onClick={handleClose}>
                Cancel
              </Button>
              <Button onClick={handleCreateUser} disabled={isLoading}>
                {isLoading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Creating...
                  </>
                ) : (
                  <>
                    <UserPlus className="mr-2 h-4 w-4" />
                    Create User
                  </>
                )}
              </Button>
            </DialogFooter>
          </TabsContent>

          {/* Bulk Import Tab */}
          <TabsContent value="import" className="space-y-4 mt-4">
            {!showCredentials ? (
              <>
                {/* Download templates */}
                <div className="flex items-center justify-between p-4 bg-muted/50 rounded-lg">
                  <div>
                    <p className="text-sm font-medium">Download Template</p>
                    <p className="text-xs text-muted-foreground">Use our template to ensure correct format</p>
                  </div>
                  <div className="flex gap-2">
                    <Button variant="outline" size="sm" onClick={() => handleDownloadTemplate("csv")}>
                      <Download className="mr-2 h-4 w-4" />
                      CSV
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => handleDownloadTemplate("xlsx")}>
                      <Download className="mr-2 h-4 w-4" />
                      Excel
                    </Button>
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
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setSelectedFile(null)}
                        className="text-destructive hover:text-destructive"
                      >
                        <X className="mr-1 h-4 w-4" />
                        Remove
                      </Button>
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
                      <Button variant="secondary" onClick={() => fileInputRef.current?.click()}>
                        Select File
                      </Button>
                      <p className="text-xs text-muted-foreground">
                        Supports CSV, XLSX, XLS files
                      </p>
                    </div>
                  )}
                </div>

                {/* Format info */}
                <div className="bg-amber-50 dark:bg-amber-950/30 rounded-lg p-4">
                  <div className="flex items-start gap-3">
                    <AlertCircle className="h-5 w-5 text-amber-600 mt-0.5" />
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
                  <div className="bg-destructive/10 rounded-lg p-4 max-h-32 overflow-y-auto">
                    <p className="text-sm font-medium text-destructive flex items-center gap-2 mb-2">
                      <XCircle className="h-4 w-4" />
                      Import Errors
                    </p>
                    <ul className="text-xs text-destructive space-y-1">
                      {importResult.errors.map((error, i) => (
                        <li key={i}>• {error}</li>
                      ))}
                    </ul>
                  </div>
                )}

                <DialogFooter>
                  <Button variant="outline" onClick={handleClose}>
                    Cancel
                  </Button>
                  <Button onClick={handleImportUsers} disabled={!selectedFile || isLoading}>
                    {isLoading ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Importing...
                      </>
                    ) : (
                      <>
                        <Upload className="mr-2 h-4 w-4" />
                        Import Users
                      </>
                    )}
                  </Button>
                </DialogFooter>
              </>
            ) : (
              /* Import Results */
              <div className="space-y-4">
                {/* Summary */}
                <div className="grid grid-cols-3 gap-4">
                  <div className="bg-muted/50 rounded-lg p-4 text-center">
                    <p className="text-2xl font-bold text-foreground">{importResult?.totalRecords || 0}</p>
                    <p className="text-xs text-muted-foreground">Total Records</p>
                  </div>
                  <div className="bg-green-50 dark:bg-green-950/30 rounded-lg p-4 text-center">
                    <p className="text-2xl font-bold text-green-600">{importResult?.successCount || 0}</p>
                    <p className="text-xs text-green-600">Successful</p>
                  </div>
                  <div className="bg-red-50 dark:bg-red-950/30 rounded-lg p-4 text-center">
                    <p className="text-2xl font-bold text-red-600">{importResult?.failedCount || 0}</p>
                    <p className="text-xs text-red-600">Failed</p>
                  </div>
                </div>

                {/* Imported users with credentials */}
                {importResult?.importedUsers && importResult.importedUsers.length > 0 && (
                  <div className="border rounded-lg overflow-hidden">
                    <div className="bg-muted/50 px-4 py-2 border-b">
                      <p className="text-sm font-medium">Created Users & Credentials</p>
                    </div>
                    <div className="max-h-64 overflow-y-auto">
                      <table className="w-full">
                        <thead className="bg-muted/30 sticky top-0">
                          <tr>
                            <th className="text-left px-4 py-2 text-xs font-medium text-muted-foreground">Name</th>
                            <th className="text-left px-4 py-2 text-xs font-medium text-muted-foreground">Username</th>
                            <th className="text-left px-4 py-2 text-xs font-medium text-muted-foreground">Password</th>
                            <th className="text-left px-4 py-2 text-xs font-medium text-muted-foreground">Email Sent</th>
                            <th className="text-left px-4 py-2 text-xs font-medium text-muted-foreground">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border">
                          {importResult.importedUsers.map((user, i) => (
                            <tr key={i} className="hover:bg-muted/20">
                              <td className="px-4 py-2">
                                <p className="text-sm font-medium">{user.fullName}</p>
                                <p className="text-xs text-muted-foreground">{user.email}</p>
                              </td>
                              <td className="px-4 py-2 font-mono text-sm">{user.username}</td>
                              <td className="px-4 py-2 font-mono text-sm text-primary">{user.generatedPassword}</td>
                              <td className="px-4 py-2">
                                {user.emailSent ? (
                                  <Badge variant="outline" className="bg-green-50 text-green-600 border-green-200">
                                    <Check className="mr-1 h-3 w-3" />
                                    Sent
                                  </Badge>
                                ) : (
                                  <Badge variant="outline" className="bg-amber-50 text-amber-600 border-amber-200">
                                    <AlertCircle className="mr-1 h-3 w-3" />
                                    Pending
                                  </Badge>
                                )}
                              </td>
                              <td className="px-4 py-2">
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => copyCredentials(user)}
                                  className="h-8"
                                >
                                  <Copy className="h-3 w-3" />
                                </Button>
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
                  <div className="bg-destructive/10 rounded-lg p-4 max-h-32 overflow-y-auto">
                    <p className="text-sm font-medium text-destructive flex items-center gap-2 mb-2">
                      <XCircle className="h-4 w-4" />
                      Errors ({importResult.errors.length})
                    </p>
                    <ul className="text-xs text-destructive space-y-1">
                      {importResult.errors.map((error, i) => (
                        <li key={i}>• {error}</li>
                      ))}
                    </ul>
                  </div>
                )}

                <DialogFooter>
                  <Button variant="outline" onClick={() => { setShowCredentials(false); setSelectedFile(null); setImportResult(null); }}>
                    Import More
                  </Button>
                  <Button onClick={handleClose}>
                    Done
                  </Button>
                </DialogFooter>
              </div>
            )}
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
};

// =====================================
// MAIN USER MANAGEMENT PAGE
// =====================================
export const UserManagementPage = () => {
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [page, setPage] = useState(1);
  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);

  const filtered = mockUsers.filter((u) => {
    const matchSearch = u.name.toLowerCase().includes(search.toLowerCase()) || u.email.toLowerCase().includes(search.toLowerCase());
    const matchRole = roleFilter === "All" || u.role === roleFilter;
    const matchStatus = statusFilter === "All" || u.status === statusFilter;
    return matchSearch && matchRole && matchStatus;
  });

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paginated = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const stats = [
    { label: "Total Users", value: mockUsers.length, color: "text-primary", bgColor: "bg-primary/10" },
    { label: "Active", value: mockUsers.filter(u => u.status === "Active").length, color: "text-success", bgColor: "bg-success/10" },
    { label: "Blocked", value: mockUsers.filter(u => u.status === "Blocked").length, color: "text-destructive", bgColor: "bg-destructive/10" },
    { label: "Pending", value: mockUsers.filter(u => u.status === "Pending").length, color: "text-warning", bgColor: "bg-warning/10" },
  ];

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Page header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">User Management</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Manage all university members, create accounts, and import users in bulk</p>
        </div>
        <Button
          onClick={() => setShowAddModal(true)}
          className="gradient-primary text-white hover:opacity-90 shadow-md"
        >
          <UserPlus size={16} className="mr-2" />
          Add New Users
        </Button>
      </div>

      {/* Summary row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {stats.map((s) => (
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
                {["#", "User", "Role", "Status", "Joined Date", "Actions"].map((h) => (
                  <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider first:pl-5">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {paginated.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-20 text-center">
                    <div className="flex flex-col items-center gap-3 text-muted-foreground">
                      <div className="w-16 h-16 rounded-2xl bg-muted flex items-center justify-center">
                        <Users size={28} className="opacity-40" />
                      </div>
                      <p className="font-semibold">No users found</p>
                      <p className="text-sm">Try adjusting your search or filters</p>
                    </div>
                  </td>
                </tr>
              ) : (
                paginated.map((user, i) => {
                  const StatusIcon = statusConfig[user.status].icon;
                  const RoleIcon = roleConfig[user.role].icon;
                  return (
                    <tr key={user.id} className="hover:bg-muted/20 transition-colors group">
                      <td className="pl-5 pr-2 py-3.5 text-xs text-muted-foreground font-mono">
                        {String((page - 1) * PAGE_SIZE + i + 1).padStart(2, "0")}
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-3">
                          <div className={cn("w-10 h-10 rounded-xl flex items-center justify-center text-white text-sm font-bold flex-shrink-0", avatarGradients[i % avatarGradients.length])}>
                            {user.avatar}
                          </div>
                          <div>
                            <p className="text-sm font-semibold text-foreground">{user.name}</p>
                            <p className="text-xs text-muted-foreground">{user.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <span className={cn("inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-lg", roleConfig[user.role].className)}>
                          <RoleIcon size={11} />
                          {user.role}
                        </span>
                      </td>
                      <td className="px-4 py-3.5">
                        <span className={cn("inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-lg", statusConfig[user.status].className)}>
                          <StatusIcon size={11} />
                          {user.status}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-sm text-muted-foreground whitespace-nowrap">
                        {new Date(user.joinedDate).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-1.5">
                          <button
                            onClick={() => setSelectedUser(user)}
                            className="px-2.5 py-1.5 rounded-lg bg-primary/10 hover:bg-primary text-primary hover:text-white text-xs font-medium flex items-center gap-1 transition-all duration-200"
                          >
                            <Eye size={12} /> View
                          </button>
                          <button className="px-2.5 py-1.5 rounded-lg bg-info/10 hover:bg-info text-info hover:text-white text-xs font-medium flex items-center gap-1 transition-all duration-200">
                            <Pencil size={12} /> Edit
                          </button>
                          <button className="px-2.5 py-1.5 rounded-lg bg-destructive/10 hover:bg-destructive text-destructive hover:text-white text-xs font-medium flex items-center gap-1 transition-all duration-200">
                            <Trash2 size={12} /> Delete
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
        <div className="flex items-center justify-between px-5 py-3.5 border-t border-border">
          <p className="text-xs text-muted-foreground">
            {filtered.length === 0 ? "No results" : `Showing ${Math.min((page - 1) * PAGE_SIZE + 1, filtered.length)}–${Math.min(page * PAGE_SIZE, filtered.length)} of ${filtered.length} users`}
          </p>
          <div className="flex items-center gap-1">
            <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1} className="w-8 h-8 rounded-xl bg-muted flex items-center justify-center text-muted-foreground disabled:opacity-40 hover:bg-muted/80 transition-all">
              <ChevronLeft size={14} />
            </button>
            {Array.from({ length: totalPages }, (_, i) => (
              <button
                key={i}
                onClick={() => setPage(i + 1)}
                className={cn("w-8 h-8 rounded-xl text-xs font-semibold transition-all", page === i + 1 ? "gradient-primary text-white" : "bg-muted text-muted-foreground hover:bg-muted/80")}
              >
                {i + 1}
              </button>
            ))}
            <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages} className="w-8 h-8 rounded-xl bg-muted flex items-center justify-center text-muted-foreground disabled:opacity-40 hover:bg-muted/80 transition-all">
              <ChevronRight size={14} />
            </button>
          </div>
        </div>
      </div>

      {/* User Detail Modal */}
      {selectedUser && (
        <div className="fixed inset-0 bg-foreground/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-card rounded-2xl shadow-card-hover border border-border w-full max-w-sm animate-scale-in">
            <div className="flex items-center justify-between p-5 border-b border-border">
              <h2 className="font-bold text-foreground">User Details</h2>
              <button onClick={() => setSelectedUser(null)} className="w-8 h-8 rounded-xl bg-muted flex items-center justify-center text-muted-foreground hover:text-foreground">
                <X size={16} />
              </button>
            </div>
            <div className="p-5">
              <div className="flex items-center gap-4 mb-5">
                <div className="w-16 h-16 rounded-2xl gradient-primary flex items-center justify-center text-white text-xl font-bold">
                  {selectedUser.avatar}
                </div>
                <div>
                  <p className="font-bold text-foreground text-lg">{selectedUser.name}</p>
                  <p className="text-sm text-muted-foreground">{selectedUser.email}</p>
                </div>
              </div>
              <div className="space-y-3">
                {[
                  { label: "Role", value: selectedUser.role },
                  { label: "Status", value: selectedUser.status },
                  { label: "Joined", value: new Date(selectedUser.joinedDate).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" }) },
                  { label: "User ID", value: `#UH-00${selectedUser.id}` },
                ].map(({ label, value }) => (
                  <div key={label} className="flex items-center justify-between py-2 border-b border-border last:border-0">
                    <span className="text-sm text-muted-foreground">{label}</span>
                    <span className="text-sm font-semibold text-foreground">{value}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="flex gap-2 p-5 pt-0">
              <button className="flex-1 px-3 py-2 rounded-xl bg-info/10 text-info text-sm font-medium flex items-center justify-center gap-1.5 hover:bg-info hover:text-white transition-all">
                <Pencil size={13} /> Edit User
              </button>
              <button className="flex-1 px-3 py-2 rounded-xl bg-destructive/10 text-destructive text-sm font-medium flex items-center justify-center gap-1.5 hover:bg-destructive hover:text-white transition-all">
                <Trash2 size={13} /> Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add User Modal */}
      <AddUserModal
        open={showAddModal}
        onClose={() => setShowAddModal(false)}
        onUserCreated={() => {
          // Refresh user list
        }}
      />
    </div>
  );
};
