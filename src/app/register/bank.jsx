import React, { useRef, useState } from "react";

import {
  View,
  Text,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Alert,
  Modal,
  FlatList,
  StatusBar,
  StyleSheet,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  useWindowDimensions,
} from "react-native";

import { useRouter } from "expo-router";

import { useSafeAreaInsets } from "react-native-safe-area-context";

import {
  ArrowLeft,
  ArrowRight,
  ShieldCheck,
  CreditCard,
  Landmark,
  Hash,
  AtSign,
  ChevronDown,
  X,
  Check,
  User,
  MapPin,
} from "lucide-react-native";

import useAppStore from "@/store/useAppStore";

import workerService from "@/services/workerService";

// Premium theme colors
const orange = "#FF793F";
const ink = "#29231F";
const paper = "#FCF9F4";
const muted = "#70645B";
const line = "#E9E0D5";
const peach = "#FFF0E6";

// Existing Indian bank list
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

// Reusable input component
function Input({
  label,
  icon: Icon,
  required,
  reveal,
  ...props
}) {
  const [focused, setFocused] = useState(false);

  const position = useRef(0);

  return (
    <View
      style={s.group}
      onLayout={(e) => {
        position.current =
          e.nativeEvent.layout.y;
      }}
    >
      {/* Input label */}
      <Text style={s.label}>
        {label}

        {required && (
          <Text style={s.star}> *</Text>
        )}
      </Text>

      {/* Input container */}
      <View
        style={[
          s.field,
          focused && s.focus,
        ]}
      >
        <Icon
          size={19}
          color={focused ? orange : muted}
        />

        <TextInput
          {...props}
          style={s.input}
          placeholderTextColor="#857B72"
          onFocus={() => {
            setFocused(true);

            reveal(position.current);
          }}
          onBlur={() => {
            setFocused(false);

            reveal(null);
          }}
        />
      </View>
    </View>
  );
}

export default function BankDetailsScreen() {
  const router = useRouter();

  const insets = useSafeAreaInsets();

  const {
    updateRegistration,
    completeRegistration,
    registrationData,
    setLoading,
  } = useAppStore();

  const [isSubmitting, setIsSubmitting] =
    useState(false);

  // Existing form state
  const [form, setForm] = useState({
    accountHolderName:
      registrationData.bank
        ?.accountHolderName || "",

    bankName:
      registrationData.bank?.bankName || "",

    branchName:
      registrationData.bank?.branchName || "",

    accountNumber:
      registrationData.bank?.accountNumber ||
      "",

    ifscCode:
      registrationData.bank?.ifscCode || "",

    upiId:
      registrationData.bank?.upiId || "",
  });

  const [
    showBankPicker,
    setShowBankPicker,
  ] = useState(false);

  // Existing update logic
  const up = (k, v) =>
    setForm((p) => ({
      ...p,
      [k]: v,
    }));

  // Existing validation
  const isValid =
    form.accountHolderName &&
    form.bankName &&
    form.accountNumber &&
    form.ifscCode;

  // Existing submission logic
  const handleSubmit = async () => {
    if (!isValid) {
      Alert.alert(
        "Incomplete",
        "Please fill in Account Name, Bank, Account Number, and IFSC Code."
      );

      return;
    }

    setIsSubmitting(true);

    setLoading(true);

    try {
      // Save bank details to registration
      updateRegistration({
        bank: form,
      });

      // Existing bank details API
      try {
        await workerService.saveBankDetails({
          accountHolderName:
            form.accountHolderName,

          bankName: form.bankName,

          branchName: form.branchName,

          accountNumber: form.accountNumber,

          ifscCode: form.ifscCode,

          upiId: form.upiId,
        });
      } catch (apiError) {
        console.log(
          "Bank details API error (will be saved during registration):",
          apiError
        );

        // Preserve existing behavior
      }

      // Navigate to review
      router.push("/register/review");
    } catch (error) {
      console.error(
        "Save bank details error:",
        error
      );

      Alert.alert(
        "Error",
        "Failed to save bank details. Please try again."
      );
    } finally {
      setIsSubmitting(false);

      setLoading(false);
    }
  };

  // Keyboard and scrolling
  const scroll = useRef(null);

  const activeY = useRef(null);

  const { height } = useWindowDimensions();

  const reveal = (y) => {
    activeY.current = y;

    if (y !== null) {
      scroll.current?.scrollTo({
        y: Math.max(0, y - 16),
        animated: true,
      });
    }
  };

  const closePicker = () => {
    setShowBankPicker(false);
  };

  return (
    <KeyboardAvoidingView
      style={s.screen}
      behavior={
        Platform.OS === "ios"
          ? "padding"
          : "height"
      }
    >
      <StatusBar
        barStyle="dark-content"
        backgroundColor={paper}
      />

      <View
        style={[
          s.page,
          {
            paddingTop: insets.top,
            paddingLeft: insets.left + 18,
            paddingRight: insets.right + 18,
          },
        ]}
      >
        {/* Header */}
        <View style={s.header}>
          <TouchableOpacity
            style={s.round}
            onPress={() => router.back()}
            accessibilityLabel="Go back"
          >
            <ArrowLeft
              size={21}
              color={ink}
            />
          </TouchableOpacity>

          <Text style={[s.bold, s.flex]}>
            Worker registration
          </Text>

          <Text style={s.step}>
            6 of 7
          </Text>
        </View>

        {/* Progress bar */}
        <View style={s.progress}>
          {Array.from(
            { length: 7 },
            (_, i) => (
              <View
                key={i}
                style={[
                  s.segment,
                  i < 6 && s.filled,
                ]}
              />
            )
          )}
        </View>

        {/* Scrollable form */}
        <ScrollView
          ref={scroll}
          style={s.flex}
          contentContainerStyle={s.content}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          onLayout={() =>
            reveal(activeY.current)
          }
        >
          {/* Heading */}
          <Text style={s.title}>
            Bank details
          </Text>

          <Text style={s.subtitle}>
            Choose where to receive your earnings.
          </Text>

          {/* Information banner */}
          <View style={s.banner}>
            <View style={s.icon}>
              <ShieldCheck
                size={24}
                color={ink}
              />
            </View>

            <Text style={[s.flex, s.hint]}>
              Check that your name and account
              number match your bank records.
            </Text>
          </View>

          {/* Account holder name */}
          <Input
            label="Account holder name"
            icon={User}
            required
            reveal={reveal}
            placeholder="As per bank records"
            value={form.accountHolderName}
            onChangeText={(v) =>
              up("accountHolderName", v)
            }
          />

          {/* Bank selection */}
          <View style={s.group}>
            <Text style={s.label}>
              Bank name
              <Text style={s.star}> *</Text>
            </Text>

            <TouchableOpacity
              style={s.field}
              accessibilityRole="button"
              onPress={() => {
                Keyboard.dismiss();

                setShowBankPicker(true);
              }}
            >
              <Landmark
                size={19}
                color={
                  form.bankName
                    ? orange
                    : muted
                }
              />

              <Text
                style={[
                  s.bank,
                  !form.bankName &&
                    s.placeholder,
                ]}
              >
                {form.bankName ||
                  "Select your bank"}
              </Text>

              <ChevronDown
                size={19}
                color={muted}
              />
            </TouchableOpacity>
          </View>

          {/* Branch name */}
          <Input
            label="Branch name"
            icon={MapPin}
            required
            reveal={reveal}
            placeholder="Enter branch name"
            value={form.branchName}
            onChangeText={(v) =>
              up("branchName", v)
            }
          />

          {/* Account number */}
          <Input
            label="Account number"
            icon={CreditCard}
            required
            reveal={reveal}
            placeholder="Enter account number"
            value={form.accountNumber}
            onChangeText={(v) =>
              up("accountNumber", v)
            }
            keyboardType="number-pad"
          />

          {/* IFSC code */}
          <Input
            label="IFSC code"
            icon={Hash}
            required
            reveal={reveal}
            placeholder="e.g. HDFC0001234"
            value={form.ifscCode}
            onChangeText={(v) =>
              up("ifscCode", v.toUpperCase())
            }
            autoCapitalize="characters"
          />

          {/* UPI ID */}
          <Input
            label="UPI ID (optional)"
            icon={AtSign}
            reveal={reveal}
            placeholder="yourname@bank"
            value={form.upiId}
            onChangeText={(v) =>
              up("upiId", v)
            }
            keyboardType="email-address"
            autoCapitalize="none"
          />

          {/* Existing earnings information */}
          <Text style={s.note}>
            Earnings settle every 24 hours.
            Minimum withdrawal is ₹100.
          </Text>
        </ScrollView>

        {/* Fixed bottom button */}
        <View
          style={[
            s.footer,
            {
              paddingBottom: Math.max(
                insets.bottom,
                12
              ),
            },
          ]}
        >
          <TouchableOpacity
            onPress={handleSubmit}
            disabled={!isValid || isSubmitting}
            accessibilityRole="button"
            activeOpacity={0.85}
            style={[
              s.button,
              (!isValid || isSubmitting) &&
                s.disabled,
            ]}
          >
            <Text style={s.bold}>
              {isSubmitting
                ? "Saving..."
                : "Review & Submit"}
            </Text>

            <ArrowRight
              size={20}
              color={ink}
            />
          </TouchableOpacity>
        </View>
      </View>

      {/* Bank selection bottom sheet */}
      <Modal
        transparent
        visible={showBankPicker}
        animationType="slide"
        onRequestClose={closePicker}
      >
        <View style={s.overlay}>
          <View
            style={[
              s.sheet,
              {
                height: height * 0.76,
                paddingBottom: Math.max(
                  insets.bottom,
                  12
                ),
              },
            ]}
          >
            {/* Bottom sheet handle */}
            <View style={s.grip} />

            {/* Bottom sheet header */}
            <View style={s.header}>
              <Text
                style={[
                  s.sheetTitle,
                  s.flex,
                ]}
              >
                Select your bank
              </Text>

              <TouchableOpacity
                onPress={closePicker}
                style={s.round}
                accessibilityLabel="Close bank list"
              >
                <X size={20} color={ink} />
              </TouchableOpacity>
            </View>

            {/* Bank list */}
            <FlatList
              data={INDIAN_BANKS}
              extraData={form.bankName}
              keyExtractor={(item) => item}
              renderItem={({ item }) => (
                <TouchableOpacity
                  accessibilityRole="radio"
                  accessibilityState={{
                    checked:
                      form.bankName === item,
                  }}
                  onPress={() => {
                    up("bankName", item);

                    setShowBankPicker(false);
                  }}
                  style={[
                    s.bankRow,
                    form.bankName === item &&
                      s.chosen,
                  ]}
                >
                  <Landmark
                    size={18}
                    color={ink}
                  />

                  <Text style={s.bank}>
                    {item}
                  </Text>

                  {/* Selected bank */}
                  {form.bankName === item && (
                    <View style={s.tick}>
                      <Check
                        size={15}
                        color={ink}
                        strokeWidth={3}
                      />
                    </View>
                  )}
                </TouchableOpacity>
              )}
            />
          </View>
        </View>
      </Modal>
    </KeyboardAvoidingView>
  );
}

// Shared alignment
const centered = {
  alignItems: "center",
  justifyContent: "center",
};

// Premium styles
const s = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: paper,
  },

  page: {
    flex: 1,
    width: "100%",
    maxWidth: 620,
    alignSelf: "center",
  },

  flex: {
    flex: 1,
  },

  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 10,
  },

  round: {
    ...centered,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: line,
  },

  bold: {
    color: ink,
    fontSize: 16,
    fontWeight: "700",
    flexShrink: 1,
  },

  step: {
    color: ink,
    fontSize: 13,
    fontWeight: "700",
    backgroundColor: peach,
    paddingVertical: 7,
    paddingHorizontal: 12,
    borderRadius: 18,
  },

  progress: {
    flexDirection: "row",
    gap: 5,
    marginBottom: 4,
  },

  segment: {
    flex: 1,
    height: 4,
    backgroundColor: line,
    borderRadius: 3,
  },

  filled: {
    backgroundColor: orange,
  },

  content: {
    paddingTop: 20,
    paddingBottom: 24,
  },

  title: {
    color: ink,
    fontSize: 29,
    fontWeight: "800",
    letterSpacing: -0.8,
  },

  subtitle: {
    color: muted,
    fontSize: 14,
    lineHeight: 21,
    marginTop: 5,
  },

  banner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 14,
    borderRadius: 18,
    backgroundColor: peach,
    marginVertical: 20,
  },

  icon: {
    ...centered,
    backgroundColor: orange,
    width: 42,
    height: 42,
    borderRadius: 21,
  },

  hint: {
    fontSize: 13,
    lineHeight: 19,
    color: ink,
    fontWeight: "500",
  },

  group: {
    marginBottom: 17,
  },

  label: {
    fontSize: 14,
    fontWeight: "600",
    color: ink,
    marginBottom: 7,
  },

  star: {
    color: orange,
  },

  field: {
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
    minHeight: 54,
    paddingHorizontal: 15,
    backgroundColor: "#FFFFFF",
    borderWidth: 1.5,
    borderColor: line,
    borderRadius: 16,
  },

  focus: {
    borderColor: orange,
  },

  input: {
    flex: 1,
    fontSize: 16,
    color: ink,
    paddingVertical: 13,
    paddingHorizontal: 0,
  },

  bank: {
    flex: 1,
    fontSize: 15,
    fontWeight: "500",
    color: ink,
    paddingVertical: 10,
  },

  placeholder: {
    color: "#857B72",
  },

  note: {
    color: muted,
    fontSize: 13,
    lineHeight: 20,
  },

  footer: {
    paddingTop: 10,
    borderTopWidth: 1,
    borderColor: line,
  },

  button: {
    ...centered,
    flexDirection: "row",
    minHeight: 54,
    gap: 9,
    borderRadius: 28,
    padding: 12,
    backgroundColor: orange,
  },

  disabled: {
    backgroundColor: "#EEE7DD",
  },

  overlay: {
    flex: 1,
    justifyContent: "flex-end",
    backgroundColor: "rgba(37,29,23,0.45)",
  },

  sheet: {
    backgroundColor: paper,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 18,
    paddingTop: 10,
    width: "100%",
    maxWidth: 620,
    alignSelf: "center",
  },

  grip: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: line,
    alignSelf: "center",
  },

  sheetTitle: {
    fontSize: 21,
    fontWeight: "800",
    color: ink,
  },

  bankRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    minHeight: 56,
    paddingHorizontal: 12,
    borderRadius: 14,
  },

  chosen: {
    backgroundColor: peach,
  },

  tick: {
    ...centered,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: orange,
  },
});