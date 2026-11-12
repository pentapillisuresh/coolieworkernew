import React, { useState } from "react";
import {View,Text,ScrollView,TextInput,TouchableOpacity,Alert,Modal,FlatList,Dimensions,ImageBackground,StatusBar,ActivityIndicator} from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {ArrowLeft,ChevronRight,ShieldCheck,CreditCard,Landmark,Hash,AtSign,ChevronDown,X} from "lucide-react-native";
import useAppStore from "@/store/useAppStore";
import workerService from "@/services/workerService";

const { width, height } = Dimensions.get("window");
const C = {
  navy: "#0D1B2A",
  orange: "#FF6B35",
  white: "#FFFFFF",
  bg: "#F4F6FA",
  text2: "#6B7280",
  border: "#E5E7EB",
};

const INDIAN_BANKS = [
  "State Bank of India",
  "HDFC Bank",
  "ICICI Bank",
  "Axis Bank",
  "Punjab National Bank",
  "Bank of Baroda",
  "Canara Bank",
  "Union Bank of India",
  "Kotak Mahindra Bank",
  "IndusInd Bank",
  "Yes Bank",
  "IDFC First Bank",
  "Federal Bank",
  "RBL Bank",
  "Bandhan Bank",
  "South Indian Bank",
  "Karur Vysya Bank",
  "City Union Bank",
  "Dhanlaxmi Bank",
  "Tamilnad Mercantile Bank",
];

function Input({ label, icon: Icon, required, ...props }) {
  const [focused, setFocused] = useState(false);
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
    </View>
  );
}

export default function BankDetailsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { updateRegistration, completeRegistration, registrationData, setLoading } = useAppStore();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [form, setForm] = useState({
    accountHolderName: registrationData.bank?.accountHolderName || "",
    bankName: registrationData.bank?.bankName || "",
    branchName: registrationData.bank?.branchName || "",
    accountNumber: registrationData.bank?.accountNumber || "",
    ifscCode: registrationData.bank?.ifscCode || "",
    upiId: registrationData.bank?.upiId || "",
  });
  const [showBankPicker, setShowBankPicker] = useState(false);

  const up = (k, v) => setForm((p) => ({ ...p, [k]: v }));
  const isValid =
    form.accountHolderName && form.bankName && form.accountNumber && form.ifscCode;

  const handleSubmit = async () => {
    if (!isValid) {
      Alert.alert(
        "Incomplete",
        "Please fill in Account Name, Bank, Account Number, and IFSC Code.",
      );
      return;
    }

    setIsSubmitting(true);
    setLoading(true);

    try {
      // Save bank details to registration
      updateRegistration({ bank: form });
      
      // Try to save bank details via API if we have a worker ID
      // This might fail if worker isn't created yet, but that's okay
      try {
        await workerService.saveBankDetails({
          accountHolderName: form.accountHolderName,
          bankName: form.bankName,
          branchName: form.branchName,
          accountNumber: form.accountNumber,
          ifscCode: form.ifscCode,
          upiId: form.upiId,
        });
      } catch (apiError) {
        console.log('Bank details API error (will be saved during registration):', apiError);
        // Continue anyway - bank details will be saved during final registration
      }

      // Navigate to review
      router.push("/register/review");
    } catch (error) {
      console.error("Save bank details error:", error);
      Alert.alert("Error", "Failed to save bank details. Please try again.");
    } finally {
      setIsSubmitting(false);
      setLoading(false);
    }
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
                STEP 6 OF 7 — BANK DETAILS
              </Text>
            </View>
            
            <Text style={{ color: C.white, fontSize: 20, fontWeight: "900" }}>
              Payment Setup
            </Text>
            <Text style={{ color: "rgba(255,255,255,0.6)", fontSize: 12, marginTop: 2 }}>
              Link your bank to receive earnings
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
                width: "85%",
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
                  backgroundColor: "#DCFCE7",
                  padding: 12,
                  borderRadius: 12,
                  marginBottom: 16,
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 10,
                  borderWidth: 1,
                  borderColor: "#86EFAC",
                }}
              >
                <ShieldCheck size={18} color="#16A34A" />
                <Text
                  style={{
                    color: "#166534",
                    fontSize: 12,
                    flex: 1,
                    lineHeight: 16,
                    fontWeight: "600",
                  }}
                >
                  Your bank details are secured with 256-bit encryption. Earnings are credited within 24 hrs.
                </Text>
              </View>

              <Input
                label="Account Holder Name"
                icon={CreditCard}
                required
                placeholder="As per bank records"
                value={form.accountHolderName}
                onChangeText={(v) => up("accountHolderName", v)}
              />

              <View style={{ marginBottom: 16 }}>
                <Text
                  style={{
                    color: C.navy,
                    fontSize: 13,
                    fontWeight: "700",
                    marginBottom: 6,
                  }}
                >
                  Bank Name <Text style={{ color: C.orange }}>*</Text>
                </Text>
                <TouchableOpacity
                  onPress={() => setShowBankPicker(true)}
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    backgroundColor: C.white,
                    borderRadius: 12,
                    height: 50,
                    borderWidth: 2,
                    borderColor: form.bankName ? C.orange : C.border,
                    paddingHorizontal: 12,
                    gap: 10,
                  }}
                >
                  <Landmark
                    size={18}
                    color={form.bankName ? C.orange : "#9CA3AF"}
                  />
                  <Text
                    style={{
                      flex: 1,
                      fontSize: 15,
                      color: form.bankName ? C.navy : "#B0B7C3",
                    }}
                  >
                    {form.bankName || "Select Bank"}
                  </Text>
                  <ChevronDown size={18} color="#9CA3AF" />
                </TouchableOpacity>
              </View>

              <Input
                label="Branch Name"
                icon={Hash}
                required
                placeholder="Enter Branch Name"
                value={form.branchName}
                onChangeText={(v) => up("branchName", v)}
              />
              <Input
                label="Account Number"
                icon={Hash}
                required
                placeholder="Enter account number"
                value={form.accountNumber}
                onChangeText={(v) => up("accountNumber", v)}
                keyboardType="number-pad"
              />

              <Input
                label="IFSC Code"
                icon={Hash}
                required
                placeholder="e.g. HDFC0001234"
                value={form.ifscCode}
                onChangeText={(v) => up("ifscCode", v.toUpperCase())}
                autoCapitalize="characters"
              />

              <Input
                label="UPI ID (Optional)"
                icon={AtSign}
                placeholder="yourname@bank"
                value={form.upiId}
                onChangeText={(v) => up("upiId", v)}
                keyboardType="email-address"
                autoCapitalize="none"
              />

              <View
                style={{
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
                    lineHeight: 16,
                    fontWeight: "600",
                  }}
                >
                  💰 Earnings settled every 24 hours. Minimum withdrawal: ₹100.
                </Text>
              </View>
            </ScrollView>
          </View>

          <TouchableOpacity
            onPress={handleSubmit}
            disabled={!isValid || isSubmitting}
            style={{
              backgroundColor: isValid && !isSubmitting ? C.orange : "#D1D5DB",
              height: 48,
              borderRadius: 12,
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "center",
              gap: 6,
              shadowColor: C.orange,
              shadowOpacity: isValid && !isSubmitting ? 0.3 : 0,
              shadowRadius: 10,
              shadowOffset: { width: 0, height: 4 },
              elevation: isValid && !isSubmitting ? 6 : 0,
              marginBottom: insets.bottom + 6,
              opacity: isValid && !isSubmitting ? 1 : 0.6,
            }}
          >
            <Text style={{ color: C.white, fontSize: 15, fontWeight: "700" }}>
              {isSubmitting ? "Saving..." : "Review & Submit"}
            </Text>
            <ChevronRight size={18} color={C.white} strokeWidth={2.5} />
          </TouchableOpacity>
        </View>
      </ImageBackground>

      <Modal visible={showBankPicker} transparent animationType="slide">
        <View
          style={{
            flex: 1,
            justifyContent: "flex-end",
            backgroundColor: "rgba(0,0,0,0.5)",
          }}
        >
          <View
            style={{
              backgroundColor: C.white,
              borderTopLeftRadius: 24,
              borderTopRightRadius: 24,
              maxHeight: "70%",
              padding: 20,
              paddingBottom: 30,
            }}
          >
            <View
              style={{
                flexDirection: "row",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: 16,
              }}
            >
              <Text style={{ color: C.navy, fontSize: 18, fontWeight: "800" }}>
                Select Bank
              </Text>
              <TouchableOpacity
                onPress={() => setShowBankPicker(false)}
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 18,
                  backgroundColor: "#F4F6FA",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <X size={18} color={C.navy} />
              </TouchableOpacity>
            </View>
            <FlatList
              data={INDIAN_BANKS}
              keyExtractor={(item) => item}
              renderItem={({ item }) => (
                <TouchableOpacity
                  onPress={() => {
                    up("bankName", item);
                    setShowBankPicker(false);
                  }}
                  style={{
                    paddingVertical: 14,
                    borderBottomWidth: 1,
                    borderBottomColor: C.border,
                    flexDirection: "row",
                    alignItems: "center",
                    justifyContent: "space-between",
                  }}
                >
                  <Text
                    style={{ color: C.navy, fontSize: 15, fontWeight: "600" }}
                  >
                    {item}
                  </Text>
                  {form.bankName === item && (
                    <View
                      style={{
                        width: 20,
                        height: 20,
                        borderRadius: 10,
                        backgroundColor: C.orange,
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      <Text style={{ color: C.white, fontSize: 12, fontWeight: "900" }}>✓</Text>
                    </View>
                  )}
                </TouchableOpacity>
              )}
            />
          </View>
        </View>
      </Modal>
    </View>
  );
}