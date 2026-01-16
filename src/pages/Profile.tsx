import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import Navbar from "@/components/Navbar";
import AvailabilityManager from "@/components/AvailabilityManager";
import AchievementsDisplay from "@/components/AchievementsDisplay";
import PrivacySettings from "@/components/PrivacySettings";
import CalendarExport from "@/components/CalendarExport";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "sonner";
import { ArrowLeft, Save, Plus, X, Upload } from "lucide-react";

interface Profile {
  id: string;
  user_id: string;
  full_name: string;
  avatar_url: string | null;
  bio: string | null;
  skills_offered: string[];
  skills_sought: string[];
  location: string | null;
  is_available: boolean;
}

const Profile = () => {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [saving, setSaving] = useState(false);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [newSkillOffered, setNewSkillOffered] = useState("");
  const [newSkillSought, setNewSkillSought] = useState("");

  useEffect(() => {
    if (!loading && !user) {
      navigate("/auth");
    }
  }, [user, loading, navigate]);

  useEffect(() => {
    if (user) {
      fetchProfile();
    }
  }, [user]);

  const fetchProfile = async () => {
    const { data, error } = await supabase
      .from("profiles")
      .select("*")
      .eq("user_id", user!.id)
      .maybeSingle();

    if (data) {
      setProfile(data);
    } else {
      // Profile doesn't exist yet, create default
      setProfile({
        id: "",
        user_id: user!.id,
        full_name: user!.user_metadata?.full_name || user!.email || "",
        avatar_url: null,
        bio: null,
        skills_offered: [],
        skills_sought: [],
        location: null,
        is_available: true,
      });
    }
  };

  const handleSave = async () => {
    if (!profile) return;
    setSaving(true);

    const { error } = await supabase
      .from("profiles")
      .update({
        full_name: profile.full_name,
        bio: profile.bio,
        skills_offered: profile.skills_offered,
        skills_sought: profile.skills_sought,
        location: profile.location,
        is_available: profile.is_available,
      })
      .eq("user_id", user!.id);

    if (error) {
      toast.error("Failed to save profile");
    } else {
      toast.success("Profile saved successfully!");
    }
    setSaving(false);
  };

  const addSkill = (type: "offered" | "sought") => {
    if (!profile) return;
    const skill = type === "offered" ? newSkillOffered : newSkillSought;
    if (!skill.trim()) return;

    const key = type === "offered" ? "skills_offered" : "skills_sought";
    const currentSkills = profile[key] || [];

    if (currentSkills.includes(skill.trim())) {
      toast.error("Skill already added");
      return;
    }

    setProfile({
      ...profile,
      [key]: [...currentSkills, skill.trim()],
    });

    if (type === "offered") {
      setNewSkillOffered("");
    } else {
      setNewSkillSought("");
    }
  };

  const removeSkill = (type: "offered" | "sought", skill: string) => {
    if (!profile) return;
    const key = type === "offered" ? "skills_offered" : "skills_sought";
    setProfile({
      ...profile,
      [key]: profile[key].filter((s) => s !== skill),
    });
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;

    const fileExt = file.name.split(".").pop();
    const filePath = `${user.id}/${Date.now()}.${fileExt}`;

    const { error: uploadError } = await supabase.storage
      .from("avatars")
      .upload(filePath, file);

    if (uploadError) {
      toast.error("Failed to upload avatar");
      return;
    }

    const { data: urlData } = supabase.storage
      .from("avatars")
      .getPublicUrl(filePath);

    const { error: updateError } = await supabase
      .from("profiles")
      .update({ avatar_url: urlData.publicUrl })
      .eq("user_id", user.id);

    if (updateError) {
      toast.error("Failed to update profile");
    } else {
      setProfile((prev) => (prev ? { ...prev, avatar_url: urlData.publicUrl } : null));
      toast.success("Avatar updated!");
    }
  };

  if (loading || !profile) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main className="container mx-auto px-4 pt-24 pb-12 max-w-3xl">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-6"
        >
          <Button variant="ghost" onClick={() => navigate("/dashboard")} className="gap-2">
            <ArrowLeft className="w-4 h-4" />
            Back to Dashboard
          </Button>

          <div className="flex justify-between items-center">
            <h1 className="font-display text-3xl font-bold text-foreground">Edit Profile</h1>
            <Button variant="hero" onClick={handleSave} disabled={saving}>
              <Save className="w-4 h-4 mr-2" />
              {saving ? "Saving..." : "Save Changes"}
            </Button>
          </div>

          {/* Avatar & Basic Info */}
          <Card className="gradient-card border-border">
            <CardHeader>
              <CardTitle>Basic Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex items-center gap-6">
                <div className="relative">
                  <div className="w-24 h-24 rounded-2xl bg-muted overflow-hidden">
                    {profile.avatar_url ? (
                      <img
                        src={profile.avatar_url}
                        alt="Avatar"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-3xl font-bold text-muted-foreground">
                        {profile.full_name?.[0]?.toUpperCase() || "?"}
                      </div>
                    )}
                  </div>
                  <label className="absolute -bottom-2 -right-2 w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center cursor-pointer hover:bg-primary/90 transition-colors">
                    <Upload className="w-4 h-4" />
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleAvatarUpload}
                      className="hidden"
                    />
                  </label>
                </div>
                <div className="flex-1 space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="fullName">Full Name</Label>
                    <Input
                      id="fullName"
                      value={profile.full_name}
                      onChange={(e) =>
                        setProfile({ ...profile, full_name: e.target.value })
                      }
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="location">Location</Label>
                    <Input
                      id="location"
                      placeholder="e.g., New York, NY"
                      value={profile.location || ""}
                      onChange={(e) =>
                        setProfile({ ...profile, location: e.target.value })
                      }
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="bio">Bio</Label>
                <Textarea
                  id="bio"
                  placeholder="Tell others about yourself..."
                  value={profile.bio || ""}
                  onChange={(e) => setProfile({ ...profile, bio: e.target.value })}
                  rows={4}
                />
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <Label>Available for Sessions</Label>
                  <p className="text-sm text-muted-foreground">
                    Show as available to receive session requests
                  </p>
                </div>
                <Switch
                  checked={profile.is_available}
                  onCheckedChange={(checked) =>
                    setProfile({ ...profile, is_available: checked })
                  }
                />
              </div>
            </CardContent>
          </Card>

          {/* Skills Offered */}
          <Card className="gradient-card border-border">
            <CardHeader>
              <CardTitle>Skills I Can Teach</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex gap-2">
                <Input
                  placeholder="Add a skill..."
                  value={newSkillOffered}
                  onChange={(e) => setNewSkillOffered(e.target.value)}
                  onKeyPress={(e) => e.key === "Enter" && addSkill("offered")}
                />
                <Button onClick={() => addSkill("offered")}>
                  <Plus className="w-4 h-4" />
                </Button>
              </div>
              <div className="flex flex-wrap gap-2">
                {profile.skills_offered?.map((skill) => (
                  <span
                    key={skill}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-primary/10 text-primary text-sm"
                  >
                    {skill}
                    <button
                      onClick={() => removeSkill("offered", skill)}
                      className="hover:bg-primary/20 rounded-full p-0.5"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
                {profile.skills_offered?.length === 0 && (
                  <p className="text-muted-foreground text-sm">No skills added yet</p>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Skills Sought */}
          <Card className="gradient-card border-border">
            <CardHeader>
              <CardTitle>Skills I Want to Learn</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex gap-2">
                <Input
                  placeholder="Add a skill..."
                  value={newSkillSought}
                  onChange={(e) => setNewSkillSought(e.target.value)}
                  onKeyPress={(e) => e.key === "Enter" && addSkill("sought")}
                />
                <Button onClick={() => addSkill("sought")}>
                  <Plus className="w-4 h-4" />
                </Button>
              </div>
              <div className="flex flex-wrap gap-2">
                {profile.skills_sought?.map((skill) => (
                  <span
                    key={skill}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-secondary/10 text-secondary text-sm"
                  >
                    {skill}
                    <button
                      onClick={() => removeSkill("sought", skill)}
                      className="hover:bg-secondary/20 rounded-full p-0.5"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
                {profile.skills_sought?.length === 0 && (
                  <p className="text-muted-foreground text-sm">No skills added yet</p>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Teaching Availability */}
          <AvailabilityManager userId={user!.id} />

          {/* Achievements */}
          <AchievementsDisplay userId={user!.id} />

          {/* Calendar Integration */}
          <CalendarExport userId={user!.id} />

          {/* Privacy Settings */}
          <PrivacySettings userId={user!.id} />
        </motion.div>
      </main>
    </div>
  );
};

export default Profile;
