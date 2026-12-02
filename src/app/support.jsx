import { useState, useEffect } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  Linking,
  Dimensions,
  StatusBar,
  ActivityIndicator,
  RefreshControl,
} from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  ArrowLeft,
  Phone,
  MessageSquare,
  ChevronDown,
  ChevronRight,
  Plus,
  CheckCircle,
  HelpCircle,
  Ticket,
  Headphones,
  AlertCircle,
  Clock,
} from "lucide-react-native";
import faqService from "@/services/faqService";
import ticketService from "@/services/ticketService";

const { width, height } = Dimensions.get("window");
const C = {
  orange: "#FF6B35",
  white: "#FFFFFF",
  bg: "#F4F6FA",
  text2: "#6B7280",
  border: "#E5E7EB",
  success: "#10B981",
  error: "#EF4444",
  dark: "#1A1A2E",
  warning: "#F59E0B",
};

const TABS = [
  { id: "faq", label: "FAQ", icon: HelpCircle },
  { id: "tickets", label: "Tickets", icon: Ticket },
  { id: "contact", label: "Contact", icon: Headphones },
];

function FaqItem({ faq, onPress }) {
  const [open, setOpen] = useState(false);
  return (
    <TouchableOpacity
      onPress={() => { setOpen((p) => !p); onPress?.(faq.id); }}
      style={{
        backgroundColor: C.white,
        borderRadius: 14,
        padding: 14,
        marginBottom: 8,
        borderWidth: 1,
        borderColor: open ? C.orange : C.border,
        shadowColor: "#000",
        shadowOpacity: 0.02,
        shadowRadius: 4,
        shadowOffset: { width: 0, height: 2 },
        elevation: 1,
      }}
    >
      <View
        style={{
          flexDirection: "row",
          justifyContent: "space-between",
          alignItems: "flex-start",
          gap: 10,
        }}
      >
        <Text
          style={{
            color: C.dark,
            fontSize: 13,
            fontWeight: "700",
            flex: 1,
            lineHeight: 18,
          }}
        >
          {faq.question}
        </Text>
        {open ? (
          <ChevronDown size={16} color={C.orange} />
        ) : (
          <ChevronRight size={16} color={C.text2} />
        )}
      </View>
      {open && (
        <Text
          style={{
            color: C.text2,
            fontSize: 12,
            marginTop: 8,
            lineHeight: 18,
            borderTopWidth: 1,
            borderTopColor: C.border,
            paddingTop: 8,
          }}
        >
          {faq.answer}
        </Text>
      )}
    </TouchableOpacity>
  );
}

function TicketCard({ ticket, onPress }) {
  const statusConfig = {
    open: { color: C.warning, bg: "#FEF3C7", label: "Open" },
    "in-progress": { color: "#3B82F6", bg: "#DBEAFE", label: "In Progress" },
    resolved: { color: C.success, bg: "#DCFCE7", label: "Resolved" },
    closed: { color: C.text2, bg: "#F3F4F6", label: "Closed" },
  };
  const sc = statusConfig[ticket.status] || statusConfig.open;
  return (
    <TouchableOpacity
      onPress={() => onPress(ticket)}
      style={{
        backgroundColor: C.white,
        borderRadius: 14,
        padding: 14,
        marginBottom: 8,
        borderWidth: 1,
        borderColor: C.border,
        shadowColor: "#000",
        shadowOpacity: 0.02,
        shadowRadius: 4,
        shadowOffset: { width: 0, height: 2 },
        elevation: 1,
      }}
    >
      <View
        style={{
          flexDirection: "row",
          justifyContent: "space-between",
          alignItems: "flex-start",
          marginBottom: 6,
        }}
      >
        <Text
          style={{
            color: C.dark,
            fontSize: 13,
            fontWeight: "700",
            flex: 1,
            marginRight: 8,
          }}
        >
          {ticket.subject}
        </Text>
        <View
          style={{
            backgroundColor: sc.bg,
            paddingHorizontal: 8,
            paddingVertical: 2,
            borderRadius: 16,
          }}
        >
          <Text style={{ color: sc.color, fontSize: 10, fontWeight: "800" }}>
            {sc.label}
          </Text>
        </View>
      </View>
      <View style={{ flexDirection: "row", gap: 10, alignItems: "center" }}>
        <Text style={{ color: C.text2, fontSize: 11 }}>#{ticket.id}</Text>
        <View style={{ width: 1, height: 12, backgroundColor: C.border }} />
        <Text style={{ color: C.text2, fontSize: 11 }}>
          {ticket.createdAt ? new Date(ticket.createdAt).toLocaleDateString() : "N/A"}
        </Text>
        <View
          style={{
            backgroundColor: ticket.priority === "high" || ticket.priority === "urgent" ? "#FEE2E2" : "#F3F4F6",
            paddingHorizontal: 6,
            paddingVertical: 1,
            borderRadius: 12,
            marginLeft: "auto",
          }}
        >
          <Text
            style={{
              color: ticket.priority === "high" || ticket.priority === "urgent" ? C.error : C.text2,
              fontSize: 8,
              fontWeight: "700",
              textTransform: "uppercase",
            }}
          >
            {ticket.priority || "medium"}
          </Text>
        </View>
      </View>
    </TouchableOpacity>
  );
}

export default function SupportScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [activeTab, setActiveTab] = useState("faq");
  const [faqs, setFaqs] = useState([]);
  const [tickets, setTickets] = useState([]);
  const [newTicket, setNewTicket] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    loadData();
  }, [activeTab]);

  const loadData = async () => {
    setIsLoading(true);
    try {
      if (activeTab === "faq") {
        const result = await faqService.getFAQs({ limit: 50 });
        setFaqs(result?.items || []);
      } else if (activeTab === "tickets") {
        const result = await ticketService.getMyTickets({ limit: 50 });
        setTickets(result?.items || []);
      }
    } catch (error) {
      console.error("Load support data error:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  const handleTicketSubmit = async () => {
    if (!newTicket.trim()) return;
    
    setIsSubmitting(true);
    try {
      const result = await ticketService.createTicket({
        subject: "Support Request",
        message: newTicket,
        category: "general",
        priority: "medium",
      });
      
      if (result) {
        Alert.alert(
          "Ticket Submitted",
          `Your support ticket has been submitted. Ticket ID: #${result.id || Math.floor(Math.random() * 9000 + 1000)}`,
        );
        setNewTicket("");
        // Refresh tickets
        await loadData();
      }
    } catch (error) {
      console.error("Submit ticket error:", error);
      Alert.alert("Error", "Failed to submit ticket. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleTicketPress = (ticket) => {
    // Navigate to ticket details
    Alert.alert("Ticket Details", `Ticket #${ticket.id}: ${ticket.subject}\nStatus: ${ticket.status}`);
  };

  if (isLoading && !refreshing) {
    return (
      <View style={{ flex: 1, backgroundColor: C.bg, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color={C.orange} />
        <Text style={{ color: C.text2, marginTop: 12 }}>Loading...</Text>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <StatusBar barStyle="light-content" backgroundColor={C.orange} />
      
      <View
        style={{
          backgroundColor: C.orange,
          paddingTop: insets.top + 16,
          paddingHorizontal: 16,
          paddingBottom: 16,
          borderBottomLeftRadius: 28,
          borderBottomRightRadius: 28,
        }}
      >
        <TouchableOpacity
          onPress={() => router.back()}
          style={{
            width: 36,
            height: 36,
            borderRadius: 10,
            backgroundColor: "rgba(255,255,255,0.15)",
            alignItems: "center",
            justifyContent: "center",
            marginBottom: 6,
          }}
        >
          <ArrowLeft size={18} color={C.white} />
        </TouchableOpacity>

        <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
          <View
            style={{
              width: 40,
              height: 40,
              borderRadius: 12,
              backgroundColor: "rgba(255,255,255,0.15)",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Headphones size={20} color={C.white} />
          </View>
          <View>
            <Text style={{ color: "rgba(255,255,255,0.7)", fontSize: 10, fontWeight: "600" }}>
              HELP CENTER
            </Text>
            <Text style={{ color: C.white, fontSize: 18, fontWeight: "900" }}>
              Support
            </Text>
          </View>
        </View>
        <Text style={{ color: "rgba(255,255,255,0.7)", fontSize: 11, marginTop: 2 }}>
          We're here to help 🤝
        </Text>
      </View>

      <View
        style={{
          flex: 1,
          paddingHorizontal: 16,
          paddingTop: 12,
        }}
      >
        <View
          style={{
            flex: 1,
            backgroundColor: C.white,
            borderRadius: 20,
            shadowColor: "#000",
            shadowOpacity: 0.06,
            shadowRadius: 16,
            shadowOffset: { width: 0, height: 4 },
            elevation: 8,
            padding: 14,
            overflow: 'hidden',
          }}
        >
          <View
            style={{
              flexDirection: "row",
              backgroundColor: C.bg,
              borderRadius: 12,
              padding: 3,
              marginBottom: 12,
            }}
          >
            {TABS.map((t) => {
              const isActive = activeTab === t.id;
              const Icon = t.icon;
              return (
                <TouchableOpacity
                  key={t.id}
                  onPress={() => setActiveTab(t.id)}
                  style={{
                    flex: 1,
                    paddingVertical: 7,
                    borderRadius: 10,
                    backgroundColor: isActive ? C.orange : "transparent",
                    alignItems: "center",
                    flexDirection: "row",
                    justifyContent: "center",
                    gap: 4,
                  }}
                >
                  <Icon size={14} color={isActive ? C.white : C.text2} />
                  <Text
                    style={{
                      color: isActive ? C.white : C.text2,
                      fontSize: 11,
                      fontWeight: "700",
                    }}
                  >
                    {t.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingBottom: 10 }}
            refreshControl={
              <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
            }
          >
            {activeTab === "faq" && (
              <>
                <Text
                  style={{
                    color: C.dark,
                    fontSize: 14,
                    fontWeight: "800",
                    marginBottom: 10,
                  }}
                >
                  Frequently Asked Questions
                </Text>
                {faqs.length === 0 ? (
                  <View style={{ padding: 20, alignItems: 'center' }}>
                    <Text style={{ color: C.text2 }}>No FAQs available</Text>
                  </View>
                ) : (
                  faqs.map((faq) => (
                    <FaqItem key={faq.id} faq={faq} onPress={() => {}} />
                  ))
                )}
              </>
            )}

            {activeTab === "tickets" && (
              <>
                <View
                  style={{
                    backgroundColor: C.bg,
                    borderRadius: 14,
                    padding: 14,
                    marginBottom: 12,
                    borderWidth: 1,
                    borderColor: C.border,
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
                    Raise New Ticket
                  </Text>
                  <TextInput
                    placeholder="Describe your issue..."
                    value={newTicket}
                    onChangeText={setNewTicket}
                    multiline
                    numberOfLines={2}
                    style={{
                      backgroundColor: C.white,
                      borderRadius: 10,
                      padding: 10,
                      color: C.dark,
                      fontSize: 13,
                      lineHeight: 18,
                      textAlignVertical: "top",
                      minHeight: 60,
                      borderWidth: 1,
                      borderColor: C.border,
                      marginBottom: 10,
                    }}
                    placeholderTextColor="#B0B7C3"
                  />
                  <TouchableOpacity
                    onPress={handleTicketSubmit}
                    disabled={!newTicket.trim() || isSubmitting}
                    style={{
                      backgroundColor: newTicket.trim() && !isSubmitting ? C.orange : "#D1D5DB",
                      height: 40,
                      borderRadius: 10,
                      flexDirection: "row",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: 6,
                    }}
                  >
                    {isSubmitting ? (
                      <ActivityIndicator size="small" color={C.white} />
                    ) : (
                      <>
                        <Plus size={16} color={C.white} />
                        <Text style={{ color: C.white, fontSize: 13, fontWeight: "800" }}>
                          Submit Ticket
                        </Text>
                      </>
                    )}
                  </TouchableOpacity>
                </View>

                <Text
                  style={{
                    color: C.dark,
                    fontSize: 13,
                    fontWeight: "800",
                    marginBottom: 10,
                  }}
                >
                  Recent Tickets
                </Text>
                {tickets.length === 0 ? (
                  <View style={{ padding: 20, alignItems: 'center' }}>
                    <Text style={{ color: C.text2 }}>No tickets yet</Text>
                  </View>
                ) : (
                  tickets.map((t) => (
                    <TicketCard key={t.id} ticket={t} onPress={handleTicketPress} />
                  ))
                )}
              </>
            )}

            {activeTab === "contact" && (
              <>
                <TouchableOpacity
                  style={{
                    backgroundColor: C.dark,
                    borderRadius: 14,
                    padding: 16,
                    marginBottom: 10,
                    flexDirection: "row",
                    alignItems: "center",
                    gap: 12,
                  }}
                >
                  <View
                    style={{
                      width: 44,
                      height: 44,
                      borderRadius: 12,
                      backgroundColor: "rgba(255,107,53,0.2)",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <MessageSquare size={20} color={C.orange} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: C.white, fontSize: 14, fontWeight: "800" }}>
                      Live Chat
                    </Text>
                    <Text style={{ color: "rgba(255,255,255,0.5)", fontSize: 11, marginTop: 1 }}>
                      Chat with our support agent
                    </Text>
                    <View
                      style={{
                        flexDirection: "row",
                        alignItems: "center",
                        gap: 4,
                        marginTop: 2,
                      }}
                    >
                      <View
                        style={{
                          width: 6,
                          height: 6,
                          borderRadius: 3,
                          backgroundColor: C.success,
                        }}
                      />
                      <Text
                        style={{
                          color: C.success,
                          fontSize: 10,
                          fontWeight: "700",
                        }}
                      >
                        Online • Avg reply: 2 min
                      </Text>
                    </View>
                  </View>
                  <ChevronRight size={18} color={C.orange} />
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={() => Linking.openURL("tel:18002345678")}
                  style={{
                    backgroundColor: C.white,
                    borderRadius: 14,
                    padding: 16,
                    marginBottom: 10,
                    flexDirection: "row",
                    alignItems: "center",
                    gap: 12,
                    borderWidth: 1,
                    borderColor: C.border,
                    shadowColor: "#000",
                    shadowOpacity: 0.02,
                    shadowRadius: 4,
                    shadowOffset: { width: 0, height: 2 },
                    elevation: 1,
                  }}
                >
                  <View
                    style={{
                      width: 44,
                      height: 44,
                      borderRadius: 12,
                      backgroundColor: "#DCFCE7",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <Phone size={20} color={C.success} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: C.dark, fontSize: 14, fontWeight: "800" }}>
                      Call Support
                    </Text>
                    <Text style={{ color: C.text2, fontSize: 11, marginTop: 1 }}>
                      1800-COOLIE-24 (Toll Free)
                    </Text>
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 4, marginTop: 1 }}>
                      <Clock size={10} color={C.text2} />
                      <Text style={{ color: C.text2, fontSize: 10 }}>
                        Mon – Sat: 8 AM to 10 PM
                      </Text>
                    </View>
                  </View>
                  <ChevronRight size={18} color={C.text2} />
                </TouchableOpacity>

                <View
                  style={{
                    backgroundColor: "#FFFBEB",
                    borderRadius: 14,
                    padding: 14,
                    borderWidth: 1,
                    borderColor: "#FDE68A",
                  }}
                >
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 4 }}>
                    <AlertCircle size={16} color="#92400E" />
                    <Text
                      style={{
                        color: "#92400E",
                        fontSize: 13,
                        fontWeight: "800",
                      }}
                    >
                      Emergency Support
                    </Text>
                  </View>
                  <Text
                    style={{ color: "#78350F", fontSize: 12, lineHeight: 16 }}
                  >
                    For urgent issues (robbery, accident, customer harassment),
                    call our 24×7 emergency line.
                  </Text>
                  <TouchableOpacity
                    onPress={() => Linking.openURL("tel:9999999999")}
                    style={{
                      backgroundColor: C.error,
                      paddingVertical: 10,
                      borderRadius: 10,
                      marginTop: 10,
                      alignItems: "center",
                    }}
                  >
                    <Text
                      style={{ color: C.white, fontSize: 13, fontWeight: "800" }}
                    >
                      Emergency: 9999-COOLIE
                    </Text>
                  </TouchableOpacity>
                </View>
              </>
            )}
          </ScrollView>
        </View>
      </View>
    </View>
  );
}