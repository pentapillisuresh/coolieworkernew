import { useState, useEffect } from "react";
import { View, Text, ScrollView, TouchableOpacity, Alert, Dimensions, StatusBar, ActivityIndicator, RefreshControl } from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  ArrowLeft,
  Play,
  Award,
  BookOpen,
  ChevronRight,
  Star,
  Users,
  Clock,
  GraduationCap,
  Video,
  FileText,
  Calendar,
} from "lucide-react-native";
import trainingService from "@/services/trainingService";

const { width, height } = Dimensions.get("window");
const C = {
  orange: "#FF6B35",
  white: "#FFFFFF",
  bg: "#F4F6FA",
  text2: "#6B7280",
  border: "#E5E7EB",
  success: "#10B981",
  dark: "#1A1A2E",
  warning: "#F59E0B",
};

const TABS = [
  { id: "videos", label: "Videos", icon: Video },
  { id: "certificates", label: "Certificates", icon: Award },
  { id: "live", label: "Live Classes", icon: Calendar },
];

function VideoCard({ video, onPress }) {
  return (
    <TouchableOpacity
      onPress={() => onPress(video)}
      style={{
        backgroundColor: C.white,
        borderRadius: 14,
        padding: 12,
        marginBottom: 10,
        borderWidth: 1,
        borderColor: C.border,
        flexDirection: "row",
        gap: 12,
        shadowColor: "#000",
        shadowOpacity: 0.02,
        shadowRadius: 4,
        shadowOffset: { width: 0, height: 2 },
        elevation: 1,
      }}
    >
      <View
        style={{
          width: 60,
          height: 60,
          borderRadius: 14,
          backgroundColor: "#FFF7F4",
          alignItems: "center",
          justifyContent: "center",
          borderWidth: 1,
          borderColor: C.border,
        }}
      >
        <Text style={{ fontSize: 28 }}>{video.thumbnail || "📹"}</Text>
      </View>
      <View style={{ flex: 1 }}>
        <View style={{ flexDirection: "row", gap: 4, marginBottom: 4 }}>
          <View
            style={{
              backgroundColor: video.isFree ? "#DCFCE7" : "#FEF3C7",
              paddingHorizontal: 6,
              paddingVertical: 1,
              borderRadius: 16,
            }}
          >
            <Text
              style={{
                color: video.isFree ? "#166534" : "#92400E",
                fontSize: 8,
                fontWeight: "800",
              }}
            >
              {video.isFree ? "FREE" : "PREMIUM"}
            </Text>
          </View>
          <View
            style={{
              backgroundColor: "#EFF6FF",
              paddingHorizontal: 6,
              paddingVertical: 1,
              borderRadius: 16,
            }}
          >
            <Text style={{ color: "#3B82F6", fontSize: 8, fontWeight: "700" }}>
              {video.category || "General"}
            </Text>
          </View>
        </View>
        <Text
          style={{
            color: C.dark,
            fontSize: 13,
            fontWeight: "800",
            lineHeight: 18,
          }}
        >
          {video.title}
        </Text>
        <Text style={{ color: C.text2, fontSize: 10, marginTop: 2 }}>
          by {video.instructor || "Coolie Academy"}
        </Text>
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: 10,
            marginTop: 4,
          }}
        >
          <View style={{ flexDirection: "row", alignItems: "center", gap: 2 }}>
            <Clock size={10} color={C.text2} />
            <Text style={{ color: C.text2, fontSize: 10 }}>
              {video.duration || "30 min"}
            </Text>
          </View>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 2 }}>
            <Star size={10} color="#F59E0B" fill="#F59E0B" />
            <Text style={{ color: C.text2, fontSize: 10 }}>{video.rating || 4.5}</Text>
          </View>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 2 }}>
            <Users size={10} color={C.text2} />
            <Text style={{ color: C.text2, fontSize: 10 }}>
              {(video.enrolled || 0) / 1000}k
            </Text>
          </View>
        </View>
      </View>
      <View
        style={{
          width: 32,
          height: 32,
          borderRadius: 16,
          backgroundColor: C.orange,
          alignItems: "center",
          justifyContent: "center",
          alignSelf: "center",
        }}
      >
        <Play size={14} color={C.white} fill={C.white} />
      </View>
    </TouchableOpacity>
  );
}

function CertCard({ cert }) {
  return (
    <View
      style={{
        backgroundColor: cert.status === "earned" ? "#F0FDF4" : C.white,
        borderRadius: 14,
        padding: 12,
        marginBottom: 10,
        borderWidth: 2,
        borderColor: cert.status === "earned" ? C.success : C.border,
        flexDirection: "row",
        alignItems: "center",
        gap: 10,
      }}
    >
      <View
        style={{
          width: 44,
          height: 44,
          borderRadius: 12,
          backgroundColor: cert.status === "earned" ? "#DCFCE7" : "#F4F6FA",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Award
          size={22}
          color={cert.status === "earned" ? C.success : "#9CA3AF"}
        />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={{ color: C.dark, fontSize: 13, fontWeight: "800" }}>
          {cert.title}
        </Text>
        {cert.status === "earned" ? (
          <Text
            style={{
              color: C.success,
              fontSize: 11,
              fontWeight: "700",
              marginTop: 2,
            }}
          >
            ✓ Earned on {cert.date || "N/A"} • Score: {cert.score || "N/A"}
          </Text>
        ) : (
          <Text style={{ color: C.text2, fontSize: 11, marginTop: 2 }}>
            Not yet earned • Take test to get certified
          </Text>
        )}
      </View>
      {cert.status === "earned" ? (
        <TouchableOpacity
          onPress={() => Alert.alert("Certificate", "Downloading...")}
          style={{
            backgroundColor: "#DCFCE7",
            paddingHorizontal: 8,
            paddingVertical: 4,
            borderRadius: 16,
          }}
        >
          <Text style={{ color: "#166534", fontSize: 10, fontWeight: "800" }}>
            Download
          </Text>
        </TouchableOpacity>
      ) : (
        <TouchableOpacity
          style={{
            backgroundColor: C.orange,
            paddingHorizontal: 8,
            paddingVertical: 4,
            borderRadius: 16,
          }}
        >
          <Text style={{ color: C.white, fontSize: 10, fontWeight: "800" }}>
            Start Test
          </Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

export default function TrainingScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [activeTab, setActiveTab] = useState("videos");
  const [videos, setVideos] = useState([]);
  const [certificates, setCertificates] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [progress, setProgress] = useState({
    totalTrainings: 0,
    completedTrainings: 0,
    averageScore: 0,
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setIsLoading(true);
    try {
      // Get trainings (videos)
      const trainings = await trainingService.getTrainings({ isActive: true });
      if (trainings?.items) {
        setVideos(trainings.items);
      }

      // Get progress (certificates)
      const progressData = await trainingService.getMyProgress();
      if (progressData) {
        setProgress({
          totalTrainings: progressData.totalTrainings || 0,
          completedTrainings: progressData.completedTrainings || 0,
          averageScore: progressData.averageScore || 0,
        });
        if (progressData.certificates) {
          setCertificates(progressData.certificates);
        }
      }
    } catch (error) {
      console.error("Load training error:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  const handleVideoPress = (video) => {
    Alert.alert("Playing", video.title);
    // Navigate to video player
  };

  if (isLoading) {
    return (
      <View style={{ flex: 1, backgroundColor: C.bg, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color={C.orange} />
        <Text style={{ color: C.text2, marginTop: 12 }}>Loading training...</Text>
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
          paddingBottom: 16,
          borderBottomLeftRadius: 28,
          borderBottomRightRadius: 28,
        }}
      >
        <TouchableOpacity
          onPress={() => router.back()}
          style={{
            width: 36,
            height: 36,
            borderRadius: 10,
            backgroundColor: "rgba(255,255,255,0.15)",
            alignItems: "center",
            justifyContent: "center",
            marginBottom: 8,
          }}
        >
          <ArrowLeft size={18} color={C.white} />
        </TouchableOpacity>

        <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
          <View
            style={{
              width: 40,
              height: 40,
              borderRadius: 12,
              backgroundColor: "rgba(255,255,255,0.15)",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <GraduationCap size={20} color={C.white} />
          </View>
          <View>
            <Text style={{ color: "rgba(255,255,255,0.7)", fontSize: 10, fontWeight: "600" }}>
              COOLIE ACADEMY
            </Text>
            <Text style={{ color: C.white, fontSize: 18, fontWeight: "900" }}>
              Training Hub
            </Text>
          </View>
        </View>
        <Text style={{ color: "rgba(255,255,255,0.7)", fontSize: 11, marginTop: 2 }}>
          Learn new skills, earn more 📚
        </Text>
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
          <View
            style={{
              flexDirection: "row",
              backgroundColor: C.bg,
              borderRadius: 12,
              padding: 3,
              marginBottom: 12,
            }}
          >
            {TABS.map((t) => {
              const isActive = activeTab === t.id;
              const Icon = t.icon;
              return (
                <TouchableOpacity
                  key={t.id}
                  onPress={() => setActiveTab(t.id)}
                  style={{
                    flex: 1,
                    paddingVertical: 7,
                    borderRadius: 10,
                    backgroundColor: isActive ? C.orange : "transparent",
                    alignItems: "center",
                    flexDirection: "row",
                    justifyContent: "center",
                    gap: 4,
                  }}
                >
                  <Icon size={14} color={isActive ? C.white : C.text2} />
                  <Text
                    style={{
                      color: isActive ? C.white : C.text2,
                      fontSize: 11,
                      fontWeight: "700",
                    }}
                  >
                    {t.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingBottom: 10 }}
            refreshControl={
              <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
            }
          >
            {activeTab === "videos" && (
              <>
                <View
                  style={{
                    backgroundColor: C.dark,
                    borderRadius: 14,
                    padding: 14,
                    marginBottom: 12,
                    flexDirection: "row",
                    alignItems: "center",
                    gap: 10,
                  }}
                >
                  <View
                    style={{
                      width: 40,
                      height: 40,
                      borderRadius: 12,
                      backgroundColor: "rgba(255,255,255,0.1)",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <BookOpen size={18} color={C.orange} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: C.white, fontSize: 13, fontWeight: "800" }}>
                      Coolie Academy
                    </Text>
                    <Text style={{ color: "rgba(255,255,255,0.5)", fontSize: 11, marginTop: 1 }}>
                      {videos.length} courses available
                    </Text>
                  </View>
                  <ChevronRight size={16} color={C.orange} />
                </View>
                {videos.length === 0 ? (
                  <View style={{ padding: 20, alignItems: 'center' }}>
                    <Text style={{ color: C.text2 }}>No training videos available</Text>
                  </View>
                ) : (
                  videos.map((v, index) => (
                    <VideoCard
                      key={v.id || index}
                      video={v}
                      onPress={handleVideoPress}
                    />
                  ))
                )}
              </>
            )}

            {activeTab === "certificates" && (
              <>
                <Text
                  style={{
                    color: C.dark,
                    fontSize: 14,
                    fontWeight: "800",
                    marginBottom: 10,
                  }}
                >
                  Your Certificates
                </Text>
                <View
                  style={{
                    backgroundColor: C.bg,
                    borderRadius: 12,
                    padding: 12,
                    marginBottom: 12,
                    flexDirection: "row",
                    justifyContent: "space-around",
                  }}
                >
                  <View style={{ alignItems: 'center' }}>
                    <Text style={{ color: C.dark, fontSize: 20, fontWeight: "900" }}>
                      {progress.completedTrainings}
                    </Text>
                    <Text style={{ color: C.text2, fontSize: 10 }}>Completed</Text>
                  </View>
                  <View style={{ alignItems: 'center' }}>
                    <Text style={{ color: C.dark, fontSize: 20, fontWeight: "900" }}>
                      {progress.totalTrainings}
                    </Text>
                    <Text style={{ color: C.text2, fontSize: 10 }}>Total</Text>
                  </View>
                  <View style={{ alignItems: 'center' }}>
                    <Text style={{ color: C.dark, fontSize: 20, fontWeight: "900" }}>
                      {progress.averageScore || 0}%
                    </Text>
                    <Text style={{ color: C.text2, fontSize: 10 }}>Avg Score</Text>
                  </View>
                </View>
                {certificates.length === 0 ? (
                  <View style={{ padding: 20, alignItems: 'center' }}>
                    <Text style={{ color: C.text2 }}>No certificates earned yet</Text>
                  </View>
                ) : (
                  certificates.map((c, index) => (
                    <CertCard
                      key={c.id || index}
                      cert={{
                        id: c.id,
                        title: c.title || "Certificate",
                        status: c.status || "earned",
                        date: c.date || new Date().toLocaleDateString(),
                        score: c.score || "92%",
                      }}
                    />
                  ))
                )}
              </>
            )}

            {activeTab === "live" && (
              <View style={{ alignItems: "center", paddingTop: 30 }}>
                <View
                  style={{
                    width: 60,
                    height: 60,
                    borderRadius: 30,
                    backgroundColor: C.bg,
                    alignItems: "center",
                    justifyContent: "center",
                    marginBottom: 12,
                  }}
                >
                  <Calendar size={28} color={C.orange} />
                </View>
                <Text style={{ color: C.dark, fontSize: 18, fontWeight: "800" }}>
                  Live Classes
                </Text>
                <Text
                  style={{
                    color: C.text2,
                    fontSize: 13,
                    textAlign: "center",
                    marginTop: 6,
                    lineHeight: 18,
                    paddingHorizontal: 20,
                  }}
                >
                  Live classes are available every Monday & Wednesday at 6 PM.
                  Join from the app!
                </Text>
                <TouchableOpacity
                  style={{
                    backgroundColor: C.orange,
                    paddingHorizontal: 28,
                    paddingVertical: 10,
                    borderRadius: 14,
                    marginTop: 20,
                    flexDirection: "row",
                    alignItems: "center",
                    gap: 6,
                  }}
                >
                  <Calendar size={16} color={C.white} />
                  <Text style={{ color: C.white, fontSize: 14, fontWeight: "800" }}>
                    View Schedule
                  </Text>
                </TouchableOpacity>
              </View>
            )}
          </ScrollView>
        </View>
      </View>
    </View>
  );
}