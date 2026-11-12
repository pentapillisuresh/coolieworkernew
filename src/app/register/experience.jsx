import { useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Dimensions,
  ImageBackground,
  StatusBar,
} from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ArrowLeft, ChevronRight, Star, TrendingUp, Award, Rocket, Crown, Zap } from "lucide-react-native";
import useAppStore from "@/store/useAppStore";
import workerService from "../../services/workerService";

const { width, height } = Dimensions.get("window");
const C = {
  navy: "#0D1B2A",
  orange: "#FF6B35",
  white: "#FFFFFF",
  bg: "#F4F6FA",
  text2: "#6B7280",
  border: "#E5E7EB",
};

const EXPERIENCE_OPTIONS = [
  {
    id: "fresher",
    label: "Fresher",
    description: "Just starting out",
    icon: "🌱",
    years: 0,
  },
  {
    id: "1_3",
    label: "1 – 3 Years",
    description: "Building experience",
    icon: "⭐",
    years: 2,
  },
  {
    id: "3_5",
    label: "3 – 5 Years",
    description: "Experienced professional",
    icon: "⭐⭐",
    years: 4,
  },
  {
    id: "5_7",
    label: "5 – 7 Years",
    description: "Senior professional",
    icon: "🏆",
    years: 6,
  },
  {
    id: "7_10",
    label: "7 – 10 Years",
    description: "Senior professional",
    icon: "🏆",
    years: 10,
  },
  {
    id: "10_plus",
    label: "10+ Years",
    description: "Expert / Master level",
    icon: "👑",
    years: 12,
  },
];

const iconMap = {
  "🌱": Star,
  "⭐": TrendingUp,
  "⭐⭐": Award,
  "🏆": Rocket,
  "🏆🏆": Rocket,
  "👑": Crown,
};

export default function ExperienceScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { updateRegistration, registrationData } = useAppStore();
  const [selected, setSelected] = useState(registrationData.experience || null);

  const handleNext = async () => {
    if (!selected) return;
    const expOption = EXPERIENCE_OPTIONS.find(e => e.id === selected);
    updateRegistration({ 
      experience: selected,
      experienceYears: expOption?.years || 0,
    });

    const workerDataResponce=await workerService.updateProfile({experience:expOption?.years || 0});

    router.push("/register/bank");
  };

  return (
    <View style={{ flex: 1, backgroundColor: C.navy }}>
      <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />
      
      <ImageBackground
        source={require("../../../assets/images/loginbg2.png")}
        style={{
          flex: 1,
          width: width,
          height: height,
        }}
        resizeMode="cover"
      >
        <View style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(13, 27, 42, 0.6)',
        }} />

        <View
          style={{
            flex: 1,
            paddingTop: insets.top + 20,
            paddingHorizontal: 16,
          }}
        >
          <TouchableOpacity
            onPress={() => router.back()}
            style={{
              width: 40,
              height: 40,
              borderRadius: 20,
              backgroundColor: "rgba(255,255,255,0.15)",
              alignItems: "center",
              justifyContent: "center",
              marginBottom: 12,
              marginLeft: 2,
            }}
          >
            <ArrowLeft size={20} color={C.white} strokeWidth={2} />
          </TouchableOpacity>

          <View style={{ marginBottom: 10, paddingHorizontal: 2 }}>
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: 8,
                marginBottom: 2,
              }}
            >
              <View
                style={{
                  width: 6,
                  height: 6,
                  borderRadius: 3,
                  backgroundColor: C.orange,
                }}
              />
              <Text style={{ color: "rgba(255,255,255,0.5)", fontSize: 10, fontWeight: "600" }}>
                STEP 5 OF 7 — EXPERIENCE
              </Text>
            </View>
            
            <Text style={{ color: C.white, fontSize: 20, fontWeight: "900" }}>
              Your Experience
            </Text>
            <Text style={{ color: "rgba(255,255,255,0.6)", fontSize: 12, marginTop: 2 }}>
              Help customers understand your skill level
            </Text>
          </View>

          <View
            style={{
              height: 2,
              backgroundColor: "rgba(255,255,255,0.1)",
              borderRadius: 2,
              marginBottom: 10,
              marginHorizontal: 2,
            }}
          >
            <View
              style={{
                height: 2,
                width: "71%",
                backgroundColor: C.orange,
                borderRadius: 2,
              }}
            />
          </View>

          <View
            style={{
              flex: 1,
              backgroundColor: 'rgba(255,255,255,0.95)',
              borderRadius: 20,
              padding: 12,
              shadowColor: "#000",
              shadowOpacity: 0.15,
              shadowRadius: 30,
              shadowOffset: { width: 0, height: 10 },
              elevation: 20,
              marginBottom: 8,
            }}
          >
            <Text
              style={{
                color: C.navy,
                fontSize: 14,
                fontWeight: "700",
                marginBottom: 12,
              }}
            >
              How long have you been working in this field?
            </Text>

            <ScrollView 
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ paddingBottom: 10 }}
            >
              <View
                style={{
                  flexDirection: "row",
                  flexWrap: "wrap",
                  justifyContent: "space-between",
                }}
              >
                {EXPERIENCE_OPTIONS.map((opt) => {
                  const isSel = selected === opt.id;
                  const IconComponent = iconMap[opt.icon] || Star;
                  return (
                    <TouchableOpacity
                      key={opt.id}
                      onPress={() => setSelected(opt.id)}
                      style={{
                        width: (width - 60) / 3,
                        backgroundColor: isSel ? C.orange : C.white,
                        borderRadius: 14,
                        paddingVertical: 14,
                        paddingHorizontal: 8,
                        marginBottom: 10,
                        borderWidth: isSel ? 0 : 1,
                        borderColor: C.border,
                        alignItems: "center",
                        shadowColor: "#000",
                        shadowOpacity: isSel ? 0.15 : 0.04,
                        shadowRadius: isSel ? 10 : 4,
                        shadowOffset: { width: 0, height: isSel ? 6 : 2 },
                        elevation: isSel ? 8 : 2,
                      }}
                    >
                      <View
                        style={{
                          width: 44,
                          height: 44,
                          borderRadius: 22,
                          backgroundColor: isSel ? 'rgba(255,255,255,0.2)' : "#F4F6FA",
                          alignItems: "center",
                          justifyContent: "center",
                          marginBottom: 6,
                        }}
                      >
                        <Text style={{ fontSize: 24 }}>{opt.icon}</Text>
                      </View>
                      <Text
                        style={{
                          color: isSel ? C.white : C.navy,
                          fontSize: 12,
                          fontWeight: "700",
                          textAlign: "center",
                          marginBottom: 2,
                        }}
                      >
                        {opt.label}
                      </Text>
                      <Text
                        style={{
                          color: isSel ? 'rgba(255,255,255,0.7)' : C.text2,
                          fontSize: 9,
                          textAlign: "center",
                          fontWeight: "500",
                        }}
                      >
                        {opt.description}
                      </Text>
                      {isSel && (
                        <View
                          style={{
                            position: "absolute",
                            top: 4,
                            right: 4,
                            width: 16,
                            height: 16,
                            borderRadius: 8,
                            backgroundColor: C.white,
                            alignItems: "center",
                            justifyContent: "center",
                          }}
                        >
                          <ChevronRight size={10} color={C.orange} strokeWidth={3} />
                        </View>
                      )}
                    </TouchableOpacity>
                  );
                })}
              </View>

              <View
                style={{
                  backgroundColor: "#EFF6FF",
                  padding: 12,
                  borderRadius: 12,
                  marginTop: 6,
                  borderWidth: 1,
                  borderColor: "#BFDBFE",
                }}
              >
                <Text style={{ color: "#1E40AF", fontSize: 12, lineHeight: 18 }}>
                  💡 <Text style={{ fontWeight: "700" }}>Tip:</Text> Workers with 3+
                  years experience get priority job assignments and higher pay
                  rates!
                </Text>
              </View>
            </ScrollView>
          </View>

          <TouchableOpacity
            onPress={handleNext}
            disabled={!selected}
            style={{
              backgroundColor: selected ? C.orange : "#D1D5DB",
              height: 48,
              borderRadius: 12,
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "center",
              gap: 6,
              shadowColor: C.orange,
              shadowOpacity: selected ? 0.3 : 0,
              shadowRadius: 10,
              shadowOffset: { width: 0, height: 4 },
              elevation: selected ? 6 : 0,
              marginBottom: insets.bottom + 6,
              opacity: selected ? 1 : 0.6,
            }}
          >
            <Text style={{ color: C.white, fontSize: 15, fontWeight: "700" }}>
              Next: Bank Details
            </Text>
            <ChevronRight size={18} color={C.white} strokeWidth={2.5} />
          </TouchableOpacity>
        </View>
      </ImageBackground>
    </View>
  );
}