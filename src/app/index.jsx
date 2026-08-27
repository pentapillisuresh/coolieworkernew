import { useEffect, useRef, useState } from "react";
import { 
  View, 
  Text, 
  Animated, 
  Dimensions, 
  Image, 
  StatusBar,
  ImageBackground,
  TouchableOpacity
} from "react-native";
import { useRouter } from "expo-router";
import { LinearGradient } from 'expo-linear-gradient';
import useAppStore from "@/store/useAppStore";

const { width, height } = Dimensions.get("window");
const C = {
  primary: "#0A0A0F",
  accent: "#C9A96E",
  white: "#FFFFFF",
  lightGrey: "#9CA3AF",
};

export default function SplashScreen() {
  const router = useRouter();
  const { isAuthenticated, user } = useAppStore();
  
  // Animations
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.8)).current;
  const rotateAnim = useRef(new Animated.Value(0)).current;
  const [percentage, setPercentage] = useState(0);
  
  useEffect(() => {
    // Fade and scale animations
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        tension: 30,
        friction: 8,
        useNativeDriver: true,
      }),
    ]).start();

    // Circular loading animation - continuous rotation
    Animated.loop(
      Animated.timing(rotateAnim, {
        toValue: 1,
        duration: 1500,
        useNativeDriver: true,
      })
    ).start();

    // Update percentage value
    const interval = setInterval(() => {
      setPercentage(prev => {
        if (prev < 100) {
          return prev + 1;
        }
        return prev;
      });
    }, 35);

    // Navigation
    const t = setTimeout(() => {
      if (isAuthenticated && user) {
        if (user.status === "pending") router.replace("/register/pending");
        else router.replace("/(tabs)/home");
      } else {
        router.push("/auth/login");
      }
    }, 4000);
    
    return () => {
      clearTimeout(t);
      clearInterval(interval);
    };
  }, []);

  // Rotate interpolation
  const spin = rotateAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  return (
    <View style={{ flex: 1, backgroundColor: C.primary }}>
      <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />
      
      {/* Background Image with Gradient Overlay */}
      <ImageBackground
        source={require("../../assets/images/splashbg.jpg")}
        style={{
          flex: 1,
          width: width,
          height: height,
        }}
        resizeMode="cover"
      >
        {/* Dark Overlay Gradient - Reduced opacity for brighter image */}
        <LinearGradient
          colors={[
            'rgba(10, 10, 15, 0.6)',  // Reduced from 0.92
            'rgba(10, 10, 15, 0.3)',  // Reduced from 0.7
            'rgba(10, 10, 15, 0.5)',  // Reduced from 0.85
          ]}
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
          }}
        />

        {/* Decorative Glow Effects */}
        <View style={{
          position: 'absolute',
          width: width * 1.5,
          height: width * 1.5,
          borderRadius: width * 0.75,
          backgroundColor: C.accent,
          opacity: 0.03,
          top: -height * 0.3,
          right: -width * 0.3,
        }} />
        
        <View style={{
          position: 'absolute',
          width: width,
          height: width,
          borderRadius: width * 0.5,
          backgroundColor: C.accent,
          opacity: 0.02,
          bottom: -height * 0.2,
          left: -width * 0.2,
        }} />

        {/* Main Content */}
        <Animated.View 
          style={{
            flex: 1,
            alignItems: 'center',
            paddingHorizontal: 40,
            opacity: fadeAnim,
            paddingTop: 80,
          }}
        >
          {/* Logo Section - Simple Image without circular shape */}
          <Animated.View
            style={{
              alignItems: 'center',
              transform: [{ scale: scaleAnim }],
            }}
          >
            <Image
              source={require("../../assets/images/coolilogo.png")}
              style={{
                width: 120,
                height: 120,
              }}
              resizeMode="contain"
            />
          </Animated.View>

          {/* Loading Section - Positioned in center/bottom */}
          <View style={{
            position: 'absolute',
            bottom: 140,
            alignItems: 'center',
            justifyContent: 'center',
          }}>
            {/* Small Circular Loader */}
            <View style={{
              width: 70,
              height: 70,
              justifyContent: 'center',
              alignItems: 'center',
            }}>
              {/* Rotating Spinner - Outer Ring */}
              <Animated.View
                style={{
                  position: 'absolute',
                  width: 70,
                  height: 70,
                  borderRadius: 35,
                  borderWidth: 3,
                  borderColor: 'rgba(201, 169, 110, 0.1)',
                  borderTopColor: C.accent,
                  borderRightColor: C.accent,
                  borderBottomColor: 'rgba(201, 169, 110, 0.05)',
                  transform: [{ rotate: spin }],
                }}
              />

              {/* Inner Progress Ring */}
              <View style={{
                width: 52,
                height: 52,
                borderRadius: 26,
                borderWidth: 2,
                borderColor: 'rgba(255,255,255,0.05)',
                justifyContent: 'center',
                alignItems: 'center',
                backgroundColor: 'rgba(10, 10, 15, 0.3)',
              }}>
                {/* Percentage Number */}
                <Text style={{
                  color: C.accent,
                  fontSize: 18,
                  fontWeight: '800',
                  letterSpacing: 0.5,
                }}>
                  {percentage}%
                </Text>
              </View>
            </View>

            {/* Loading Label */}
            <Text style={{
              color: 'rgba(255,255,255,0.3)',
              fontSize: 10,
              fontWeight: '400',
              letterSpacing: 3,
              marginTop: 10,
              textTransform: 'uppercase',
            }}>
              Loading
            </Text>
          </View>

          {/* Skip Button - Below Loading with spacing */}
          <TouchableOpacity
            onPress={() => router.push("/auth/login")}
            style={{
              position: 'absolute',
              bottom: 60,
              paddingHorizontal: 28,
              paddingVertical: 10,
              borderRadius: 25,
              borderWidth: 1,
              borderColor: 'rgba(201, 169, 110, 0.12)',
              backgroundColor: 'rgba(255,255,255,0.02)',
            }}
          >
            <Text style={{
              color: 'rgba(255,255,255,0.25)',
              fontSize: 12,
              fontWeight: '500',
              letterSpacing: 2,
            }}>
              Skip
            </Text>
          </TouchableOpacity>
        </Animated.View>
      </ImageBackground>
    </View>
  );
}