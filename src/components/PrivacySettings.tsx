import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { Shield, AlertTriangle, Save } from "lucide-react";

interface PrivacySettingsProps {
  userId: string;
}

interface PrivacyConfig {
  show_full_name: boolean;
  show_location: boolean;
  show_avatar: boolean;
  allow_messages_from: string;
  [key: string]: boolean | string;
}

const PrivacySettings = ({ userId }: PrivacySettingsProps) => {
  const [dateOfBirth, setDateOfBirth] = useState<string>("");
  const [privacySettings, setPrivacySettings] = useState<PrivacyConfig>({
    show_full_name: true,
    show_location: true,
    show_avatar: true,
    allow_messages_from: "everyone",
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [isMinor, setIsMinor] = useState(false);

  useEffect(() => {
    fetchSettings();
  }, [userId]);

  const fetchSettings = async () => {
    const { data } = await supabase
      .from("profiles")
      .select("date_of_birth, privacy_settings")
      .eq("user_id", userId)
      .single();

    if (data) {
      if (data.date_of_birth) {
        setDateOfBirth(data.date_of_birth);
        checkAge(data.date_of_birth);
      }
      if (data.privacy_settings && typeof data.privacy_settings === 'object' && !Array.isArray(data.privacy_settings)) {
        const settings = data.privacy_settings as Record<string, unknown>;
        setPrivacySettings({
          show_full_name: Boolean(settings.show_full_name ?? true),
          show_location: Boolean(settings.show_location ?? true),
          show_avatar: Boolean(settings.show_avatar ?? true),
          allow_messages_from: String(settings.allow_messages_from ?? "everyone"),
        });
      }
    }
    setLoading(false);
  };

  const checkAge = (dob: string) => {
    const today = new Date();
    const birthDate = new Date(dob);
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
      age--;
    }
    setIsMinor(age < 18);

    // Auto-apply stricter settings for minors
    if (age < 18) {
      setPrivacySettings((prev) => ({
        ...prev,
        show_location: false,
        allow_messages_from: "connections",
      }));
    }
  };

  const handleDateChange = (value: string) => {
    setDateOfBirth(value);
    if (value) {
      checkAge(value);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    const { error } = await supabase
      .from("profiles")
      .update({
        date_of_birth: dateOfBirth || null,
        privacy_settings: privacySettings,
      })
      .eq("user_id", userId);

    if (error) {
      toast.error("Failed to save privacy settings");
    } else {
      toast.success("Privacy settings saved!");
    }
    setSaving(false);
  };

  if (loading) {
    return (
      <Card className="gradient-card border-border">
        <CardContent className="py-8 flex items-center justify-center">
          <div className="animate-spin w-6 h-6 border-4 border-primary border-t-transparent rounded-full" />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="gradient-card border-border">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Shield className="w-5 h-5 text-primary" />
          Privacy Settings
        </CardTitle>
        <CardDescription>
          Control what information is visible to other users
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Age Verification */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <Label htmlFor="dob">Date of Birth</Label>
            {isMinor && (
              <Badge variant="secondary" className="bg-amber-500/10 text-amber-600 border-amber-500/20">
                <AlertTriangle className="w-3 h-3 mr-1" />
                Under 18
              </Badge>
            )}
          </div>
          <Input
            id="dob"
            type="date"
            value={dateOfBirth}
            onChange={(e) => handleDateChange(e.target.value)}
            max={new Date().toISOString().split("T")[0]}
          />
          {isMinor && (
            <motion.p
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-sm text-amber-600 bg-amber-500/10 p-3 rounded-lg"
            >
              Enhanced privacy protections are automatically applied for users under 18. 
              Your location will be hidden and only connections can message you.
            </motion.p>
          )}
        </div>

        {/* Privacy Toggles */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <Label>Show Full Name</Label>
              <p className="text-sm text-muted-foreground">
                Display your full name on your profile
              </p>
            </div>
            <Switch
              checked={privacySettings.show_full_name}
              onCheckedChange={(checked) =>
                setPrivacySettings({ ...privacySettings, show_full_name: checked })
              }
            />
          </div>

          <div className="flex items-center justify-between">
            <div>
              <Label>Show Location</Label>
              <p className="text-sm text-muted-foreground">
                Allow others to see your location
              </p>
            </div>
            <Switch
              checked={privacySettings.show_location}
              onCheckedChange={(checked) =>
                setPrivacySettings({ ...privacySettings, show_location: checked })
              }
              disabled={isMinor}
            />
          </div>

          <div className="flex items-center justify-between">
            <div>
              <Label>Show Avatar</Label>
              <p className="text-sm text-muted-foreground">
                Display your profile picture publicly
              </p>
            </div>
            <Switch
              checked={privacySettings.show_avatar}
              onCheckedChange={(checked) =>
                setPrivacySettings({ ...privacySettings, show_avatar: checked })
              }
            />
          </div>

          <div className="space-y-2">
            <Label>Who can message you?</Label>
            <Select
              value={privacySettings.allow_messages_from}
              onValueChange={(value: "everyone" | "connections" | "none") =>
                setPrivacySettings({ ...privacySettings, allow_messages_from: value })
              }
              disabled={isMinor}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {!isMinor && <SelectItem value="everyone">Everyone</SelectItem>}
                <SelectItem value="connections">Only people I have had sessions with</SelectItem>
                <SelectItem value="none">No one</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <Button onClick={handleSave} disabled={saving} className="w-full">
          <Save className="w-4 h-4 mr-2" />
          {saving ? "Saving..." : "Save Privacy Settings"}
        </Button>
      </CardContent>
    </Card>
  );
};

export default PrivacySettings;
