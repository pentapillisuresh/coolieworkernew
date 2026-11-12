import { create } from 'zustand';
import authService from '../services/authService';
import workerService from '../services/workerService';
import notificationService from '../services/notificationService';
import earningsService from '../services/earningsService';
import AsyncStorage from '@react-native-async-storage/async-storage';

const useAppStore = create((set, get) => ({
  // ─── Auth State ──────────────────────────────────────────────────────
  isAuthenticated: false,
  isInitialized: false,
  phoneNumber: null,
  selectedLanguage: {
    id: 'en',
    name: 'English',
    nativeName: 'English',
    flag: '🇬🇧',
  },

  // ─── User ────────────────────────────────────────────────────────────
  user: null,
  worker: null,
  isLoading: false,
  error: null,

  // ─── Online Status ──────────────────────────────────────────────────
  isOnline: false,
  status: "",
  // ─── Notifications ──────────────────────────────────────────────────
  unreadNotifications: 0,

  // ─── Active Job ──────────────────────────────────────────────────────
  activeJobId: null,
  jobOtpVerified: false,

  // ─── Registration Data ──────────────────────────────────────────────
  registrationData: {
    category: null,
    subcategory: null,
    selectedSkills: [],
    isSupervisor: false,
    teamMembers: [],
    details: {},
    documents: {},
    experience: null,
    bank: {},
  },

  // ─── Actions ──────────────────────────────────────────────────────────

  setLanguage: (lang) => set({ selectedLanguage: lang }),
  setPhone: (phone) => set({ phoneNumber: phone }),

  // ─── Auth Actions ──────────────────────────────────────────────────

  initialize: async () => {
    set({ isLoading: true });
    try {
      const user = await authService.getStoredUser();
      const token = await authService.getStoredToken();

      if (user && token) {
        set({
          user,
          isAuthenticated: true,
          isLoading: false,
          isInitialized: true,
        });

        // Fetch fresh profile
        try {
          const profile = await authService.getProfile();
          if (profile?.data?.user) {
            set({ user: profile?.data?.user });
            if (profile?.data?.worker) {
              set({ worker: profile?.data?.worker });
              set({ status: profile?.data?.worker?.status });
              set({
                isOnline: profile?.data?.worker?.status !== "inactive"
              });
            }
          }
        } catch (err) {
          console.error('Profile refresh error:', err);
        }

        // Fetch unread notification count
        // get().fetchUnreadCount();
      } else {
        set({ isLoading: false, isInitialized: true });
      }
    } catch (error) {
      console.error('Initialize error:', error);
      set({ isLoading: false, isInitialized: true });
    }
  },

  setAuth: (token, user, worker = null) => {
    if (token) {
      AsyncStorage.setItem('authToken', token);
    }
    if (user) {
      AsyncStorage.setItem('user', JSON.stringify(user));
    }
    if (worker) {
      AsyncStorage.setItem('worker', JSON.stringify(worker));
    }
    set({
      user,
      worker,
      isAuthenticated: true,
      error: null,
    });
    // get().fetchUnreadCount();
  },

  logout: async () => {
    try {
      await authService.logout();
    } catch (error) {
      console.error('Logout error:', error);
    }
    set({
      user: null,
      worker: null,
      isAuthenticated: false,
      isOnline: false,
      phoneNumber: null,
      activeJobId: null,
      jobOtpVerified: false,
      unreadNotifications: 0,
      registrationData: {
        category: null,
        subcategory: null,
        selectedSkills: [],
        isSupervisor: false,
        teamMembers: [],
        details: {},
        documents: {},
        experience: null,
        bank: {},
      },
      error: null,
    });
  },

  // ─── User Actions ──────────────────────────────────────────────────

  setUser: (user) => {
    set({ user });
    AsyncStorage.setItem('user', JSON.stringify(user));
  },

  setWorker: (worker) => {
    set({ worker });
    AsyncStorage.setItem('worker', JSON.stringify(worker));
  },

  updateUser: (data) => {
    set((state) => ({
      user: { ...state.user, ...data },
    }));
    // Update storage
    const user = get().user;
    AsyncStorage.setItem('user', JSON.stringify(user));
  },

  // ─── Online Toggle ──────────────────────────────────────────────────

  toggleOnline: async () => {
    try {
      const current = get().isOnline;
      const result = await workerService.toggleAvailability();
      set({ isOnline: !current });
      // Update worker state
      const worker = get().worker;
      if (worker) {
        set({ worker: { ...worker, isAvailable: !current } });
      }
    } catch (error) {
      console.error('Toggle online error:', error);
      throw error;
    }
  },

  setOnline: (status) => set({ isOnline: status }),

  // ─── Registration ──────────────────────────────────────────────────

  updateRegistration: (data) =>
    set((state) => ({
      registrationData: { ...state.registrationData, ...data },
    })),

  completeRegistration: () =>
    set((state) => {
      const { details, category, subcategory, selectedSkills, isSupervisor, experience, bank } =
        state.registrationData;
      const newUser = {
        ...details,
        phone: state.phoneNumber,
        category,
        subcategory,
        selectedSkills,
        isSupervisor,
        experience,
        bank,
        status: 'pending',
        rating: 0,
        totalJobs: 0,
        wallet: 0,
        joined: new Date().toLocaleDateString('en-IN'),
      };
      return {
        isAuthenticated: true,
        user: newUser,
        worker: { ...details, category: category?.id },
      };
    }),

  approveUser: () =>
    set((state) => ({
      user: { ...state.user, status: 'approved' },
      worker: { ...state.worker, isVerified: true },
    })),

  // ─── Jobs ──────────────────────────────────────────────────────────

  setActiveJob: (jobId) => set({ activeJobId: jobId }),
  setJobOtpVerified: (val) => set({ jobOtpVerified: val }),
  clearActiveJob: () => set({ activeJobId: null, jobOtpVerified: false }),

  // ─── Wallet ────────────────────────────────────────────────────────

  updateWallet: (amount) => {
    set((state) => ({
      user: { ...state.user, wallet: (state.user?.wallet || 0) + amount },
    }));
    // Update storage
    const user = get().user;
    AsyncStorage.setItem('user', JSON.stringify(user));
  },

  // ─── Notifications ──────────────────────────────────────────────────

  fetchUnreadCount: async () => {
    try {
      if (!get().isAuthenticated) return;
      const result = await notificationService.getMyNotifications({ unreadOnly: true });
      const unread = result?.items?.filter((n) => !n.isRead)?.length || 0;
      set({ unreadNotifications: unread });
    } catch (error) {
      console.error('Fetch unread count error:', error);
    }
  },

  markNotificationsRead: async () => {
    try {
      await notificationService.markAllAsRead();
      set({ unreadNotifications: 0 });
    } catch (error) {
      console.error('Mark notifications read error:', error);
    }
  },

  decrementUnread: () => {
    set((state) => ({
      unreadNotifications: Math.max(0, state.unreadNotifications - 1),
    }));
  },

  // ─── Earnings ────────────────────────────────────────────────────────

  fetchEarnings: async () => {
    try {
      const summary = await earningsService.getSummary();
      return summary;
    } catch (error) {
      console.error('Fetch earnings error:', error);
      return null;
    }
  },

  // ─── Error Handling ─────────────────────────────────────────────────

  setError: (error) => set({ error }),
  clearError: () => set({ error: null }),

  // ─── Loading ────────────────────────────────────────────────────────

  setLoading: (isLoading) => set({ isLoading }),
}));

export default useAppStore;