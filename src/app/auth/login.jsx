import { useState, useRef, useCallback, useEffect } from "react";
import { View, Text, TextInput, TouchableOpacity, Animated, Keyboard, KeyboardAvoidingView, Platform, ScrollView, ImageBackground, StatusBar, Alert } from "react-native";
import { useRouter } from "expo-router";
import { ArrowLeft } from "lucide-react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import useAppStore from "@/store/useAppStore";
import authService from "@/services/authService";
import AsyncStorage from "@react-native-async-storage/async-storage";


const C = {
  navy: "#0D1B2A",
  orange: "#FF6B35",
  white: "#FFFFFF",
  bg: "#F4F6FA",
  card: "#FFFFFF",
  text2: "#6B7280",
  border: "#E5E7EB",
  light: "#FFF7F4",
};

export default function LoginScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { setPhone, setLoading, setError, clearError, logout } = useAppStore();
  const [phoneNumber, setPhoneNumber] = useState("");
  const [focused, setFocused] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const pressAnim = useRef(new Animated.Value(1)).current;

  const isValid = phoneNumber.length === 10;

  const scrollRef = useRef(null);
  const [keyboardOpen, setKeyboardOpen] = useState(false);
  const cardTop = useRef(0);
  const phoneTop = useRef(0);
  const buttonBottom = useRef(0);
  const viewport = useRef(0);

  useEffect(() => {
    AsyncStorage.clear();
  }, []);

  useEffect(() => {
    const show = Keyboard.addListener("keyboardDidShow", () => setKeyboardOpen(true));
    const hide = Keyboard.addListener("keyboardDidHide", () => {
      setKeyboardOpen(false);
      scrollRef.current?.scrollTo({ y: 0, animated: false });
    });
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  // Keep the number and submit button together. Prioritize the input
  // when the keyboard leaves too little room to display both.
  const revealLogin = useCallback(() => {
    if (!keyboardOpen || !viewport.current || !buttonBottom.current) return;
    const field = cardTop.current + phoneTop.current - 12;
    const button = cardTop.current + buttonBottom.current + 16;
    const y = Math.max(0, Math.min(field, button - viewport.current));
    scrollRef.current?.scrollTo({ y, animated: false });
  }, [keyboardOpen]);

  useEffect(() => {
    if (!keyboardOpen) return;
    const frame = requestAnimationFrame(revealLogin);
    return () => cancelAnimationFrame(frame);
  }, [keyboardOpen, revealLogin]);

  const handleLogin = async () => {
    if (!isValid || isSubmitting) return;

    setIsSubmitting(true);
    clearError();

    try {
      // Send OTP
      const response = await authService.sendOTP(phoneNumber, 'worker');

      if (response.success) {
        // Store phone number in store
        setPhone(phoneNumber);
        const OTP = response.otp;

        // Animate button press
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
        ]).start(() => {
          // Navigate to OTP screen
          router.push({ pathname: "/auth/otp", params: { phone: phoneNumber, OTP } });
        });
      } else {
        console.log("response::", response)
        Alert.alert("Error", response.message || "Failed to send OTP");
      }
    } catch (error) {
      console.error("Login error:", error);
      Alert.alert(
        "Error",
        error.error || "Failed to send OTP. Please try again."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: C.navy }}>
      <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />

      {/* Full Screen Background Image */}
      <ImageBackground
        source={require("../../../assets/images/loginbg2.png")}
        style={{
          flex: 1,
          width: "100%",
        }}
        resizeMode="cover"
      >
        {/* Dark Overlay for better readability */}
        <View style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(13, 27, 42, 0.6)',
        }} />

        <KeyboardAvoidingView
          style={{ flex: 1, marginTop: insets.top }}
          behavior={Platform.OS === "ios" ? "padding" : "height"}
        >
          <ScrollView
            ref={scrollRef}
            style={{ flex: 1 }}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{
              flexGrow: 1,
              justifyContent: "flex-end",
              paddingHorizontal: keyboardOpen ? 16 : 24,
              paddingTop: keyboardOpen ? 58 : 80,
              paddingBottom: keyboardOpen ? 14 : Math.max(110, insets.bottom + 16),
            }}
            onLayout={(event) => {
              viewport.current = event.nativeEvent.layout.height;
              revealLogin();
            }}
            onContentSizeChange={revealLogin}
          >
            {/* Back Button */}
            <TouchableOpacity
              onPress={() => router.back()}
              style={{
                position: 'absolute',
                top: keyboardOpen ? 6 : 20,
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
              onLayout={(event) => {
                cardTop.current = event.nativeEvent.layout.y;
                revealLogin();
              }}
              style={{
                backgroundColor: 'rgba(255,255,255,0.95)',
                borderRadius: 32,
                paddingTop: keyboardOpen ? 16 : 30,
                paddingHorizontal: 24,
                paddingBottom: 24,
                shadowColor: "#000",
                shadowOpacity: 0.15,
                shadowRadius: 30,
                shadowOffset: { width: 0, height: 10 },
                elevation: 20,
              }}
            >
              <Text
                style={{
                  color: C.navy,
                  fontSize: 24,
                  fontWeight: "800",
                  marginBottom: 4,
                }}
              >
                Enter Mobile Number
              </Text>
              <Text style={{ color: C.text2, fontSize: 14, marginBottom: keyboardOpen ? 12 : 24 }}>
                We'll send a 6-digit OTP to verify your number
              </Text>

              {/* Phone Input */}
              <View
                onLayout={(event) => {
                  phoneTop.current = event.nativeEvent.layout.y;
                  revealLogin();
                }}
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  backgroundColor: C.white,
                  borderRadius: 14,
                  height: 58,
                  borderWidth: 2,
                  borderColor: focused ? C.orange : C.border,
                  shadowColor: "#000",
                  shadowOpacity: focused ? 0.08 : 0.04,
                  shadowRadius: focused ? 12 : 6,
                  shadowOffset: { width: 0, height: 3 },
                  elevation: focused ? 6 : 2,
                  overflow: "hidden",
                }}
              >
                <View
                  style={{
                    paddingHorizontal: 14,
                    borderRightWidth: 1,
                    borderRightColor: C.border,
                    height: "100%",
                    justifyContent: "center",
                    backgroundColor: C.light,
                    paddingVertical: 6,
                  }}
                >
                  <Text style={{ fontSize: 20, textAlign: "center" }}>🇮🇳</Text>
                  <Text
                    style={{
                      color: C.navy,
                      fontSize: 12,
                      fontWeight: "700",
                      textAlign: "center",
                      marginTop: 1,
                    }}
                  >
                    +91
                  </Text>
                </View>
                <TextInput
                  placeholder="10-digit mobile number"
                  placeholderTextColor="#B0B7C3"
                  keyboardType="phone-pad"
                  maxLength={10}
                  value={phoneNumber}
                  onChangeText={setPhoneNumber}
                  onFocus={() => { setFocused(true); revealLogin(); }}
                  onBlur={() => setFocused(false)}
                  editable={!isSubmitting}
                  style={{
                    flex: 1,
                    fontSize: 17,
                    fontWeight: "600",
                    color: C.navy,
                    paddingHorizontal: 16,
                    paddingVertical: 12,
                  }}
                />
                {isValid && (
                  <View
                    style={{
                      width: 32,
                      height: 32,
                      borderRadius: 16,
                      backgroundColor: "rgba(255, 107, 53, 0.12)",
                      alignItems: "center",
                      justifyContent: "center",
                      marginRight: 12,
                      borderWidth: 1,
                      borderColor: C.orange,
                    }}
                  >
                    <Text style={{ fontSize: 16, color: C.orange }}>✓</Text>
                  </View>
                )}
              </View>

              {/* Progress Bar */}
              <View
                style={{
                  height: 3,
                  backgroundColor: C.border,
                  borderRadius: 2,
                  marginTop: 12,
                  overflow: "hidden",
                }}
              >
                <View
                  style={{
                    height: 3,
                    backgroundColor: C.orange,
                    borderRadius: 2,
                    width: `${(phoneNumber.length / 10) * 100}%`,
                    opacity: phoneNumber.length > 0 ? 1 : 0.3,
                  }}
                />
              </View>
              <Text style={{
                color: C.text2,
                fontSize: 12,
                marginTop: 6,
                fontWeight: "500",
                textAlign: "right",
              }}>
                {phoneNumber.length || 0}/10 digits
              </Text>

              {/* Send OTP Button */}
              <Animated.View
                onLayout={(event) => {
                  const { y, height } = event.nativeEvent.layout;
                  buttonBottom.current = y + height;
                  revealLogin();
                }}
                style={{ transform: [{ scale: pressAnim }], marginTop: keyboardOpen ? 12 : 24 }}
              >
                <TouchableOpacity
                  onPress={handleLogin}
                  disabled={!isValid || isSubmitting}
                  style={{
                    backgroundColor: isValid && !isSubmitting ? C.orange : "#D1D5DB",
                    height: 56,
                    borderRadius: 14,
                    alignItems: "center",
                    justifyContent: "center",
                    shadowColor: isValid && !isSubmitting ? C.orange : "transparent",
                    shadowOpacity: 0.35,
                    shadowRadius: 16,
                    shadowOffset: { width: 0, height: 6 },
                    elevation: isValid && !isSubmitting ? 8 : 0,
                    opacity: isValid && !isSubmitting ? 1 : 0.6,
                  }}
                >
                  <Text style={{
                    color: C.white,
                    fontSize: 17,
                    fontWeight: "700",
                    letterSpacing: 0.5,
                  }}>
                    {isSubmitting ? "Sending..." : "Send OTP"}
                  </Text>
                </TouchableOpacity>
              </Animated.View>

              {/* OR Divider */}
              <View style={{
                flexDirection: 'row',
                alignItems: 'center',
                marginVertical: 20
              }}>
                <View style={{ flex: 1, height: 1, backgroundColor: C.border }} />
                <Text style={{
                  color: C.text2,
                  fontSize: 13,
                  paddingHorizontal: 16,
                  fontWeight: "500",
                }}>
                  or continue with
                </Text>
                <View style={{ flex: 1, height: 1, backgroundColor: C.border }} />
              </View>

              {/* Single Social Login Button */}
              <TouchableOpacity
                onPress={() => { router.push("/register/category") }}
                style={{
                  height: 50,
                  borderRadius: 12,
                  borderWidth: 1,
                  borderColor: C.border,
                  backgroundColor: C.white,
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexDirection: 'row',
                  gap: 8,
                  shadowColor: "#000",
                  shadowOpacity: 0.02,
                  shadowRadius: 4,
                  shadowOffset: { width: 0, height: 2 },
                  elevation: 1,
                }}
              >
                <Text style={{ fontSize: 18 }}>📱</Text>
                <Text style={{
                  color: C.navy,
                  fontSize: 14,
                  fontWeight: "600"
                }}>
                  Continue with registration
                </Text>
              </TouchableOpacity>

              {/* Terms */}
              <View style={{ alignItems: "center", marginTop: 20 }}>
                <Text
                  style={{
                    color: C.text2,
                    fontSize: 12,
                    textAlign: "center",
                    lineHeight: 18,
                    fontWeight: "400",
                  }}
                >
                  By continuing, you agree to our{" "}
                  <Text style={{ color: C.orange, fontWeight: "700" }}>
                    Terms & Conditions
                  </Text>{" "}
                  and{" "}
                  <Text style={{ color: C.orange, fontWeight: "700" }}>
                    Privacy Policy
                  </Text>
                </Text>
              </View>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </ImageBackground>
    </View>
  );
}