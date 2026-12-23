
import { useEffect, useState } from "react";
import {
  UserRound,
  Mail,
  Phone,
  MapPin,
  CalendarDays,
  Camera,
  Save,
  ShieldCheck,
  Gift,
  Pencil,
} from "lucide-react";
import CustomerLayout from "../../pages/customer/CustomerLayout";
import { api } from "../../services/api";

interface ProfileData {
  name: string;
  email: string;
  phone: string;
  city: string;
  birthday: string;
}

const emptyProfile: ProfileData = {
  name: "",
  email: "",
  phone: "",
  city: "",
  birthday: "",
};

export function CustomerProfile() {
  const [profile, setProfile] = useState<ProfileData>(emptyProfile);
  const [originalProfile, setOriginalProfile] =
    useState<ProfileData>(emptyProfile);

  const [editing, setEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await api.get("/customer/profile");
        const data = response.data.data;

        const birthday = data.birthday
          ? new Date(data.birthday).toISOString().slice(0, 10)
          : "";

        const customerProfile: ProfileData = {
          name: data.name || "",
          email: data.email || "",
          phone: data.mobile || "",
          city: data.city || "",
          birthday,
        };

        setProfile(customerProfile);
        setOriginalProfile(customerProfile);
      } catch (err) {
        console.error("Failed to load customer profile:", err);
        setError("Unable to load your profile. Please try again.");
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, []);

  const updateField = (
    field: keyof ProfileData,
    value: string
  ) => {
    setProfile((previous) => ({
      ...previous,
      [field]: value,
    }));

    setSaved(false);
    setError("");
  };

  const handleCancel = () => {
    setProfile(originalProfile);
    setEditing(false);
    setSaved(false);
    setError("");
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      setError("");
      setSaved(false);

      const response = await api.put("/customer/profile", {
        name: profile.name,
        email: profile.email,
        city: profile.city,
        birthday: profile.birthday,
      });

      const data = response.data.data;

      const updatedProfile: ProfileData = {
        name: data.name || "",
        email: data.email || "",
        phone: data.mobile || profile.phone,
        city: data.city || "",
        birthday: data.birthday
          ? new Date(data.birthday).toISOString().slice(0, 10)
          : "",
      };

      setProfile(updatedProfile);
      setOriginalProfile(updatedProfile);
      setEditing(false);
      setSaved(true);
    } catch (err) {
      console.error("Failed to save customer profile:", err);
      setError("Unable to save your profile. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <CustomerLayout>
        <div className="flex min-h-screen items-center justify-center bg-[#fcf8ff]">
          <p className="text-sm font-medium text-[#963eaa]">
            Loading your profile...
          </p>
        </div>
      </CustomerLayout>
    );
  }

  return (
    <CustomerLayout>
      <div className="min-h-screen bg-[#fcf8ff] p-4 sm:p-6 lg:p-8">
        <div className="mx-auto max-w-5xl">

          {/* Page heading */}
          <div className="mb-8">
            <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-[#a34bb5]">
              <UserRound size={17} />
              CUSTOMER ACCOUNT
            </div>

            <h1 className="text-3xl font-bold text-[#392044]">
              My Profile
            </h1>

            <p className="mt-2 text-sm text-[#887b91]">
              Manage your personal information and account details.
            </p>
          </div>

          {/* Profile banner */}
          <div className="relative mb-6 overflow-hidden rounded-3xl bg-gradient-to-r from-[#e9c5f2] via-[#f6d9ef] to-[#e5d7ff] p-6 sm:p-8">
            <div className="absolute -right-10 -top-16 h-48 w-48 rounded-full bg-white/20" />
            <div className="absolute -bottom-20 right-36 h-44 w-44 rounded-full bg-white/20" />

            <div className="relative flex flex-col items-center gap-5 sm:flex-row">
              <div className="relative">
                <div className="flex h-24 w-24 items-center justify-center rounded-full border-4 border-white bg-gradient-to-br from-[#c65bb9] to-[#8739aa] text-3xl font-bold text-white shadow-lg">
                  {profile.name.trim().charAt(0).toUpperCase() || "U"}
                </div>

                <div className="absolute bottom-0 right-0 flex h-8 w-8 items-center justify-center rounded-full border-2 border-white bg-white text-[#963eaa]">
                  <Camera size={15} />
                </div>
              </div>

              <div className="text-center sm:text-left">
                <h2 className="text-2xl font-bold text-[#482451]">
                  {profile.name || "Your Name"}
                </h2>

                <p className="mt-1 text-sm text-[#795c83]">
                  Loyalty Rewards Member
                </p>

                <div className="mt-3 inline-flex items-center gap-2 rounded-full bg-white/70 px-3 py-1.5 text-xs font-semibold text-[#8739aa]">
                  <ShieldCheck size={14} />
                  Customer Account
                </div>
              </div>

              <div className="sm:ml-auto">
                <div className="rounded-2xl border border-white/60 bg-white/50 px-5 py-3 text-center backdrop-blur-sm">
                  <Gift className="mx-auto mb-1 text-[#963eaa]" size={21} />
                  <p className="text-2xl font-bold text-[#482451]">3</p>
                  <p className="text-xs text-[#795c83]">Rewards earned</p>
                </div>
              </div>
            </div>
          </div>

          {/* Personal information */}
          <div className="rounded-3xl border border-[#f0e2f5] bg-white p-5 shadow-sm sm:p-8">
            <div className="mb-7 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <div>
                <h3 className="text-xl font-bold text-[#392044]">
                  Personal Information
                </h3>

                <p className="mt-1 text-sm text-[#887b91]">
                  Your details help us personalize your rewards experience.
                </p>
              </div>

              {!editing && (
                <button
                  onClick={() => {
                    setOriginalProfile(profile);
                    setEditing(true);
                    setSaved(false);
                  }}
                  className="flex items-center justify-center gap-2 rounded-xl border border-[#e9d7f0] px-4 py-2.5 text-sm font-semibold text-[#963eaa] transition hover:bg-[#fbf4fd]"
                >
                  <Pencil size={15} />
                  Edit profile
                </button>
              )}

              {editing && (
                <button
                  onClick={handleCancel}
                  className="rounded-xl border border-[#e9d7f0] px-4 py-2.5 text-sm font-semibold text-[#963eaa] transition hover:bg-[#fbf4fd]"
                >
                  Cancel editing
                </button>
              )}
            </div>

            <div className="grid gap-6 sm:grid-cols-2">

              {/* Full name */}
              <div>
                <label className="mb-2 block text-sm font-semibold text-[#55445e]">
                  Full Name
                </label>

                <div className="relative">
                  <UserRound className="absolute left-4 top-1/2 -translate-y-1/2 text-[#ae91ba]" size={18} />

                  <input
                    value={profile.name}
                    disabled={!editing}
                    onChange={(e) => updateField("name", e.target.value)}
                    className="w-full rounded-xl border border-[#eee2f3] bg-[#fdfaff] py-3 pl-11 pr-4 text-sm text-[#392044] outline-none transition focus:border-[#bd65c8] disabled:cursor-not-allowed disabled:opacity-80"
                    placeholder="Enter your name"
                  />
                </div>
              </div>

              {/* Email */}
              <div>
                <label className="mb-2 block text-sm font-semibold text-[#55445e]">
                  Email Address
                </label>

                <div className="relative">
                  <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-[#ae91ba]" size={18} />

                  <input
                    type="email"
                    value={profile.email}
                    disabled={!editing}
                    onChange={(e) => updateField("email", e.target.value)}
                    className="w-full rounded-xl border border-[#eee2f3] bg-[#fdfaff] py-3 pl-11 pr-4 text-sm text-[#392044] outline-none transition focus:border-[#bd65c8] disabled:cursor-not-allowed disabled:opacity-80"
                    placeholder="Enter your email"
                  />
                </div>
              </div>

              {/* Mobile */}
              <div>
                <label className="mb-2 block text-sm font-semibold text-[#55445e]">
                  Mobile Number
                </label>

                <div className="relative">
                  <Phone className="absolute left-4 top-1/2 -translate-y-1/2 text-[#ae91ba]" size={18} />

                  <input
                    type="tel"
                    value={profile.phone}
                    disabled
                    className="w-full cursor-not-allowed rounded-xl border border-[#eee2f3] bg-[#fdfaff] py-3 pl-11 pr-4 text-sm text-[#392044] opacity-80"
                    placeholder="No mobile number registered"
                  />
                </div>

                <p className="mt-2 text-xs text-[#887b91]">
                  Mobile number changes require OTP verification.
                </p>
              </div>

              {/* City */}
              <div>
                <label className="mb-2 block text-sm font-semibold text-[#55445e]">
                  City
                </label>

                <div className="relative">
                  <MapPin className="absolute left-4 top-1/2 -translate-y-1/2 text-[#ae91ba]" size={18} />

                  <input
                    value={profile.city}
                    disabled={!editing}
                    onChange={(e) => updateField("city", e.target.value)}
                    className="w-full rounded-xl border border-[#eee2f3] bg-[#fdfaff] py-3 pl-11 pr-4 text-sm text-[#392044] outline-none transition focus:border-[#bd65c8] disabled:cursor-not-allowed disabled:opacity-80"
                    placeholder="Enter your city"
                  />
                </div>
              </div>

              {/* Birthday */}
              <div className="sm:col-span-2">
                <label className="mb-2 block text-sm font-semibold text-[#55445e]">
                  Birthday
                </label>

                <div className="relative">
                  <CalendarDays className="absolute left-4 top-1/2 -translate-y-1/2 text-[#ae91ba]" size={18} />

                  <input
                    type="date"
                    value={profile.birthday}
                    disabled={!editing}
                    onChange={(e) => updateField("birthday", e.target.value)}
                    className="w-full rounded-xl border border-[#eee2f3] bg-[#fdfaff] py-3 pl-11 pr-4 text-sm text-[#392044] outline-none transition focus:border-[#bd65c8] disabled:cursor-not-allowed disabled:opacity-80"
                  />
                </div>
              </div>
            </div>

            {editing && (
              <div className="mt-8 flex justify-end">
                <button
                  onClick={handleSave}
                  disabled={saving}
                  className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#c34bb2] to-[#913bb1] px-6 py-3 text-sm font-semibold text-white shadow-md transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <Save size={17} />
                  {saving ? "Saving..." : "Save Changes"}
                </button>
              </div>
            )}

            {error && (
              <p className="mt-4 text-right text-sm font-medium text-red-500">
                {error}
              </p>
            )}

            {saved && (
              <p className="mt-4 text-right text-sm font-medium text-green-600">
                Profile updated successfully!
              </p>
            )}
          </div>

          <p className="mt-5 text-center text-xs text-[#a196aa]">
            Your profile information is securely stored in your account.
          </p>
        </div>
      </div>
    </CustomerLayout>
  );
}

export default CustomerProfile;
