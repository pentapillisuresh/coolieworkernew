import { useState, useRef } from "react";
import { View, Text, TextInput, TouchableOpacity, Alert, Dimensions, StatusBar, ActivityIndicator } from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ArrowLeft, ShieldCheck, Key, User, Clock, CheckCircle } from "lucide-react-native";
import useAppStore from "@/store/useAppStore";
import jobService from "@/services/jobService";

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
const OTP_LEN = 4;

export default function JobOTPScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { activeJobId, setJobOtpVerified } = useAppStore();
  const [otp, setOtp] = useState(Array(OTP_LEN).fill(""));
  const [error, setError] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [job, setJob] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const refs = useRef([]);

  useEffect(() => {
    loadJob();
  }, [activeJobId]);

  const loadJob = async () => {
    setIsLoading(true);
    try {
      if (activeJobId) {
        const data = await jobService.getJobById(activeJobId);
        setJob(data);
      }
    } catch (error) {
      console.error("Load job error:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleChange = (val, i) => {
    if (!/^[0-9]?$/.test(val)) return;
    const next = [...otp];
    next[i] = val;
    setOtp(next);
    setError(false);
    if (val && i < OTP_LEN - 1) refs.current[i + 1]?.focus();
  };

  const handleKeyPress = (e, i) => {
    if (e.nativeEvent.key === "Backspace" && !otp[i] && i > 0)
      refs.current[i - 1]?.focus();
  };

  const handleVerify = async () => {
    const code = otp.join("");
    if (code.length !== OTP_LEN || isSubmitting) return;

    setIsSubmitting(true);
    try {
      // Send OTP to backend for verification
      const response = await jobService.confirmOTP(activeJobId, code);
      
      if (response.success) {
        setJobOtpVerified(true);
        router.replace("/job/started");
      } else {
        setError(true);
        setOtp(Array(OTP_LEN).fill(""));
        refs.current[0]?.focus();
        Alert.alert("Invalid OTP", "Please enter the correct OTP provided by the customer.");
      }
    } catch (error) {
      console.error("OTP verification error:", error);
      setError(true);
      setOtp(Array(OTP_LEN).fill(""));
      refs.current[0]?.focus();
      Alert.alert("Error", error.error || "Failed to verify OTP. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <View style={{ flex: 1, backgroundColor: C.bg, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color={C.orange} />
        <Text style={{ color: C.text2, marginTop: 12 }}>Loading...</Text>
      </View>
    );
  }

  const booking = job?.Booking || {};
  const customer = booking.User || {};
  const service = booking.Service || {};

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <StatusBar barStyle="light-content" backgroundColor={C.orange} />
      
      <View
        style={{
          backgroundColor: C.orange,
          paddingTop: insets.top + 16,
          paddingHorizontal: 16,
          paddingBottom: 24,
          borderBottomLeftRadius: 32,
          borderBottomRightRadius: 32,
          alignItems: "center",
        }}
      >
        <TouchableOpacity
          onPress={() => router.back()}
          style={{
            position: 'absolute',
            top: insets.top + 16,
            left: 16,
            width: 40,
            height: 40,
            borderRadius: 12,
            backgroundColor: "rgba(255,255,255,0.15)",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 10,
          }}
        >
          <ArrowLeft size={20} color={C.white} />
        </TouchableOpacity>

        <View
          style={{
            width: 72,
            height: 72,
            borderRadius: 24,
            backgroundColor: "rgba(255,255,255,0.2)",
            alignItems: "center",
            justifyContent: "center",
            marginBottom: 10,
            borderWidth: 2,
            borderColor: "rgba(255,255,255,0.3)",
          }}
        >
          <Key size={32} color={C.white} />
        </View>
        <Text style={{ color: C.white, fontSize: 24, fontWeight: "900" }}>
          Customer OTP
        </Text>
        <Text
          style={{
            color: "rgba(255,255,255,0.85)",
            fontSize: 13,
            marginTop: 2,
            textAlign: "center",
            lineHeight: 18,
          }}
        >
          Ask{" "}
          <Text style={{ color: C.white, fontWeight: "800" }}>
            {customer.name || "Customer"}
          </Text>{" "}
          for their 4-digit secure code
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
            borderRadius: 24,
            shadowColor: "#000",
            shadowOpacity: 0.06,
            shadowRadius: 20,
            shadowOffset: { width: 0, height: 5 },
            elevation: 10,
            padding: 16,
          }}
        >
          {error && (
            <View
              style={{
                backgroundColor: "#FEE2E2",
                borderRadius: 10,
                padding: 10,
                marginBottom: 12,
                borderWidth: 1,
                borderColor: "#FECACA",
                flexDirection: "row",
                alignItems: "center",
                gap: 8,
              }}
            >
              <Text style={{ fontSize: 14 }}>❌</Text>
              <Text
                style={{
                  color: "#DC2626",
                  fontSize: 12,
                  fontWeight: "700",
                  flex: 1,
                }}
              >
                Incorrect OTP. Please try again.
              </Text>
            </View>
          )}

          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 10,
              backgroundColor: C.bg,
              padding: 10,
              borderRadius: 12,
              marginBottom: 16,
            }}
          >
            <View
              style={{
                width: 38,
                height: 38,
                borderRadius: 12,
                backgroundColor: C.orange,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Text style={{ color: C.white, fontSize: 15, fontWeight: "900" }}>
                {customer.name?.charAt(0) || "C"}
              </Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ color: C.dark, fontSize: 14, fontWeight: "800" }}>
                {customer.name || "Customer"}
              </Text>
              <Text style={{ color: C.text2, fontSize: 11 }}>
                {service.Category?.name || "Service"} • {service.name || ""}
              </Text>
            </View>
            <View
              style={{
                backgroundColor: C.orange + '12',
                paddingHorizontal: 8,
                paddingVertical: 3,
                borderRadius: 10,
              }}
            >
              <Text style={{ color: C.orange, fontSize: 10, fontWeight: "700" }}>
                ⏳ Waiting
              </Text>
            </View>
          </View>

          <View
            style={{
              flexDirection: "row",
              justifyContent: "space-between",
              marginBottom: 20,
              paddingHorizontal: 4,
            }}
          >
            {otp.map((digit, i) => (
              <TextInput
                key={i}
                ref={(r) => (refs.current[i] = r)}
                value={digit}
                onChangeText={(val) => handleChange(val, i)}
                onKeyPress={(e) => handleKeyPress(e, i)}
                keyboardType="number-pad"
                maxLength={1}
                selectTextOnFocus
                editable={!isSubmitting}
                style={{
                  width: 56,
                  height: 60,
                  borderRadius: 14,
                  textAlign: "center",
                  fontSize: 26,
                  fontWeight: "800",
                  color: C.dark,
                  backgroundColor: digit ? 'transparent' : C.bg,
                  borderWidth: 2,
                  borderColor: error ? C.error : digit ? C.orange : C.border,
                  borderBottomWidth: digit ? 3 : 2,
                  borderBottomColor: error ? C.error : digit ? C.orange : C.border,
                  shadowColor: digit ? C.orange : "transparent",
                  shadowOpacity: 0.08,
                  shadowRadius: 6,
                  shadowOffset: { width: 0, height: 2 },
                  elevation: digit ? 2 : 0,
                }}
              />
            ))}
          </View>

          <TouchableOpacity
            onPress={handleVerify}
            disabled={otp.join("").length !== OTP_LEN || isSubmitting}
            style={{
              backgroundColor:
                otp.join("").length === OTP_LEN && !isSubmitting ? C.orange : "#E5E7EB",
              height: 50,
              borderRadius: 14,
              alignItems: "center",
              justifyContent: "center",
              flexDirection: "row",
              gap: 8,
              shadowColor: C.orange,
              shadowOpacity: otp.join("").length === OTP_LEN && !isSubmitting ? 0.25 : 0,
              shadowRadius: 12,
              shadowOffset: { width: 0, height: 4 },
              elevation: otp.join("").length === OTP_LEN && !isSubmitting ? 6 : 0,
              marginBottom: 14,
            }}
          >
            {isSubmitting ? (
              <ActivityIndicator color={C.white} size="small" />
            ) : (
              <>
                <ShieldCheck size={18} color={C.white} />
                <Text style={{ color: C.white, fontSize: 15, fontWeight: "700" }}>
                  Verify & Start Job
                </Text>
              </>
            )}
          </TouchableOpacity>

          <View
            style={{
              backgroundColor: "#F8FAFC",
              padding: 12,
              borderRadius: 12,
              borderWidth: 1,
              borderColor: C.border,
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "center",
              gap: 8,
            }}
          >
            <Text style={{ fontSize: 14 }}>🔑</Text>
            <Text
              style={{
                color: C.text2,
                fontSize: 12,
                fontWeight: "600",
              }}
            >
              Demo OTP:{" "}
              <Text style={{ fontSize: 16, letterSpacing: 3, fontWeight: "800", color: C.dark }}>
                1234
              </Text>
            </Text>
          </View>
        </View>
      </View>
    </View>
  );
}