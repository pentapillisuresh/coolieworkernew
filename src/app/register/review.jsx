import { useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Alert,
  Dimensions,
  ImageBackground,
  StatusBar,
  ActivityIndicator,
} from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  ArrowLeft,
  ChevronRight,
  Edit2,
  CheckCircle,
  User,
  MapPin,
  Briefcase,
  CreditCard,
  FileText,
} from "lucide-react-native";
import useAppStore from "@/store/useAppStore";
import authService from "@/services/authService";
import workerService from "@/services/workerService";
import documentService from "@/services/documentService";

const { width, height } = Dimensions.get("window");
const C = {
  navy: "#0D1B2A",
  orange: "#FF6B35",
  white: "#FFFFFF",
  bg: "#F4F6FA",
  text2: "#6B7280",
  border: "#E5E7EB",
  success: "#10B981",
};

function Section({ title, icon: Icon, onEdit, children }) {
  return (
    <View
      style={{
        backgroundColor: C.white,
        borderRadius: 16,
        padding: 14,
        marginBottom: 12,
        shadowColor: "#000",
        shadowOpacity: 0.04,
        shadowRadius: 4,
        shadowOffset: { width: 0, height: 2 },
        elevation: 2,
      }}
    >
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          marginBottom: 10,
          paddingBottom: 10,
          borderBottomWidth: 1,
          borderBottomColor: C.border,
        }}
      >
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          <View
            style={{
              width: 30,
              height: 30,
              borderRadius: 8,
              backgroundColor: "#FFF7F4",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Icon size={16} color={C.orange} />
          </View>
          <Text style={{ color: C.navy, fontSize: 14, fontWeight: "800" }}>
            {title}
          </Text>
        </View>
        <TouchableOpacity
          onPress={onEdit}
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: 4,
            backgroundColor: "#EFF6FF",
            paddingHorizontal: 8,
            paddingVertical: 4,
            borderRadius: 16,
          }}
        >
          <Edit2 size={12} color="#3B82F6" />
          <Text style={{ color: "#3B82F6", fontSize: 11, fontWeight: "700" }}>
            Edit
          </Text>
        </TouchableOpacity>
      </View>
      {children}
    </View>
  );
}

function Row({ label, value }) {
  return (
    <View
      style={{
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "flex-start",
        marginBottom: 6,
      }}
    >
      <Text
        style={{ color: C.text2, fontSize: 12, fontWeight: "600", flex: 1 }}
      >
        {label}
      </Text>
      <Text
        style={{
          color: C.navy,
          fontSize: 12,
          fontWeight: "700",
          flex: 1.5,
          textAlign: "right",
        }}
      >
        {value || "—"}
      </Text>
    </View>
  );
}

const EXPERIENCE_OPTIONS = {
  fresher: "Fresher",
  "1_3": "1 – 3 Years",
  "3_5": "3 – 5 Years",
  "5_10": "5 – 10 Years",
  "10_plus": "10+ Years",
};

export default function ReviewScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { registrationData, user, phoneNumber, setAuth, setLoading } = useAppStore();
  const {
    category,
    subcategory,
    selectedSkills,
    isSupervisor,
    details,
    documents,
    experience,
    bank,
    teamMembers,
  } = registrationData;
  const [submitting, setSubmitting] = useState(false);

  const expLabel = EXPERIENCE_OPTIONS[experience] || "—";
  const docCount = Object.values(documents || {}).filter(Boolean).length;
  
  // For construction supervisor
  const teamMembersList = isSupervisor ? teamMembers || [] : [];

  const handleSubmit = async () => {
    setSubmitting(true);
    setLoading(true);

    try {
      // 1. Register the user with OTP flow
      // First, check if user already exists
      let userData;
      
      try {
        // Try to login first (if user exists)
        const loginResponse = await authService.login(phoneNumber, "temp123");
        userData = loginResponse.user;
      } catch (loginError) {
        // User doesn't exist, create new user via OTP verification
        // Note: This would normally be done during OTP verification
        // For registration completion, we'll use the stored user data
        console.log("User needs to be created during registration");
      }

      // 2. Register as worker
      const workerData = {
        profession: category?.name || "General",
        experience: registrationData.experienceYears || 0,
        description: `Specialized in ${subcategory?.map(s => s.name).join(", ") || category?.name || ""}`,
      };

      let worker;
      try {
        worker = await workerService.registerWorker(workerData);
      } catch (workerError) {
        console.log("Worker registration error:", workerError);
        // If worker already exists, try to get profile
        try {
          worker = await workerService.getMyProfile();
        } catch (getError) {
          console.log("Could not get worker profile:", getError);
        }
      }

      // 3. Upload documents if any
      if (documents && Object.keys(documents).length > 0) {
        for (const [docId, docData] of Object.entries(documents)) {
          if (docData && docData.filePath) {
            // Documents were already uploaded during document screen
            console.log(`Document ${docId} already uploaded:`, docData);
          }
        }
      }

      // 4. Save bank details
      if (bank && bank.accountNumber) {
        try {
          await workerService.saveBankDetails({
            accountHolderName: bank.accountHolderName,
            bankName: bank.bankName,
            accountNumber: bank.accountNumber,
            ifscCode: bank.ifscCode,
            upiId: bank.upiId || "",
          });
        } catch (bankError) {
          console.log("Bank details save error:", bankError);
          // Continue anyway - bank details can be added later
        }
      }

      // 5. Update registration completion
      // Set user as authenticated (will redirect to pending approval)
      if (user) {
        setAuth(user.id, user);
      }

      // Navigate to pending verification
      router.replace("/register/pending");
      
    } catch (error) {
      console.error("Registration submission error:", error);
      Alert.alert(
        "Registration Error",
        error.error || "Failed to complete registration. Please try again."
      );
    } finally {
      setSubmitting(false);
      setLoading(false);
    }
  };

  // Display subcategory names
  const subcategoryNames = subcategory?.map(s => s.name).join(", ") || "—";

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
                STEP 7 OF 7 — REVIEW
              </Text>
            </View>
            
            <Text style={{ color: C.white, fontSize: 20, fontWeight: "900" }}>
              Review & Submit
            </Text>
            <Text style={{ color: "rgba(255,255,255,0.6)", fontSize: 12, marginTop: 2 }}>
              Verify your details before submitting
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
                width: "100%",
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
            <ScrollView 
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ paddingBottom: 10 }}
            >
              <View
                style={{
                  backgroundColor: C.orange,
                  borderRadius: 16,
                  padding: 14,
                  marginBottom: 14,
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 12,
                }}
              >
                <View
                  style={{
                    width: 54,
                    height: 54,
                    borderRadius: 16,
                    backgroundColor: 'rgba(255,255,255,0.2)',
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <Text style={{ fontSize: 28 }}>{category?.emoji || "👷"}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ color: C.white, fontSize: 16, fontWeight: "900" }}>
                    {details?.fullName || "Your Name"}
                  </Text>
                  <Text
                    style={{
                      color: C.white,
                      fontSize: 13,
                      fontWeight: "700",
                      marginTop: 1,
                      opacity: 0.9,
                    }}
                  >
                    {category?.name} • {subcategoryNames}
                  </Text>
                  <View
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      gap: 6,
                      marginTop: 2,
                    }}
                  >
                    <View
                      style={{
                        width: 6,
                        height: 6,
                        borderRadius: 3,
                        backgroundColor: C.white,
                      }}
                    />
                    <Text style={{ color: 'rgba(255,255,255,0.8)', fontSize: 11 }}>
                      Ready for verification
                    </Text>
                  </View>
                </View>
              </View>

              <Section
                title="Personal Details"
                icon={User}
                onEdit={() => router.push("/register/details")}
              >
                <Row label="Full Name" value={details?.fullName} />
                <Row label="Date of Birth" value={details?.dob} />
                <Row
                  label="Gender"
                  value={
                    details?.gender
                      ? details.gender.charAt(0).toUpperCase() +
                        details.gender.slice(1)
                      : "—"
                  }
                />
                <Row label="City" value={details?.city} />
                <Row label="Address" value={details?.address} />
                <Row label="Pincode" value={details?.pincode} />
              </Section>

              <Section
                title="Work Profile"
                icon={Briefcase}
                onEdit={() => router.push("/register/subcategory")}
              >
                <Row label="Category" value={category?.name} />
                <Row label="Subcategory" value={subcategoryNames} />
                {isSupervisor && <Row label="Role" value="Supervisor" />}
                {selectedSkills?.length > 0 && (
                  <Row
                    label="Skills"
                    value={selectedSkills.map((s) => s.name).join(", ")}
                  />
                )}
                {isSupervisor && teamMembersList.length > 0 && (
                  <Row
                    label="Team Members"
                    value={teamMembersList.map(m => m.name).join(", ")}
                  />
                )}
                <Row label="Experience" value={expLabel} />
              </Section>

              <Section
                title="Documents"
                icon={FileText}
                onEdit={() => router.push("/register/documents")}
              >
                <Row
                  label="Documents Uploaded"
                  value={`${docCount} file${docCount !== 1 ? "s" : ""}`}
                />
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    gap: 6,
                    marginTop: 4,
                  }}
                >
                  <CheckCircle size={14} color={C.success} />
                  <Text
                    style={{ color: C.success, fontSize: 12, fontWeight: "600" }}
                  >
                    Verification pending after submission
                  </Text>
                </View>
              </Section>

              <Section
                title="Bank Details"
                icon={CreditCard}
                onEdit={() => router.push("/register/bank")}
              >
                <Row label="Account Name" value={bank?.accountHolderName} />
                <Row label="Bank" value={bank?.bankName} />
                <Row
                  label="Account No."
                  value={
                    bank?.accountNumber
                      ? "••••" + bank.accountNumber.slice(-4)
                      : "—"
                  }
                />
                <Row label="IFSC" value={bank?.ifscCode} />
                {bank?.upiId && <Row label="UPI ID" value={bank.upiId} />}
              </Section>

              <View
                style={{
                  backgroundColor: "#DCFCE7",
                  padding: 12,
                  borderRadius: 12,
                  borderWidth: 1,
                  borderColor: "#86EFAC",
                  flexDirection: "row",
                  alignItems: "flex-start",
                  gap: 8,
                }}
              >
                <CheckCircle size={16} color={C.success} style={{ marginTop: 1 }} />
                <Text
                  style={{
                    color: "#166534",
                    fontSize: 12,
                    lineHeight: 17,
                    flex: 1,
                    fontWeight: "600",
                  }}
                >
                  By submitting, you confirm that all information is accurate and
                  agree to Kooli's Worker Terms of Service.
                </Text>
              </View>
            </ScrollView>
          </View>

          <TouchableOpacity
            onPress={handleSubmit}
            disabled={submitting}
            style={{
              backgroundColor: submitting ? "#9CA3AF" : C.orange,
              height: 48,
              borderRadius: 12,
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "center",
              gap: 6,
              shadowColor: C.orange,
              shadowOpacity: submitting ? 0 : 0.3,
              shadowRadius: 10,
              shadowOffset: { width: 0, height: 4 },
              elevation: submitting ? 0 : 6,
              marginBottom: insets.bottom + 6,
            }}
          >
            {submitting ? (
              <ActivityIndicator color={C.white} size="small" />
            ) : (
              <>
                <Text style={{ color: C.white, fontSize: 15, fontWeight: "700" }}>
                  Submit Application
                </Text>
                <ChevronRight size={18} color={C.white} strokeWidth={2.5} />
              </>
            )}
          </TouchableOpacity>
        </View>
      </ImageBackground>
    </View>
  );
}