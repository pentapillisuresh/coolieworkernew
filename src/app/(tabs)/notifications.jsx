import { useState, useEffect, useCallback } from "react";
import { View, Text, ScrollView, TouchableOpacity, Dimensions, StatusBar, RefreshControl, ActivityIndicator } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  Bell,
  Zap,
  IndianRupee,
  Calendar,
  GraduationCap,
  CheckCircle,
  Star,
  X,
} from "lucide-react-native";
import useAppStore from "@/store/useAppStore";
import notificationService from "@/services/notificationService";

const { width, height } = Dimensions.get("window");
const C = {
  orange: "#FF6B35",
  white: "#FFFFFF",
  bg: "#F4F6FA",
  text2: "#6B7280",
  border: "#E5E7EB",
  dark: "#1A1A2E",
  success: "#10B981",
};

const ICON_MAP = {
  job: Zap,
  payment: IndianRupee,
  upcoming: Calendar,
  training: GraduationCap,
  announcement: Bell,
  rating: Star,
  system: Bell,
};

const TYPE_COLORS = {
  job: "#F59E0B",
  payment: "#10B981",
  upcoming: "#3B82F6",
  training: "#7C3AED",
  announcement: "#6366F1",
  rating: "#F59E0B",
  system: "#6B7280",
};

function NotifCard({ notif, onDismiss, onPress }) {
  const Icon = ICON_MAP[notif.type] || Bell;
  const color = TYPE_COLORS[notif.type] || C.orange;
  
  return (
    <TouchableOpacity
      onPress={() => onPress(notif)}
      style={{
        backgroundColor: notif.isRead ? C.white : "#FFFBEB",
        borderRadius: 12,
        padding: 12,
        marginBottom: 8,
        borderWidth: 1,
        borderColor: notif.isRead ? C.border : "#FDE68A",
        flexDirection: "row",
        gap: 10,
        shadowColor: "#000",
        shadowOpacity: 0.02,
        shadowRadius: 4,
        shadowOffset: { width: 0, height: 2 },
        elevation: 1,
      }}
    >
      <View
        style={{
          width: 36,
          height: 36,
          borderRadius: 10,
          backgroundColor: color + "15",
          alignItems: "center",
          justifyContent: "center",
          flexShrink: 0,
        }}
      >
        <Icon size={16} color={color} />
      </View>
      <View style={{ flex: 1 }}>
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: 6,
            marginBottom: 2,
          }}
        >
          <Text
            style={{ color: C.dark, fontSize: 12, fontWeight: "700", flex: 1 }}
          >
            {notif.title}
          </Text>
          {!notif.isRead && (
            <View
              style={{
                width: 5,
                height: 5,
                borderRadius: 3,
                backgroundColor: C.orange,
              }}
            />
          )}
        </View>
        <Text style={{ color: C.text2, fontSize: 11, lineHeight: 15 }}>
          {notif.body}
        </Text>
        <Text
          style={{
            color: "#B0B7C3",
            fontSize: 9,
            marginTop: 3,
            fontWeight: "500",
          }}
        >
          {notif.sentAt ? new Date(notif.sentAt).toLocaleString() : "Just now"}
        </Text>
      </View>
      <TouchableOpacity onPress={() => onDismiss(notif.id)} style={{ padding: 2 }}>
        <X size={14} color="#D1D5DB" />
      </TouchableOpacity>
    </TouchableOpacity>
  );
}

export default function NotificationsScreen() {
  const insets = useSafeAreaInsets();
  const { markNotificationsRead, fetchUnreadCount, decrementUnread } = useAppStore();
  const [notifs, setNotifs] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState("all");

  const FILTERS = [
    { id: "all", label: "All" },
    { id: "job", label: "Jobs" },
    { id: "payment", label: "Payments" },
    { id: "announcement", label: "Updates" },
  ];

  useEffect(() => {
    loadNotifications();
  }, []);

  const loadNotifications = async () => {
    setIsLoading(true);
    try {
      const result = await notificationService.getMyNotifications({ limit: 50 });
      setNotifs(result?.items || []);
      
      // Update unread count in store
      const unread = (result?.items || []).filter(n => !n.isRead).length;
      if (unread > 0) {
        // The store will handle this
        fetchUnreadCount();
      }
    } catch (error) {
      console.error("Load notifications error:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadNotifications();
    setRefreshing(false);
  }, []);

  const handleNotificationPress = async (notif) => {
    // Mark as read if not already
    if (!notif.isRead) {
      try {
        await notificationService.markAsRead(notif.id);
        setNotifs(prev => prev.map(n => 
          n.id === notif.id ? { ...n, isRead: true } : n
        ));
        decrementUnread();
      } catch (error) {
        console.error("Mark as read error:", error);
      }
    }
    
    // Navigate based on notification type
    if (notif.type === 'job' && notif.data?.bookingId) {
      // Navigate to job details
    } else if (notif.type === 'payment') {
      // Navigate to earnings
    } else if (notif.type === 'training') {
      // Navigate to training
    }
  };

  const handleDismiss = async (id) => {
    try {
      await notificationService.deleteNotification(id);
      setNotifs(prev => prev.filter(n => n.id !== id));
    } catch (error) {
      console.error("Delete notification error:", error);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await notificationService.markAllAsRead();
      setNotifs(prev => prev.map(n => ({ ...n, isRead: true })));
      markNotificationsRead();
    } catch (error) {
      console.error("Mark all read error:", error);
    }
  };

  const filtered = filter === "all" 
    ? notifs 
    : notifs.filter((n) => n.type === filter);
    
  const unread = notifs.filter((n) => !n.isRead).length;

  if (isLoading) {
    return (
      <View style={{ flex: 1, backgroundColor: C.bg, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color={C.orange} />
        <Text style={{ color: C.text2, marginTop: 12 }}>Loading notifications...</Text>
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
        <View
          style={{
            flexDirection: "row",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
            <View
              style={{
                width: 36,
                height: 36,
                borderRadius: 10,
                backgroundColor: "rgba(255,255,255,0.15)",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Bell size={18} color={C.white} />
            </View>
            <View>
              <Text style={{ color: "rgba(255,255,255,0.7)", fontSize: 10, fontWeight: "600" }}>
                NOTIFICATIONS
              </Text>
              <Text
                style={{
                  color: C.white,
                  fontSize: 18,
                  fontWeight: "900",
                  marginTop: 1,
                }}
              >
                Alerts
              </Text>
            </View>
          </View>
          {unread > 0 && (
            <TouchableOpacity
              onPress={handleMarkAllRead}
              style={{
                backgroundColor: "rgba(255,255,255,0.15)",
                paddingHorizontal: 10,
                paddingVertical: 5,
                borderRadius: 14,
                borderWidth: 1,
                borderColor: "rgba(255,255,255,0.15)",
              }}
            >
              <Text
                style={{ color: C.white, fontSize: 10, fontWeight: "700" }}
              >
                Mark all read
              </Text>
            </TouchableOpacity>
          )}
        </View>
        {unread > 0 && (
          <Text
            style={{
              color: "rgba(255,255,255,0.8)",
              fontSize: 11,
              marginTop: 2,
            }}
          >
            {unread} unread
          </Text>
        )}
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
            padding: 12,
            overflow: 'hidden',
          }}
        >
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{
              paddingBottom: 8,
              gap: 4,
            }}
          >
            {FILTERS.map((f) => (
              <TouchableOpacity
                key={f.id}
                onPress={() => setFilter(f.id)}
                style={{
                  paddingHorizontal: 12,
                  paddingVertical: 4,
                  borderRadius: 14,
                  backgroundColor: filter === f.id ? C.orange : C.bg,
                  borderWidth: 1,
                  borderColor: filter === f.id ? C.orange : C.border,
                }}
              >
                <Text
                  style={{
                    color: filter === f.id ? C.white : C.text2,
                    fontSize: 11,
                    fontWeight: "600",
                  }}
                >
                  {f.label}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingBottom: 8 }}
            refreshControl={
              <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
            }
          >
            {filtered.length === 0 ? (
              <View style={{ alignItems: "center", paddingTop: 30 }}>
                <View
                  style={{
                    width: 50,
                    height: 50,
                    borderRadius: 25,
                    backgroundColor: C.bg,
                    alignItems: "center",
                    justifyContent: "center",
                    marginBottom: 10,
                  }}
                >
                  <Bell size={24} color="#D1D5DB" />
                </View>
                <Text style={{ color: C.dark, fontSize: 15, fontWeight: "800" }}>
                  All caught up!
                </Text>
                <Text
                  style={{
                    color: C.text2,
                    fontSize: 12,
                    textAlign: "center",
                    marginTop: 2,
                  }}
                >
                  No notifications in this category.
                </Text>
              </View>
            ) : (
              filtered.map((n) => (
                <NotifCard 
                  key={n.id} 
                  notif={n} 
                  onDismiss={handleDismiss}
                  onPress={handleNotificationPress}
                />
              ))
            )}
          </ScrollView>
        </View>
      </View>
    </View>
  );
}