import React, { useEffect, useRef } from "react";
import { View, Text, Animated, TouchableOpacity, ScrollView, Dimensions, ImageBackground, StatusBar } from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Clock, CheckCircle, ChevronRight, Phone, LogOut, Shield, FileText, UserCheck, Users, Award, ArrowRight, LayoutDashboard } from "lucide-react-native";
import useAppStore from "@/store/useAppStore";

const { width, height } = Dimensions.get("window");
const C = {
  navy: "#0D1B2A",
  orange: "#FF6B35",
  white: "#FFFFFF",
  bg: "#F4F6FA",
  text2: "#6B7280",
  border: "#E5E7EB",
  success: "#10B981",
  warning: "#F59E0B",
};

const STEPS = [
  { id: 1, label: "Application Submitted", done: true, icon: FileText },
  { id: 2, label: "Documents Received", done: true, icon: Shield },
  { id: 3, label: "Background Check", done: false, active: true, icon: Users },
  { id: 4, label: "Admin Approval", done: false, icon: UserCheck },
  { id: 5, label: "Account Activated", done: false, icon: Award },
];

export default function PendingVerificationScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user, approveUser, logout } = useAppStore();

  const handleBypass = () => {
    approveUser();
    router.replace("/register/approved");
  };

  const handleLogout = async () => {
    await logout();
    router.replace("/auth/login");
  };

  const getStepStatus = (step) => {
    if (step.done) return "completed";
    if (step.active) return "active";
    return "pending";
  };

  const handleSuccessfulVerification = (response) => {
    router.replace("/(tabs)/home");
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
          <View
            style={{
              flex: 1,
              backgroundColor: 'rgba(255,255,255,0.95)',
              borderRadius: 20,
              padding: 16,
              shadowColor: "#000",
              shadowOpacity: 0.15,
              shadowRadius: 30,
              shadowOffset: { width: 0, height: 10 },
              elevation: 20,
              marginBottom: 8,
            }}
          >
            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ paddingBottom: 10 }}
            >
              <View style={{ alignItems: "center", marginBottom: 20 }}>
                <View
                  style={{
                    width: 80,
                    height: 80,
                    borderRadius: 40,
                    backgroundColor: C.orange,
                    alignItems: "center",
                    justifyContent: "center",
                    marginBottom: 12,
                    shadowColor: C.orange,
                    shadowOpacity: 0.3,
                    shadowRadius: 20,
                    shadowOffset: { width: 0, height: 8 },
                    elevation: 10,
                  }}
                >
                  <Clock size={36} color={C.white} />
                </View>
                <Text
                  style={{
                    color: C.navy,
                    fontSize: 24,
                    fontWeight: "900",
                    textAlign: "center",
                  }}
                >
                  Verification Pending
                </Text>
                <Text
                  style={{
                    color: C.text2,
                    fontSize: 14,
                    textAlign: "center",
                    marginTop: 6,
                    lineHeight: 20,
                    paddingHorizontal: 16,
                  }}
                >
                  Your profile is being reviewed by our team. This takes{" "}
                  <Text style={{ color: C.orange, fontWeight: "700" }}>
                    24-48 hours.
                  </Text>{" "}
                  We'll notify you once it's approved!
                </Text>
              </View>

              <View
                style={{
                  backgroundColor: '#FFF7F4',
                  borderRadius: 12,
                  padding: 14,
                  marginBottom: 20,
                  borderWidth: 1,
                  borderColor: C.orange + '30',
                  alignItems: "center",
                }}
              >
                <Text
                  style={{
                    color: C.text2,
                    fontSize: 11,
                    fontWeight: "600",
                    letterSpacing: 1,
                  }}
                >
                  APPLICATION ID
                </Text>
                <Text
                  style={{
                    color: C.navy,
                    fontSize: 18,
                    fontWeight: "900",
                    marginTop: 2,
                    letterSpacing: 2,
                  }}
                >
                  KWA-{Math.floor(Math.random() * 90000 + 10000)}
                </Text>
              </View>

              <View style={{ marginBottom: 16 }}>
                <Text
                  style={{
                    color: C.navy,
                    fontSize: 15,
                    fontWeight: "800",
                    marginBottom: 12,
                  }}
                >
                  Verification Progress
                </Text>
                {STEPS.map((step, i) => {
                  const status = getStepStatus(step);
                  const IconComponent = step.icon;
                  const isActive = status === "active";
                  const isCompleted = status === "completed";
                  const isPending = status === "pending";

                  return (
                    <View
                      key={step.id}
                      style={{
                        flexDirection: "row",
                        alignItems: "center",
                        gap: 12,
                        marginBottom: 10,
                      }}
                    >
                      <View
                        style={{
                          width: 36,
                          height: 36,
                          borderRadius: 18,
                          backgroundColor: isCompleted
                            ? C.success
                            : isActive
                              ? C.orange
                              : "#F3F4F6",
                          alignItems: "center",
                          justifyContent: "center",
                          shadowColor: isActive ? C.orange : "transparent",
                          shadowOpacity: 0.2,
                          shadowRadius: 8,
                          shadowOffset: { width: 0, height: 4 },
                          elevation: isActive ? 4 : 0,
                        }}
                      >
                        {isCompleted ? (
                          <CheckCircle size={18} color={C.white} />
                        ) : isActive ? (
                          <View style={{
                            width: 10,
                            height: 10,
                            borderRadius: 5,
                            backgroundColor: C.white,
                          }} />
                        ) : (
                          <IconComponent size={16} color="#9CA3AF" />
                        )}
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text
                          style={{
                            color: isCompleted
                              ? C.navy
                              : isActive
                                ? C.navy
                                : C.text2,
                            fontSize: 14,
                            fontWeight: isActive ? "800" : isCompleted ? "700" : "500",
                          }}
                        >
                          {step.label}
                        </Text>
                        {isActive && (
                          <Text style={{ color: C.orange, fontSize: 11, marginTop: 1, fontWeight: "600" }}>
                            In progress...
                          </Text>
                        )}
                        {isCompleted && (
                          <Text style={{ color: C.success, fontSize: 11, marginTop: 1, fontWeight: "600" }}>
                            ✓ Completed
                          </Text>
                        )}
                      </View>
                      {isActive && (
                        <View style={{
                          backgroundColor: C.orange + '15',
                          paddingHorizontal: 8,
                          paddingVertical: 2,
                          borderRadius: 12,
                        }}>
                          <Text style={{ color: C.orange, fontSize: 9, fontWeight: "700" }}>
                            ACTIVE
                          </Text>
                        </View>
                      )}
                    </View>
                  );
                })}
              </View>

              <View
                style={{
                  backgroundColor: "#EFF6FF",
                  borderRadius: 12,
                  padding: 14,
                  borderWidth: 1,
                  borderColor: "#BFDBFE",
                }}
              >
                <Text
                  style={{
                    color: "#1E40AF",
                    fontSize: 13,
                    fontWeight: "700",
                    marginBottom: 6,
                  }}
                >
                  Need help? Contact Support
                </Text>
                <TouchableOpacity
                  style={{ flexDirection: "row", alignItems: "center", gap: 8 }}
                  onPress={() => router.push("/support")}
                >
                  <Phone size={16} color="#3B82F6" />
                  <Text style={{ color: "#3B82F6", fontSize: 13, fontWeight: "700" }}>
                    1800-COOLIE-24 (Toll Free)
                  </Text>
                </TouchableOpacity>
              </View>


              <View style={{ gap: 12, marginTop: 20 }}>
                {/* Dashboard Button */}
                <TouchableOpacity
                  onPress={handleSuccessfulVerification}
                  activeOpacity={0.7}
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    justifyContent: "center",
                    backgroundColor: C.primary,
                    paddingVertical: 14,
                    borderRadius: 12,
                    gap: 8,
                  }}
                >
                  <LayoutDashboard size={18} color="#FFFFFF" />
                  <Text
                    style={{
                      color: "#FFFFFF",
                      fontWeight: "700",
                      fontSize: 15,
                    }}
                  >
                    Go to Dashboard
                  </Text>
                </TouchableOpacity>

                {/* Logout Button */}
                <TouchableOpacity
                  onPress={handleLogout}
                  activeOpacity={0.7}
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    justifyContent: "center",
                    backgroundColor: C.card,
                    borderWidth: 1,
                    borderColor: C.border,
                    paddingVertical: 14,
                    borderRadius: 12,
                    gap: 8,
                  }}
                >
                  <LogOut size={18} color={C.text2} />
                  <Text
                    style={{
                      color: C.text2,
                      fontWeight: "700",
                      fontSize: 15,
                    }}
                  >
                    Logout
                  </Text>
                </TouchableOpacity>
              </View>

              {/* <TouchableOpacity
                onPress={handleBypass}
                style={{
                  marginTop: 16,
                  padding: 14,
                  backgroundColor: C.orange,
                  borderRadius: 14,
                  width: "100%",
                  alignItems: "center",
                  flexDirection: "row",
                  justifyContent: "center",
                  gap: 8,
                  shadowColor: C.orange,
                  shadowOpacity: 0.3,
                  shadowRadius: 12,
                  shadowOffset: { width: 0, height: 4 },
                  elevation: 6,
                }}
              >
                <Text style={{ color: C.white, fontWeight: "700", fontSize: 14 }}>
                  Demo: Skip Verification
                </Text>
                <ArrowRight size={18} color={C.white} />
              </TouchableOpacity> */}
            </ScrollView>
          </View>
        </View>
      </ImageBackground>
    </View>
  );
}