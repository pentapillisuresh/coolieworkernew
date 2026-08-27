import { useState, useEffect, useRef } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Alert,
  Animated,
  Dimensions,
  StatusBar,
  ActivityIndicator,
} from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  Clock,
  Camera,
  FileText,
  ChevronRight,
  Phone,
  CheckCircle,
  User,
  Briefcase,
  DollarSign,
  Image,
} from "lucide-react-native";
import * as ImagePicker from 'expo-image-picker';
import useAppStore from "@/store/useAppStore";
import jobService from "@/services/jobService";
import uploadService from "@/services/uploadService";
import { useSocket } from "@/hooks/useSocket";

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

export default function JobStartedScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { activeJobId, user } = useAppStore();
  const { updateJobStatus } = useSocket();
  const [job, setJob] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [seconds, setSeconds] = useState(0);
  const [notes, setNotes] = useState("");
  const [photos, setPhotos] = useState([]);
  const [isUploading, setIsUploading] = useState(false);
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    loadJob();
    
    const interval = setInterval(() => setSeconds((p) => p + 1), 1000);
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.05,
          duration: 1200,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 1200,
          useNativeDriver: true,
        }),
      ]),
    ).start();
    
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 600,
      useNativeDriver: true,
    }).start();
    
    return () => clearInterval(interval);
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

  const formatTime = (s) => {
    const h = Math.floor(s / 3600).toString().padStart(2, "0");
    const m = Math.floor((s % 3600) / 60).toString().padStart(2, "0");
    const sec = (s % 60).toString().padStart(2, "0");
    return `${h}:${m}:${sec}`;
  };

  const pickImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission Denied', 'Need gallery permissions to upload photos.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      quality: 0.8,
    });

    if (!result.canceled) {
      await uploadPhoto(result.assets[0]);
    }
  };

  const takePhoto = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission Denied', 'Need camera permissions to take photos.');
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
      allowsEditing: true,
      quality: 0.8,
    });

    if (!result.canceled) {
      await uploadPhoto(result.assets[0]);
    }
  };

  const uploadPhoto = async (asset) => {
    setIsUploading(true);
    try {
      const response = await uploadService.uploadJobPhotos(activeJobId, [asset], 'during');
      if (response.success) {
        setPhotos(prev => [...prev, { uri: asset.uri, uploaded: true }]);
      }
    } catch (error) {
      console.error("Upload photo error:", error);
      Alert.alert("Error", "Failed to upload photo.");
    } finally {
      setIsUploading(false);
    }
  };

  const addPhoto = () => {
    Alert.alert(
      'Add Photo',
      'Choose an option',
      [
        { text: 'Take Photo', onPress: takePhoto },
        { text: 'Choose from Gallery', onPress: pickImage },
        { text: 'Cancel', style: 'cancel' },
      ],
      { cancelable: true }
    );
  };

  const handleComplete = async () => {
    Alert.alert("Complete Job?", "Are you sure you've finished all the work?", [
      { text: "Not Yet", style: "cancel" },
      {
        text: "Yes, Complete",
        style: "default",
        onPress: async () => {
          try {
            await jobService.completeJob(activeJobId, { notes });
            updateJobStatus(job?.bookingId, 'completed');
            router.replace("/job/complete");
          } catch (error) {
            console.error("Complete job error:", error);
            Alert.alert("Error", "Failed to complete job. Please try again.");
          }
        },
      },
    ]);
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
  const items = booking.details?.items || ["Service work"];
  const price = booking.totalAmount || 0;

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <StatusBar barStyle="light-content" backgroundColor={C.orange} />
      
      <View
        style={{
          backgroundColor: C.orange,
          paddingTop: insets.top + 16,
          paddingHorizontal: 16,
          paddingBottom: 30,
          borderBottomLeftRadius: 32,
          borderBottomRightRadius: 32,
          alignItems: "center",
        }}
      >
        <View
          style={{
            backgroundColor: "rgba(255,255,255,0.15)",
            paddingHorizontal: 14,
            paddingVertical: 4,
            borderRadius: 16,
            borderWidth: 1,
            borderColor: "rgba(255,255,255,0.2)",
            marginBottom: 12,
          }}
        >
          <Text
            style={{
              color: C.white,
              fontSize: 11,
              fontWeight: "800",
              letterSpacing: 2,
            }}
          >
            IN PROGRESS
          </Text>
        </View>
        
        <Animated.View style={{ transform: [{ scale: pulseAnim }] }}>
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 10,
            }}
          >
            <Clock size={32} color={C.white} />
            <Text
              style={{
                color: C.white,
                fontSize: 44,
                fontWeight: "900",
                letterSpacing: 2,
              }}
            >
              {formatTime(seconds)}
            </Text>
          </View>
        </Animated.View>
        
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginTop: 4 }}>
          <Briefcase size={14} color="rgba(255,255,255,0.7)" />
          <Text style={{ color: "rgba(255,255,255,0.7)", fontSize: 13 }}>
            {service.Category?.name || "Service"} • {customer.name || "Customer"}
          </Text>
        </View>
      </View>

      <View
        style={{
          flex: 1,
          paddingHorizontal: 16,
          paddingTop: 16,
        }}
      >
        <View
          style={{
            height: "75%",
            backgroundColor: C.white,
            borderRadius: 24,
            shadowColor: "#000",
            shadowOpacity: 0.06,
            shadowRadius: 20,
            shadowOffset: { width: 0, height: 5 },
            elevation: 10,
            padding: 16,
            overflow: 'hidden',
          }}
        >
          <Animated.View
            style={{
              flex: 1,
              opacity: fadeAnim,
            }}
          >
            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ paddingBottom: 10 }}
            >
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 12,
                  backgroundColor: C.bg,
                  padding: 12,
                  borderRadius: 14,
                  marginBottom: 14,
                }}
              >
                <View
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: 14,
                    backgroundColor: C.orange,
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <Text style={{ color: C.white, fontSize: 18, fontWeight: "900" }}>
                    {customer.name?.charAt(0) || "C"}
                  </Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ color: C.dark, fontSize: 14, fontWeight: "800" }}>
                    {customer.name || "Customer"}
                  </Text>
                  <Text style={{ color: C.text2, fontSize: 12 }}>
                    {service.name || "Service"} • {service.duration || "2 hrs"}
                  </Text>
                </View>
                <TouchableOpacity
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: 10,
                    backgroundColor: C.orange + '15',
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                  onPress={() => Linking.openURL(`tel:${customer.mobile || ""}`)}
                >
                  <Phone size={16} color={C.orange} />
                </TouchableOpacity>
              </View>

              <View
                style={{
                  backgroundColor: C.bg,
                  borderRadius: 14,
                  padding: 14,
                  marginBottom: 12,
                }}
              >
                <Text
                  style={{
                    color: C.dark,
                    fontSize: 13,
                    fontWeight: "800",
                    marginBottom: 8,
                  }}
                >
                  Work Checklist
                </Text>
                {items.map((item, i) => (
                  <View
                    key={i}
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      gap: 10,
                      marginBottom: 6,
                    }}
                  >
                    <View
                      style={{
                        width: 20,
                        height: 20,
                        borderRadius: 6,
                        backgroundColor: C.success + '20',
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      <CheckCircle size={12} color={C.success} />
                    </View>
                    <Text style={{ color: C.dark, fontSize: 12, flex: 1 }}>
                      {item}
                    </Text>
                  </View>
                ))}
              </View>

              <View
                style={{
                  backgroundColor: C.bg,
                  borderRadius: 14,
                  padding: 14,
                  marginBottom: 12,
                }}
              >
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    gap: 8,
                    marginBottom: 8,
                  }}
                >
                  <FileText size={14} color={C.orange} />
                  <Text style={{ color: C.dark, fontSize: 13, fontWeight: "800" }}>
                    Work Notes
                  </Text>
                </View>
                <TextInput
                  placeholder="Add notes about the work done (optional)..."
                  value={notes}
                  onChangeText={setNotes}
                  multiline
                  numberOfLines={3}
                  style={{
                    color: C.dark,
                    fontSize: 13,
                    lineHeight: 18,
                    textAlignVertical: "top",
                    minHeight: 60,
                    borderWidth: 1,
                    borderColor: C.border,
                    borderRadius: 10,
                    padding: 10,
                    backgroundColor: C.white,
                  }}
                  placeholderTextColor="#B0B7C3"
                />
              </View>

              <View
                style={{
                  backgroundColor: C.bg,
                  borderRadius: 14,
                  padding: 14,
                  marginBottom: 12,
                }}
              >
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    justifyContent: "space-between",
                    marginBottom: 10,
                  }}
                >
                  <View
                    style={{ flexDirection: "row", alignItems: "center", gap: 8 }}
                  >
                    <Image size={14} color={C.orange} />
                    <Text
                      style={{ color: C.dark, fontSize: 13, fontWeight: "800" }}
                    >
                      Work Photos
                    </Text>
                  </View>
                  <TouchableOpacity
                    onPress={addPhoto}
                    disabled={isUploading}
                    style={{
                      backgroundColor: C.orange + '15',
                      paddingHorizontal: 12,
                      paddingVertical: 4,
                      borderRadius: 16,
                    }}
                  >
                    <Text
                      style={{ color: C.orange, fontSize: 11, fontWeight: "800" }}
                    >
                      {isUploading ? "Uploading..." : "+ Add Photo"}
                    </Text>
                  </TouchableOpacity>
                </View>
                <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
                  {photos.map((p, i) => (
                    <View
                      key={i}
                      style={{
                        width: 70,
                        height: 70,
                        borderRadius: 10,
                        backgroundColor: C.white,
                        alignItems: "center",
                        justifyContent: "center",
                        borderWidth: 1,
                        borderColor: C.border,
                        overflow: 'hidden',
                      }}
                    >
                      <Image
                        source={{ uri: p.uri }}
                        style={{ width: 70, height: 70 }}
                        resizeMode="cover"
                      />
                    </View>
                  ))}
                  {photos.length === 0 && (
                    <Text
                      style={{ color: C.text2, fontSize: 12, fontStyle: "italic" }}
                    >
                      No photos added yet
                    </Text>
                  )}
                </View>
              </View>

              <View style={{ flexDirection: "row", gap: 8 }}>
                {[
                  { icon: Clock, label: "Time", value: formatTime(seconds) },
                  { icon: DollarSign, label: "Job Price", value: `₹${price}` },
                  {
                    icon: CheckCircle,
                    label: "You Earn",
                    value: `₹${Math.round(price * 0.9)}`,
                  },
                ].map((s) => (
                  <View
                    key={s.label}
                    style={{
                      flex: 1,
                      backgroundColor: C.bg,
                      borderRadius: 12,
                      padding: 10,
                      alignItems: "center",
                    }}
                  >
                    <s.icon size={14} color={C.orange} />
                    <Text
                      style={{ color: C.dark, fontSize: 13, fontWeight: "900", marginTop: 2 }}
                    >
                      {s.value}
                    </Text>
                    <Text
                      style={{
                        color: C.text2,
                        fontSize: 9,
                        fontWeight: "600",
                        marginTop: 1,
                      }}
                    >
                      {s.label}
                    </Text>
                  </View>
                ))}
              </View>
            </ScrollView>
          </Animated.View>
        </View>

        <View
          style={{
            paddingVertical: 12,
            paddingHorizontal: 0,
          }}
        >
          <TouchableOpacity
            onPress={handleComplete}
            style={{
              backgroundColor: C.success,
              height: 52,
              borderRadius: 14,
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "center",
              gap: 8,
              shadowColor: C.success,
              shadowOpacity: 0.25,
              shadowRadius: 12,
              shadowOffset: { width: 0, height: 4 },
              elevation: 6,
            }}
          >
            <CheckCircle size={20} color={C.white} />
            <Text style={{ color: C.white, fontSize: 16, fontWeight: "800" }}>
              Complete Work
            </Text>
            <ChevronRight size={18} color={C.white} strokeWidth={2.5} />
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}