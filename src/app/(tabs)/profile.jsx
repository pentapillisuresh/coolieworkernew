import { View, Text, ScrollView, TouchableOpacity, Share, Dimensions, StatusBar, Alert, ActivityIndicator } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  User,
  Settings,
  Award,
  HelpCircle,
  BookOpen,
  LogOut,
  ChevronRight,
  Share2,
  Shield,
  Star,
  Briefcase,
  CreditCard,
  FileText,
  Users,
  Mail,
  Phone,
  MapPin,
} from "lucide-react-native";
import { useRouter } from "expo-router";
import { useState, useEffect } from "react";
import useAppStore from "@/store/useAppStore";
import authService from "@/services/authService";
import workerService from "@/services/workerService";

const { width, height } = Dimensions.get("window");
const C = {
  orange: "#FF6B35",
  white: "#FFFFFF",
  bg: "#F4F6FA",
  text2: "#6B7280",
  border: "#E5E7EB",
  success: "#10B981",
  dark: "#1A1A2E",
  error: "#EF4444",
};

function MenuItem({ icon: Icon, label, sub, color, badge, onPress, danger }) {
  return (
    <TouchableOpacity
      onPress={onPress}
      style={{
        flexDirection: "row",
        alignItems: "center",
        backgroundColor: C.white,
        padding: 14,
        borderRadius: 14,
        marginBottom: 8,
        borderWidth: 1,
        borderColor: C.border,
        shadowColor: "#000",
        shadowOpacity: 0.02,
        shadowRadius: 4,
        shadowOffset: { width: 0, height: 2 },
        elevation: 1,
      }}
    >
      <View
        style={{
          width: 38,
          height: 38,
          borderRadius: 11,
          backgroundColor: color + "15",
          alignItems: "center",
          justifyContent: "center",
          marginRight: 12,
        }}
      >
        <Icon size={18} color={color} />
      </View>
      <View style={{ flex: 1 }}>
        <Text
          style={{
            fontSize: 14,
            fontWeight: "700",
            color: danger ? C.error : C.dark,
          }}
        >
          {label}
        </Text>
        {sub && (
          <Text style={{ color: C.text2, fontSize: 11, marginTop: 1 }}>
            {sub}
          </Text>
        )}
      </View>
      {badge && (
        <View
          style={{
            backgroundColor: C.orange,
            paddingHorizontal: 6,
            paddingVertical: 2,
            borderRadius: 8,
            marginRight: 6,
          }}
        >
          <Text style={{ color: C.white, fontSize: 8, fontWeight: "800" }}>
            {badge}
          </Text>
        </View>
      )}
      <ChevronRight size={16} color={danger ? C.error : "#D1D5DB"} />
    </TouchableOpacity>
  );
}

export default function ProfileScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user, worker, logout, setUser } = useAppStore();
  const [isLoading, setIsLoading] = useState(false);
  const [stats, setStats] = useState({
    rating: 0,
    totalJobs: 0,
    experience: 0,
  });

  useEffect(() => {
    loadStats();
  }, []);

  const loadStats = async () => {
    try {
      const statsData = await workerService.getStats();
      if (statsData) {
        setStats({
          rating: statsData.rating || 0,
          totalJobs: statsData.totalJobs || 0,
          experience: statsData.experience || 0,
        });
      }
    } catch (error) {
      console.error("Load stats error:", error);
    }
  };

  const handleLogout = async () => {
    Alert.alert(
      "Logout",
      "Are you sure you want to logout?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Logout",
          style: "destructive",
          onPress: async () => {
            try {
              await authService.logout();
              logout();
              router.replace("/auth/login");
            } catch (error) {
              console.error("Logout error:", error);
            }
          },
        },
      ],
    );
  };

  const onShare = () => {
    Share.share({
      message: `Join me on KOOLI – India's #1 worker platform! Use my referral code KW-${Math.floor(Math.random() * 9000 + 1000)} to earn ₹500 bonus. Download now!`,
    });
  };

  const expYears = worker?.experience || stats.experience || 0;
  const expLabel = expYears === 0 ? "Fresher" : 
                   expYears <= 3 ? "1-3 Years" :
                   expYears <= 5 ? "3-5 Years" :
                   expYears <= 10 ? "5-10 Years" : "10+ Years";

  if (isLoading) {
    return (
      <View style={{ flex: 1, backgroundColor: C.bg, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color={C.orange} />
        <Text style={{ color: C.text2, marginTop: 12 }}>Loading profile...</Text>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <StatusBar barStyle="light-content" backgroundColor={C.orange} />
      
      <View
        style={{
          backgroundColor: C.orange,
          paddingTop: insets.top + 16,
          paddingHorizontal: 16,
          paddingBottom: 20,
          borderBottomLeftRadius: 28,
          borderBottomRightRadius: 28,
        }}
      >
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
            <View
              style={{
                width: 56,
                height: 56,
                borderRadius: 18,
                backgroundColor: "rgba(255,255,255,0.15)",
                alignItems: "center",
                justifyContent: "center",
                borderWidth: 2,
                borderColor: "rgba(255,255,255,0.2)",
              }}
            >
              <Text style={{ fontSize: 28 }}>
                {worker?.profession === "Electrician" ? "⚡" :
                 worker?.profession === "Plumber" ? "🔧" :
                 worker?.profession === "Carpenter" ? "🪚" :
                 worker?.profession === "Painter" ? "🎨" :
                 worker?.profession === "Cleaning" ? "🧹" :
                 worker?.profession === "Beautician" ? "💄" : "👷"}
              </Text>
            </View>
            <View>
              <Text style={{ color: C.white, fontSize: 18, fontWeight: "900" }}>
                {user?.name || user?.fullName || "Kooli Worker"}
              </Text>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 6, marginTop: 2 }}>
                <View
                  style={{
                    backgroundColor: "rgba(255,255,255,0.15)",
                    paddingHorizontal: 8,
                    paddingVertical: 2,
                    borderRadius: 12,
                  }}
                >
                  <Text style={{ color: C.white, fontSize: 9, fontWeight: "700" }}>
                    {worker?.profession || "Worker"}
                  </Text>
                </View>
                <View
                  style={{
                    backgroundColor: worker?.isVerified ? "rgba(16,185,129,0.3)" : "rgba(255,255,255,0.15)",
                    paddingHorizontal: 8,
                    paddingVertical: 2,
                    borderRadius: 12,
                  }}
                >
                  <Text style={{ 
                    color: worker?.isVerified ? C.success : C.white, 
                    fontSize: 9, 
                    fontWeight: "700" 
                  }}>
                    {worker?.isVerified ? "✓ Verified" : "Pending"}
                  </Text>
                </View>
              </View>
            </View>
          </View>
          <TouchableOpacity
            onPress={() => {}}
            style={{
              width: 36,
              height: 36,
              borderRadius: 10,
              backgroundColor: "rgba(255,255,255,0.15)",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Settings size={18} color={C.white} />
          </TouchableOpacity>
        </View>

        <View
          style={{
            flexDirection: "row",
            marginTop: 14,
            backgroundColor: "rgba(255,255,255,0.1)",
            borderRadius: 14,
            padding: 12,
          }}
        >
          {[
            { label: "Rating", value: `${stats.rating || 0}⭐` },
            { label: "Jobs", value: `${stats.totalJobs || 0}` },
            { label: "Experience", value: expLabel.split(" ")[0] || "0" },
          ].map((s, i) => (
            <View
              key={s.label}
              style={{
                flex: 1,
                alignItems: "center",
                borderRightWidth: i < 2 ? 1 : 0,
                borderRightColor: "rgba(255,255,255,0.15)",
              }}
            >
              <Text style={{ color: C.white, fontSize: 14, fontWeight: "900" }}>
                {s.value}
              </Text>
              <Text
                style={{
                  color: "rgba(255,255,255,0.6)",
                  fontSize: 10,
                  fontWeight: "600",
                  marginTop: 1,
                }}
              >
                {s.label}
              </Text>
            </View>
          ))}
        </View>
      </View>

      <View
        style={{
          flex: 1,
          paddingHorizontal: 16,
          paddingTop: 12,
        }}
      >
        <View
          style={{
            flex: 1,
            backgroundColor: C.white,
            borderRadius: 20,
            shadowColor: "#000",
            shadowOpacity: 0.06,
            shadowRadius: 16,
            shadowOffset: { width: 0, height: 4 },
            elevation: 8,
            padding: 14,
            overflow: 'hidden',
          }}
        >
          <ScrollView showsVerticalScrollIndicator={false}>
            <TouchableOpacity
              onPress={onShare}
              style={{
                backgroundColor: C.dark,
                borderRadius: 14,
                padding: 14,
                marginBottom: 14,
                flexDirection: "row",
                alignItems: "center",
                gap: 12,
              }}
            >
              <View
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: 12,
                  backgroundColor: "rgba(255,107,53,0.2)",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Share2 size={20} color={C.orange} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ color: C.white, fontSize: 14, fontWeight: "800" }}>
                  Refer & Earn ₹500
                </Text>
                <Text style={{ color: "rgba(255,255,255,0.5)", fontSize: 11, marginTop: 2 }}>
                  Invite friends and earn rewards!
                </Text>
              </View>
              <ChevronRight size={18} color={C.orange} />
            </TouchableOpacity>

            <Text
              style={{
                color: C.text2,
                fontSize: 10,
                fontWeight: "700",
                letterSpacing: 1,
                marginBottom: 8,
                textTransform: "uppercase",
              }}
            >
              My Profile
            </Text>
            <MenuItem
              icon={User}
              label="Personal Information"
              sub={`${user?.name || ""} • ${user?.mobile || ""}`}
              color="#3B82F6"
              onPress={() => router.push("/profile/edit")}
            />
            <MenuItem
              icon={Briefcase}
              label="Work Profile"
              sub={`${worker?.profession || "Worker"} • ${expLabel}`}
              color={C.orange}
              onPress={() => router.push("/profile/work")}
            />
            <MenuItem
              icon={FileText}
              label="My Documents"
              sub="View uploaded documents"
              color="#7C3AED"
              onPress={() => router.push("/profile/documents")}
            />
            <MenuItem
              icon={CreditCard}
              label="Bank Details"
              sub={worker?.bank?.bankName ? `${worker.bank.bankName} ••••${worker.bank.accountNumber?.slice(-4) || ""}` : "Add bank details"}
              color={C.success}
              onPress={() => router.push("/profile/bank")}
            />

            {worker?.isSupervisor && (
              <>
                <Text
                  style={{
                    color: C.text2,
                    fontSize: 10,
                    fontWeight: "700",
                    letterSpacing: 1,
                    marginTop: 4,
                    marginBottom: 8,
                    textTransform: "uppercase",
                  }}
                >
                  Supervisor
                </Text>
                <MenuItem
                  icon={Users}
                  label="My Team"
                  sub="Manage workers & assignments"
                  color="#3B82F6"
                  onPress={() => router.push("/supervisor/team")}
                />
                <MenuItem
                  icon={Award}
                  label="Projects"
                  sub="Active & upcoming projects"
                  color={C.orange}
                  onPress={() => router.push("/supervisor/projects")}
                />
              </>
            )}

            <Text
              style={{
                color: C.text2,
                fontSize: 10,
                fontWeight: "700",
                letterSpacing: 1,
                marginTop: 4,
                marginBottom: 8,
                textTransform: "uppercase",
              }}
            >
              Grow
            </Text>
            <MenuItem
              icon={BookOpen}
              label="Kooli Training"
              sub="Videos, tests & certificates"
              color={C.orange}
              badge="NEW"
              onPress={() => router.push("/training")}
            />
            <MenuItem
              icon={Award}
              label="My Achievements"
              sub={`${stats.totalJobs || 0} jobs completed`}
              color="#F59E0B"
              onPress={() => {}}
            />

            <Text
              style={{
                color: C.text2,
                fontSize: 10,
                fontWeight: "700",
                letterSpacing: 1,
                marginTop: 4,
                marginBottom: 8,
                textTransform: "uppercase",
              }}
            >
              Support
            </Text>
            <MenuItem
              icon={HelpCircle}
              label="Help & Support"
              sub="FAQ, Live chat, Call support"
              color="#6366F1"
              onPress={() => router.push("/support")}
            />
            <MenuItem
              icon={Settings}
              label="Settings"
              sub="Language, notifications, privacy"
              color={C.text2}
              onPress={() => {}}
            />

            <TouchableOpacity
              onPress={handleLogout}
              style={{
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "center",
                gap: 8,
                paddingVertical: 14,
                marginTop: 4,
              }}
            >
              <LogOut size={18} color="#EF4444" />
              <Text style={{ color: "#EF4444", fontSize: 14, fontWeight: "800" }}>
                Logout
              </Text>
            </TouchableOpacity>

            <Text
              style={{
                textAlign: "center",
                color: "#D1D5DB",
                fontSize: 10,
                marginTop: 6,
              }}
            >
              COOLIE Worker App v2.0.0 • © 2026
            </Text>
          </ScrollView>
        </View>
      </View>
    </View>
  );
}