import { useState, useEffect, useRef, ChangeEvent } from 'react';
import { User, Save, ShieldCheck, Camera, Fingerprint, Bell, Lock, Mail, Smartphone } from 'lucide-react';
import { useAuth } from '../../../context/AuthContext';
import { teamManagementService } from '../../../services/teamManagementService';
import { authService } from '../../../services/authService';

type ProfileTab = 'identity' | 'notifications' | 'security';

interface NotificationPrefs {
  emailAlerts: boolean;
  matchReminders: boolean;
  bookingUpdates: boolean;
  pushAlerts: boolean;
}

const defaultNotificationPrefs: NotificationPrefs = {
  emailAlerts: true,
  matchReminders: true,
  bookingUpdates: true,
  pushAlerts: false,
};

export default function ProfileManager() {
  const { user, updateUser } = useAuth();
  const [activeTab, setActiveTab] = useState<ProfileTab>('identity');
  const [name, setName] = useState(`${user?.firstName || ''} ${user?.lastName || ''}`.trim());
  const [phone, setPhone] = useState(user?.phoneNumber || '');
  const [avatarPreview, setAvatarPreview] = useState('');
  const [notificationPrefs, setNotificationPrefs] = useState<NotificationPrefs>(defaultNotificationPrefs);
  const [securityForm, setSecurityForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [lastSecurityUpdate, setLastSecurityUpdate] = useState('');
  const [feedback, setFeedback] = useState({ message: '', type: '' });
  const [loadingIdentity, setLoadingIdentity] = useState(false);
  const [loadingNotifications, setLoadingNotifications] = useState(false);
  const [loadingSecurity, setLoadingSecurity] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (feedback.message) {
      const timer = setTimeout(() => setFeedback({ message: '', type: '' }), 4000);
      return () => clearTimeout(timer);
    }
  }, [feedback]);

  useEffect(() => {
    if (!user?.id) return;
    const savedAvatar = localStorage.getItem(`teamProfileAvatar_${user.id}`);
    const savedNotifications = localStorage.getItem(`teamProfileNotifications_${user.id}`);
    const savedSecurityUpdate = localStorage.getItem(`teamProfileSecurityUpdated_${user.id}`);
    if (savedAvatar) {
      setAvatarPreview(savedAvatar);
    }
    if (savedNotifications) {
      try {
        const parsed = JSON.parse(savedNotifications) as NotificationPrefs;
        setNotificationPrefs({ ...defaultNotificationPrefs, ...parsed });
      } catch {
        setNotificationPrefs(defaultNotificationPrefs);
      }
    }
    if (savedSecurityUpdate) {
      setLastSecurityUpdate(savedSecurityUpdate);
    }
  }, [user?.id]);

  if (!user?.id) return null;

  const triggerAvatarPicker = () => {
    fileInputRef.current?.click();
  };

  const handleAvatarChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setFeedback({ message: 'Please select a valid image file.', type: 'error' });
      event.target.value = '';
      return;
    }

    if (file.size > 3 * 1024 * 1024) {
      setFeedback({ message: 'Image size must be below 3MB.', type: 'error' });
      event.target.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== 'string') return;
      setAvatarPreview(reader.result);
      localStorage.setItem(`teamProfileAvatar_${user.id}`, reader.result);
      setFeedback({ message: 'Profile photo selected successfully.', type: 'success' });
    };
    reader.readAsDataURL(file);
    event.target.value = '';
  };

  const handleIdentityUpdate = async () => {
    const trimmedName = name.trim();
    const trimmedPhone = phone.trim();

    if (!trimmedName) {
      setFeedback({ message: 'Name cannot be empty.', type: 'error' });
      return;
    }

    if (trimmedPhone && !/^\+?[0-9 ()-]{7,20}$/.test(trimmedPhone)) {
      setFeedback({ message: 'Enter a valid phone number.', type: 'error' });
      return;
    }

    setLoadingIdentity(true);
    try {
      await teamManagementService.updateProfile({ 
        userId: user.id, actorUserId: user.id, name: trimmedName, phone: trimmedPhone 
      });
      const [firstName, ...rest] = trimmedName.split(' ');
      updateUser({ 
        ...user,
        firstName: firstName || user.firstName,
        lastName: rest.join(' ') || user.lastName,
        phoneNumber: trimmedPhone,
      });
      setFeedback({ message: 'System records synchronized successfully.', type: 'success' });
    } catch {
      setFeedback({ message: 'Critical update error. Please contact sys-admin.', type: 'error' });
    } finally {
      setLoadingIdentity(false);
    }
  };

  const handleNotificationsSave = async () => {
    setLoadingNotifications(true);
    try {
      localStorage.setItem(`teamProfileNotifications_${user.id}`, JSON.stringify(notificationPrefs));
      setFeedback({ message: 'Notification preferences updated.', type: 'success' });
    } finally {
      setLoadingNotifications(false);
    }
  };

  const handleSecuritySave = async () => {
    const { currentPassword, newPassword, confirmPassword } = securityForm;
    const hasMinLength = newPassword.length >= 8;
    const hasUpper = /[A-Z]/.test(newPassword);
    const hasLower = /[a-z]/.test(newPassword);
    const hasNumber = /[0-9]/.test(newPassword);
    const hasSymbol = /[^A-Za-z0-9]/.test(newPassword);

    if (!currentPassword || !newPassword || !confirmPassword) {
      setFeedback({ message: 'Fill all security fields.', type: 'error' });
      return;
    }
    if (currentPassword === newPassword) {
      setFeedback({ message: 'New password must differ from current password.', type: 'error' });
      return;
    }
    if (!(hasMinLength && hasUpper && hasLower && hasNumber && hasSymbol)) {
      setFeedback({ message: 'Password does not meet security policy.', type: 'error' });
      return;
    }
    if (newPassword !== confirmPassword) {
      setFeedback({ message: 'Password confirmation does not match.', type: 'error' });
      return;
    }

    setLoadingSecurity(true);
    try {
      await authService.changePassword(currentPassword, newPassword);
      const stamp = new Date().toISOString();
      localStorage.setItem(`teamProfileSecurityUpdated_${user.id}`, stamp);
      setLastSecurityUpdate(stamp);
      setSecurityForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      setFeedback({ message: 'Password updated successfully. Use the new password next login.', type: 'success' });
    } catch (err: any) {
      setFeedback({ message: err?.response?.data?.message || 'Unable to update password.', type: 'error' });
    } finally {
      setLoadingSecurity(false);
    }
  };

  const handleDiscard = () => {
    if (activeTab === 'identity') {
      setName(`${user.firstName || ''} ${user.lastName || ''}`.trim());
      setPhone(user.phoneNumber || '');
      setFeedback({ message: 'Identity changes discarded.', type: 'success' });
      return;
    }

    if (activeTab === 'notifications') {
      const savedNotifications = localStorage.getItem(`teamProfileNotifications_${user.id}`);
      if (savedNotifications) {
        try {
          setNotificationPrefs({ ...defaultNotificationPrefs, ...JSON.parse(savedNotifications) });
        } catch {
          setNotificationPrefs(defaultNotificationPrefs);
        }
      } else {
        setNotificationPrefs(defaultNotificationPrefs);
      }
      setFeedback({ message: 'Notification changes discarded.', type: 'success' });
      return;
    }

    setSecurityForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    setFeedback({ message: 'Security form cleared.', type: 'success' });
  };

  const saveButtonLabel =
    activeTab === 'identity'
      ? 'Update Records'
      : activeTab === 'notifications'
      ? 'Save Preferences'
      : 'Update Security';

  const isSaving = loadingIdentity || loadingNotifications || loadingSecurity;
  const passwordChecks = {
    minLength: securityForm.newPassword.length >= 8,
    upper: /[A-Z]/.test(securityForm.newPassword),
    lower: /[a-z]/.test(securityForm.newPassword),
    number: /[0-9]/.test(securityForm.newPassword),
    symbol: /[^A-Za-z0-9]/.test(securityForm.newPassword),
  };

  const labelStyle = "block text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-2 ml-0.5";
  const inputStyle = "w-full bg-white border border-slate-200 rounded-lg px-4 py-2.5 text-sm text-slate-900 transition-all duration-300 placeholder:text-slate-300 focus:ring-4 focus:ring-orange-500/10 focus:border-orange-500 outline-none hover:border-slate-300";
  const tabStyle = (tab: ProfileTab) =>
    `pb-4 border-b-2 text-sm flex items-center gap-2 transition-all ${
      activeTab === tab
        ? 'border-orange-500 text-slate-900 font-bold'
        : 'border-transparent text-slate-400 hover:text-slate-600 font-medium'
    }`;

  return (
    <div className="max-w-3xl mx-auto">
      {/* Top Level Navigation Tabs */}
      <div className="flex items-center gap-8 border-b border-slate-100 mb-8 px-2">
        <button type="button" onClick={() => setActiveTab('identity')} className={tabStyle('identity')}>
          <User size={16} /> Personal Identity
        </button>
        <button type="button" onClick={() => setActiveTab('notifications')} className={tabStyle('notifications')}>
          <Bell size={16} /> Notifications
        </button>
        <button type="button" onClick={() => setActiveTab('security')} className={tabStyle('security')}>
          <Fingerprint size={16} /> Security
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-[0_8px_30px_rgb(0,0,0,0.04)] overflow-hidden">
        <div className="p-8">
          {activeTab === 'identity' && (
            <div className="flex flex-col md:flex-row gap-10">
              <div className="flex flex-col items-center space-y-4">
                <button type="button" onClick={triggerAvatarPicker} className="relative group cursor-pointer">
                  <div className="h-28 w-28 rounded-3xl bg-slate-900 flex items-center justify-center text-white text-3xl font-black shadow-2xl transition-transform group-hover:scale-[1.02] active:scale-95 overflow-hidden">
                    {!avatarPreview && <div className="absolute inset-0 opacity-20 pointer-events-none bg-[radial-gradient(#ffffff_1px,transparent_1px)] [background-size:10px_10px]" />}
                    {avatarPreview ? (
                      <img src={avatarPreview} alt="Profile preview" className="h-full w-full object-cover" />
                    ) : (
                      <span>{user.firstName?.charAt(0)}{user.lastName?.charAt(0)}</span>
                    )}
                  </div>
                  <div className="absolute -bottom-2 -right-2 bg-white border border-slate-200 p-2 rounded-xl shadow-lg text-slate-600 group-hover:text-orange-600 group-hover:border-orange-100 transition-all">
                    <Camera size={16} />
                  </div>
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleAvatarChange}
                />
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter">Public ID: {user.id}</p>
              </div>

              <div className="flex-1 space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className={labelStyle}>Institutional Name</label>
                    <input
                      className={inputStyle}
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="E.g. Alexander Pierce"
                    />
                  </div>
                  <div>
                    <label className={labelStyle}>Verified Mobile</label>
                    <input
                      className={inputStyle}
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+1 (000) 000-0000"
                    />
                  </div>
                </div>

                <div className="p-4 bg-slate-50 rounded-xl border border-slate-100 space-y-3">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="text-emerald-500" size={16} />
                    <span className="text-[11px] font-black text-slate-700 uppercase tracking-wider">Account Integrity</span>
                  </div>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    This profile is currently managed under the **Varsity Athletics Protocol**. Name changes are logged and visible to team captains and university staff.
                  </p>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'notifications' && (
            <div className="space-y-4">
              <p className="text-sm text-slate-500">Configure how you receive updates from captain workflows and bookings.</p>
              <div className="grid gap-3">
                <NotificationToggle
                  icon={<Mail size={15} />}
                  title="Email Alerts"
                  description="Receive major team notices by email."
                  checked={notificationPrefs.emailAlerts}
                  onToggle={() => setNotificationPrefs((prev) => ({ ...prev, emailAlerts: !prev.emailAlerts }))}
                />
                <NotificationToggle
                  icon={<Bell size={15} />}
                  title="Match Reminders"
                  description="Get reminders before upcoming matches."
                  checked={notificationPrefs.matchReminders}
                  onToggle={() => setNotificationPrefs((prev) => ({ ...prev, matchReminders: !prev.matchReminders }))}
                />
                <NotificationToggle
                  icon={<Smartphone size={15} />}
                  title="Booking Updates"
                  description="Be notified when facility requests are approved or changed."
                  checked={notificationPrefs.bookingUpdates}
                  onToggle={() => setNotificationPrefs((prev) => ({ ...prev, bookingUpdates: !prev.bookingUpdates }))}
                />
                <NotificationToggle
                  icon={<Bell size={15} />}
                  title="Push Alerts"
                  description="Show in-browser push style updates while logged in."
                  checked={notificationPrefs.pushAlerts}
                  onToggle={() => setNotificationPrefs((prev) => ({ ...prev, pushAlerts: !prev.pushAlerts }))}
                />
              </div>
            </div>
          )}

          {activeTab === 'security' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="md:col-span-2">
                  <label className={labelStyle}>Current Password</label>
                  <input
                    type="password"
                    className={inputStyle}
                    value={securityForm.currentPassword}
                    onChange={(e) => setSecurityForm((prev) => ({ ...prev, currentPassword: e.target.value }))}
                    placeholder="Enter current password"
                  />
                </div>
                <div>
                  <label className={labelStyle}>New Password</label>
                  <input
                    type="password"
                    className={inputStyle}
                    value={securityForm.newPassword}
                    onChange={(e) => setSecurityForm((prev) => ({ ...prev, newPassword: e.target.value }))}
                    placeholder="Create new password"
                  />
                </div>
                <div>
                  <label className={labelStyle}>Confirm Password</label>
                  <input
                    type="password"
                    className={inputStyle}
                    value={securityForm.confirmPassword}
                    onChange={(e) => setSecurityForm((prev) => ({ ...prev, confirmPassword: e.target.value }))}
                    placeholder="Confirm new password"
                  />
                </div>
              </div>

              <div className="p-4 bg-slate-50 rounded-xl border border-slate-100 space-y-2">
                <div className="flex items-center gap-2 text-[11px] font-black text-slate-700 uppercase tracking-wider">
                  <Lock size={14} className="text-orange-500" />
                  Password Rules
                </div>
                <ul className="text-xs space-y-1">
                  <li className={passwordChecks.minLength ? 'text-emerald-600' : 'text-slate-500'}>At least 8 characters</li>
                  <li className={passwordChecks.upper ? 'text-emerald-600' : 'text-slate-500'}>Contains an uppercase letter</li>
                  <li className={passwordChecks.lower ? 'text-emerald-600' : 'text-slate-500'}>Contains a lowercase letter</li>
                  <li className={passwordChecks.number ? 'text-emerald-600' : 'text-slate-500'}>Contains a number</li>
                  <li className={passwordChecks.symbol ? 'text-emerald-600' : 'text-slate-500'}>Contains a special character</li>
                </ul>
                {lastSecurityUpdate && (
                  <p className="text-[11px] text-slate-500 pt-2 border-t border-slate-200">
                    Last security update: {new Date(lastSecurityUpdate).toLocaleString()}
                  </p>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Action Footer */}
        <div className="px-8 py-5 bg-slate-50/50 border-t border-slate-100 flex items-center justify-between">
          <div>
            {feedback.message && (
              <div className={`flex items-center gap-2 text-xs font-bold ${
                feedback.type === 'success' ? 'text-emerald-600' : 'text-rose-600'
              } animate-in slide-in-from-bottom-2`}>
                <div className={`w-1.5 h-1.5 rounded-full ${feedback.type === 'success' ? 'bg-emerald-500' : 'bg-rose-500'} animate-pulse`} />
                {feedback.message}
              </div>
            )}
          </div>
          
          <div className="flex items-center gap-4">
                      <button type="button" onClick={handleDiscard} className="text-xs font-bold text-slate-400 hover:text-slate-600 transition-colors">Discard</button>
            <button
                        disabled={isSaving}
                        onClick={() => {
                          if (activeTab === 'identity') {
                            handleIdentityUpdate();
                            return;
                          }
                          if (activeTab === 'notifications') {
                            handleNotificationsSave();
                            return;
                          }
                          handleSecuritySave();
                        }}
                        className="bg-orange-500 hover:bg-orange-600 text-white px-8 py-2.5 rounded-xl text-xs font-black uppercase tracking-widest shadow-lg shadow-orange-100 transition-all active:scale-[0.98] flex items-center gap-3 disabled:opacity-50"
            >
                        {isSaving ? 'Synchronizing...' : saveButtonLabel}
                        {!isSaving && <Save size={14} strokeWidth={3} />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

          function NotificationToggle({
            icon,
            title,
            description,
            checked,
            onToggle,
          }: {
            icon: React.ReactNode;
            title: string;
            description: string;
            checked: boolean;
            onToggle: () => void;
          }) {
            return (
              <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-4">
                <div className="flex items-start gap-3">
                  <div className="mt-0.5 text-orange-500">{icon}</div>
                  <div>
                    <p className="text-sm font-bold text-slate-900">{title}</p>
                    <p className="text-xs text-slate-500 mt-1">{description}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onToggle}
                  className={`relative h-7 w-12 rounded-full transition-all ${checked ? 'bg-orange-500' : 'bg-slate-200'}`}
                >
                  <span
                    className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-all ${checked ? 'left-6' : 'left-1'}`}
                  />
                </button>
              </div>
            );
          }