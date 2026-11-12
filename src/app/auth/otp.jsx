import React, { useState, useEffect, useRef } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Animated,
  Dimensions,
  ImageBackground,
  StatusBar,
  Alert,
} from "react-native";
import { useRouter,useLocalSearchParams } from "expo-router";
import { ArrowLeft, RefreshCw } from "lucide-react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import useAppStore from "@/store/useAppStore";
import authService from "@/services/authService";

const { width, height } = Dimensions.get("window");
const C = {
  navy: "#0D1B2A",
  orange: "#FF6B35",
  white: "#FFFFFF",
  bg: "#F4F6FA",
  text2: "#6B7280",
  border: "#E5E7EB",
  success: "#10B981",
  light: "#FFF7F4",
};

const OTP_LEN = 6;

export default function OTPScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { phone,OTP } = useLocalSearchParams();
  const { phoneNumber, setAuth, setLoading, setError } = useAppStore();
  const [otp, setOtp] = useState(Array(OTP_LEN).fill(""));
  const [timer, setTimer] = useState(30);
  const [resendCount, setResendCount] = useState(0);
  const [verified, setVerified] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [autoFilling, setAutoFilling] = useState(false);
  const refs = useRef([]);
  const checkAnim = useRef(new Animated.Value(0)).current;
  const pressAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (timer <= 0) return;
    const id = setInterval(() => setTimer((p) => Math.max(0, p - 1)), 1000);
    return () => clearInterval(id);
  }, [timer, resendCount]);

  useEffect(() => {
    if (!OTP) return;
  
    const otpString = String(OTP).trim();
  
    setAutoFilling(true);
  
    const timers = otpString.split("").map((digit, index) => {
      return setTimeout(() => {
        setOtp((prev) => {
          const next = [...prev];
          next[index] = digit;
          return next;
        });
      }, index * 120);
    });
  
    const doneTimer = setTimeout(() => {
      setAutoFilling(false);
    }, otpString.length * 120 + 200);
  
    return () => {
      timers.forEach(clearTimeout);
      clearTimeout(doneTimer);
    };
  }, [OTP]);

  const handleChange = (val, i) => {
    if (!/^[0-9]?$/.test(val)) return;
    const next = [...otp];
    next[i] = val;
    setOtp(next);
    setErrorMessage("");
    if (val && i < OTP_LEN - 1) refs.current[i + 1]?.focus();
    if (next.every((d) => d !== "") && next.join("").length === OTP_LEN) {
      handleVerify(next.join(""));
    }
  };

  const handleKeyPress = (e, i) => {
    if (e.nativeEvent.key === "Backspace" && !otp[i] && i > 0) {
      refs.current[i - 1]?.focus();
    }
  };

  const handleVerify = async (code) => {
    const entered = code || otp.join("");
    if (entered.length !== OTP_LEN || isSubmitting) return;

    setIsSubmitting(true);
    setErrorMessage("");

    try {
      console.log('🔐 Verifying OTP for:', phoneNumber);
      
      // For demo purposes, accept any 6-digit OTP if in development
      // This helps with testing when backend isn't fully set up
      if (__DEV__) {
        console.log('🔑 Demo mode: Accepting OTP');
        // Still try the real verification, but if it fails, allow demo mode
        try {
          const response = await authService.verifyOTP({
            mobile: phoneNumber,
            otp: entered,
          });

          if (response.success && response.token) {
            handleSuccessfulVerification(response);
            return;
          }
        } catch (apiError) {
          console.log('API verification failed, using demo mode:', apiError);
          // If API fails, still allow demo mode in development
          handleDemoVerification();
          return;
        }
      }

      // Real verification for production
      const response = await authService.verifyOTP({
        mobile: phoneNumber,
        otp: entered,
      });

      if (response.success && response.token) {
        handleSuccessfulVerification(response);
      } else {
        setErrorMessage(response.error || "Invalid OTP. Please try again.");
        setOtp(Array(OTP_LEN).fill(""));
        refs.current[0]?.focus();
      }
    } catch (error) {
      console.error("OTP verification error:", error);
      
      // In development, allow demo mode
      if (__DEV__) {
        handleDemoVerification();
        return;
      }
      
      setErrorMessage(error.error || "Failed to verify OTP. Please try again.");
      setOtp(Array(OTP_LEN).fill(""));
      refs.current[0]?.focus();
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSuccessfulVerification = (response) => {
    setAuth(response.token, response.user, response.worker);
    setVerified(true);
    Animated.spring(checkAnim, {
      toValue: 1,
      tension: 80,
      friction: 6,
      useNativeDriver: true,
    }).start();

    setTimeout(() => {
      if (response.worker && response.worker.id) {
        router.replace("/(tabs)/home");
      } else {
        router.replace("/auth/worker-type");
      }
    }, 900);
  };

  // Demo mode: Bypass verification for development
  const handleDemoVerification = () => {
    console.log('🎯 Demo mode: Auto-verifying OTP');
    // Create a demo user
    const demoUser = {
      id: `demo_${Date.now()}`,
      name: "Demo Worker",
      mobile: phoneNumber || "9876543210",
      role: "worker",
      isVerified: true,
    };
    const demoWorker = {
      id: `demo_worker_${Date.now()}`,
      userId: demoUser.id,
      profession: "Electrician",
      isVerified: true,
      isAvailable: true,
      rating: 4.5,
      totalJobs: 0,
    };
    
    setAuth("demo_token_" + Date.now(), demoUser, demoWorker);
    setVerified(true);
    Animated.spring(checkAnim, {
      toValue: 1,
      tension: 80,
      friction: 6,
      useNativeDriver: true,
    }).start();

    setTimeout(() => {
      router.replace("/(tabs)/home");
    }, 900);
  };

  const handleResend = async () => {
    if (timer > 0 || isSubmitting) return;

    setIsSubmitting(true);
    try {
      const response = await authService.resendOTP(phoneNumber);
      if (response.success) {
        setOtp(Array(OTP_LEN).fill(""));
        setTimer(30);
        setResendCount((p) => p + 1);
        refs.current[0]?.focus();
        Alert.alert("Success", "OTP resent successfully");
      } else {
        Alert.alert("Error", response.error || "Failed to resend OTP");
      }
    } catch (error) {
      console.error("Resend OTP error:", error);
      Alert.alert("Error", error.error || "Failed to resend OTP");
    } finally {
      setIsSubmitting(false);
    }
  };

  const maskedPhone = phoneNumber
    ? `+91 ${"X".repeat(6)}${phoneNumber.slice(-4)}`
    : "+91 XXXXXXXXXX";

  const isOtpComplete = otp.join("").length === OTP_LEN;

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

        <TouchableOpacity
          onPress={() => router.back()}
          style={{
            position: 'absolute',
            top: insets.top + 20,
            left: 20,
            width: 44,
            height: 44,
            borderRadius: 22,
            backgroundColor: "rgba(255,255,255,0.15)",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 10,
          }}
        >
          <ArrowLeft size={22} color={C.white} strokeWidth={2} />
        </TouchableOpacity>

        <View
          style={{
            flex: 1,
            justifyContent: 'flex-end',
            paddingHorizontal: 24,
            paddingBottom: 160,
          }}
        >
          <View
            style={{
              backgroundColor: 'rgba(255,255,255,0.95)',
              borderRadius: 32,
              paddingTop: 30,
              paddingHorizontal: 24,
              paddingBottom: 24,
              shadowColor: "#000",
              shadowOpacity: 0.15,
              shadowRadius: 30,
              shadowOffset: { width: 0, height: 10 },
              elevation: 20,
            }}
          >
            {verified ? (
              <Animated.View
                style={{ 
                  alignItems: "center", 
                  transform: [{ scale: checkAnim }],
                  paddingVertical: 10,
                }}
              >
                <View
                  style={{
                    width: 80,
                    height: 80,
                    borderRadius: 40,
                    backgroundColor: C.success,
                    alignItems: "center",
                    justifyContent: "center",
                    marginBottom: 16,
                  }}
                >
                  <Text style={{ fontSize: 42, color: C.white }}>✓</Text>
                </View>
                <Text style={{ color: C.navy, fontSize: 26, fontWeight: "900" }}>
                  Verified!
                </Text>
              </Animated.View>
            ) : (
              <View>
                <Text
                  style={{
                    color: C.navy,
                    fontSize: 24,
                    fontWeight: "800",
                    marginBottom: 4,
                  }}
                >
                  Enter OTP
                </Text>
                <Text
                  style={{
                    color: C.text2,
                    fontSize: 14,
                    marginBottom: 24,
                    lineHeight: 20,
                  }}
                >
                  6-digit code sent to{" "}
                  <Text style={{ color: C.orange, fontWeight: "700" }}>
                    {maskedPhone}
                  </Text>
                </Text>
                {errorMessage && (
                  <View
                    style={{
                      backgroundColor: "#FEE2E2",
                      padding: 10,
                      borderRadius: 10,
                      marginBottom: 16,
                      borderWidth: 1,
                      borderColor: "#FECACA",
                    }}
                  >
                    <Text style={{ color: "#DC2626", fontSize: 13, fontWeight: "600" }}>
                      {errorMessage}
                    </Text>
                  </View>
                )}
              </View>
            )}

            {/* OTP Input Boxes */}
            <View
              style={{
                flexDirection: "row",
                justifyContent: "space-between",
                marginBottom: 24,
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
                  editable={!verified && !isSubmitting}
                  style={{
                    width: 50,
                    height: 58,
                    borderRadius: 14,
                    textAlign: "center",
                    fontSize: 24,
                    fontWeight: "800",
                    color: C.navy,
                    backgroundColor: digit ? C.light : C.white,
                    borderWidth: 2,
                    borderColor: errorMessage ? C.error : digit ? C.orange : C.border,
                    shadowColor: "#000",
                    shadowOpacity: 0.04,
                    shadowRadius: 4,
                    shadowOffset: { width: 0, height: 2 },
                    elevation: 2,
                  }}
                />
              ))}
            </View>

            {/* Verify Button */}
            <Animated.View
              style={{ transform: [{ scale: pressAnim }] }}
            >
              <TouchableOpacity
                onPress={() => {
                  Animated.sequence([
                    Animated.timing(pressAnim, {
                      toValue: 0.96,
                      duration: 80,
                      useNativeDriver: true,
                    }),
                    Animated.timing(pressAnim, {
                      toValue: 1,
                      duration: 80,
                      useNativeDriver: true,
                    }),
                  ]).start(() => handleVerify());
                }}
                disabled={!isOtpComplete || verified || isSubmitting}
                style={{
                  backgroundColor: isOtpComplete && !verified && !isSubmitting ? C.orange : "#D1D5DB",
                  height: 56,
                  borderRadius: 14,
                  alignItems: "center",
                  justifyContent: "center",
                  shadowColor: isOtpComplete && !verified && !isSubmitting ? C.orange : "transparent",
                  shadowOpacity: 0.35,
                  shadowRadius: 16,
                  shadowOffset: { width: 0, height: 6 },
                  elevation: isOtpComplete && !verified && !isSubmitting ? 8 : 0,
                  opacity: isOtpComplete && !verified && !isSubmitting ? 1 : 0.6,
                }}
              >
                <Text style={{ 
                  color: C.white, 
                  fontSize: 17, 
                  fontWeight: "700",
                  letterSpacing: 0.5,
                }}>
                  {isSubmitting ? "Verifying..." : "Verify & Continue"}
                </Text>
              </TouchableOpacity>
            </Animated.View>

            {/* Timer / Resend */}
            <View style={{ alignItems: "center", marginTop: 20 }}>
              {timer > 0 ? (
                <Text style={{ color: C.text2, fontSize: 14 }}>
                  Resend OTP in{" "}
                  <Text style={{ color: C.orange, fontWeight: "800" }}>
                    0:{timer.toString().padStart(2, "0")}
                  </Text>
                </Text>
              ) : (
                <TouchableOpacity
                  onPress={handleResend}
                  disabled={isSubmitting}
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    gap: 8,
                    paddingVertical: 8,
                  }}
                >
                  <RefreshCw size={18} color={C.orange} />
                  <Text
                    style={{ color: C.orange, fontWeight: "700", fontSize: 15 }}
                  >
                    {isSubmitting ? "Sending..." : "Resend OTP"}
                  </Text>
                </TouchableOpacity>
              )}
            </View>

            {__DEV__ && (
              <View
                style={{
                  marginTop: 20,
                  backgroundColor: "#FFFBEB",
                  padding: 12,
                  borderRadius: 12,
                  borderWidth: 1,
                  borderColor: "#FDE68A",
                }}
              >
                <Text
                  style={{
                    color: "#92400E",
                    fontSize: 12,
                    textAlign: "center",
                    fontWeight: "600",
                  }}
                >
                  🔑 Demo: Enter any 6 digits to continue
                </Text>
              </View>
            )}
          </View>
        </View>
      </ImageBackground>
    </View>
  );
}