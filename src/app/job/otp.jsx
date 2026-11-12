import { useState, useEffect, useRef } from "react";
import { View, Text, TextInput, TouchableOpacity, Alert, Dimensions, StatusBar, ActivityIndicator } from "react-native";
import { useRouter, useLocalSearchParams } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ArrowLeft, ShieldCheck, Key, User, Clock, CheckCircle } from "lucide-react-native";
import useAppStore from "@/store/useAppStore";
import jobService from "@/services/jobService";
import Icon2 from "react-native-vector-icons/MaterialIcons";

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
const OTP_LEN = 6;

export default function JobOTPScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams();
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
  }, [activeJobId, id]);

  const loadJob = async () => {

    setIsLoading(true);
    try {
      if (id) {
        const data = await jobService.getJobById(id);
        console.log("job data::", data)
        setJob(data);
      }
    } catch (error) {
      console.error("Load job error:", error);
    } finally {
      setIsLoading(false);
    }
  };
  const otpValue = job?.completionOtp;

  const isOtpReady = !!otpValue;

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
      const response = await jobService.confirmOTP(id, code);

      if (response.success) {
        setJobOtpVerified(true);
        router.replace("./started");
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
          for their 6-digit secure code
        </Text>
      </View>
      <View style={{padding:20}}>

      <View
        style={{
          backgroundColor: "#E8F5E9",
          borderRadius: 20,
          padding: 20,
          width: "100%",
          alignItems: "center",
          marginBottom: 24,
          borderWidth: 1,
          borderColor: isOtpReady ? "#17381B" : "#D1D5DB",
        }}
      >
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: 8,
            marginBottom: 12,
          }}
        >
          <Icon2
            name={isOtpReady ? "qr-code" : "hourglass-empty"}
            size={20}
            color={isOtpReady ? "#17381B" : "#6B7280"}
          />
          <Text
            style={{
              fontSize: 14,
              fontWeight: "700",
              color: isOtpReady ? "#17381B" : "#6B7280",
            }}
          >
            {isOtpReady ? "Your Service OTP" : "Waiting for OTP"}
          </Text>
        </View>

        {isOtpReady ? (
          <>
            <Text
              style={{
                fontSize: 48,
                fontWeight: "900",
                color: "#17381B",
                letterSpacing: 12,
                marginBottom: 8,
              }}
            >
              {otpValue}
            </Text>
            <Text
              style={{ fontSize: 12, color: "#6B7280", textAlign: "center" }}
            >
              Share this OTP with the worker to start service. Valid for this
              session only.
            </Text>
          </>
        ) : (
          <>
            <View
              style={{
                flexDirection: "row",
                gap: 8,
                marginVertical: 12,
              }}
            >
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <View
                  key={i}
                  style={{
                    width: 44,
                    height: 52,
                    borderRadius: 10,
                    backgroundColor: "#FFFFFF",
                    borderWidth: 1.5,
                    borderColor: "#D1D5DB",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <Text style={{ fontSize: 24, color: "#D1D5DB" }}>—</Text>
                </View>
              ))}
            </View>
            <Text
              style={{ fontSize: 12, color: "#6B7280", textAlign: "center" }}
            >
              The OTP will appear once the worker is ready to begin. Please wait.
            </Text>
          </>
        )}
      </View>
      </View>
    </View>
  );
}