import { useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  Dimensions,
} from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ChevronRight, Check } from "lucide-react-native";
import { LANGUAGES } from "@/data/mockData";
import useAppStore from "@/store/useAppStore";

const { width } = Dimensions.get("window");
const C = {
  navy: "#0D1B2A",
  orange: "#FF6B35",
  white: "#FFFFFF",
  bg: "#F4F6FA",
  card: "#FFFFFF",
  text2: "#6B7280",
  border: "#E5E7EB",
};

export default function LanguageScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { setLanguage } = useAppStore();
  const [selected, setSelected] = useState("en");

  const handleContinue = () => {
    const lang = LANGUAGES.find((l) => l.id === selected);
    setLanguage(lang);
    router.push("/auth/login");
  };

  return (
    <View style={{ flex: 1, backgroundColor: C.navy, paddingTop: insets.top }}>
      {/* Hero */}
      <View
        style={{
          alignItems: "center",
          paddingTop: 48,
          paddingBottom: 40,
          paddingHorizontal: 24,
        }}
      >
        <View
          style={{
            width: 80,
            height: 80,
            borderRadius: 22,
            backgroundColor: C.orange,
            alignItems: "center",
            justifyContent: "center",
            marginBottom: 20,
            shadowColor: C.orange,
            shadowOpacity: 0.4,
            shadowRadius: 20,
            shadowOffset: { width: 0, height: 8 },
            elevation: 12,
          }}
        >
          <Text style={{ fontSize: 38 }}>🌐</Text>
        </View>
        <Text
          style={{
            color: C.white,
            fontSize: 30,
            fontWeight: "900",
            letterSpacing: 1,
          }}
        >
          Choose Language
        </Text>
        <Text
          style={{
            color: "#9CA3AF",
            fontSize: 15,
            marginTop: 8,
            textAlign: "center",
            lineHeight: 22,
          }}
        >
          Select your preferred language to continue
        </Text>
        <Text style={{ color: "#6B7280", fontSize: 13, marginTop: 4 }}>
          भाषा चुनें • மொழியை தேர்ந்தெடு
        </Text>
      </View>

      {/* Language cards */}
      <View
        style={{
          flex: 1,
          backgroundColor: C.bg,
          borderTopLeftRadius: 32,
          borderTopRightRadius: 32,
          paddingTop: 8,
        }}
      >
        <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 120 }}>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 12 }}>
            {LANGUAGES.map((lang) => {
              const isSelected = selected === lang.id;
              return (
                <TouchableOpacity
                  key={lang.id}
                  onPress={() => setSelected(lang.id)}
                  style={{
                    width: (width - 52) / 2,
                    backgroundColor: isSelected ? C.navy : C.white,
                    borderRadius: 18,
                    padding: 20,
                    borderWidth: 2,
                    borderColor: isSelected ? C.orange : C.border,
                    shadowColor: "#000",
                    shadowOpacity: 0.06,
                    shadowRadius: 8,
                    shadowOffset: { width: 0, height: 3 },
                    elevation: 3,
                    flexDirection: "row",
                    alignItems: "center",
                    justifyContent: "space-between",
                  }}
                >
                  <View
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      gap: 10,
                    }}
                  >
                    <Text style={{ fontSize: 26 }}>{lang.flag}</Text>
                    <View>
                      <Text
                        style={{
                          color: isSelected ? C.white : C.navy,
                          fontSize: 15,
                          fontWeight: "700",
                        }}
                      >
                        {lang.name}
                      </Text>
                      <Text
                        style={{
                          color: isSelected ? "#9CA3AF" : C.text2,
                          fontSize: 13,
                          marginTop: 1,
                        }}
                      >
                        {lang.nativeName}
                      </Text>
                    </View>
                  </View>
                  {isSelected && (
                    <View
                      style={{
                        width: 22,
                        height: 22,
                        borderRadius: 11,
                        backgroundColor: C.orange,
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      <Check size={13} color={C.white} strokeWidth={3} />
                    </View>
                  )}
                </TouchableOpacity>
              );
            })}
          </View>
        </ScrollView>

        {/* Footer CTA */}
        <View
          style={{
            position: "absolute",
            bottom: 0,
            left: 0,
            right: 0,
            padding: 20,
            paddingBottom: insets.bottom + 16,
            backgroundColor: C.white,
            borderTopWidth: 1,
            borderTopColor: C.border,
          }}
        >
          <TouchableOpacity
            onPress={handleContinue}
            style={{
              backgroundColor: C.orange,
              height: 58,
              borderRadius: 18,
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "center",
              gap: 8,
              shadowColor: C.orange,
              shadowOpacity: 0.4,
              shadowRadius: 12,
              shadowOffset: { width: 0, height: 6 },
              elevation: 8,
            }}
          >
            <Text style={{ color: C.white, fontSize: 18, fontWeight: "800" }}>
              Continue
            </Text>
            <ChevronRight size={22} color={C.white} strokeWidth={2.5} />
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}
