import { useEffect, useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '@/context/AuthContext';
import { profileService, UserProfile, UpdateProfileDto } from '@/services/profileService';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import ProfileAvatarImage from '@/components/profile/ProfileAvatarImage';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/hooks/use-toast';
import {
  Camera,
  Save,
  Loader2,
  X,
  User,
  Trash2,
  CheckCircle2
} from 'lucide-react';

export default function ProfileEdit() {
  const allowedImageTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
  const minBirthDate = '1900-01-01';
  const today = new Date();
  const todayDate = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;

  const { user, updateUser } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [selectedImageFile, setSelectedImageFile] = useState<File | null>(null);
  const [updatedAt, setUpdatedAt] = useState<string | null>(null);
  const [imageVersion, setImageVersion] = useState<number>(Date.now());
  const [dateOfBirthError, setDateOfBirthError] = useState<string | null>(null);

  const [formData, setFormData] = useState<UpdateProfileDto>({
    firstName: '',
    lastName: '',
    phoneNumber: '',
    address: '',
    dateOfBirth: '',
    gender: '',
    department: '',
    bio: '',
  });

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const data = await profileService.getProfile();
        setProfile(data);
        setImageVersion(Date.now());
        setFormData({
          firstName: data.firstName || '',
          lastName: data.lastName || '',
          phoneNumber: data.phoneNumber || '',
          address: data.address || '',
          dateOfBirth: data.dateOfBirth ? data.dateOfBirth.split('T')[0] : '',
          gender: data.gender || '',
          department: data.department || '',
          bio: data.bio || '',
        });
      } catch (error) {
        console.error('Failed to fetch profile:', error);
        toast({
          title: 'Error',
          description: 'Failed to load profile data',
          variant: 'destructive',
        });
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, [toast]);

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));

    if (name === 'dateOfBirth') {
      setDateOfBirthError(getDateOfBirthValidationError(value));
    }
  };

  const handleGenderChange = (value: string) => {
    setFormData((prev) => ({ ...prev, gender: value }));
  };

  const normalizeText = (value?: string) => (value ?? '').trim();

  const getDateOfBirthValidationError = (value?: string): string | null => {
    const normalized = normalizeText(value);
    if (!normalized) {
      return null;
    }

    // Accept only strict YYYY-MM-DD and validate actual calendar date.
    const match = normalized.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!match) {
      return 'Use a valid date format (YYYY-MM-DD).';
    }

    const year = Number(match[1]);
    const month = Number(match[2]);
    const day = Number(match[3]);

    const parsedDate = new Date(Date.UTC(year, month - 1, day));
    const isSameDate =
      parsedDate.getUTCFullYear() === year &&
      parsedDate.getUTCMonth() + 1 === month &&
      parsedDate.getUTCDate() === day;

    if (!isSameDate) {
      return 'Selected day does not exist for the chosen month/year.';
    }

    if (normalized > todayDate) {
      return 'Date of birth cannot be in the future.';
    }

    if (normalized < minBirthDate) {
      return `Date of birth cannot be before ${minBirthDate}.`;
    }

    return null;
  };

  const buildUpdatePayload = (): UpdateProfileDto => {
    const dateOfBirthStr = normalizeText(formData.dateOfBirth);
    // Convert date string to ISO format for .NET deserialization
    // Frontend sends "YYYY-MM-DD" but backend expects full ISO format
    let dateOfBirth: string | undefined = undefined;
    if (dateOfBirthStr) {
      dateOfBirth = `${dateOfBirthStr}T00:00:00Z`;
    }

    return {
      firstName: normalizeText(formData.firstName) || undefined,
      lastName: normalizeText(formData.lastName) || undefined,
      phoneNumber: normalizeText(formData.phoneNumber) || undefined,
      address: normalizeText(formData.address) || undefined,
      dateOfBirth: dateOfBirth,
      gender: normalizeText(formData.gender) || undefined,
      department: normalizeText(formData.department) || undefined,
      bio: normalizeText(formData.bio) || undefined,
    };
  };

  const hasProfileFieldChanges = () => {
    if (!profile) return true;

    const profileDate = profile.dateOfBirth ? profile.dateOfBirth.split('T')[0] : '';

    return (
      normalizeText(formData.firstName) !== normalizeText(profile.firstName) ||
      normalizeText(formData.lastName) !== normalizeText(profile.lastName) ||
      normalizeText(formData.phoneNumber) !== normalizeText(profile.phoneNumber) ||
      normalizeText(formData.address) !== normalizeText(profile.address) ||
      normalizeText(formData.dateOfBirth) !== normalizeText(profileDate) ||
      normalizeText(formData.gender) !== normalizeText(profile.gender) ||
      normalizeText(formData.department) !== normalizeText(profile.department) ||
      normalizeText(formData.bio) !== normalizeText(profile.bio)
    );
  };

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate supported image type (must match backend constraints)
    if (!allowedImageTypes.includes(file.type.toLowerCase())) {
      toast({
        title: 'Invalid file type',
        description: 'Unsupported format. Please use JPEG, PNG, GIF, or WebP.',
        variant: 'destructive',
      });
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
      return;
    }

    // Validate file size (5MB)
    if (file.size > 5 * 1024 * 1024) {
      toast({
        title: 'File too large',
        description: 'Please select an image smaller than 5MB',
        variant: 'destructive',
      });
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
      return;
    }

    // Show preview
    const reader = new FileReader();
    reader.onload = () => {
      setImagePreview(reader.result as string);
    };
    reader.readAsDataURL(file);
    setSelectedImageFile(file);
  };

  const handleDeleteImage = async () => {
    try {
      await profileService.deleteProfileImage();
      setProfile((prev) => prev ? { ...prev, profileImageUrl: undefined } : null);
      setImageVersion(Date.now());
      setImagePreview(null);
      setSelectedImageFile(null);
      setUpdatedAt(new Date().toISOString());

      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }

      // Update user context
      if (user) {
        updateUser({ ...user, profileImageUrl: undefined });
      }

      toast({
        title: 'Success',
        description: 'Profile image deleted',
      });
    } catch (error) {
      console.error('Failed to delete image:', error);
      toast({
        title: 'Error',
        description: 'Failed to delete profile image',
        variant: 'destructive',
      });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const dobError = getDateOfBirthValidationError(formData.dateOfBirth);
    if (dobError) {
      setDateOfBirthError(dobError);
      toast({
        title: 'Invalid date of birth',
        description: dobError,
        variant: 'destructive',
      });
      return;
    }

    setDateOfBirthError(null);

    const hasImageChange = Boolean(selectedImageFile);
    const hasProfileChanges = hasProfileFieldChanges();

    if (!hasImageChange && !hasProfileChanges) {
      toast({
        title: 'No changes',
        description: 'Update something before saving your profile',
      });
      return;
    }

    setSaving(true);
    setUpdatedAt(null);

    try {
      let uploadedImageUrl: string | undefined;

      if (selectedImageFile) {
        setUploadingImage(true);
        setUploadProgress(0);

        const imageResult = await profileService.uploadProfileImage(
          selectedImageFile,
          (percentage) => setUploadProgress(percentage)
        );

        uploadedImageUrl = imageResult.imageUrl;
        setUploadProgress(100);
        setImageVersion(Date.now());
      }

      let updatedProfile = profile;

      if (hasProfileChanges) {
        const result = await profileService.updateProfile(buildUpdatePayload());
        updatedProfile = result.data;
      }

      if (updatedProfile && uploadedImageUrl) {
        updatedProfile = { ...updatedProfile, profileImageUrl: uploadedImageUrl };
      }

      if (!updatedProfile) {
        throw new Error('Failed to resolve updated profile state');
      }

      setProfile(updatedProfile);
      setImagePreview(null);
      setSelectedImageFile(null);
      setUpdatedAt(new Date().toISOString());

      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }

      // Update user context
      if (user) {
        updateUser({
          ...user,
          firstName: updatedProfile.firstName,
          lastName: updatedProfile.lastName,
          phoneNumber: updatedProfile.phoneNumber,
          profileImageUrl: updatedProfile.profileImageUrl,
        });
      }

      toast({
        title: 'Success',
        description: hasImageChange && hasProfileChanges
          ? 'Profile and image updated successfully'
          : hasImageChange
            ? 'Profile image updated successfully'
            : 'Profile updated successfully',
      });
    } catch (error) {
      console.error('Failed to update profile:', error);

      let errorMessage = hasImageChange
        ? 'Failed to update profile or upload image'
        : 'Failed to update profile';

      if (axios.isAxiosError(error)) {
        const apiMessage = (error.response?.data as { message?: string } | undefined)?.message;
        if (apiMessage) {
          errorMessage = apiMessage;
        }
      }

      toast({
        title: 'Error',
        description: errorMessage,
        variant: 'destructive',
      });
    } finally {
      setUploadingImage(false);
      setUploadProgress(0);
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6 max-w-3xl">
        {/* Title */}
        <div className="space-y-1.5">
          <Skeleton className="h-8 w-36" />
          <Skeleton className="h-4 w-72" />
        </div>
        {/* Profile picture card */}
        <div className="rounded-xl border bg-card overflow-hidden">
          <div className="p-6 border-b space-y-1">
            <div className="flex items-center gap-2">
              <Skeleton className="h-5 w-5 rounded" />
              <Skeleton className="h-5 w-36" />
            </div>
            <Skeleton className="h-4 w-64" />
          </div>
          <div className="p-6">
            <div className="flex flex-col sm:flex-row items-center gap-6">
              <Skeleton className="h-32 w-32 rounded-full flex-shrink-0" />
              <div className="space-y-3">
                <Skeleton className="h-9 w-40 rounded-md" />
                <Skeleton className="h-4 w-56" />
              </div>
            </div>
          </div>
        </div>
        {/* Personal info form card */}
        <div className="rounded-xl border bg-card overflow-hidden">
          <div className="p-6 border-b space-y-1">
            <div className="flex items-center gap-2">
              <Skeleton className="h-5 w-5 rounded" />
              <Skeleton className="h-5 w-44" />
            </div>
            <Skeleton className="h-4 w-48" />
          </div>
          <div className="p-6 space-y-6">
            {/* First/Last name row */}
            <div className="grid sm:grid-cols-2 gap-4">
              {[1, 2].map((i) => (
                <div key={i} className="space-y-2">
                  <Skeleton className="h-4 w-20" />
                  <Skeleton className="h-10 w-full rounded-md" />
                </div>
              ))}
            </div>
            {/* Phone/Gender row */}
            <div className="grid sm:grid-cols-2 gap-4">
              {[1, 2].map((i) => (
                <div key={i} className="space-y-2">
                  <Skeleton className="h-4 w-28" />
                  <Skeleton className="h-10 w-full rounded-md" />
                </div>
              ))}
            </div>
            {/* DOB/Department row */}
            <div className="grid sm:grid-cols-2 gap-4">
              {[1, 2].map((i) => (
                <div key={i} className="space-y-2">
                  <Skeleton className="h-4 w-24" />
                  <Skeleton className="h-10 w-full rounded-md" />
                </div>
              ))}
            </div>
            {/* Address */}
            <div className="space-y-2">
              <Skeleton className="h-4 w-16" />
              <Skeleton className="h-10 w-full rounded-md" />
            </div>
            {/* Bio */}
            <div className="space-y-2">
              <Skeleton className="h-4 w-10" />
              <Skeleton className="h-24 w-full rounded-md" />
            </div>
            {/* Action buttons */}
            <div className="flex justify-end gap-4">
              <Skeleton className="h-10 w-24 rounded-md" />
              <Skeleton className="h-10 w-32 rounded-md" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl font-bold">Edit Profile</h1>
        <p className="text-muted-foreground">
          Update your personal information and profile picture
        </p>
      </div>

      {updatedAt && profile && (
        <Card className="border-green-200 bg-green-50/60">
          <CardContent className="pt-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="h-5 w-5 text-green-600 mt-0.5" />
                <div>
                  <p className="font-semibold text-green-800">Profile updated successfully</p>
                  <p className="text-sm text-green-700">
                    {profile.firstName} {profile.lastName} • {profile.email}
                  </p>
                </div>
              </div>
              <p className="text-xs text-green-700">
                Updated {new Date(updatedAt).toLocaleString()}
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Profile Image Section */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Camera className="h-5 w-5 text-primary" />
            Profile Picture
          </CardTitle>
          <CardDescription>
            Upload a profile picture. Recommended size: 400x400px
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col sm:flex-row items-center gap-6">
            <div className="relative">
              <Avatar className="h-32 w-32 ring-4 ring-primary/10">
                {imagePreview ? (
                  <AvatarImage src={imagePreview} alt={profile?.firstName} />
                ) : (
                  <ProfileAvatarImage
                    imageUrl={profile?.profileImageUrl}
                    userId={profile?.id}
                    alt={profile?.firstName}
                    version={imageVersion}
                  />
                )}
                <AvatarFallback className="bg-primary/10 text-primary text-3xl font-bold">
                  {profile?.firstName?.charAt(0)}{profile?.lastName?.charAt(0)}
                </AvatarFallback>
              </Avatar>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="absolute bottom-0 right-0 p-2 bg-primary text-primary-foreground rounded-full shadow-lg hover:bg-primary/90 transition-colors"
              >
                <Camera className="h-4 w-4" />
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleImageSelect}
              />
            </div>

            <div className="flex flex-col gap-2">
              {imagePreview && (
                <div className="space-y-2">
                  <p className="text-sm font-medium text-primary">
                    New image selected. It will upload when you click Save Changes.
                  </p>
                  <Button
                    variant="outline"
                    onClick={() => {
                      setImagePreview(null);
                      setSelectedImageFile(null);
                      setUploadProgress(0);
                      if (fileInputRef.current) {
                        fileInputRef.current.value = '';
                      }
                    }}
                    className="gap-2"
                  >
                    <X className="h-4 w-4" />
                    Cancel Selected Image
                  </Button>
                </div>
              )}
              {profile?.profileImageUrl && !imagePreview && (
                <Button
                  variant="outline"
                  onClick={handleDeleteImage}
                  className="gap-2 text-red-500 hover:text-red-600 hover:bg-red-50"
                >
                  <Trash2 className="h-4 w-4" />
                  Remove Photo
                </Button>
              )}
              <p className="text-sm text-muted-foreground">
                Supported formats: JPEG, PNG, GIF, WebP. Max size: 5MB
              </p>
              {uploadingImage && (
                <div className="space-y-2 w-full sm:max-w-xs">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Uploading image...</span>
                    <span className="font-semibold">{uploadProgress}%</span>
                  </div>
                  <div className="h-2 rounded-full bg-muted overflow-hidden">
                    <div
                      className="h-full bg-primary transition-all duration-300"
                      style={{ width: `${uploadProgress}%` }}
                    />
                  </div>
                </div>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Personal Information Form */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <User className="h-5 w-5 text-primary" />
            Personal Information
          </CardTitle>
          <CardDescription>Update your personal details</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="firstName">First Name</Label>
                <Input
                  id="firstName"
                  name="firstName"
                  value={formData.firstName}
                  onChange={handleInputChange}
                  placeholder="Enter your first name"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="lastName">Last Name</Label>
                <Input
                  id="lastName"
                  name="lastName"
                  value={formData.lastName}
                  onChange={handleInputChange}
                  placeholder="Enter your last name"
                />
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="phoneNumber">Phone Number</Label>
                <Input
                  id="phoneNumber"
                  name="phoneNumber"
                  type="tel"
                  value={formData.phoneNumber}
                  onChange={handleInputChange}
                  placeholder="Enter your phone number"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="gender">Gender</Label>
                <Select value={formData.gender} onValueChange={handleGenderChange}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select gender" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="male">Male</SelectItem>
                    <SelectItem value="female">Female</SelectItem>
                    <SelectItem value="other">Other</SelectItem>
                    <SelectItem value="prefer_not_to_say">Prefer not to say</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="dateOfBirth">Date of Birth</Label>
                <Input
                  id="dateOfBirth"
                  name="dateOfBirth"
                  type="date"
                  value={formData.dateOfBirth}
                  onChange={handleInputChange}
                  min={minBirthDate}
                  max={todayDate}
                  aria-invalid={Boolean(dateOfBirthError)}
                />
                {dateOfBirthError && (
                  <p className="text-sm text-red-600">{dateOfBirthError}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="department">Department</Label>
                <Input
                  id="department"
                  name="department"
                  value={formData.department}
                  onChange={handleInputChange}
                  placeholder="Enter your department"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="address">Address</Label>
              <Input
                id="address"
                name="address"
                value={formData.address}
                onChange={handleInputChange}
                placeholder="Enter your address"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="bio">Bio</Label>
              <Textarea
                id="bio"
                name="bio"
                value={formData.bio}
                onChange={handleInputChange}
                placeholder="Tell us a little about yourself..."
                rows={4}
              />
              <p className="text-sm text-muted-foreground">
                Maximum 500 characters
              </p>
            </div>

            <div className="flex justify-end gap-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => navigate('/profile')}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={saving} className="gap-2">
                {saving ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Save className="h-4 w-4" />
                )}
                {saving
                  ? selectedImageFile
                    ? 'Saving Profile + Uploading Image'
                    : 'Saving Profile'
                  : 'Save Changes'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
