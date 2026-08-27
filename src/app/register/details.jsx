import React, { useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Alert,
  Dimensions,
  ImageBackground,
  StatusBar,
  Image,
} from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as ImagePicker from 'expo-image-picker';
import {
  ArrowLeft,
  ChevronRight,
  User,
  Calendar,
  MapPin,
  Building,
  Hash,
  Camera,
} from "lucide-react-native";
import useAppStore from "@/store/useAppStore";
import { uploadService } from "@/services/uploadService";

const { width, height } = Dimensions.get("window");
const C = {
  white: "#FFFFFF",
  orange: "#FF6B35",
  navy: "#0D1B2A",
  bg: "#F4F6FA",
  card: "#FFFFFF",
  text2: "#6B7280",
  border: "#E5E7EB",
};

function FormField({ label, icon: Icon, required, children }) {
  return (
    <View style={{ marginBottom: 16 }}>
      <Text
        style={{
          color: C.navy,
          fontSize: 13,
          fontWeight: "700",
          marginBottom: 6,
        }}
      >
        {label}
        {required && <Text style={{ color: C.orange }}> *</Text>}
      </Text>
      {children}
    </View>
  );
}

function Input({ icon: Icon, ...props }) {
  const [focused, setFocused] = useState(false);
  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        backgroundColor: C.white,
        borderRadius: 12,
        height: 50,
        borderWidth: 2,
        borderColor: focused ? C.orange : C.border,
        paddingHorizontal: 12,
        gap: 10,
      }}
    >
      {Icon && <Icon size={18} color={focused ? C.orange : "#9CA3AF"} />}
      <TextInput
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        style={{ flex: 1, fontSize: 15, color: C.navy }}
        placeholderTextColor="#B0B7C3"
        {...props}
      />
    </View>
  );
}

const GENDERS = [
  { id: "male", label: "Male", emoji: "👨" },
  { id: "female", label: "Female", emoji: "👩" },
  { id: "other", label: "Other", emoji: "🧑" },
];

export default function PersonalDetailsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { updateRegistration, registrationData, setLoading } = useAppStore();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [form, setForm] = useState({
    fullName: registrationData?.details?.fullName || "",
    dob: registrationData?.details?.dob || "",
    gender: registrationData?.details?.gender || "",
    address: registrationData?.details?.address || "",
    city: registrationData?.details?.city || "",
    state: registrationData?.details?.state || "",
    pincode: registrationData?.details?.pincode || "",
  });
  const [profilePhoto, setProfilePhoto] = useState(
    registrationData?.details?.profilePhoto || null
  );
  const [uploading, setUploading] = useState(false);

  const up = (k, v) => setForm((p) => ({ ...p, [k]: v }));

  const isValid =
    form.fullName && form.dob && form.gender && form.address && form.city;

  const pickImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission Denied', 'Sorry, we need camera roll permissions to upload photo.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });

    if (!result.canceled) {
      setProfilePhoto(result.assets[0].uri);
      // Upload the photo immediately
      await uploadPhoto(result.assets[0]);
    }
  };

  const takePhoto = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission Denied', 'Sorry, we need camera permissions to take photo.');
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });

    if (!result.canceled) {
      setProfilePhoto(result.assets[0].uri);
      await uploadPhoto(result.assets[0]);
    }
  };

  const uploadPhoto = async (asset) => {
    setUploading(true);
    try {
      const response = await uploadService.uploadSingle(asset);
      if (response.success && response.data) {
        setProfilePhoto(response.data.fullUrl);
        up('profilePhoto', response.data.fullUrl);
      }
    } catch (error) {
      console.error('Upload photo error:', error);
      Alert.alert('Error', 'Failed to upload photo. Please try again.');
    } finally {
      setUploading(false);
    }
  };

  const showImageOptions = () => {
    Alert.alert(
      'Upload Photo',
      'Choose an option',
      [
        { text: 'Take Photo', onPress: takePhoto },
        { text: 'Choose from Gallery', onPress: pickImage },
        { text: 'Cancel', style: 'cancel' },
      ],
      { cancelable: true }
    );
  };

  const handleNext = async () => {
    if (!isValid) {
      Alert.alert("Required Fields", "Please fill in all required fields.");
      return;
    }

    setIsSubmitting(true);
    try {
      // Update registration data
      updateRegistration({ 
        details: { 
          ...form,
          profilePhoto: profilePhoto,
        } 
      });
      
      // If we have a profile photo URL, we're good
      router.push("/register/documents");
    } catch (error) {
      console.error("Save details error:", error);
      Alert.alert("Error", "Failed to save details. Please try again.");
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
          width: width,
          height: height,
        }}
        resizeMode="cover"
      >
        {/* Dark Overlay */}
        <View style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(13, 27, 42, 0.6)',
        }} />

        {/* Content Container */}
        <View
          style={{
            flex: 1,
            paddingTop: insets.top + 20,
            paddingHorizontal: 16,
          }}
        >
          {/* Back Button */}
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

          {/* Header */}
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
                STEP 3 OF 7 — PERSONAL DETAILS
              </Text>
            </View>
            
            <Text style={{ color: C.white, fontSize: 20, fontWeight: "900" }}>
              About You
            </Text>
            <Text style={{ color: "rgba(255,255,255,0.6)", fontSize: 12, marginTop: 2 }}>
              Fill in your personal information
            </Text>
          </View>

          {/* Progress Bar */}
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
                width: "42%",
                backgroundColor: C.orange,
                borderRadius: 2,
              }}
            />
          </View>

          {/* Main Card */}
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
            <ScrollView 
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ paddingBottom: 10 }}
            >
              {/* Profile photo */}
              <TouchableOpacity
                onPress={showImageOptions}
                disabled={uploading}
                style={{ alignItems: "center", marginBottom: 16 }}
              >
                <View
                  style={{
                    width: 80,
                    height: 80,
                    borderRadius: 40,
                    backgroundColor: profilePhoto ? 'transparent' : "#E5E7EB",
                    alignItems: "center",
                    justifyContent: "center",
                    borderWidth: 3,
                    borderColor: profilePhoto ? C.orange : C.border,
                    shadowColor: profilePhoto ? C.orange : "#000",
                    shadowOpacity: 0.2,
                    shadowRadius: 10,
                    shadowOffset: { width: 0, height: 4 },
                    elevation: 6,
                    overflow: 'hidden',
                  }}
                >
                  {profilePhoto ? (
                    <Image
                      source={{ uri: profilePhoto }}
                      style={{
                        width: 80,
                        height: 80,
                        borderRadius: 40,
                      }}
                    />
                  ) : (
                    <Camera size={28} color="#9CA3AF" />
                  )}
                </View>
                <View
                  style={{
                    backgroundColor: C.orange,
                    paddingHorizontal: 12,
                    paddingVertical: 4,
                    borderRadius: 20,
                    marginTop: -10,
                    shadowColor: C.orange,
                    shadowOpacity: 0.4,
                    shadowRadius: 8,
                    shadowOffset: { width: 0, height: 4 },
                    elevation: 6,
                  }}
                >
                  <Text style={{ color: C.white, fontSize: 10, fontWeight: "800" }}>
                    {uploading ? "Uploading..." : profilePhoto ? "✓ Photo Uploaded" : "Upload Photo"}
                  </Text>
                </View>
              </TouchableOpacity>

              <FormField label="Full Name" required>
                <Input
                  icon={User}
                  placeholder="As per Aadhaar / ID"
                  value={form.fullName}
                  onChangeText={(v) => up("fullName", v)}
                />
              </FormField>

              <FormField label="Date of Birth" required>
                <Input
                  icon={Calendar}
                  placeholder="DD / MM / YYYY"
                  value={form.dob}
                  onChangeText={(v) => up("dob", v)}
                  keyboardType="number-pad"
                />
              </FormField>

              <FormField label="Gender" required>
                <View style={{ flexDirection: "row", gap: 8 }}>
                  {GENDERS.map((g) => (
                    <TouchableOpacity
                      key={g.id}
                      onPress={() => up("gender", g.id)}
                      style={{
                        flex: 1,
                        backgroundColor: form.gender === g.id ? C.orange : C.white,
                        borderRadius: 12,
                        paddingVertical: 10,
                        alignItems: "center",
                        borderWidth: 2,
                        borderColor: form.gender === g.id ? C.orange : C.border,
                      }}
                    >
                      <Text style={{ fontSize: 18 }}>{g.emoji}</Text>
                      <Text
                        style={{
                          color: form.gender === g.id ? C.white : C.navy,
                          fontSize: 11,
                          fontWeight: "700",
                          marginTop: 2,
                        }}
                      >
                        {g.label}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </FormField>

              <FormField label="Current Address" required>
                <Input
                  icon={MapPin}
                  placeholder="House no., Street, Area"
                  value={form.address}
                  onChangeText={(v) => up("address", v)}
                />
              </FormField>

              <View style={{ flexDirection: "row", gap: 10 }}>
                <View style={{ flex: 1 }}>
                  <FormField label="City" required>
                    <Input
                      icon={Building}
                      placeholder="City"
                      value={form.city}
                      onChangeText={(v) => up("city", v)}
                    />
                  </FormField>
                </View>
                <View style={{ flex: 1 }}>
                  <FormField label="State">
                    <Input
                      placeholder="State"
                      value={form.state}
                      onChangeText={(v) => up("state", v)}
                    />
                  </FormField>
                </View>
              </View>

              <FormField label="Pincode">
                <Input
                  icon={Hash}
                  placeholder="6-digit pincode"
                  value={form.pincode}
                  onChangeText={(v) => up("pincode", v)}
                  keyboardType="number-pad"
                  maxLength={6}
                />
              </FormField>
            </ScrollView>
          </View>

          {/* Continue Button */}
          <TouchableOpacity
            onPress={handleNext}
            disabled={!isValid || isSubmitting || uploading}
            style={{
              backgroundColor: isValid && !isSubmitting && !uploading ? C.orange : "#D1D5DB",
              height: 48,
              borderRadius: 12,
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "center",
              gap: 6,
              shadowColor: C.orange,
              shadowOpacity: isValid && !isSubmitting && !uploading ? 0.3 : 0,
              shadowRadius: 10,
              shadowOffset: { width: 0, height: 4 },
              elevation: isValid && !isSubmitting && !uploading ? 6 : 0,
              marginBottom: insets.bottom + 6,
              opacity: isValid && !isSubmitting && !uploading ? 1 : 0.6,
            }}
          >
            <Text style={{ color: C.white, fontSize: 15, fontWeight: "700" }}>
              {isSubmitting ? "Saving..." : "Next: Documents"}
            </Text>
            <ChevronRight size={18} color={C.white} strokeWidth={2.5} />
          </TouchableOpacity>
        </View>
      </ImageBackground>
    </View>
  );
}