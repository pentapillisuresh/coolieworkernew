import { useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Alert,
  StatusBar,
  ActivityIndicator,
  StyleSheet,
  useWindowDimensions,
} from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  ArrowLeft,
  ChevronRight,
  Edit2,
  CheckCircle,
  Clock,
  User,
  Briefcase,
  CreditCard,
  FileText,
} from "lucide-react-native";
import useAppStore from "@/store/useAppStore";
import authService from "@/services/authService";
import workerService from "@/services/workerService";
import documentService from "@/services/documentService";

const C = {
  navy: "#102137",
  orange: "#FF793F",
  peach: "#FFF0E6",
  white: "#FFFFFF",
  text: "#586B82",
  border: "#E1E8F0",
  green: "#137050",
};

function Section({ title, icon: Icon, onEdit, children }) {
  return (
    <View style={styles.card}>
      <View style={styles.sectionHeader}>
        <View style={styles.icon}>
          <Icon size={19} color="#A53F14" />
        </View>

        <Text accessibilityRole="header" style={styles.sectionTitle}>
          {title}
        </Text>

        <TouchableOpacity
          onPress={onEdit}
          accessibilityRole="button"
          accessibilityLabel={`Edit ${title}`}
          activeOpacity={0.7}
          style={styles.edit}
        >
          <Edit2 size={14} color="#9D390C" />
          <Text style={styles.editText}>Edit</Text>
        </TouchableOpacity>
      </View>
      <View style={styles.fields}>{children}</View>
    </View>
  );
}

// Keep long addresses and large text readable on narrow screens.
function Row({ label, value }) {
  const { width, fontScale } = useWindowDimensions();
  const stacked = width < 360 || fontScale > 1.15 || String(value || "").length > 28;

  return (
    <View accessible style={stacked ? styles.stack : styles.row}>
      <Text style={[styles.label, !stacked && styles.labelColumn]}>
        {label}
      </Text>
      <Text style={[styles.value, !stacked && styles.valueColumn]}>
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
  const { registrationData, setAuth, setLoading } = useAppStore();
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
      const user = await authService.getStoredUser();

      const worker = await authService.getStoredWorker();

      const token = await authService.getStoredToken();

      setAuth(token, user, worker);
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
    <View
      style={[
        styles.screen,
        {
          paddingTop: insets.top,
          paddingLeft: insets.left,
          paddingRight: insets.right,
        },
      ]}
    >
      <StatusBar barStyle="dark-content" backgroundColor={C.white} />

      <View style={styles.page}>
        {/* Registration navigation */}
        <View style={styles.header}>
          <TouchableOpacity
            onPress={() => router.back()}
            style={styles.back}
            accessibilityRole="button"
            accessibilityLabel="Go back"
          >
            <ArrowLeft size={21} color={C.navy} />
          </TouchableOpacity>

          <Text style={styles.headerTitle}>Worker registration</Text>
          <Text style={styles.step}>7 of 7</Text>
        </View>

        <View
          style={styles.steps}
          accessible
          accessibilityLabel="Registration step 7 of 7"
        >
          {Array.from({ length: 7 }, (_, index) => (
            <View
              key={index}
              style={[
                styles.segment,
                styles.filled,
              ]}
            />
          ))}
        </View>

        <ScrollView
          style={styles.flex}
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.heading}>

            <Text style={styles.title}>Review your application</Text>
            <Text style={styles.subtitle}>
              Check your details and tap Edit to make changes.
            </Text>
          </View>

          {/* Worker summary */}
          <View style={styles.summary}>
            <View style={styles.avatar}>
              <Text style={styles.emoji} numberOfLines={1} adjustsFontSizeToFit>
                {category?.emoji || "👷"}
              </Text>
            </View>

            <View style={styles.flex}>
              <Text style={styles.name}>
                {details?.fullName || "Your Name"}
              </Text>
              <Text style={styles.profession}>
                {category?.name} • {subcategoryNames}
              </Text>
              <View style={styles.status}>
                <View style={styles.dot} />
                <Text style={styles.statusText}>Ready for verification</Text>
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
            <View style={styles.pending}>
              <Clock size={16} color="#925313" />
              <Text style={styles.pendingText}>
                Verification pending after submission.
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

          <View style={styles.terms}>
            <CheckCircle size={18} color={C.green} />
            <Text style={styles.termsText}>
              By submitting, you confirm that all information is accurate and
              agree to Coolie's Worker Terms of Service.
            </Text>
          </View>
        </ScrollView>

        {/* Submit stays visible below the scrollable review. */}
        <View
          style={[
            styles.footer,
            { paddingBottom: Math.max(insets.bottom, 12) },
          ]}
        >
          <TouchableOpacity
            onPress={handleSubmit}
            disabled={submitting}
            activeOpacity={0.85}
            accessibilityRole="button"
            accessibilityLabel="Submit Application"
            accessibilityState={{ disabled: submitting, busy: submitting }}
            style={[
              styles.button,
              submitting && styles.disabled,
            ]}
          >
            {submitting ? (
              <ActivityIndicator color={C.navy} />
            ) : (
              <>
                <Text style={styles.buttonText}>Submit Application</Text>
                <ChevronRight size={20} color={C.navy} strokeWidth={2.5} />
              </>
            )}
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: C.white,
  },

  page: {
    flex: 1,
    width: "100%",
    maxWidth: 620,
    alignSelf: "center",
    paddingHorizontal: 16,
  },

  flex: {
    flex: 1,
  },

  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 12,
  },

  back: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#F3F5F8",
  },

  headerTitle: {
    flex: 1,
    fontSize: 15,
    fontWeight: "700",
    color: C.navy,
  },

  step: {
    fontSize: 13,
    fontWeight: "700",
    color: "#9D390C",
    backgroundColor: C.peach,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },

  steps: {
    flexDirection: "row",
    gap: 5,
    marginBottom: 4,
  },

  segment: {
    height: 4,
    flex: 1,
    borderRadius: 3,
    backgroundColor: "#E9EDF3",
  },

  filled: {
    backgroundColor: C.orange,
  },

  content: {
    paddingHorizontal: 1,
    paddingBottom: 24,
  },

  heading: {
    paddingVertical: 20,
    gap: 6,
  },

  title: {
    fontSize: 26,
    fontWeight: "800",
    letterSpacing: -0.6,
    textAlign: "center",
    color: C.navy,
  },

  subtitle: {
    fontSize: 14,
    lineHeight: 20,
    textAlign: "center",
    color: C.text,
  },

  summary: {
    backgroundColor: C.navy,
    borderRadius: 22,
    padding: 18,
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    marginBottom: 18,
  },

  avatar: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: C.peach,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },

  emoji: {
    fontSize: 28,
    textAlign: "center",
  },

  name: {
    fontSize: 20,
    fontWeight: "800",
    color: C.white,
    letterSpacing: -0.3,
  },

  profession: {
    fontSize: 14,
    lineHeight: 20,
    color: "#DCE6F2",
    marginTop: 4,
  },

  status: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    marginTop: 10,
  },

  dot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: C.orange,
  },

  statusText: {
    color: "#FFCCA9",
    fontWeight: "600",
    fontSize: 12,
    flexShrink: 1,
  },

  card: {
    backgroundColor: C.white,
    borderRadius: 21,
    marginBottom: 14,
    paddingHorizontal: 15,
    borderWidth: 1,
    borderColor: C.border,
    shadowColor: C.navy,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    elevation: 1,
  },

  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#EDF0F4",
  },

  icon: {
    width: 37,
    height: 37,
    borderRadius: 19,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: C.peach,
  },

  sectionTitle: {
    flex: 1,
    fontSize: 16,
    fontWeight: "800",
    color: C.navy,
  },

  edit: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    minHeight: 44,
    minWidth: 54,
    gap: 5,
  },

  editText: {
    fontSize: 14,
    fontWeight: "700",
    color: "#9D390C",
  },

  fields: {
    paddingVertical: 9,
  },

  row: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    paddingVertical: 7,
  },

  stack: {
    gap: 4,
    paddingVertical: 7,
  },

  label: {
    fontSize: 13,
    lineHeight: 20,
    color: C.text,
  },

  labelColumn: {
    flex: 1,
  },

  value: {
    fontSize: 14,
    lineHeight: 20,
    color: C.navy,
    fontWeight: "600",
  },

  valueColumn: {
    flex: 1.5,
    textAlign: "right",
  },

  pending: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#FFF5E8",
    borderRadius: 12,
    padding: 11,
    marginTop: 6,
    marginBottom: 5,
  },

  pendingText: {
    flex: 1,
    color: "#824716",
    fontSize: 13,
    lineHeight: 19,
    fontWeight: "500",
  },

  terms: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    backgroundColor: "#EDF8F3",
    padding: 15,
    borderRadius: 16,
  },

  termsText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 20,
    color: "#245A46",
  },

  footer: {
    borderTopWidth: 1,
    borderTopColor: "#EDF0F4",
    paddingTop: 12,
  },

  button: {
    backgroundColor: C.orange,
    borderRadius: 28,
    minHeight: 54,
    paddingVertical: 12,
    paddingHorizontal: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },

  disabled: {
    backgroundColor: "#E7EBF1",
  },

  buttonText: {
    fontSize: 16,
    fontWeight: "800",
    color: C.navy,
    flexShrink: 1,
  },

});
