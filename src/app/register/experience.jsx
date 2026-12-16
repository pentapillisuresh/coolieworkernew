import { useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  useWindowDimensions,
  StatusBar,
} from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  ArrowLeft,
  ArrowRight,
  Sprout,
  TrendingUp,
  Award,
  Trophy,
  Crown,
  Check,
  Info,
  Briefcase,
} from "lucide-react-native";
import useAppStore from "@/store/useAppStore";
import workerService from "../../services/workerService";

const C = {
  ink: "#29231F",
  paper: "#FCF9F4",
  white: "#FFFFFF",
  muted: "#70645B",
  line: "#E9E0D5",
  orange: "#FF793F",
  peach: "rgba(255, 121, 63, 0.12)",
  tint: "rgba(255, 121, 63, 0.08)",
};

const EXPERIENCE_OPTIONS = [
  {
    id: "fresher",
    label: "Fresher",
    description: "Just starting out",
    icon: "🌱",
    years: 0,
  },
  {
    id: "1_3",
    label: "1 – 3 Years",
    description: "Building experience",
    icon: "⭐",
    years: 2,
  },
  {
    id: "3_5",
    label: "3 – 5 Years",
    description: "Experienced professional",
    icon: "⭐⭐",
    years: 4,
  },
  {
    id: "5_7",
    label: "5 – 7 Years",
    description: "Senior professional",
    icon: "🏆",
    years: 6,
  },
  {
    id: "7_10",
    label: "7 – 10 Years",
    description: "Senior professional",
    icon: "🏆",
    years: 10,
  },
  {
    id: "10_plus",
    label: "10+ Years",
    description: "Expert / Master level",
    icon: "👑",
    years: 12,
  },
];

// Keep display icons independent of the stored experience values.
const iconMap = {
  fresher: Sprout,
  "1_3": TrendingUp,
  "3_5": Briefcase,
  "5_7": Award,
  "7_10": Trophy,
  "10_plus": Crown,
};

export default function ExperienceScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { updateRegistration, registrationData } = useAppStore();
  const [selected, setSelected] = useState(registrationData.experience || null);

  const handleNext = async () => {
    if (!selected) return;
    const expOption = EXPERIENCE_OPTIONS.find(e => e.id === selected);
    updateRegistration({ 
      experience: selected,
      experienceYears: expOption?.years || 0,
    });

    const workerDataResponce=await workerService.updateProfile({experience:expOption?.years || 0});

    router.push("/register/bank");
  };

  // Layout only. Keep the original option IDs and years above.
  const { width, height, fontScale } = useWindowDimensions();
  const pageWidth = Math.min(width - insets.left - insets.right, 620);
  const singleColumn = pageWidth < 310 || fontScale > 1.25;
  const compact = height < 740;
  const gap = 12;
  const itemWidth = singleColumn
    ? pageWidth - 36
    : Math.floor((pageWidth - 36 - gap) / 2);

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
      <StatusBar barStyle="dark-content" backgroundColor={C.paper} />

      <View style={styles.page}>
        {/* Registration navigation */}
        <View style={styles.header}>
          <TouchableOpacity
            onPress={() => router.back()}
            style={styles.back}
            accessibilityRole="button"
            accessibilityLabel="Go back"
          >
            <ArrowLeft size={21} color={C.ink} />
          </TouchableOpacity>

          <Text style={styles.headerTitle}>Worker registration</Text>
          <Text style={styles.step}>5 of 7</Text>
        </View>

        <View
          style={styles.steps}
          accessible
          accessibilityLabel="Registration step 5 of 7"
        >
          {Array.from({ length: 7 }, (_, index) => (
            <View
              key={index}
              style={[
                styles.segment,
                index < 5 && styles.filled,
              ]}
            />
          ))}
        </View>

        <ScrollView
          style={styles.flex}
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
        >
          <View style={[styles.heading, compact && styles.shortHeading]}>
            <Text style={styles.title}>Work experience</Text>
            <Text style={styles.subtitle}>
              Choose the range that best fits your experience.
            </Text>
          </View>

          {/* Single selection, with room for larger system text. */}
          <View style={styles.grid}>
            {EXPERIENCE_OPTIONS.map((opt) => {
              const isSel = selected === opt.id;
              const IconComponent = iconMap[opt.id] || Briefcase;

              return (
                <TouchableOpacity
                  key={opt.id}
                  onPress={() => setSelected(opt.id)}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: isSel }}
                  accessibilityLabel={opt.label + ", " + opt.description}
                  activeOpacity={0.8}
                  style={[
                    styles.option,
                    { width: itemWidth },
                    compact && styles.shortOption,
                    isSel && styles.selected,
                  ]}
                >
                  <View style={styles.optionHeader}>
                    <View style={[styles.circle, isSel && styles.filled]}>
                      <IconComponent
                        size={23}
                        strokeWidth={1.9}
                        color={isSel ? C.ink : C.orange}
                      />
                    </View>
                    <View style={[styles.radio, isSel && styles.checked]}>
                      {isSel && (
                        <Check size={14} strokeWidth={3} color={C.ink} />
                      )}
                    </View>
                  </View>

                  <Text
                    style={[
                      styles.optionLabel,
                      isSel && styles.activeText,
                    ]}
                  >
                    {opt.label}
                  </Text>

                  <Text style={styles.description}>
                    {opt.description}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Existing worker guidance */}
          <View style={styles.tip}>
            <View style={styles.tipHeading}>
              <Info size={17} color={C.orange} />
              <Text style={styles.tipTitle}>Experience tip</Text>
            </View>
            <Text style={styles.tipText}>
              Workers with 3+ years of experience get priority job assignments and higher pay rates.
            </Text>
          </View>
        </ScrollView>

        {/* Bank details navigation */}
        <View
          style={[
            styles.footer,
            { paddingBottom: Math.max(insets.bottom, 12) },
          ]}
        >
          <TouchableOpacity
            onPress={handleNext}
            disabled={!selected}
            accessibilityRole="button"
            accessibilityState={{ disabled: !selected }}
            activeOpacity={0.85}
            style={[
              styles.button,
              !selected && styles.disabled,
            ]}
          >
            <Text style={[styles.buttonText, !selected && styles.muted]}>
              Next: Bank Details
            </Text>
            <ArrowRight
              size={20}
              color={selected ? C.ink : C.muted}
              strokeWidth={2.2}
            />
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: C.paper,
  },

  page: {
    flex: 1,
    width: "100%",
    maxWidth: 620,
    alignSelf: "center",
    paddingHorizontal: 18,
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

  back: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: C.line,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: C.white,
  },

  headerTitle: {
    flex: 1,
    fontSize: 15,
    fontWeight: "700",
    color: C.ink,
  },

  step: {
    fontSize: 13,
    fontWeight: "700",
    color: C.ink,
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
    backgroundColor: C.line,
  },

  filled: {
    backgroundColor: C.orange,
  },

  content: {
    paddingBottom: 20,
  },

  heading: {
    paddingVertical: 22,
    gap: 6,
  },

  shortHeading: {
    paddingVertical: 14,
  },

  title: {
    fontSize: 29,
    fontWeight: "800",
    letterSpacing: -0.9,
    color: C.ink,
  },

  subtitle: {
    fontSize: 14,
    lineHeight: 20,
    color: C.muted,
  },

  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
  },

  option: {
    paddingVertical: 15,
    paddingHorizontal: 13,
    backgroundColor: C.white,
    borderRadius: 21,
    borderWidth: 1.5,
    borderColor: C.line,
  },

  shortOption: {
    paddingVertical: 11,
  },

  selected: {
    backgroundColor: C.tint,
    borderColor: C.orange,
  },

  optionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 10,
  },

  circle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: C.peach,
  },

  radio: {
    width: 21,
    height: 21,
    borderRadius: 11,
    borderWidth: 1.5,
    borderColor: "#C5B8AB",
    alignItems: "center",
    justifyContent: "center",
  },

  checked: {
    backgroundColor: C.orange,
    borderColor: C.orange,
  },

  optionLabel: {
    fontSize: 17,
    fontWeight: "800",
    letterSpacing: -0.25,
    color: C.ink,
  },

  activeText: {
    color: C.ink,
  },

  description: {
    color: C.muted,
    fontSize: 13,
    lineHeight: 18,
    marginTop: 4,
  },

  tip: {
    marginTop: 20,
    backgroundColor: C.peach,
    padding: 16,
    borderRadius: 18,
    gap: 6,
  },

  tipHeading: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },

  tipTitle: {
    color: C.ink,
    fontSize: 14,
    fontWeight: "700",
  },

  tipText: {
    color: C.ink,
    fontSize: 13,
    lineHeight: 19,
  },

  footer: {
    borderTopWidth: 1,
    borderTopColor: C.line,
    paddingTop: 12,
  },

  button: {
    backgroundColor: C.orange,
    borderRadius: 28,
    minHeight: 55,
    paddingVertical: 12,
    paddingHorizontal: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
  },

  disabled: {
    backgroundColor: "#EEE7DD",
  },

  buttonText: {
    fontSize: 16,
    fontWeight: "700",
    color: C.ink,
    flexShrink: 1,
  },

  muted: {
    color: C.muted,
  },

});
