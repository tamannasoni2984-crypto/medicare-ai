
import { useEffect, useState } from "react";
import { MediCareLogo } from "./components/MediCareLogo";
import "./App.css";
import VideoConsultation from "./components/VideoConsultation";

const API_URL = import.meta.env.VITE_API_URL || "/api";
const DEMO_PATIENT_ID = "demo-patient-001";

const formatDoctorName = (name) => {
  if (!name) return "";
  const trimmed = String(name).trim();
  return /^dr\.?\s/i.test(trimmed) ? trimmed : `Dr. ${trimmed}`;
};

function App() {
  const [activeTab, setActiveTab] = useState("dashboard");
  const [activeVideoAppointment, setActiveVideoAppointment] = useState(null);

  // URL Route management (supports / and /admin, as well as /#admin)
  const [currentPath, setCurrentPath] = useState(
    () => window.location.pathname + window.location.hash
  );

  useEffect(() => {
    const handleLocationChange = () => {
      setCurrentPath(window.location.pathname + window.location.hash);
    };
    window.addEventListener("popstate", handleLocationChange);
    window.addEventListener("hashchange", handleLocationChange);
    return () => {
      window.removeEventListener("popstate", handleLocationChange);
      window.removeEventListener("hashchange", handleLocationChange);
    };
  }, []);

  const navigate = (path) => {
    window.history.pushState({}, "", path);
    setCurrentPath(window.location.pathname + window.location.hash);
    setAuthError("");
    setAuthSuccess("");
  };

  const isAdminRoute =
    currentPath.toLowerCase().includes("/admin") ||
    currentPath.toLowerCase().includes("#admin");

  // Authentication state - initial null so website opens on login screen first
  const [token, setToken] = useState("");
  const [currentUser, setCurrentUser] = useState(null);
  const [authMode, setAuthMode] = useState("login");
  const [loginPortalRole, setLoginPortalRole] = useState("patient"); // "patient" | "doctor"
  const [loginInfoModal, setLoginInfoModal] = useState(null); // null | "about" | "contact"
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState("");
  const [authSuccess, setAuthSuccess] = useState("");

  // Separate form state per portal so Patient & Doctor logins never mix saved/typed credentials
  const [patientAuthForm, setPatientAuthForm] = useState({
    full_name: "",
    email: "",
    password: "",
  });
  const [doctorAuthForm, setDoctorAuthForm] = useState({
    email: "",
    password: "",
  });

  // Password visibility (Eye Unhide / Hide toggles) across login, reset & logged-in forms
  const [showPatientPassword, setShowPatientPassword] = useState(false);
  const [showDoctorPassword, setShowDoctorPassword] = useState(false);
  const [showAdminPassword, setShowAdminPassword] = useState(false);
  const [showResetNewPassword, setShowResetNewPassword] = useState(false);
  const [showResetConfirmPassword, setShowResetConfirmPassword] = useState(false);
  const [showAdminCreateDoctorPassword, setShowAdminCreateDoctorPassword] = useState(false);
  const [showTabCreateDoctorPassword, setShowTabCreateDoctorPassword] = useState(false);

  // Saved login info separated strictly by role (patient, doctor, admin)
  const loadSavedAccountsForRole = (roleKey) => {
    try {
      const raw = localStorage.getItem(`medicare_saved_logins_${roleKey}`);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  };

  const [savedPatientLogins, setSavedPatientLogins] = useState(() => loadSavedAccountsForRole("patient"));
  const [savedDoctorLogins, setSavedDoctorLogins] = useState(() => loadSavedAccountsForRole("doctor"));
  const [savedAdminLogins, setSavedAdminLogins] = useState(() => loadSavedAccountsForRole("admin"));
  const [rememberPatientLogin, setRememberPatientLogin] = useState(true);
  const [rememberDoctorLogin, setRememberDoctorLogin] = useState(true);
  const [rememberAdminLogin, setRememberAdminLogin] = useState(true);

  // Dedicated Admin session state (isolated for security)
  const [adminToken, setAdminToken] = useState("");
  const [adminUser, setAdminUser] = useState(null);
  const [adminForm, setAdminForm] = useState({ email: "", password: "" });
  const [adminAuthLoading, setAdminAuthLoading] = useState(false);
  const [adminAuthError, setAdminAuthError] = useState("");
  const [adminAuthSuccess, setAdminAuthSuccess] = useState("");

  // Admin portal state
  const [allUsers, setAllUsers] = useState([]);
  const [adminSubTab, setAdminSubTab] = useState("overview");
  const [clinivaSelectedDay, setClinivaSelectedDay] = useState(new Date().getDate());
  const [clinivaDemographicsTab, setClinivaDemographicsTab] = useState("Weekly");
  const [userToDelete, setUserToDelete] = useState(null);
  const [deletingUserId, setDeletingUserId] = useState(null);
  const [updatingRoleId, setUpdatingRoleId] = useState(null);

  // Cliniva Staff Management state
  const [staffSearch, setStaffSearch] = useState("");
  const [staffSelectedIds, setStaffSelectedIds] = useState([]);
  const [selectedStaffMember, setSelectedStaffMember] = useState(null);
  const [editingStaffMember, setEditingStaffMember] = useState(null);
  const [showAddStaffModal, setShowAddStaffModal] = useState(false);
  const [staffList, setStaffList] = useState([
    { id: "st-1", name: "Ashton Cox", gender: "female", designation: "Compounder", mobile: "1234567890", email: "ashton.cox@hospital.com", date_of_joining: "01/15/2016", address: "11, Shyam Appt, Rajkot", salary: "25000", shift: "Morning" },
    { id: "st-2", name: "Jessica Williams", gender: "female", designation: "Nurse", mobile: "9876543210", email: "jessica.williams@hospital.com", date_of_joining: "02/20/2017", address: "23, Green Park, Surat", salary: "30000", shift: "Night" },
    { id: "st-3", name: "Oliver Jones", gender: "male", designation: "Receptionist", mobile: "1122334455", email: "oliver.jones@hospital.com", date_of_joining: "01/05/2018", address: "45, Sunrise Villa, Ahmedabad", salary: "20000", shift: "Morning" },
    { id: "st-4", name: "Michael Brown", gender: "male", designation: "Lab Technician", mobile: "2233445566", email: "michael.brown@hospital.com", date_of_joining: "07/10/2015", address: "78, River Side, Baroda", salary: "35000", shift: "Day" },
    { id: "st-5", name: "Emma Davis", gender: "female", designation: "Pharmacist", mobile: "3344556677", email: "emma.davis@hospital.com", date_of_joining: "09/11/2019", address: "90, Sunlight Plaza, Surat", salary: "28000", shift: "Evening" },
    { id: "st-6", name: "Jack Wilson", gender: "male", designation: "Security Guard", mobile: "4455667788", email: "jack.wilson@hospital.com", date_of_joining: "09/25/2014", address: "32, Hill View, Rajkot", salary: "18000", shift: "Night" },
    { id: "st-7", name: "Lucas Martin", gender: "male", designation: "Pharmacist", mobile: "5566770099", email: "lucas.martin@hospital.com", date_of_joining: "05/20/2012", address: "56, Park Avenue, Surat", salary: "15000", shift: "Morning" },
    { id: "st-8", name: "Lily Thomas", gender: "female", designation: "Accountant", mobile: "6677889900", email: "lily.thomas@hospital.com", date_of_joining: "08/14/2016", address: "14, Central Plaza, Ahmedabad", salary: "40000", shift: "Day" },
    { id: "st-9", name: "Harry Johnson", gender: "male", designation: "Ward Boy", mobile: "7788990011", email: "harry.johnson@hospital.com", date_of_joining: "06/22/2019", address: "29, Pearl City, Baroda", salary: "17000", shift: "Night" },
    { id: "st-10", name: "Sophia Moore", gender: "female", designation: "Radiologist", mobile: "8899001122", email: "sophia.moore@hospital.com", date_of_joining: "04/01/2018", address: "77, Blue Moon, Ahmedabad", salary: "45000", shift: "Day" },
  ]);
  const [newStaffForm, setNewStaffForm] = useState({
    name: "",
    gender: "female",
    designation: "Nurse",
    mobile: "",
    email: "",
    date_of_joining: new Date().toISOString().slice(0, 10),
    address: "",
    salary: "30000",
    shift: "Day"
  });

  // Chatbot & Sidebar History state (ChatGPT / Claude style)
  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState([]);
  const [chatLoading, setChatLoading] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [chats, setChats] = useState([]);
  const [currentChatId, setCurrentChatId] = useState(null);

  // Medical records state & compact uploader dropdown
  const [patientId, setPatientId] = useState(DEMO_PATIENT_ID);
  const [selectedFile, setSelectedFile] = useState(null);
  const [reports, setReports] = useState([]);
  const [uploadLoading, setUploadLoading] = useState(false);
  const [recordsLoading, setRecordsLoading] = useState(false);
  const [deletingReportId, setDeletingReportId] = useState(null);
  const [recordMessage, setRecordMessage] = useState("");
  const [recordError, setRecordError] = useState("");
  const [isUploaderOpen, setIsUploaderOpen] = useState(false);
  const [isReportsOpen, setIsReportsOpen] = useState(true);
  const [collapsedReports, setCollapsedReports] = useState({});

  // Complete healthcare management modules
  const [patients, setPatients] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [feedback, setFeedback] = useState([]);
  const [moduleLoading, setModuleLoading] = useState(false);
  const [moduleError, setModuleError] = useState("");
  const [moduleMessage, setModuleMessage] = useState("");
  const [patientForm, setPatientForm] = useState({ full_name: "", email: "", phone: "", date_of_birth: "", gender: "", address: "", profile_photo: "" });
  const [doctorForm, setDoctorForm] = useState({ full_name: "", email: "", password: "", specialization: "", qualification: "", experience_years: 0, bio: "" });
  const [appointmentForm, setAppointmentForm] = useState({ patient_id: "", doctor_id: "", appointment_date: "", reason: "" });
  const [bookingMode, setBookingMode] = useState("self"); // "self" | "new" | or existing patient id string
  const [newPatientFields, setNewPatientFields] = useState({
    full_name: "",
    email: "",
    phone: "",
    gender: "",
    date_of_birth: "",
  });
  const [feedbackForm, setFeedbackForm] = useState({ appointment_id: "", rating: 5, comment: "" });

  const toggleReportCollapse = (reportId) => {
    setCollapsedReports((prev) => ({
      ...prev,
      [reportId]: !prev[reportId],
    }));
  };

  // Confirmation popup / modal state
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [reportToDelete, setReportToDelete] = useState(null);
  const [chatToDelete, setChatToDelete] = useState(null);
  const [patientToDelete, setPatientToDelete] = useState(null);
  const [editingPatient, setEditingPatient] = useState(null);
  const [editingDoctor, setEditingDoctor] = useState(null);
  const [appointmentToDelete, setAppointmentToDelete] = useState(null);
  const [appointmentToCancel, setAppointmentToCancel] = useState(null);
  const [notificationToDelete, setNotificationToDelete] = useState(null);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [navCollapsed, setNavCollapsed] = useState(() => {
    try {
      return localStorage.getItem("medicare_nav_collapsed") === "true";
    } catch {
      return false;
    }
  });

  const toggleNav = () => {
    if (window.innerWidth <= 992) {
      setMobileNavOpen((prev) => !prev);
    } else {
      setNavCollapsed((prev) => {
        const next = !prev;
        try {
          localStorage.setItem("medicare_nav_collapsed", String(next));
        } catch { }
        return next;
      });
    }
  };
  const [patientSearch, setPatientSearch] = useState("");
  const [adminAppointmentFilter, setAdminAppointmentFilter] = useState("all");

  // Dynamic Patient Vitals & Telemetry
  const [patientVitals, setPatientVitals] = useState(() => {
    try {
      const saved = localStorage.getItem("medicare_patient_vitals");
      if (saved) return JSON.parse(saved);
    } catch { }
    return {
      bp_sys: 118,
      bp_dia: 75,
      heart_rate: 72,
      glucose: 95,
      blood_count: 9.4,
      weight: 68.5,
      last_updated: "Today, Just now"
    };
  });
  const [showVitalsModal, setShowVitalsModal] = useState(false);
  const [vitalsForm, setVitalsForm] = useState(patientVitals);

  // Dynamic Patient Medication Reminders
  const [patientMeds, setPatientMeds] = useState([
    { id: "m1", name: "Amoxicillin", dose: "500mg · Twice daily", time: "Morning & Night", taken: true },
    { id: "m2", name: "Vitamin D3", dose: "1000 IU · Daily", time: "After breakfast", taken: true },
    { id: "m3", name: "Paracetamol", dose: "650mg · As needed", time: "Post dinner", taken: false },
    { id: "m4", name: "Cetirizine", dose: "10mg · Bedtime", time: "Before sleep", taken: false }
  ]);

  // Doctor mini calendar selected day filter
  const [docCalendarDay, setDocCalendarDay] = useState(() => new Date().getDate());

  // Forgot Password / Reset Password modal state (works on both Public & Admin login pages)
  const [forgotModalOpen, setForgotModalOpen] = useState(false);
  const [forgotPortal, setForgotPortal] = useState("public");
  const [forgotStep, setForgotStep] = useState("request"); // "request" | "reset"
  const [forgotForm, setForgotForm] = useState({
    email: "",
    reset_code: "",
    new_password: "",
    confirm_password: "",
  });
  const [forgotLoading, setForgotLoading] = useState(false);
  const [forgotError, setForgotError] = useState("");
  const [forgotInfo, setForgotInfo] = useState("");
  const [forgotDevCode, setForgotDevCode] = useState("");

  // Close modals on Escape key & lock scroll when open
  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setShowLogoutModal(false);
        setReportToDelete(null);
        setChatToDelete(null);
        setUserToDelete(null);
        setPatientToDelete(null);
        setEditingPatient(null);
        setEditingDoctor(null);
        setAppointmentToDelete(null);
        setAppointmentToCancel(null);
        setNotificationToDelete(null);
        setActiveVideoAppointment(null);
        setForgotModalOpen(false);
      }
    };

    if (
      showLogoutModal ||
      reportToDelete ||
      chatToDelete ||
      userToDelete ||
      patientToDelete ||
      editingPatient ||
      editingDoctor ||
      appointmentToDelete ||
      appointmentToCancel ||
      notificationToDelete ||
      activeVideoAppointment ||
      forgotModalOpen
    ) {
      window.addEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "unset";
    }

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "unset";
    };
  }, [
    showLogoutModal,
    reportToDelete,
    chatToDelete,
    userToDelete,
    patientToDelete,
    editingPatient,
    editingDoctor,
    appointmentToDelete,
    appointmentToCancel,
    notificationToDelete,
    activeVideoAppointment,
    forgotModalOpen,
  ]);

  // Clear transient action banners whenever the user switches tabs
  useEffect(() => {
    setModuleMessage("");
    setModuleError("");
  }, [activeTab]);

  const suggestedQuestions = [
    "What are the benefits of regular physical activity?",
    "How can I maintain a balanced diet?",
    "Why is getting enough sleep important?",
    "How can I maintain good hygiene?",
  ];

  // Common authenticated request headers (routes adminToken for admin views)
  const getAuthHeaders = () => ({
    Authorization: `Bearer ${isAdminRoute ? (adminToken || token) : token}`,
    "ngrok-skip-browser-warning": "true",
  });

  // Load current user's profile
  const loadProfile = async (savedToken) => {
    try {
      const response = await fetch(`${API_URL}/auth/me`, {
        headers: {
          Authorization: `Bearer ${savedToken}`,
        },
      });

      if (!response.ok) {
        throw new Error("Session expired. Please log in again.");
      }

      const user = await response.json();
      setCurrentUser(user);
      return user;
    } catch (error) {
      localStorage.removeItem("access_token");
      sessionStorage.removeItem("access_token");
      setToken("");
      setCurrentUser(null);
      setAuthError(error.message);
      return null;
    }
  };

  // Load administrator profile
  const loadAdminProfile = async (savedToken) => {
    try {
      const response = await fetch(`${API_URL}/auth/me`, {
        headers: {
          Authorization: `Bearer ${savedToken}`,
        },
      });

      if (!response.ok) {
        throw new Error("Admin session expired.");
      }

      const user = await response.json();
      if (user.role !== "admin") {
        throw new Error("Access Denied: Account lacks administrator privileges.");
      }
      setAdminUser(user);
      return user;
    } catch {
      sessionStorage.removeItem("admin_access_token");
      setAdminToken("");
      setAdminUser(null);
      return null;
    }
  };

  // Restore active sessions from sessionStorage on reload
  useEffect(() => {
    const saved = sessionStorage.getItem("access_token");
    if (saved) {
      setToken(saved);
      loadProfile(saved);
    }
    const savedAdmin = sessionStorage.getItem("admin_access_token");
    if (savedAdmin) {
      setAdminToken(savedAdmin);
      loadAdminProfile(savedAdmin);
    }
  }, []);

  const persistSavedLogin = (roleKey, user) => {
    if (!user?.email) return;
    const entry = {
      email: user.email,
      full_name: user.full_name || user.email,
      role: roleKey,
      lastLogin: new Date().toISOString(),
    };
    const updateList = (prev) => {
      const next = [entry, ...prev.filter((item) => item.email.toLowerCase() !== user.email.toLowerCase())].slice(0, 4);
      try {
        localStorage.setItem(`medicare_saved_logins_${roleKey}`, JSON.stringify(next));
      } catch { }
      return next;
    };
    if (roleKey === "patient") setSavedPatientLogins(updateList);
    else if (roleKey === "doctor") setSavedDoctorLogins(updateList);
    else if (roleKey === "admin") setSavedAdminLogins(updateList);
  };

  const removeSavedLogin = (roleKey, emailToRemove) => {
    const filterList = (prev) => {
      const next = prev.filter((item) => item.email.toLowerCase() !== emailToRemove.toLowerCase());
      try {
        localStorage.setItem(`medicare_saved_logins_${roleKey}`, JSON.stringify(next));
      } catch { }
      return next;
    };
    if (roleKey === "patient") setSavedPatientLogins(filterList);
    else if (roleKey === "doctor") setSavedDoctorLogins(filterList);
    else if (roleKey === "admin") setSavedAdminLogins(filterList);
  };

  const renderPasswordEyeButton = (isVisible, onToggle) => (
    <button
      type="button"
      className={`password-eye-btn ${isVisible ? "is-visible" : ""}`}
      onClick={onToggle}
      aria-label={isVisible ? "Hide password" : "Unhide / Show password"}
      title={isVisible ? "Hide password" : "Show password (Unhide)"}
    >
      {isVisible ? (
        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
          <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
          <path d="M14.12 14.12a3 3 0 1 1-4.24-4.24" />
          <line x1="1" y1="1" x2="23" y2="23" />
        </svg>
      ) : (
        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
          <circle cx="12" cy="12" r="3" />
        </svg>
      )}
      <span className="password-eye-text">{isVisible ? "Hide" : "Show"}</span>
    </button>
  );

  // Registration and login
  const handleAuth = async (event) => {
    event.preventDefault();

    setAuthLoading(true);
    setAuthError("");
    setAuthSuccess("");

    try {
      if (authMode === "register") {
        if (loginPortalRole !== "patient") {
          throw new Error("Doctor registration is restricted. Only hospital administrators can create doctor accounts.");
        }
        const response = await fetch(`${API_URL}/auth/register`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            full_name: patientAuthForm.full_name.trim(),
            email: patientAuthForm.email.trim(),
            password: patientAuthForm.password,
          }),
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.detail || "Registration failed.");
        }

        setAuthSuccess("Registration successful! Please log in.");

        setPatientAuthForm({
          full_name: "",
          email: patientAuthForm.email,
          password: "",
        });

        setAuthMode("login");
      } else {
        const activeForm = loginPortalRole === "doctor" ? doctorAuthForm : patientAuthForm;
        const formData = new URLSearchParams();

        formData.append("username", activeForm.email.trim());
        formData.append("password", activeForm.password);

        const portalParam = loginPortalRole === "doctor" ? "doctor" : "patient";
        const response = await fetch(`${API_URL}/auth/login?portal=${encodeURIComponent(portalParam)}`, {
          method: "POST",
          headers: {
            "Content-Type": "application/x-www-form-urlencoded",
          },
          body: formData,
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.detail || "Login failed.");
        }

        const profileRes = await fetch(`${API_URL}/auth/me`, {
          headers: {
            Authorization: `Bearer ${data.access_token}`,
          },
        });
        if (!profileRes.ok) {
          throw new Error("Unable to verify user profile.");
        }
        const user = await profileRes.json();

        if (loginPortalRole === "doctor" && user.role !== "doctor") {
          sessionStorage.removeItem("access_token");
          setToken("");
          setCurrentUser(null);
          throw new Error("Access Denied: Only authorized doctors can log in here. Patients do not have access to the Doctor Portal.");
        }
        if (loginPortalRole === "patient" && user.role === "doctor") {
          sessionStorage.removeItem("access_token");
          setToken("");
          setCurrentUser(null);
          throw new Error("This account is registered as a Doctor. Please click 'Doctor Login' to sign in.");
        }
        if (loginPortalRole === "patient" && user.role === "admin") {
          sessionStorage.removeItem("access_token");
          setToken("");
          setCurrentUser(null);
          throw new Error("Administrator accounts must sign in through the Admin Portal (/admin).");
        }

        if (loginPortalRole === "doctor" && rememberDoctorLogin) {
          persistSavedLogin("doctor", user);
        } else if (loginPortalRole === "patient" && rememberPatientLogin) {
          persistSavedLogin("patient", user);
        }

        sessionStorage.setItem("access_token", data.access_token);
        setToken(data.access_token);
        setCurrentUser(user);
        setAuthSuccess("");
        setAuthError("");
        setShowPatientPassword(false);
        setShowDoctorPassword(false);
        setActiveTab("dashboard");
      }
    } catch (error) {
      setAuthError(error.message);
    } finally {
      setAuthLoading(false);
    }
  };

  // Dedicated restricted admin login handler
  const handleAdminAuth = async (event) => {
    event.preventDefault();
    setAdminAuthLoading(true);
    setAdminAuthError("");
    setAdminAuthSuccess("");

    try {
      const formData = new URLSearchParams();
      formData.append("username", adminForm.email.trim());
      formData.append("password", adminForm.password);

      const response = await fetch(`${API_URL}/auth/login?portal=admin`, {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: formData,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Authentication failed. Invalid administrator credentials.");
      }

      // Verify the authenticated user account has role === 'admin'
      const profileResponse = await fetch(`${API_URL}/auth/me`, {
        headers: {
          Authorization: `Bearer ${data.access_token}`,
        },
      });

      if (!profileResponse.ok) {
        throw new Error("Unable to verify user account privileges.");
      }

      const user = await profileResponse.json();

      if (user.role !== "admin") {
        sessionStorage.removeItem("admin_access_token");
        setAdminToken("");
        setAdminUser(null);
        throw new Error("Access Denied: This account is NOT an administrator. Access is restricted exclusively to verified administrators.");
      }

      if (rememberAdminLogin) {
        persistSavedLogin("admin", user);
      }

      sessionStorage.setItem("admin_access_token", data.access_token);
      setAdminToken(data.access_token);
      setAdminUser(user);
      setAdminAuthSuccess("");
      setAdminAuthError("");
      setShowAdminPassword(false);
      setAdminForm({ email: "", password: "" });
      setAdminSubTab("overview");
      setActiveTab("dashboard");
    } catch (error) {
      setAdminAuthError(error.message);
    } finally {
      setAdminAuthLoading(false);
    }
  };

  // Dedicated Admin Logout
  const handleAdminLogout = () => {
    sessionStorage.removeItem("admin_access_token");
    setAdminToken("");
    setAdminUser(null);
    setAdminAuthError("");
    setAdminAuthSuccess("");
    setShowAdminPassword(false);
    setAdminForm({ email: "", password: "" });
  };

  // Open Forgot Password modal from either Public Login or Admin Login
  const openForgotPassword = (portalType = "public") => {
    setForgotPortal(portalType);
    setForgotStep("request");
    setForgotError("");
    setForgotInfo("");
    setForgotDevCode("");
    setForgotForm({
      email: "",
      reset_code: "",
      new_password: "",
      confirm_password: "",
    });
    setForgotModalOpen(true);
  };

  const handleForgotPasswordRequest = async (event) => {
    event.preventDefault();
    setForgotError("");
    setForgotInfo("");
    setForgotDevCode("");

    const email = forgotForm.email.trim().toLowerCase();
    if (!email || !email.includes("@")) {
      setForgotError("Please enter a valid email address.");
      return;
    }

    setForgotLoading(true);
    try {
      const response = await fetch(`${API_URL}/auth/forgot-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, portal: forgotPortal }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(data.detail || "Unable to start password reset.");
      }

      setForgotInfo(
        data.message || "Verification code generated. Enter it below with your new password."
      );
      if (data.dev_reset_code) {
        setForgotDevCode(data.dev_reset_code);
      }
      setForgotStep("reset");
    } catch (error) {
      setForgotError(error.message);
    } finally {
      setForgotLoading(false);
    }
  };

  const handleResetPasswordSubmit = async (event) => {
    event.preventDefault();
    setForgotError("");
    setForgotInfo("");

    if (!forgotForm.reset_code.trim()) {
      setForgotError("Please enter the 6-digit verification code.");
      return;
    }
    if (forgotForm.new_password.length < 8) {
      setForgotError("New password must be at least 8 characters long.");
      return;
    }
    if (forgotForm.new_password !== forgotForm.confirm_password) {
      setForgotError("Passwords do not match. Please re-enter carefully.");
      return;
    }

    setForgotLoading(true);
    try {
      const response = await fetch(`${API_URL}/auth/reset-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: forgotForm.email.trim().toLowerCase(),
          reset_code: forgotForm.reset_code.trim(),
          new_password: forgotForm.new_password,
          portal: forgotPortal,
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(data.detail || "Unable to reset password.");
      }

      const successMsg =
        data.message || "Password reset successfully! You can now log in.";

      setForgotModalOpen(false);
      setForgotDevCode("");
      setForgotForm({
        email: "",
        reset_code: "",
        new_password: "",
        confirm_password: "",
      });

      if (forgotPortal === "admin") {
        setAdminAuthError("");
        setAdminAuthSuccess(successMsg);
      } else {
        setAuthMode("login");
        setAuthError("");
        setAuthSuccess(successMsg);
      }
    } catch (error) {
      setForgotError(error.message);
    } finally {
      setForgotLoading(false);
    }
  };

  // Logout
  const handleLogout = () => {
    setShowLogoutModal(false);
    sessionStorage.removeItem("access_token");
    localStorage.removeItem("access_token");

    setToken("");
    setCurrentUser(null);
    setReports([]);
    setMessages([]);
    setQuestion("");
    setRecordMessage("");
    setRecordError("");
    setActiveTab("dashboard");
    setChats([]);
    setCurrentChatId(null);
    setIsUploaderOpen(false);
    setAllUsers([]);
    setShowPatientPassword(false);
    setShowDoctorPassword(false);

    setPatientAuthForm({
      full_name: "",
      email: "",
      password: "",
    });
    setDoctorAuthForm({
      email: "",
      password: "",
    });
  };

  // Storage key for user-specific chat history
  const getChatStorageKey = (user = currentUser) => {
    return user ? `medicare_chats_${user.id || user.email}` : "medicare_chats_guest";
  };

  // Load chat history when current user changes / logs in
  useEffect(() => {
    try {
      const key = getChatStorageKey(currentUser);
      const saved = localStorage.getItem(key);
      if (saved) {
        const parsed = JSON.parse(saved);
        setChats(parsed);
      } else {
        setChats([]);
      }
    } catch (error) {
      console.error("Failed to load chat history:", error);
      setChats([]);
    }
  }, [currentUser]);

  // Save chat history to localStorage
  const saveChats = (newChats) => {
    setChats(newChats);
    try {
      const key = getChatStorageKey(currentUser);
      localStorage.setItem(key, JSON.stringify(newChats));
    } catch (error) {
      console.error("Failed to save chat history:", error);
    }
  };

  // New Chat (ChatGPT / Claude style)
  const startNewChat = () => {
    setCurrentChatId(null);
    setMessages([]);
    setQuestion("");
    if (window.innerWidth < 768) {
      setSidebarOpen(false);
    }
  };

  // Select a chat from history
  const selectChat = (chat) => {
    setCurrentChatId(chat.id);
    setMessages(chat.messages || []);
    setQuestion("");
    if (window.innerWidth < 768) {
      setSidebarOpen(false);
    }
  };

  // Prompt delete chat confirmation popup
  const promptDeleteChat = (chat) => {
    setChatToDelete(chat);
  };

  // Confirm and execute deleting chat
  const confirmDeleteChat = () => {
    if (!chatToDelete) return;
    const chatId = chatToDelete.id;
    setChatToDelete(null);

    const updated = chats.filter((c) => c.id !== chatId);
    saveChats(updated);
    if (currentChatId === chatId) {
      startNewChat();
    }
  };

  // Chatbot send message with session tracking
  const sendMessage = async (text = question) => {
    const userQuestion = text.trim();

    if (!userQuestion || chatLoading) return;

    const userMessage = { role: "user", text: userQuestion };
    const newMessages = [...messages, userMessage];

    setMessages(newMessages);
    setQuestion("");
    setChatLoading(true);

    // Track or create chat session
    let activeId = currentChatId;
    if (!activeId) {
      activeId = "chat_" + Date.now();
      setCurrentChatId(activeId);
      const title =
        userQuestion.length > 34
          ? userQuestion.slice(0, 34) + "..."
          : userQuestion;
      const newChat = {
        id: activeId,
        title,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        messages: newMessages,
      };
      saveChats([newChat, ...chats]);
    } else {
      const updated = chats.map((c) =>
        c.id === activeId
          ? {
            ...c,
            updatedAt: new Date().toISOString(),
            messages: newMessages,
          }
          : c
      );
      saveChats(updated);
    }

    try {
      const response = await fetch(`${API_URL}/chat`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          question: userQuestion,
        }),
      });

      if (!response.ok) {
        throw new Error("Unable to connect to MediCare AI.");
      }

      const data = await response.json();
      const assistantMessage = {
        role: "assistant",
        text: data.answer || "I couldn't generate an answer.",
      };

      const finalMessages = [...newMessages, assistantMessage];
      setMessages(finalMessages);

      // Save assistant response to session
      setChats((prev) => {
        const updated = prev.map((c) =>
          c.id === activeId
            ? {
              ...c,
              updatedAt: new Date().toISOString(),
              messages: finalMessages,
            }
            : c
        );
        try {
          const key = getChatStorageKey(currentUser);
          localStorage.setItem(key, JSON.stringify(updated));
        } catch (e) {
          console.error("Storage error:", e);
        }
        return updated;
      });
    } catch (error) {
      const errorMsg = {
        role: "assistant",
        text: error.message || "Something went wrong.",
      };
      const finalMessages = [...newMessages, errorMsg];
      setMessages(finalMessages);

      setChats((prev) => {
        const updated = prev.map((c) =>
          c.id === activeId
            ? {
              ...c,
              updatedAt: new Date().toISOString(),
              messages: finalMessages,
            }
            : c
        );
        try {
          const key = getChatStorageKey(currentUser);
          localStorage.setItem(key, JSON.stringify(updated));
        } catch (e) {
          console.error("Storage error:", e);
        }
        return updated;
      });
    } finally {
      setChatLoading(false);
    }
  };

  // Broadcast cross-tab data updates so Patient, Doctor, and Admin blocks sync immediately
  const broadcastDataSync = (scope = "all") => {
    try {
      const payload = { scope, ts: Date.now() };
      if (typeof BroadcastChannel !== "undefined") {
        const channel = new BroadcastChannel("medicare-ai-sync");
        channel.postMessage(payload);
        channel.close();
      }
      localStorage.setItem("medicare_ai_last_sync", JSON.stringify(payload));
    } catch {
      // ignore storage/channel errors in restricted environments
    }
  };

  // Load saved medical reports
  const loadReports = async ({ silent = false } = {}) => {
    if (!token) return;

    if (!silent) setRecordsLoading(true);
    setRecordError("");

    try {
      const response = await fetch(
        `${API_URL}/medical-records/${encodeURIComponent(patientId)}`,
        {
          headers: getAuthHeaders(),
          cache: "no-store",
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Unable to load medical records.");
      }

      setReports(data.reports || []);
    } catch (error) {
      if (!silent) setRecordError(error.message);
    } finally {
      if (!silent) setRecordsLoading(false);
    }
  };

  // Load reports when Medical Records tab opens or patient dashboard is active
  useEffect(() => {
    if ((activeTab === "records" || (activeTab === "dashboard" && currentUser?.role === "patient")) && currentUser) {
      loadReports({ silent: true });
    }
  }, [activeTab, currentUser]);

  // Upload and summarize PDF
  const uploadReport = async (event) => {
    event.preventDefault();

    if (!selectedFile) {
      setRecordError("Please select a PDF medical report.");
      return;
    }

    if (!selectedFile.name.toLowerCase().endsWith(".pdf")) {
      setRecordError("Only PDF files are allowed.");
      return;
    }

    if (selectedFile.size > 10 * 1024 * 1024) {
      setRecordError("PDF file must be 10 MB or smaller.");
      return;
    }

    setUploadLoading(true);
    setRecordMessage("");
    setRecordError("");

    const formData = new FormData();
    formData.append("patient_id", patientId);
    formData.append("file", selectedFile);

    try {
      const response = await fetch(`${API_URL}/medical-records/upload`, {
        method: "POST",
        headers: getAuthHeaders(),
        body: formData,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Report upload failed.");
      }

      setRecordMessage("Report uploaded and processed successfully.");
      setSelectedFile(null);

      const fileInput = document.getElementById("medical-pdf");

      if (fileInput) {
        fileInput.value = "";
      }

      await loadReports({ silent: true });
      broadcastDataSync("records");
    } catch (error) {
      setRecordError(error.message);
    } finally {
      setUploadLoading(false);
    }
  };

  // Delete medical report confirmation & execution
  const promptDeleteReport = (report) => {
    setReportToDelete(report);
  };

  const confirmDeleteReport = async () => {
    if (!reportToDelete) return;

    const reportId = reportToDelete.id;
    setReportToDelete(null);
    setDeletingReportId(reportId);
    setRecordMessage("");
    setRecordError("");

    try {
      const response = await fetch(
        `${API_URL}/medical-records/${encodeURIComponent(reportId)}`,
        {
          method: "DELETE",
          headers: getAuthHeaders(),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Unable to delete report.");
      }

      setReports((previousReports) =>
        previousReports.filter((report) => report.id !== reportId)
      );

      setRecordMessage("Medical report deleted successfully.");
      broadcastDataSync("records");
    } catch (error) {
      setRecordError(error.message);
    } finally {
      setDeletingReportId(null);
    }
  };

  // Shared API helper for authenticated modules (no-store prevents stale cached GET responses)
  const apiRequest = async (path, options = {}) => {
    const response = await fetch(`${API_URL}${path}`, {
      cache: "no-store",
      ...options,
      headers: {
        ...(options.body && !(options.body instanceof FormData) ? { "Content-Type": "application/json" } : {}),
        ...getAuthHeaders(),
        ...(options.headers || {}),
      },
    });
    const data = response.status === 204 ? null : await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data?.detail || data?.message || `Request failed (${response.status})`);
    return data;
  };

  const loadManagement = async ({ silent = false } = {}) => {
    const activeToken = isAdminRoute ? (adminToken || token) : token;
    if (!activeToken) return;
    if (!silent) {
      setModuleLoading(true);
      setModuleError("");
    }

    // Load each module independently. One unavailable endpoint must not
    // prevent successful patient/doctor/appointment data from appearing.
    const requests = [
      ["patients", "/patients/", setPatients],
      ["doctors", "/doctors/", setDoctors],
      ["appointments", "/appointments/", setAppointments],
      ["notifications", "/notifications/", setNotifications],
    ];

    const errors = [];
    try {
      const results = await Promise.allSettled(
        requests.map(([, path]) => apiRequest(path))
      );

      results.forEach((result, index) => {
        const [label, , setter] = requests[index];
        if (result.status === "fulfilled") {
          const data = result.value;
          const key = label;
          const normalized = Array.isArray(data)
            ? data
            : Array.isArray(data?.[key])
              ? data[key]
              : Array.isArray(data?.items)
                ? data.items
                : [];
          setter(normalized);
        } else {
          errors.push(`${label}: ${result.reason?.message || "Request failed"}`);
        }
      });

      const effectiveRole = isAdminRoute ? adminUser?.role : currentUser?.role;
      if (effectiveRole === "admin") {
        const adminResults = await Promise.allSettled([
          apiRequest("/analytics/overview"),
          apiRequest("/feedback/"),
          apiRequest("/admin/users/"),
        ]);

        if (adminResults[0].status === "fulfilled") {
          setAnalytics(adminResults[0].value);
        } else {
          errors.push(`analytics: ${adminResults[0].reason?.message || "Request failed"}`);
        }

        if (adminResults[1].status === "fulfilled") {
          const data = adminResults[1].value;
          setFeedback(Array.isArray(data) ? data : data?.feedback || []);
        } else {
          errors.push(`feedback: ${adminResults[1].reason?.message || "Request failed"}`);
        }

        if (adminResults[2].status === "fulfilled") {
          const data = adminResults[2].value;
          setAllUsers(Array.isArray(data) ? data : []);
        } else {
          errors.push(`users: ${adminResults[2].reason?.message || "Request failed"}`);
        }
      } else if (effectiveRole === "doctor" || effectiveRole === "patient") {
        try {
          const fbData = await apiRequest("/feedback/");
          setFeedback(Array.isArray(fbData) ? fbData : fbData?.feedback || []);
        } catch { }
      }

      if (errors.length && !silent) {
        setModuleError(`Some sections could not load: ${errors.join(" | ")}`);
      }
    } catch (error) {
      if (!silent) {
        setModuleError(error.message || "Unable to load dashboard data.");
      }
    } finally {
      if (!silent) setModuleLoading(false);
    }
  };

  useEffect(() => {
    if (isAdminRoute) {
      if (adminUser?.role === "admin") {
        loadManagement();
      }
    } else if (currentUser) {
      loadManagement({ silent: activeTab === "chat" || activeTab === "records" });
    }
  }, [activeTab, adminSubTab, currentUser, adminUser, token, adminToken, isAdminRoute]);

  useEffect(() => {
    if (currentUser?.role === "doctor" && (bookingMode === "self" || !bookingMode)) {
      setBookingMode("new");
    } else if (currentUser?.role === "patient" && (!bookingMode || bookingMode === "")) {
      setBookingMode("self");
    }
  }, [currentUser?.role, bookingMode]);

  // Real-time sync across Patient, Doctor, and Admin blocks/tabs without needing page refresh
  useEffect(() => {
    const isLoggedIn = isAdminRoute ? adminUser?.role === "admin" : Boolean(currentUser);
    if (!isLoggedIn) return;

    const silentRefresh = () => {
      if (document.visibilityState === "hidden") return;
      loadManagement({ silent: true });
      if (!isAdminRoute && activeTab === "records") {
        loadReports({ silent: true });
      }
    };

    let channel = null;
    if (typeof BroadcastChannel !== "undefined") {
      channel = new BroadcastChannel("medicare-ai-sync");
      channel.onmessage = () => silentRefresh();
    }

    const handleStorage = (event) => {
      if (event.key === "medicare_ai_last_sync") {
        silentRefresh();
      }
    };

    const handleFocus = () => silentRefresh();
    const handleVisibility = () => {
      if (document.visibilityState === "visible") silentRefresh();
    };

    window.addEventListener("storage", handleStorage);
    window.addEventListener("focus", handleFocus);
    document.addEventListener("visibilitychange", handleVisibility);

    // Lightweight background polling (2.5s on appointments for instant Join updates, 5s elsewhere)
    const pollDelay = activeTab === "appointments" ? 2500 : 5000;
    const pollInterval = setInterval(silentRefresh, pollDelay);

    return () => {
      clearInterval(pollInterval);
      window.removeEventListener("storage", handleStorage);
      window.removeEventListener("focus", handleFocus);
      document.removeEventListener("visibilitychange", handleVisibility);
      if (channel) channel.close();
    };
  }, [isAdminRoute, adminUser, currentUser, token, adminToken, activeTab, patientId]);

  const loadAdminUsers = async () => {
    const effectiveRole = isAdminRoute ? adminUser?.role : currentUser?.role;
    if (effectiveRole !== "admin") return;
    try {
      const response = await fetch(`${API_URL}/admin/users/`, {
        headers: getAuthHeaders(),
        cache: "no-store",
      });
      if (response.ok) {
        const data = await response.json();
        setAllUsers(Array.isArray(data) ? data : []);
      }
    } catch (err) {
      console.error("Failed to load users:", err);
    }
  };

  const handleUpdateUserRole = async (userId, newRole) => {
    setUpdatingRoleId(userId);
    setModuleError("");
    setModuleMessage("");
    try {
      const response = await fetch(`${API_URL}/admin/users/${userId}/role`, {
        method: "PATCH",
        headers: {
          ...getAuthHeaders(),
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ role: newRole }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.detail || "Failed to update role.");
      }
      setAllUsers((prev) =>
        prev.map((u) => (u.id === userId ? { ...u, role: newRole } : u))
      );
      setModuleMessage(`User role updated to "${newRole}".`);
      await loadManagement({ silent: true });
      broadcastDataSync("users");
    } catch (err) {
      setModuleError(err.message);
    } finally {
      setUpdatingRoleId(null);
    }
  };

  const confirmDeleteUser = async () => {
    if (!userToDelete) return;
    const targetId = userToDelete.id;
    setUserToDelete(null);
    setDeletingUserId(targetId);
    setModuleError("");
    setModuleMessage("");
    try {
      const response = await fetch(`${API_URL}/admin/users/${targetId}`, {
        method: "DELETE",
        headers: getAuthHeaders(),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.detail || "Failed to delete user.");
      }
      setAllUsers((prev) => prev.filter((u) => u.id !== targetId));
      setModuleMessage(data.message || "User deleted successfully.");
      await loadManagement({ silent: true });
      broadcastDataSync("users");
    } catch (err) {
      setModuleError(err.message);
    } finally {
      setDeletingUserId(null);
    }
  };

  const runModuleAction = async (action, successText, syncScope = "all") => {
    setModuleError("");
    setModuleMessage("");
    try {
      await action();
      setModuleMessage(successText);
      await loadManagement({ silent: true });
      broadcastDataSync(syncScope);
    } catch (error) {
      setModuleError(error.message);
    }
  };

  // Compress & convert uploaded patient profile photo into a crisp square JPEG data URL
  const handlePatientPhotoFile = (file, onLoaded) => {
    if (!file) return;
    if (!file.type || !file.type.startsWith("image/")) {
      setModuleError("Please choose a valid image file (JPG, PNG, or WebP).");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setModuleError("Profile photo must be 5 MB or smaller.");
      return;
    }

    setModuleError("");
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const size = 256;
        const canvas = document.createElement("canvas");
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d");
        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        const dataUrl = canvas.toDataURL("image/jpeg", 0.82);
        onLoaded(dataUrl);
      };
      img.onerror = () => {
        setModuleError("Unable to read image file. Please try another photo.");
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  };

  const createPatient = (event) => {
    event.preventDefault();
    if (!patientForm.full_name?.trim()) {
      setModuleError("Please enter the patient's full name.");
      return;
    }
    if (!patientForm.phone?.trim() || patientForm.phone.trim().length < 5) {
      setModuleError("Please enter a valid phone number (at least 5 digits).");
      return;
    }
    const createdName = patientForm.full_name.trim();
    runModuleAction(async () => {
      const payload = {
        full_name: createdName,
        phone: patientForm.phone.trim(),
        email: patientForm.email?.trim() || null,
        date_of_birth: patientForm.date_of_birth || null,
        gender: patientForm.gender?.trim() || null,
        address: patientForm.address?.trim() || null,
        profile_photo: patientForm.profile_photo || null,
      };
      const created = await apiRequest("/patients/", {
        method: "POST",
        body: JSON.stringify(payload),
      });
      if (created && created.id) {
        setPatients((prev) => [created, ...prev.filter((p) => p.id !== created.id)]);
        setBookingMode(String(created.id));
      }
      setPatientForm({
        full_name: "",
        email: "",
        phone: "",
        date_of_birth: "",
        gender: "",
        address: "",
        profile_photo: "",
      });
      const photoInput = document.getElementById("patient-create-photo-input");
      if (photoInput) photoInput.value = "";
    }, `Patient "${createdName}" registered successfully!`, "patients");
  };

  const confirmDeletePatient = () => {
    if (!patientToDelete) return;
    const target = patientToDelete;
    setPatientToDelete(null);
    runModuleAction(
      async () => {
        await apiRequest(`/patients/${target.id}`, { method: "DELETE" });
        setPatients((prev) => prev.filter((p) => p.id !== target.id));
      },
      `Patient "${target.full_name}" deleted successfully.`,
      "patients"
    );
  };

  const saveEditPatient = (event) => {
    event.preventDefault();
    if (!editingPatient) return;
    const target = editingPatient;
    if (!target.full_name?.trim()) {
      setModuleError("Full name is required.");
      return;
    }
    if (!target.phone?.trim() || target.phone.trim().length < 5) {
      setModuleError("Valid phone number is required (min 5 digits).");
      return;
    }
    runModuleAction(async () => {
      const payload = {
        full_name: target.full_name.trim(),
        phone: target.phone.trim(),
        email: target.email?.trim() || null,
        date_of_birth: target.date_of_birth ? target.date_of_birth.slice(0, 10) : null,
        gender: target.gender?.trim() || null,
        address: target.address?.trim() || null,
        profile_photo: target.profile_photo || null,
      };
      const updated = await apiRequest(`/patients/${target.id}`, {
        method: "PUT",
        body: JSON.stringify(payload),
      });
      if (updated && updated.id) {
        setPatients((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
      }
      setEditingPatient(null);
    }, `Patient "${target.full_name}" updated successfully.`, "patients");
  };

  const bookForPatient = (patient) => {
    setBookingMode(String(patient.id));
    setAppointmentForm((prev) => ({
      ...prev,
      patient_id: String(patient.id),
      doctor_id:
        currentUser?.role === "doctor" && doctors[0]?.id
          ? String(doctors[0].id)
          : prev.doctor_id,
    }));
    setActiveTab("appointments");
  };

  const openFeedbackForAppointment = (appointment) => {
    setFeedbackForm((prev) => ({
      ...prev,
      appointment_id: String(appointment.id),
    }));
    setActiveTab("feedback");
  };

  const createDoctor = (event) => {
    event.preventDefault();
    const formSnapshot = { ...doctorForm };
    runModuleAction(async () => {
      const created = await apiRequest("/doctors/", {
        method: "POST",
        body: JSON.stringify({
          ...formSnapshot,
          experience_years: Number(formSnapshot.experience_years),
        }),
      });
      if (created && created.doctor_id) {
        setDoctors((prev) => [
          {
            id: created.doctor_id,
            full_name: created.name || formSnapshot.full_name,
            email: created.email || formSnapshot.email,
            specialization: created.specialization || formSnapshot.specialization,
            qualification: formSnapshot.qualification,
            experience_years: Number(formSnapshot.experience_years),
            availability: true,
            bio: formSnapshot.bio,
          },
          ...prev,
        ]);
      }
      setDoctorForm({
        full_name: "",
        email: "",
        password: "",
        specialization: "",
        qualification: "",
        experience_years: 0,
        bio: "",
      });
    }, "Doctor account created.", "doctors");
  };

  const toggleDoctorAvailability = (doctor) =>
    runModuleAction(
      async () => {
        const nextAvailability = !doctor.availability;
        await apiRequest(`/doctors/${doctor.id}/availability?available=${nextAvailability}`, {
          method: "PATCH",
        });
        setDoctors((prev) =>
          prev.map((d) =>
            d.id === doctor.id ? { ...d, availability: nextAvailability } : d
          )
        );
      },
      "Doctor availability updated.",
      "doctors"
    );

  const saveEditDoctor = (event) => {
    event.preventDefault();
    if (!editingDoctor) return;
    const target = editingDoctor;
    if (!target.full_name?.trim() || target.full_name.trim().length < 2) {
      setModuleError("Doctor full name must be at least 2 characters.");
      return;
    }
    if (!target.specialization?.trim() || target.specialization.trim().length < 2) {
      setModuleError("Specialization must be at least 2 characters.");
      return;
    }
    runModuleAction(async () => {
      const payload = {
        full_name: target.full_name.trim(),
        specialization: target.specialization.trim(),
        qualification: target.qualification?.trim() || null,
        experience_years: Number(target.experience_years) || 0,
        bio: target.bio?.trim() || null,
        availability: Boolean(target.availability),
      };
      const updated = await apiRequest(`/doctors/${target.id}`, {
        method: "PUT",
        body: JSON.stringify(payload),
      });
      if (updated && updated.id) {
        setDoctors((prev) => prev.map((d) => (d.id === updated.id ? updated : d)));
        if (currentUser && updated.user_id === currentUser.id) {
          setCurrentUser((prev) =>
            prev ? { ...prev, full_name: updated.full_name } : prev
          );
        }
      }
      setEditingDoctor(null);
    }, `Doctor profile updated successfully.`, "doctors");
  };

  const createPatientFromBooking = async () => {
    if (!newPatientFields.full_name?.trim()) {
      setModuleError("Please enter patient full name.");
      return;
    }
    if (!newPatientFields.email?.trim() || !newPatientFields.email.includes("@")) {
      setModuleError("Please enter a valid Gmail / Email address (e.g. name@gmail.com).");
      return;
    }
    if (!newPatientFields.phone?.trim() || newPatientFields.phone.trim().length < 5) {
      setModuleError("Please enter a valid phone number (min 5 digits).");
      return;
    }
    runModuleAction(async () => {
      const created = await apiRequest("/patients/", {
        method: "POST",
        body: JSON.stringify({
          full_name: newPatientFields.full_name.trim(),
          email: newPatientFields.email.trim().toLowerCase(),
          phone: newPatientFields.phone.trim(),
          gender: newPatientFields.gender?.trim() || null,
          date_of_birth: newPatientFields.date_of_birth || null,
        }),
      });
      if (created && created.id) {
        setPatients((prev) => [created, ...prev.filter((p) => p.id !== created.id)]);
        setBookingMode(String(created.id));
        setNewPatientFields({ full_name: "", email: "", phone: "", gender: "", date_of_birth: "" });
      }
    }, `Patient "${newPatientFields.full_name.trim()}" registered and added to directory!`, "appointments");
  };

  const createAppointment = (event) => {
    event.preventDefault();
    const snapshot = { ...appointmentForm };
    const myDocProfile = doctors.find((d) => d.user_id === currentUser?.id || d.id === currentUser?.id);
    const resolvedDoctorId =
      currentUser?.role === "doctor"
        ? (myDocProfile ? Number(myDocProfile.id) : (doctors[0]?.id ? Number(doctors[0].id) : 0))
        : Number(snapshot.doctor_id);

    if (!resolvedDoctorId) {
      setModuleError("Please select an available doctor.");
      return;
    }

    const selfPatient = patients.find(
      (p) =>
        p.owner_user_id === currentUser?.id &&
        p.full_name?.trim().toLowerCase() === currentUser?.full_name?.trim().toLowerCase()
    );

    runModuleAction(async () => {
      let resolvedPatientId = null;
      let resolvedPatientName = "";

      if (bookingMode === "self") {
        resolvedPatientName = currentUser?.full_name || "Self";
        if (selfPatient) {
          resolvedPatientId = selfPatient.id;
        } else {
          const phoneToUse = newPatientFields.phone?.trim() || "9876543210";
          const createdSelf = await apiRequest("/patients/", {
            method: "POST",
            body: JSON.stringify({
              full_name: currentUser?.full_name || "Patient",
              phone: phoneToUse,
              email: currentUser?.email || null,
            }),
          });
          if (createdSelf && createdSelf.id) {
            resolvedPatientId = createdSelf.id;
            setPatients((prev) => [createdSelf, ...prev]);
          }
        }
      } else if (bookingMode === "new") {
        if (!newPatientFields.full_name?.trim()) {
          throw new Error("Patient name is required.");
        }
        if (!newPatientFields.email?.trim() || !newPatientFields.email.includes("@")) {
          throw new Error("Valid Gmail / Email address is required.");
        }
        if (!newPatientFields.phone?.trim() || newPatientFields.phone.trim().length < 5) {
          throw new Error("Valid phone number is required (min 5 digits).");
        }
        resolvedPatientName = newPatientFields.full_name.trim();
        const createdNew = await apiRequest("/patients/", {
          method: "POST",
          body: JSON.stringify({
            full_name: newPatientFields.full_name.trim(),
            email: newPatientFields.email.trim().toLowerCase(),
            phone: newPatientFields.phone.trim(),
            gender: newPatientFields.gender?.trim() || null,
            date_of_birth: newPatientFields.date_of_birth || null,
          }),
        });
        if (createdNew && createdNew.id) {
          resolvedPatientId = createdNew.id;
          setPatients((prev) => [createdNew, ...prev.filter((p) => p.id !== createdNew.id)]);
          setNewPatientFields({ full_name: "", email: "", phone: "", gender: "", date_of_birth: "" });
        }
      } else {
        resolvedPatientId = Number(bookingMode);
        if (!resolvedPatientId) {
          throw new Error("Please select a patient or choose New Patient.");
        }
        const matched = patients.find((p) => p.id === resolvedPatientId);
        resolvedPatientName = matched?.full_name || "Patient";
      }

      if (!resolvedPatientId) {
        throw new Error("Unable to resolve patient for booking.");
      }

      const isoDate = new Date(snapshot.appointment_date).toISOString();
      const created = await apiRequest("/appointments/", {
        method: "POST",
        body: JSON.stringify({
          patient_id: resolvedPatientId,
          patient_name: resolvedPatientName,
          doctor_id: resolvedDoctorId,
          appointment_date: isoDate,
          reason: snapshot.reason,
        }),
      });

      if (created && created.appointment_id) {
        const matchedPatient = patients.find((p) => p.id === resolvedPatientId);
        const matchedDoctor = doctors.find((d) => d.id === resolvedDoctorId);
        setAppointments((prev) => [
          {
            id: created.appointment_id,
            patient_id: resolvedPatientId,
            patient_name: resolvedPatientName || matchedPatient?.full_name || null,
            patient_photo: matchedPatient?.profile_photo || null,
            doctor_id: resolvedDoctorId,
            doctor_name: matchedDoctor?.full_name || null,
            appointment_date: isoDate,
            reason: snapshot.reason,
            status: created.status || "pending",
            meeting_url: null,
            doctor_session_active: false,
            has_feedback: false,
          },
          ...prev,
        ]);
      }
      setAppointmentForm({
        patient_id: "",
        doctor_id:
          currentUser?.role === "doctor" && doctors[0]?.id
            ? String(doctors[0].id)
            : "",
        appointment_date: "",
        reason: "",
      });
      if (currentUser?.role === "patient") {
        setBookingMode("self");
      }
    }, currentUser?.role === "doctor" ? "Consultation scheduled." : "Appointment request submitted.", "appointments");
  };

  const updateAppointment = (appointment, changes) =>
    runModuleAction(
      async () => {
        await apiRequest(`/appointments/${appointment.id}`, {
          method: "PATCH",
          body: JSON.stringify(changes),
        });
        setAppointments((prev) =>
          prev.map((a) => (a.id === appointment.id ? { ...a, ...changes } : a))
        );
      },
      "Appointment updated.",
      "appointments"
    );

  const createOrJoinMeeting = async (appointment) => {
    setModuleError("");
    setModuleMessage("");

    try {
      const res = await apiRequest(
        `/video-consultations/${appointment.id}/start`,
        { method: "POST" }
      );

      const updatedMeetingUrl = res?.meeting_url || `webrtc:${appointment.id}`;
      const updatedStatus = res?.status || "confirmed";

      setAppointments((prev) =>
        prev.map((a) =>
          a.id === appointment.id
            ? { ...a, meeting_url: updatedMeetingUrl, status: updatedStatus }
            : a
        )
      );

      setModuleMessage(
        `Video room for appointment #${appointment.id} is ready.`
      );

      await loadManagement({ silent: true });
      broadcastDataSync("appointments");

      // Admin can enable the room; the assigned doctor joins immediately.
      const activeUser = isAdminRoute ? adminUser : currentUser;
      if (activeUser?.role === "doctor") {
        setActiveVideoAppointment({
          ...appointment,
          meeting_url: updatedMeetingUrl,
          status: updatedStatus,
        });
      }
    } catch (error) {
      setModuleError(error.message);
    }
  };

  const joinVideoConsultation = (appointment) => {
    setActiveVideoAppointment(appointment);
  };

  const confirmDeleteAppointment = () => {
    if (!appointmentToDelete) return;
    const target = appointmentToDelete;
    setAppointmentToDelete(null);
    runModuleAction(
      async () => {
        await apiRequest(`/appointments/${target.id}`, {
          method: "DELETE",
        });
        setAppointments((prev) => prev.filter((a) => a.id !== target.id));
      },
      `Appointment #${target.id} deleted successfully.`,
      "appointments"
    );
  };

  const confirmCancelAppointment = () => {
    if (!appointmentToCancel) return;
    const target = appointmentToCancel;
    setAppointmentToCancel(null);
    updateAppointment(target, { status: "cancelled" });
  };

  const markNotificationRead = (item) =>
    runModuleAction(
      async () => {
        await apiRequest(`/notifications/${item.id}/read`, { method: "PATCH" });
        setNotifications((prev) =>
          prev.map((n) => (n.id === item.id ? { ...n, is_read: true } : n))
        );
      },
      "Notification marked as read.",
      "notifications"
    );

  const markAllNotificationsRead = () =>
    runModuleAction(
      async () => {
        await apiRequest("/notifications/read-all", { method: "PATCH" });
        setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
      },
      "All notifications marked as read.",
      "notifications"
    );

  const deleteNotification = (item) =>
    runModuleAction(
      async () => {
        await apiRequest(`/notifications/${item.id}`, { method: "DELETE" });
        setNotifications((prev) => prev.filter((n) => n.id !== item.id));
      },
      "Notification removed.",
      "notifications"
    );

  const clearAllNotifications = () =>
    runModuleAction(
      async () => {
        await apiRequest("/notifications/", { method: "DELETE" });
        setNotifications([]);
      },
      "Notification center cleared.",
      "notifications"
    );

  const confirmRemoveNotification = () => {
    if (!notificationToDelete) return;
    const target = notificationToDelete;
    setNotificationToDelete(null);
    if (target.mode === "all") {
      clearAllNotifications();
    } else if (target.item) {
      deleteNotification(target.item);
    }
  };

  const submitFeedback = (event) => {
    event.preventDefault();
    const snapshot = { ...feedbackForm };
    const reviewedId = snapshot.appointment_id ? Number(snapshot.appointment_id) : null;
    runModuleAction(async () => {
      await apiRequest("/feedback/", {
        method: "POST",
        body: JSON.stringify({
          ...snapshot,
          appointment_id: reviewedId,
          rating: Number(snapshot.rating),
        }),
      });
      if (reviewedId) {
        setAppointments((prev) =>
          prev.map((a) => (a.id === reviewedId ? { ...a, has_feedback: true } : a))
        );
      }
      setFeedbackForm({ appointment_id: "", rating: 5, comment: "" });
      const remainingUnreviewed = appointments.filter(
        (a) =>
          String(a.status || "").toLowerCase() === "completed" &&
          !a.has_feedback &&
          a.id !== reviewedId
      );
      if (currentUser?.role === "patient" && remainingUnreviewed.length === 0) {
        setActiveTab("dashboard");
      }
    }, "Thank you for your feedback!", "feedback");
  };

  const renderAdminPortal = () => {
    const statusClass = (status) => `status-pill status-${String(status || "pending").toLowerCase()}`;
    const canManageMeeting = true;
    const visibleAppointments = appointments;
    return (
      <div className="admin-portal-view">
        <div className="admin-subnav">
          {[
            ["overview", "📊 Live Platform Overview"],
            ["staff", `🏥 All Staff (${staffList.length + doctors.length})`],
            ["doctors", `⚕️ Medical Specialists (${doctors.length})`],
            ["users", `👥 User Accounts (${allUsers.length})`],
            ["patients", `👤 All Patients (${patients.length})`],
            ["appointments", `📅 All Appointments (${appointments.length})`],
            ["feedback", `⭐ Reviews (${feedback.length})`]
          ].map(([sub, label]) => (
            <button
              key={sub}
              type="button"
              className={`admin-subnav-btn ${adminSubTab === sub ? "active" : ""}`}
              onClick={() => setAdminSubTab(sub)}
            >
              {label}
            </button>
          ))}
        </div>

        {adminSubTab === "overview" && (() => {
          const avgRating = feedback.length
            ? (feedback.reduce((a, b) => a + Number(b.rating || 0), 0) / feedback.length).toFixed(1)
            : "4.9";
          const totalAppointments = analytics?.total_appointments ?? appointments.length;
          const totalDoctors = analytics?.total_doctors ?? doctors.length;
          const totalPatients = analytics?.total_patients ?? patients.length;
          const totalUsers = analytics?.total_users ?? allUsers.length;
          const pendingCount = appointments.filter((a) => String(a.status || "").toLowerCase() === "pending").length;
          const confirmedCount = appointments.filter((a) => String(a.status || "").toLowerCase() === "confirmed").length;
          const completedCount = appointments.filter((a) => String(a.status || "").toLowerCase() === "completed").length;

          const today = new Date();
          const todayDate = today.getDate();
          const activeDate = clinivaSelectedDay || todayDate;
          const currentYear = today.getFullYear();

          const daysStrip = [-3, -2, -1, 0, 1, 2, 3].map((offset) => {
            const d = new Date();
            d.setDate(today.getDate() + offset);
            return {
              dayName: d.toLocaleDateString("en-US", { weekday: "short" }),
              dayNum: d.getDate(),
              isToday: offset === 0,
              fullDate: d
            };
          });

          const recentConsultations = appointments.slice(0, 5);

          const scheduleSlots = appointments.length > 0
            ? appointments.slice(0, 4).map((apt, idx) => ({
              id: apt.id,
              time: apt.appointment_date
                ? new Date(apt.appointment_date).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
                : `${9 + idx}:30 AM`,
              patient: apt.patient_name || "Patient",
              doctor: apt.doctor_name ? formatDoctorName(apt.doctor_name) : "Medical Specialist",
              reason: apt.reason || "General Consultation",
              status: apt.status || "confirmed",
              rawApt: apt
            }))
            : [
              { id: "s1", time: "09:30 AM", patient: "John Doe", doctor: "Dr. Kavya Iyer", reason: "Follow-up Consultation", status: "confirmed" },
              { id: "s2", time: "11:15 AM", patient: "Jane Smith", doctor: "Dr. Roni Sharma", reason: "General Health Checkup", status: "completed" },
              { id: "s3", time: "02:00 PM", patient: "Michael Brown", doctor: "Dr. A. Verma", reason: "Cardiology Review", status: "pending" },
              { id: "s4", time: "04:30 PM", patient: "Emily Davis", doctor: "Dr. S. Mehta", reason: "Telehealth Followup", status: "confirmed" }
            ];

          const monthDays = Array.from({ length: 30 }, (_, i) => i + 1);

          return (
            <div className="cliniva-dashboard-root">
              {/* Cliniva Top Operations Bar */}
              <div className="cliniva-top-banner">
                <div className="cliniva-banner-title">
                  <h2>Hospital Overview & Clinical Telemetry</h2>
                  <p>Real-time inpatient flow, specialist workload, consultations, and emergency bay telemetry</p>
                </div>
                <div className="cliniva-banner-actions">
                  <span className="cliniva-live-pill">
                    <span className="live-dot pulse"></span> Live System Telemetry
                  </span>
                  <span className="cliniva-date-badge">
                    📅 {today.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", year: "numeric" })}
                  </span>
                  <button
                    type="button"
                    className="cliniva-refresh-btn"
                    onClick={() => {
                      loadManagement({ silent: true });
                      broadcastDataSync("dashboard");
                    }}
                    title="Synchronize live hospital data"
                  >
                    ↻ Sync Data
                  </button>
                </div>
              </div>

              {/* 1. TOP ROW: 4 Cliniva Wave KPI Cards */}
              <div className="cliniva-kpi-grid">
                {/* KPI 1: Appointments (Purple) */}
                <div className="cliniva-kpi-card cliniva-kpi-purple">
                  <div className="cliniva-kpi-header">
                    <div className="cliniva-kpi-iconbox">
                      <span>📅</span>
                    </div>
                    <div className="cliniva-kpi-meta">
                      <span className="cliniva-kpi-label">Appointments</span>
                      <span className="cliniva-kpi-trend up">+10% vs last mo</span>
                    </div>
                  </div>
                  <div className="cliniva-kpi-body">
                    <h3 className="cliniva-kpi-val">{totalAppointments || 650}</h3>
                    <p className="cliniva-kpi-sub">Total consultations scheduled</p>
                  </div>
                  <svg viewBox="0 0 320 65" className="cliniva-kpi-wave-svg" preserveAspectRatio="none">
                    <defs>
                      <linearGradient id="wavePurple" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#8b5cf6" stopOpacity="0.45" />
                        <stop offset="100%" stopColor="#8b5cf6" stopOpacity="0.02" />
                      </linearGradient>
                    </defs>
                    <path d="M0,42 C40,22 75,52 115,32 C155,14 195,48 235,28 C270,12 295,36 320,25 L320,65 L0,65 Z" fill="url(#wavePurple)" />
                    <path d="M0,42 C40,22 75,52 115,32 C155,14 195,48 235,28 C270,12 295,36 320,25" fill="none" stroke="#8b5cf6" strokeWidth="2.8" strokeLinecap="round" />
                  </svg>
                </div>

                {/* KPI 2: Operations / Specialists on Duty (Orange) */}
                <div className="cliniva-kpi-card cliniva-kpi-orange">
                  <div className="cliniva-kpi-header">
                    <div className="cliniva-kpi-iconbox">
                      <span>⚕️</span>
                    </div>
                    <div className="cliniva-kpi-meta">
                      <span className="cliniva-kpi-label">Specialists on Duty</span>
                      <span className="cliniva-kpi-trend up">+5% active</span>
                    </div>
                  </div>
                  <div className="cliniva-kpi-body">
                    <h3 className="cliniva-kpi-val">{totalDoctors || 24}</h3>
                    <p className="cliniva-kpi-sub">Clinical consultants active</p>
                  </div>
                  <svg viewBox="0 0 320 65" className="cliniva-kpi-wave-svg" preserveAspectRatio="none">
                    <defs>
                      <linearGradient id="waveOrange" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#f97316" stopOpacity="0.45" />
                        <stop offset="100%" stopColor="#f97316" stopOpacity="0.02" />
                      </linearGradient>
                    </defs>
                    <path d="M0,36 C45,50 85,22 130,40 C175,54 215,18 260,34 C285,42 305,26 320,30 L320,65 L0,65 Z" fill="url(#waveOrange)" />
                    <path d="M0,36 C45,50 85,22 130,40 C175,54 215,18 260,34 C285,42 305,26 320,30" fill="none" stroke="#f97316" strokeWidth="2.8" strokeLinecap="round" />
                  </svg>
                </div>

                {/* KPI 3: Hospital Patients (Green) */}
                <div className="cliniva-kpi-card cliniva-kpi-green">
                  <div className="cliniva-kpi-header">
                    <div className="cliniva-kpi-iconbox">
                      <span>👥</span>
                    </div>
                    <div className="cliniva-kpi-meta">
                      <span className="cliniva-kpi-label">Hospital Patients</span>
                      <span className="cliniva-kpi-trend up">+18% this mo</span>
                    </div>
                  </div>
                  <div className="cliniva-kpi-body">
                    <h3 className="cliniva-kpi-val">{totalPatients || 128}</h3>
                    <p className="cliniva-kpi-sub">Inpatients & registered care</p>
                  </div>
                  <svg viewBox="0 0 320 65" className="cliniva-kpi-wave-svg" preserveAspectRatio="none">
                    <defs>
                      <linearGradient id="waveGreen" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#10b981" stopOpacity="0.45" />
                        <stop offset="100%" stopColor="#10b981" stopOpacity="0.02" />
                      </linearGradient>
                    </defs>
                    <path d="M0,45 C50,28 90,52 140,28 C190,10 230,44 270,22 C290,16 305,28 320,24 L320,65 L0,65 Z" fill="url(#waveGreen)" />
                    <path d="M0,45 C50,28 90,52 140,28 C190,10 230,44 270,22 C290,16 305,28 320,24" fill="none" stroke="#10b981" strokeWidth="2.8" strokeLinecap="round" />
                  </svg>
                </div>

                {/* KPI 4: Satisfaction Index (Blue) */}
                <div className="cliniva-kpi-card cliniva-kpi-blue">
                  <div className="cliniva-kpi-header">
                    <div className="cliniva-kpi-iconbox">
                      <span>⭐</span>
                    </div>
                    <div className="cliniva-kpi-meta">
                      <span className="cliniva-kpi-label">Satisfaction Index</span>
                      <span className="cliniva-kpi-trend up">+12% quality</span>
                    </div>
                  </div>
                  <div className="cliniva-kpi-body">
                    <h3 className="cliniva-kpi-val">{avgRating} / 5</h3>
                    <p className="cliniva-kpi-sub">{feedback.length} verified ratings</p>
                  </div>
                  <svg viewBox="0 0 320 65" className="cliniva-kpi-wave-svg" preserveAspectRatio="none">
                    <defs>
                      <linearGradient id="waveBlue" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#0284c7" stopOpacity="0.45" />
                        <stop offset="100%" stopColor="#0284c7" stopOpacity="0.02" />
                      </linearGradient>
                    </defs>
                    <path d="M0,40 C45,18 95,48 145,24 C195,6 235,36 275,18 C290,12 305,22 320,19 L320,65 L0,65 Z" fill="url(#waveBlue)" />
                    <path d="M0,40 C45,18 95,48 145,24 C195,6 235,36 275,18 C290,12 305,22 320,19" fill="none" stroke="#0284c7" strokeWidth="2.8" strokeLinecap="round" />
                  </svg>
                </div>
              </div>

              {/* 2. MAIN 2-COLUMN OPERATIONAL GRID */}
              <div className="cliniva-main-grid">
                {/* 2A. LEFT OPERATIONAL COLUMN (~68%) */}
                <div className="cliniva-ops-column">
                  {/* Row 1: Demographics + Appointments Schedule */}
                  <div className="cliniva-row-2col">
                    {/* Demographics Card */}
                    <div className="cliniva-card">
                      <div className="cliniva-card-header">
                        <div>
                          <h4 className="cliniva-card-title">Patient Demographics</h4>
                          <span className="cliniva-card-subtitle">Inpatient vs Outpatient Distribution</span>
                        </div>
                        <div className="cliniva-filter-pills">
                          {["Daily", "Weekly", "Monthly"].map((tab) => (
                            <button
                              key={tab}
                              type="button"
                              className={`cliniva-filter-pill-btn ${clinivaDemographicsTab === tab ? "active" : ""}`}
                              onClick={() => setClinivaDemographicsTab(tab)}
                            >
                              {tab}
                            </button>
                          ))}
                        </div>
                      </div>
                      <div className="cliniva-card-body cliniva-donut-container">
                        <div className="cliniva-donut-wrapper">
                          <svg viewBox="0 0 200 200" className="cliniva-donut-svg">
                            <g transform="rotate(-90 100 100)">
                              <circle cx="100" cy="100" r="72" fill="none" stroke="#f1f5f9" strokeWidth="22" />
                              {/* Blue Arc: Outpatient (55% -> 248 of 452) */}
                              <circle
                                cx="100"
                                cy="100"
                                r="72"
                                fill="none"
                                stroke="#0284c7"
                                strokeWidth="22"
                                strokeDasharray="248 452"
                                strokeDashoffset="0"
                                strokeLinecap="round"
                              />
                              {/* Orange Arc: Inpatient (30% -> 135 of 452) */}
                              <circle
                                cx="100"
                                cy="100"
                                r="72"
                                fill="none"
                                stroke="#f97316"
                                strokeWidth="22"
                                strokeDasharray="135 452"
                                strokeDashoffset="-256"
                                strokeLinecap="round"
                              />
                              {/* Purple Arc: Emergency/ICU (15% -> 68 of 452) */}
                              <circle
                                cx="100"
                                cy="100"
                                r="72"
                                fill="none"
                                stroke="#8b5cf6"
                                strokeWidth="22"
                                strokeDasharray="68 452"
                                strokeDashoffset="-395"
                                strokeLinecap="round"
                              />
                            </g>
                            <text x="100" y="92" textAnchor="middle" dominantBaseline="central" className="donut-center-big">
                              {totalPatients || 75}
                            </text>
                            <text x="100" y="115" textAnchor="middle" dominantBaseline="central" className="donut-center-small">
                              Total In-Care
                            </text>
                          </svg>
                        </div>
                        <div className="cliniva-donut-legend">
                          <div className="donut-legend-item">
                            <span className="legend-dot" style={{ background: "#0284c7" }}></span>
                            <div className="legend-text">
                              <strong>Outpatient</strong>
                              <span>55% (General Care)</span>
                            </div>
                          </div>
                          <div className="donut-legend-item">
                            <span className="legend-dot" style={{ background: "#f97316" }}></span>
                            <div className="legend-text">
                              <strong>Inpatient</strong>
                              <span>30% (Admitted Wards)</span>
                            </div>
                          </div>
                          <div className="donut-legend-item">
                            <span className="legend-dot" style={{ background: "#8b5cf6" }}></span>
                            <div className="legend-text">
                              <strong>Emergency / ICU</strong>
                              <span>15% (Critical Care)</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Consultation Schedule Card with Date Strip */}
                    <div className="cliniva-card">
                      <div className="cliniva-card-header">
                        <div>
                          <h4 className="cliniva-card-title">Consultation Schedule</h4>
                          <span className="cliniva-card-subtitle">Active timeline & queue slots</span>
                        </div>
                        <span className="cliniva-badge-subtle">
                          {scheduleSlots.length} Bookings
                        </span>
                      </div>
                      <div className="cliniva-card-body">
                        {/* 7-Day Horizontal Date Strip */}
                        <div className="cliniva-date-strip">
                          {daysStrip.map((item) => (
                            <button
                              key={item.dayNum}
                              type="button"
                              className={`cliniva-date-item ${activeDate === item.dayNum ? "active-date" : ""} ${item.isToday ? "today-date" : ""}`}
                              onClick={() => setClinivaSelectedDay(item.dayNum)}
                            >
                              <span className="date-day-name">{item.dayName}</span>
                              <span className="date-day-num">{item.dayNum}</span>
                            </button>
                          ))}
                        </div>

                        {/* Schedule List */}
                        <div className="cliniva-schedule-list">
                          {scheduleSlots.map((slot) => (
                            <div className="cliniva-schedule-item" key={slot.id}>
                              <div className="schedule-time-box">
                                <span className="time-val">{slot.time}</span>
                              </div>
                              <div className="schedule-info-box">
                                <div className="schedule-info-top">
                                  <strong className="schedule-patient">{slot.patient}</strong>
                                  <span className={`status-pill status-${String(slot.status).toLowerCase()}`}>
                                    {slot.status}
                                  </span>
                                </div>
                                <p className="schedule-meta">
                                  <span>{slot.doctor}</span>
                                  <span className="schedule-bullet">·</span>
                                  <span className="schedule-reason">{slot.reason}</span>
                                </p>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Row 2: Staff Distribution + Lab Diagnostic Status */}
                  <div className="cliniva-row-2col">
                    {/* Staff Distribution (Bar Chart) */}
                    <div className="cliniva-card">
                      <div className="cliniva-card-header">
                        <div>
                          <h4 className="cliniva-card-title">Staff & Department Roster</h4>
                          <span className="cliniva-card-subtitle">Specialist allocation across medical units</span>
                        </div>
                        <div className="cliniva-chart-legend-top">
                          <span className="legend-tag working">Working</span>
                          <span className="legend-tag in-consult">Consulting</span>
                          <span className="legend-tag leave">Leave</span>
                        </div>
                      </div>
                      <div className="cliniva-card-body">
                        <div className="cliniva-stacked-barchart">
                          {[
                            { dept: "Cardio", working: 55, consult: 30, leave: 15 },
                            { dept: "Neuro", working: 60, consult: 25, leave: 15 },
                            { dept: "Ortho", working: 70, consult: 20, leave: 10 },
                            { dept: "Pedia", working: 50, consult: 35, leave: 15 },
                            { dept: "OPD", working: 75, consult: 15, leave: 10 }
                          ].map((b) => (
                            <div className="stacked-col" key={b.dept}>
                              <div className="stacked-bar-track">
                                <div className="bar-seg leave" style={{ height: `${b.leave}%` }}></div>
                                <div className="bar-seg consult" style={{ height: `${b.consult}%` }}></div>
                                <div className="bar-seg working" style={{ height: `${b.working}%` }}></div>
                              </div>
                              <span className="bar-label">{b.dept}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* Diagnostic & Lab Overview (Pie / Donut) */}
                    <div className="cliniva-card">
                      <div className="cliniva-card-header">
                        <div>
                          <h4 className="cliniva-card-title">Diagnostic & Lab Report Status</h4>
                          <span className="cliniva-card-subtitle">Clinical test telemetry</span>
                        </div>
                      </div>
                      <div className="cliniva-card-body cliniva-donut-container">
                        <div className="cliniva-donut-wrapper">
                          <svg viewBox="0 0 200 200" className="cliniva-donut-svg">
                            <g transform="rotate(-90 100 100)">
                              <circle cx="100" cy="100" r="72" fill="none" stroke="#f1f5f9" strokeWidth="22" />
                              {/* Completed: 65% (293 of 452) */}
                              <circle
                                cx="100"
                                cy="100"
                                r="72"
                                fill="none"
                                stroke="#10b981"
                                strokeWidth="22"
                                strokeDasharray="293 452"
                                strokeDashoffset="0"
                                strokeLinecap="round"
                              />
                              {/* Processing: 25% (113 of 452) */}
                              <circle
                                cx="100"
                                cy="100"
                                r="72"
                                fill="none"
                                stroke="#f59e0b"
                                strokeWidth="22"
                                strokeDasharray="113 452"
                                strokeDashoffset="-298"
                                strokeLinecap="round"
                              />
                              {/* Pending: 10% (45 of 452) */}
                              <circle
                                cx="100"
                                cy="100"
                                r="72"
                                fill="none"
                                stroke="#ef4444"
                                strokeWidth="22"
                                strokeDasharray="45 452"
                                strokeDashoffset="-415"
                                strokeLinecap="round"
                              />
                            </g>
                            <text x="100" y="92" textAnchor="middle" dominantBaseline="central" className="donut-center-big">
                              98.4%
                            </text>
                            <text x="100" y="115" textAnchor="middle" dominantBaseline="central" className="donut-center-small">
                              Turnaround
                            </text>
                          </svg>
                        </div>
                        <div className="cliniva-donut-legend">
                          <div className="donut-legend-item">
                            <span className="legend-dot" style={{ background: "#10b981" }}></span>
                            <div className="legend-text">
                              <strong>Completed</strong>
                              <span>65% (Validated)</span>
                            </div>
                          </div>
                          <div className="donut-legend-item">
                            <span className="legend-dot" style={{ background: "#f59e0b" }}></span>
                            <div className="legend-text">
                              <strong>In Processing</strong>
                              <span>25% (Analyzer)</span>
                            </div>
                          </div>
                          <div className="donut-legend-item">
                            <span className="legend-dot" style={{ background: "#ef4444" }}></span>
                            <div className="legend-text">
                              <strong>Pending Review</strong>
                              <span>10% (Pathologist)</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Row 3: Hospital Survey / Consultations Flow Trend (Dual Bézier Area Chart) */}
                  <div className="cliniva-card cliniva-full-card">
                    <div className="cliniva-card-header">
                      <div>
                        <h4 className="cliniva-card-title">Hospital Activity & Consultation Flow Trend</h4>
                        <span className="cliniva-card-subtitle">Weekly patient arrival volume vs completed medical reviews</span>
                      </div>
                      <div className="cliniva-chart-legend-top">
                        <span className="legend-flow-dot blue"></span> <span className="legend-txt">New Patients</span>
                        <span className="legend-flow-dot orange" style={{ marginLeft: "12px" }}></span> <span className="legend-txt">Follow-up Consultations</span>
                      </div>
                    </div>
                    <div className="cliniva-card-body">
                      <div className="cliniva-trend-chart-wrapper">
                        <svg viewBox="0 0 760 210" className="cliniva-trend-svg" preserveAspectRatio="none">
                          <defs>
                            <linearGradient id="flowBlue" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="0%" stopColor="#0284c7" stopOpacity="0.32" />
                              <stop offset="100%" stopColor="#0284c7" stopOpacity="0.01" />
                            </linearGradient>
                            <linearGradient id="flowOrange" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="0%" stopColor="#f97316" stopOpacity="0.28" />
                              <stop offset="100%" stopColor="#f97316" stopOpacity="0.01" />
                            </linearGradient>
                          </defs>

                          {/* Horizontal Grid lines */}
                          <line x1="40" y1="30" x2="740" y2="30" stroke="#f1f5f9" strokeWidth="1" strokeDasharray="4 4" />
                          <line x1="40" y1="75" x2="740" y2="75" stroke="#f1f5f9" strokeWidth="1" strokeDasharray="4 4" />
                          <line x1="40" y1="120" x2="740" y2="120" stroke="#f1f5f9" strokeWidth="1" strokeDasharray="4 4" />
                          <line x1="40" y1="165" x2="740" y2="165" stroke="#e2e8f0" strokeWidth="1" />

                          {/* Y-axis Labels */}
                          <text x="25" y="34" className="chart-axis-txt">100</text>
                          <text x="25" y="79" className="chart-axis-txt">60</text>
                          <text x="25" y="124" className="chart-axis-txt">30</text>
                          <text x="25" y="169" className="chart-axis-txt">0</text>

                          {/* Flow Blue Curve & Fill */}
                          <path
                            d="M 50,140 C 130,135 190,90 270,95 C 350,100 420,40 500,45 C 580,50 650,75 730,55 L 730,165 L 50,165 Z"
                            fill="url(#flowBlue)"
                          />
                          <path
                            d="M 50,140 C 130,135 190,90 270,95 C 350,100 420,40 500,45 C 580,50 650,75 730,55"
                            fill="none"
                            stroke="#0284c7"
                            strokeWidth="3"
                            strokeLinecap="round"
                          />

                          {/* Flow Orange Curve & Fill */}
                          <path
                            d="M 50,155 C 130,150 200,125 280,130 C 360,135 430,95 510,98 C 590,102 660,115 730,105 L 730,165 L 50,165 Z"
                            fill="url(#flowOrange)"
                          />
                          <path
                            d="M 50,155 C 130,150 200,125 280,130 C 360,135 430,95 510,98 C 590,102 660,115 730,105"
                            fill="none"
                            stroke="#f97316"
                            strokeWidth="3"
                            strokeLinecap="round"
                          />

                          {/* Data node points */}
                          {[
                            [50, 140, "#0284c7"], [270, 95, "#0284c7"], [500, 45, "#0284c7"], [730, 55, "#0284c7"],
                            [50, 155, "#f97316"], [280, 130, "#f97316"], [510, 98, "#f97316"], [730, 105, "#f97316"]
                          ].map(([cx, cy, col], i) => (
                            <circle key={i} cx={cx} cy={cy} r="4.5" fill="#ffffff" stroke={col} strokeWidth="2.5" />
                          ))}

                          {/* X-axis Day labels */}
                          <text x="50" y="188" textAnchor="middle" className="chart-axis-txt">Mon 17</text>
                          <text x="160" y="188" textAnchor="middle" className="chart-axis-txt">Tue 18</text>
                          <text x="270" y="188" textAnchor="middle" className="chart-axis-txt">Wed 19</text>
                          <text x="380" y="188" textAnchor="middle" className="chart-axis-txt">Thu 20</text>
                          <text x="500" y="188" textAnchor="middle" className="chart-axis-txt">Fri 21</text>
                          <text x="615" y="188" textAnchor="middle" className="chart-axis-txt">Sat 22</text>
                          <text x="730" y="188" textAnchor="middle" className="chart-axis-txt">Sun 23</text>
                        </svg>
                      </div>
                    </div>
                  </div>

                  {/* Row 4: Hospital Resources + Satisfaction Speedometer */}
                  <div className="cliniva-row-2col">
                    {/* Hospital Resources Card */}
                    <div className="cliniva-card">
                      <div className="cliniva-card-header">
                        <div>
                          <h4 className="cliniva-card-title">Hospital Resources & Critical Units</h4>
                          <span className="cliniva-card-subtitle">Real-time facility telemetry</span>
                        </div>
                      </div>
                      <div className="cliniva-card-body">
                        <div className="cliniva-resources-grid">
                          <div className="resource-tile">
                            <span className="resource-icon">🛏️</span>
                            <div className="resource-info">
                              <span className="resource-name">ICU Beds</span>
                              <strong className="resource-val">82% Occupied</strong>
                              <small className="resource-sub">18 / 22 in use</small>
                            </div>
                            <span className="resource-status-badge high">High Load</span>
                          </div>
                          <div className="resource-tile">
                            <span className="resource-icon">🩸</span>
                            <div className="resource-info">
                              <span className="resource-name">Blood Bank</span>
                              <strong className="resource-val">Optimal Stock</strong>
                              <small className="resource-sub">O+, A+, B+ ready</small>
                            </div>
                            <span className="resource-status-badge normal">Adequate</span>
                          </div>
                          <div className="resource-tile">
                            <span className="resource-icon">💨</span>
                            <div className="resource-info">
                              <span className="resource-name">Oxygen Supply</span>
                              <strong className="resource-val">99.2% Pressure</strong>
                              <small className="resource-sub">Manifold Nominal</small>
                            </div>
                            <span className="resource-status-badge normal">Optimal</span>
                          </div>
                          <div className="resource-tile">
                            <span className="resource-icon">🚑</span>
                            <div className="resource-info">
                              <span className="resource-name">Emergency Bay</span>
                              <strong className="resource-val">4 / 6 Available</strong>
                              <small className="resource-sub">Triage Ready</small>
                            </div>
                            <span className="resource-status-badge normal">Standby</span>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Patient Satisfaction Speedometer Gauge */}
                    <div className="cliniva-card">
                      <div className="cliniva-card-header">
                        <div>
                          <h4 className="cliniva-card-title">Patient Satisfaction Rating</h4>
                          <span className="cliniva-card-subtitle">Clinical review benchmark</span>
                        </div>
                      </div>
                      <div className="cliniva-card-body cliniva-donut-container">
                        <div className="cliniva-gauge-wrapper">
                          <svg viewBox="0 0 200 130" className="cliniva-gauge-svg">
                            {/* Track arc */}
                            <path
                              d="M 30,110 A 70,70 0 0,1 170,110"
                              fill="none"
                              stroke="#f1f5f9"
                              strokeWidth="18"
                              strokeLinecap="round"
                            />
                            {/* Filled arc (94%) */}
                            <path
                              d="M 30,110 A 70,70 0 0,1 162,90"
                              fill="none"
                              stroke="#0284c7"
                              strokeWidth="18"
                              strokeDasharray="210 220"
                              strokeLinecap="round"
                            />
                            <text x="100" y="85" textAnchor="middle" className="gauge-val-text">
                              {avgRating} / 5
                            </text>
                            <text x="100" y="105" textAnchor="middle" className="gauge-sub-text">
                              94% Positive Index
                            </text>
                          </svg>
                          <div className="gauge-footer-meta">
                            <span>★ ★ ★ ★ ★ High Rating Score</span>
                            <p>Derived from verified doctor & patient consult reviews</p>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Row 5: Recent Consultations Table */}
                  <div className="cliniva-card cliniva-full-card">
                    <div className="cliniva-card-header">
                      <div>
                        <h4 className="cliniva-card-title">Recent Consultations Roster</h4>
                        <span className="cliniva-card-subtitle">Latest booked clinical sessions across specialists</span>
                      </div>
                      <button
                        type="button"
                        className="cliniva-viewall-btn"
                        onClick={() => setAdminSubTab("appointments")}
                      >
                        Manage All Appointments ({appointments.length}) →
                      </button>
                    </div>
                    <div className="cliniva-card-body">
                      {appointments.length === 0 ? (
                        <p className="empty-records">No appointments recorded in the system yet.</p>
                      ) : (
                        <div className="admin-users-table-wrap">
                          <table className="admin-table cliniva-table">
                            <thead>
                              <tr>
                                <th>Patient Name</th>
                                <th>Assigned Specialist</th>
                                <th>Date & Time</th>
                                <th>Status</th>
                                <th>Actions</th>
                              </tr>
                            </thead>
                            <tbody>
                              {recentConsultations.map((a) => {
                                const roomReady = Boolean(
                                  a.doctor_session_active &&
                                  a.status === "confirmed" &&
                                  a.meeting_url === `webrtc:${a.id}`
                                );
                                return (
                                  <tr key={a.id}>
                                    <td>
                                      <div className="cliniva-table-patient">
                                        <div className="cliniva-avatar-circle">
                                          {a.patient_name ? a.patient_name[0].toUpperCase() : "P"}
                                        </div>
                                        <div>
                                          <strong>{a.patient_name || "Patient"}</strong>
                                          <small>{a.reason || "General Consultation"}</small>
                                        </div>
                                      </div>
                                    </td>
                                    <td>
                                      <span className="cliniva-doc-badge">
                                        ⚕️ {a.doctor_name ? formatDoctorName(a.doctor_name) : "Assigned Specialist"}
                                      </span>
                                    </td>
                                    <td>
                                      <span className="cliniva-time-text">
                                        {a.appointment_date ? new Date(a.appointment_date).toLocaleString() : "Pending Time"}
                                      </span>
                                    </td>
                                    <td>
                                      <span className={statusClass(a.status)}>
                                        {a.status}
                                      </span>
                                    </td>
                                    <td>
                                      <div className="cliniva-action-btns">
                                        {a.status === "pending" && (
                                          <button
                                            type="button"
                                            className="small-action confirm-action"
                                            onClick={() => updateAppointment(a, { status: "confirmed" })}
                                            title="Confirm appointment"
                                          >
                                            ✓ Confirm
                                          </button>
                                        )}
                                        {roomReady && (
                                          <button
                                            type="button"
                                            className="small-action join-meeting"
                                            onClick={() => joinVideoConsultation(a)}
                                          >
                                            🎥 Join
                                          </button>
                                        )}
                                        {a.status !== "completed" && a.status !== "cancelled" && (
                                          <button
                                            type="button"
                                            className="small-action complete-action"
                                            onClick={() => updateAppointment(a, { status: "completed" })}
                                            title="Mark completed"
                                          >
                                            ✓ Done
                                          </button>
                                        )}
                                        <button
                                          type="button"
                                          className="small-action danger-action"
                                          onClick={() => setAppointmentToDelete(a)}
                                          title="Remove record"
                                        >
                                          🗑️
                                        </button>
                                      </div>
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* 2B. RIGHT CLINICAL INTELLIGENCE SIDEBAR (~32%) */}
                <div className="cliniva-sidebar-column">
                  {/* Widget 1: AI Clinical & Operational Insights */}
                  <div className="cliniva-card cliniva-ai-card">
                    <div className="cliniva-card-header">
                      <div className="ai-header-title">
                        <span className="ai-sparkle-icon">✨</span>
                        <div>
                          <h4 className="cliniva-card-title">AI Clinical Insights</h4>
                          <span className="cliniva-card-subtitle">Intelligent hospital telemetry</span>
                        </div>
                      </div>
                      <span className="cliniva-badge-ai">Live</span>
                    </div>
                    <div className="cliniva-card-body">
                      <div className="cliniva-ai-insights-list">
                        <div className="ai-insight-item warning">qq
                          <span className="insight-icon">🚨</span>
                          <div className="insight-content">
                            <strong>ICU Occupancy High (82%)</strong>
                            <p>Cardiology and trauma intensive care approaching capacity. 4 beds remaining.</p>
                          </div>
                        </div>
                        <div className="ai-insight-item info">
                          <span className="insight-icon">⏱️</span>
                          <div className="insight-content">
                            <strong>Peak Consult Hour Forecast</strong>
                            <p>Surge expected between 2:00 PM – 5:00 PM today. Telehealth bridge standing by.</p>
                          </div>
                        </div>
                        <div className="ai-insight-item success">
                          <span className="insight-icon">🤖</span>
                          <div className="insight-content">
                            <strong>Gemini AI Triage Operational</strong>
                            <p>Multi-model medical assistant actively answering patient symptom queries.</p>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Widget 2: Hospital Interactive Mini-Calendar */}
                  <div className="cliniva-card">
                    <div className="cliniva-card-header">
                      <div>
                        <h4 className="cliniva-card-title">Hospital Calendar</h4>
                        <span className="cliniva-card-subtitle">
                          {today.toLocaleString("default", { month: "long" })} {currentYear}
                        </span>
                      </div>
                      <div className="calendar-nav-arrows">
                        <span className="cal-arrow">‹</span>
                        <span className="cal-arrow">›</span>
                      </div>
                    </div>
                    <div className="cliniva-card-body">
                      <div className="cliniva-mini-cal">
                        <div className="cal-days-header">
                          {["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"].map((day) => (
                            <span key={day} className="cal-day-header">{day}</span>
                          ))}
                        </div>
                        <div className="cal-days-grid">
                          {monthDays.map((day) => {
                            const isToday = day === todayDate;
                            const hasEvent = [4, 9, 14, 18, 19, 23, 27].includes(day);
                            return (
                              <button
                                key={day}
                                type="button"
                                className={`cal-day-cell ${isToday ? "today-cell" : ""} ${activeDate === day ? "selected-cell" : ""}`}
                                onClick={() => setClinivaSelectedDay(day)}
                              >
                                <span>{day}</span>
                                {hasEvent && <span className="cal-event-dot"></span>}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Widget 3: Live Consultation Counter Summary */}
                  <div className="cliniva-card">
                    <div className="cliniva-card-header">
                      <div>
                        <h4 className="cliniva-card-title">Consultation Queue</h4>
                        <span className="cliniva-card-subtitle">Live status breakdown</span>
                      </div>
                      <span className="cliniva-badge-subtle">Real-time</span>
                    </div>
                    <div className="cliniva-card-body">
                      <div className="cliniva-queue-counter">
                        <div className="queue-big-stat">
                          <span className="stat-num">{totalAppointments}</span>
                          <span className="stat-desc">Total Scheduled</span>
                        </div>
                        <div className="queue-breakdown-row">
                          <div className="queue-mini-item">
                            <strong style={{ color: "#10b981" }}>{confirmedCount}</strong>
                            <span>Confirmed</span>
                          </div>
                          <div className="queue-mini-item">
                            <strong style={{ color: "#f59e0b" }}>{pendingCount}</strong>
                            <span>Pending</span>
                          </div>
                          <div className="queue-mini-item">
                            <strong style={{ color: "#0284c7" }}>{completedCount}</strong>
                            <span>Completed</span>
                          </div>
                        </div>
                        <button
                          type="button"
                          className="cliniva-btn-full"
                          onClick={() => setAdminSubTab("appointments")}
                        >
                          View Full Appointment Queue →
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Widget 4: Specialists on Duty Roster */}
                  <div className="cliniva-card">
                    <div className="cliniva-card-header">
                      <div>
                        <h4 className="cliniva-card-title">Specialists on Duty</h4>
                        <span className="cliniva-card-subtitle">{doctors.length} Registered Practitioners</span>
                      </div>
                      <button
                        type="button"
                        className="cliniva-card-action-link"
                        onClick={() => setAdminSubTab("doctors")}
                      >
                        Manage
                      </button>
                    </div>
                    <div className="cliniva-card-body">
                      <div className="cliniva-doctors-roster-list">
                        {doctors.slice(0, 4).map((doc) => (
                          <div className="cliniva-roster-item" key={doc.id}>
                            <div className="roster-avatar">
                              {doc.full_name ? doc.full_name.split(" ").filter(Boolean).map(n => n[0]).slice(0, 2).join("").toUpperCase() : "MD"}
                            </div>
                            <div className="roster-details">
                              <strong>{formatDoctorName(doc.full_name)}</strong>
                              <small>{doc.specialization || "General Specialist"}</small>
                            </div>
                            <button
                              type="button"
                              className={`roster-status-btn ${doc.availability ? "available" : "busy"}`}
                              onClick={() => toggleDoctorAvailability(doc)}
                              title="Toggle doctor availability"
                            >
                              {doc.availability ? "Available" : "Off Duty"}
                            </button>
                          </div>
                        ))}
                        {doctors.length === 0 && (
                          <p className="empty-records">No specialists registered yet.</p>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Widget 5: Department Ward Occupancy Progress */}
                  <div className="cliniva-card">
                    <div className="cliniva-card-header">
                      <div>
                        <h4 className="cliniva-card-title">Ward Occupancy Load</h4>
                        <span className="cliniva-card-subtitle">Hospital bed distribution</span>
                      </div>
                    </div>
                    <div className="cliniva-card-body">
                      <div className="cliniva-ward-progress-list">
                        {[
                          { name: "ICU & Critical Care", pct: 85, color: "#ef4444" },
                          { name: "General OPD Ward", pct: 92, color: "#0284c7" },
                          { name: "Emergency Bay", pct: 65, color: "#f59e0b" },
                          { name: "Pediatrics Ward", pct: 45, color: "#10b981" }
                        ].map((w) => (
                          <div className="ward-progress-item" key={w.name}>
                            <div className="ward-progress-top">
                              <span className="ward-name">{w.name}</span>
                              <strong className="ward-pct">{w.pct}%</strong>
                            </div>
                            <div className="ward-progress-track">
                              <div
                                className="ward-progress-bar"
                                style={{ width: `${w.pct}%`, background: w.color }}
                              ></div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* System Health */}
                  <div className="cliniva-card cliniva-health-compact">
                    <div className="cliniva-card-header">
                      <h4 className="cliniva-card-title">Core System Telemetry</h4>
                      <span className="health-badge-all">All Systems Operational</span>
                    </div>
                    <div className="cliniva-card-body">
                      <div className="cliniva-health-items">
                        <div className="health-micro-item">
                          <span className="health-indicator online"></span>
                          <span>PostgreSQL Core Database</span>
                        </div>
                        <div className="health-micro-item">
                          <span className="health-indicator online"></span>
                          <span>Gemini Multi-Modal AI Engine</span>
                        </div>
                        <div className="health-micro-item">
                          <span className="health-indicator online"></span>
                          <span>WebRTC Telehealth Video Bridge</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          );
        })()}

        {adminSubTab === "staff" && (() => {
          const doctorStaff = doctors.map((d) => ({
            id: `doc-${d.id}`,
            name: formatDoctorName(d.full_name),
            gender: "male",
            designation: d.specialization ? `${d.specialization} Specialist` : "Medical Specialist",
            mobile: d.phone || "9876543210",
            email: d.email || "doctor@hospital.com",
            date_of_joining: "01/10/2020",
            address: "Main Medical Wing, Hospital Campus",
            salary: "75000",
            shift: d.availability ? "Morning" : "Day",
            isDoctor: true,
            rawDoctor: d
          }));

          const combinedStaff = [...staffList, ...doctorStaff];

          const filteredStaff = combinedStaff.filter((s) => {
            if (!staffSearch.trim()) return true;
            const q = staffSearch.toLowerCase();
            return (
              (s.name && s.name.toLowerCase().includes(q)) ||
              (s.designation && s.designation.toLowerCase().includes(q)) ||
              (s.email && s.email.toLowerCase().includes(q)) ||
              (s.shift && s.shift.toLowerCase().includes(q)) ||
              (s.mobile && s.mobile.includes(q))
            );
          });

          const toggleSelectAll = () => {
            if (staffSelectedIds.length === filteredStaff.length) {
              setStaffSelectedIds([]);
            } else {
              setStaffSelectedIds(filteredStaff.map((s) => s.id));
            }
          };

          const toggleSelectRow = (id) => {
            if (staffSelectedIds.includes(id)) {
              setStaffSelectedIds(staffSelectedIds.filter((x) => x !== id));
            } else {
              setStaffSelectedIds([...staffSelectedIds, id]);
            }
          };

          const handleDeleteStaff = (staff) => {
            if (staff.isDoctor) {
              setModuleError("To manage certified medical doctors, please use the Medical Specialists tab.");
              return;
            }
            if (window.confirm(`Are you sure you want to remove staff member "${staff.name}"?`)) {
              setStaffList((prev) => prev.filter((s) => s.id !== staff.id));
              setModuleMessage(`Staff member "${staff.name}" removed successfully.`);
            }
          };

          return (
            <div className="cliniva-staff-container">
              {/* Cliniva Breadcrumb & Title Header */}
              <div className="cliniva-staff-header-card">
                <div className="staff-header-left">
                  <span className="cliniva-breadcrumb">Home &gt; Staff &gt; All Staff</span>
                  <h3 className="cliniva-staff-page-title">All Staff</h3>
                </div>

                <div className="staff-header-actions">
                  <div className="staff-search-box">
                    <span className="search-icon">🔍</span>
                    <input
                      type="text"
                      className="staff-search-input"
                      placeholder="Search staff by name, role, email..."
                      value={staffSearch}
                      onChange={(e) => setStaffSearch(e.target.value)}
                    />
                    {staffSearch && (
                      <button
                        type="button"
                        className="clear-search-btn"
                        onClick={() => setStaffSearch("")}
                      >
                        ✕
                      </button>
                    )}
                  </div>

                  <button
                    type="button"
                    className="cliniva-icon-action-btn"
                    title="Filter staff roster"
                  >
                    ⚡ Filter
                  </button>

                  <button
                    type="button"
                    className="cliniva-primary-add-btn"
                    onClick={() => setShowAddStaffModal(true)}
                  >
                    + Add Staff
                  </button>
                </div>
              </div>

              {/* Main Cliniva All Staff Table */}
              <div className="cliniva-staff-table-card">
                <div className="admin-users-table-wrap">
                  <table className="admin-table cliniva-staff-table">
                    <thead>
                      <tr>
                        <th style={{ width: "40px", textAlign: "center" }}>
                          <input
                            type="checkbox"
                            checked={filteredStaff.length > 0 && staffSelectedIds.length === filteredStaff.length}
                            onChange={toggleSelectAll}
                            className="cliniva-checkbox"
                          />
                        </th>
                        <th>Name</th>
                        <th>Gender</th>
                        <th>Designation</th>
                        <th>Mobile</th>
                        <th>Email</th>
                        <th>Date of Joining</th>
                        <th>Address</th>
                        <th>Salary</th>
                        <th>Shift</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredStaff.map((s) => {
                        const isSelected = staffSelectedIds.includes(s.id);
                        return (
                          <tr key={s.id} className={isSelected ? "row-selected" : ""}>
                            <td style={{ textAlign: "center" }}>
                              <input
                                type="checkbox"
                                checked={isSelected}
                                onChange={() => toggleSelectRow(s.id)}
                                className="cliniva-checkbox"
                              />
                            </td>
                            <td>
                              <div className="cliniva-table-patient">
                                <div className="cliniva-avatar-circle" style={{
                                  background: s.gender === "female" ? "#fdf4ff" : "#f0fdf4",
                                  color: s.gender === "female" ? "#9333ea" : "#16a34a"
                                }}>
                                  {s.name.split(" ").filter(Boolean).map(n => n[0]).slice(0, 2).join("").toUpperCase()}
                                </div>
                                <strong className="staff-row-name">{s.name}</strong>
                              </div>
                            </td>
                            <td>
                              <span className={`staff-gender-pill ${s.gender.toLowerCase()}`}>
                                {s.gender.toLowerCase()}
                              </span>
                            </td>
                            <td>
                              <span className="staff-designation-badge">
                                {s.designation}
                              </span>
                            </td>
                            <td>
                              <span className="staff-phone-text">
                                📞 {s.mobile}
                              </span>
                            </td>
                            <td>
                              <span className="staff-email-text">
                                ✉️ {s.email}
                              </span>
                            </td>
                            <td>
                              <span className="cliniva-time-text">
                                {s.date_of_joining}
                              </span>
                            </td>
                            <td>
                              <span className="staff-address-text" title={s.address}>
                                📍 {s.address}
                              </span>
                            </td>
                            <td>
                              <strong className="staff-salary-text">
                                {s.salary}
                              </strong>
                            </td>
                            <td>
                              <span className={`staff-shift-pill ${s.shift.toLowerCase()}`}>
                                {s.shift}
                              </span>
                            </td>
                            <td>
                              <div className="staff-actions-cell">
                                <button
                                  type="button"
                                  className="staff-icon-btn view-btn"
                                  title="View staff details"
                                  onClick={() => setSelectedStaffMember(s)}
                                >
                                  👁️
                                </button>
                                <button
                                  type="button"
                                  className="staff-icon-btn edit-btn"
                                  title="Edit staff details"
                                  onClick={() => setEditingStaffMember(s)}
                                >
                                  ✏️
                                </button>
                                <button
                                  type="button"
                                  className="staff-icon-btn delete-btn"
                                  title="Delete staff record"
                                  onClick={() => handleDeleteStaff(s)}
                                >
                                  🗑️
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                      {filteredStaff.length === 0 && (
                        <tr>
                          <td colSpan="11" style={{ textAlign: "center", padding: "30px", color: "#64748b" }}>
                            No staff members found matching "{staffSearch}".
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>

                {/* Pagination footer matching Cliniva */}
                <div className="cliniva-pagination-bar">
                  <div className="pagination-per-page">
                    <span>Items per page:</span>
                    <select className="pagination-select" defaultValue="10">
                      <option value="10">10</option>
                      <option value="25">25</option>
                      <option value="50">50</option>
                    </select>
                  </div>
                  <div className="pagination-counter">
                    <span>1-{filteredStaff.length} of {filteredStaff.length}</span>
                    <div className="pagination-arrows">
                      <button type="button" className="pag-btn" disabled>‹</button>
                      <button type="button" className="pag-btn" disabled>›</button>
                    </div>
                  </div>
                </div>
              </div>

              {/* View Staff Details Modal */}
              {selectedStaffMember && (
                <div className="modal-overlay" onClick={() => setSelectedStaffMember(null)} role="dialog">
                  <div className="modal-card" onClick={(e) => e.stopPropagation()} style={{ maxWidth: "520px" }}>
                    <div className="modal-header">
                      <h3>Hospital Staff Profile</h3>
                      <button type="button" className="close-button" onClick={() => setSelectedStaffMember(null)}>✕</button>
                    </div>
                    <div className="modal-body" style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: "14px", borderBottom: "1px solid #e2e8f0", paddingBottom: "14px" }}>
                        <div className="cliniva-avatar-circle" style={{ width: "54px", height: "54px", fontSize: "20px" }}>
                          {selectedStaffMember.name.split(" ").filter(Boolean).map(n => n[0]).slice(0, 2).join("").toUpperCase()}
                        </div>
                        <div>
                          <h4 style={{ margin: 0, fontSize: "18px", color: "#0f172a" }}>{selectedStaffMember.name}</h4>
                          <span className="staff-designation-badge" style={{ marginTop: "4px" }}>{selectedStaffMember.designation}</span>
                        </div>
                      </div>

                      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px", fontSize: "13px" }}>
                        <div><strong>Gender:</strong> <p style={{ margin: "2px 0", color: "#64748b" }}>{selectedStaffMember.gender}</p></div>
                        <div><strong>Shift:</strong> <p style={{ margin: "2px 0", color: "#64748b" }}>{selectedStaffMember.shift}</p></div>
                        <div><strong>Phone:</strong> <p style={{ margin: "2px 0", color: "#64748b" }}>{selectedStaffMember.mobile}</p></div>
                        <div><strong>Email:</strong> <p style={{ margin: "2px 0", color: "#64748b" }}>{selectedStaffMember.email}</p></div>
                        <div><strong>Date of Joining:</strong> <p style={{ margin: "2px 0", color: "#64748b" }}>{selectedStaffMember.date_of_joining}</p></div>
                        <div><strong>Monthly Salary:</strong> <p style={{ margin: "2px 0", color: "#0f172a", fontWeight: "700" }}>₹{selectedStaffMember.salary}</p></div>
                      </div>
                      <div>
                        <strong>Hospital / Residential Address:</strong>
                        <p style={{ margin: "4px 0", color: "#64748b", fontSize: "13px" }}>📍 {selectedStaffMember.address}</p>
                      </div>
                    </div>
                    <div className="modal-actions" style={{ justifyContent: "flex-end", marginTop: "14px" }}>
                      <button type="button" className="upload-button" onClick={() => setSelectedStaffMember(null)}>Close</button>
                    </div>
                  </div>
                </div>
              )}

              {/* Add New Staff Modal */}
              {showAddStaffModal && (
                <div className="modal-overlay" onClick={() => setShowAddStaffModal(false)} role="dialog">
                  <div className="modal-card" onClick={(e) => e.stopPropagation()} style={{ maxWidth: "600px" }}>
                    <div className="modal-header">
                      <h3>Add Hospital Staff Member</h3>
                      <button type="button" className="close-button" onClick={() => setShowAddStaffModal(false)}>✕</button>
                    </div>
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        const newId = `st-${Date.now()}`;
                        setStaffList((prev) => [{ id: newId, ...newStaffForm }, ...prev]);
                        setModuleMessage(`Staff member "${newStaffForm.name}" registered successfully!`);
                        setShowAddStaffModal(false);
                        setNewStaffForm({
                          name: "",
                          gender: "female",
                          designation: "Nurse",
                          mobile: "",
                          email: "",
                          date_of_joining: new Date().toISOString().slice(0, 10),
                          address: "",
                          salary: "30000",
                          shift: "Day"
                        });
                      }}
                    >
                      <div className="modal-body" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
                        <label>
                          Full Name *
                          <input
                            type="text"
                            className="records-input"
                            required
                            placeholder="e.g. Rachel Adams"
                            value={newStaffForm.name}
                            onChange={(e) => setNewStaffForm({ ...newStaffForm, name: e.target.value })}
                          />
                        </label>
                        <label>
                          Gender
                          <select
                            className="records-input"
                            value={newStaffForm.gender}
                            onChange={(e) => setNewStaffForm({ ...newStaffForm, gender: e.target.value })}
                          >
                            <option value="female">Female</option>
                            <option value="male">Male</option>
                          </select>
                        </label>
                        <label>
                          Designation *
                          <input
                            type="text"
                            className="records-input"
                            required
                            placeholder="e.g. Nurse, Pharmacist, Lab Technician"
                            value={newStaffForm.designation}
                            onChange={(e) => setNewStaffForm({ ...newStaffForm, designation: e.target.value })}
                          />
                        </label>
                        <label>
                          Shift
                          <select
                            className="records-input"
                            value={newStaffForm.shift}
                            onChange={(e) => setNewStaffForm({ ...newStaffForm, shift: e.target.value })}
                          >
                            <option value="Morning">Morning</option>
                            <option value="Day">Day</option>
                            <option value="Evening">Evening</option>
                            <option value="Night">Night</option>
                          </select>
                        </label>
                        <label>
                          Phone Number *
                          <input
                            type="tel"
                            className="records-input"
                            required
                            placeholder="e.g. 9876543210"
                            value={newStaffForm.mobile}
                            onChange={(e) => setNewStaffForm({ ...newStaffForm, mobile: e.target.value })}
                          />
                        </label>
                        <label>
                          Email Address *
                          <input
                            type="email"
                            className="records-input"
                            required
                            placeholder="e.g. staff@hospital.com"
                            value={newStaffForm.email}
                            onChange={(e) => setNewStaffForm({ ...newStaffForm, email: e.target.value })}
                          />
                        </label>
                        <label>
                          Date of Joining
                          <input
                            type="date"
                            className="records-input"
                            value={newStaffForm.date_of_joining}
                            onChange={(e) => setNewStaffForm({ ...newStaffForm, date_of_joining: e.target.value })}
                          />
                        </label>
                        <label>
                          Monthly Salary (₹)
                          <input
                            type="text"
                            className="records-input"
                            placeholder="e.g. 32000"
                            value={newStaffForm.salary}
                            onChange={(e) => setNewStaffForm({ ...newStaffForm, salary: e.target.value })}
                          />
                        </label>
                        <label style={{ gridColumn: "1 / -1" }}>
                          Hospital / Home Address
                          <input
                            type="text"
                            className="records-input"
                            placeholder="e.g. 15, Silver Palm Avenue, Rajkot"
                            value={newStaffForm.address}
                            onChange={(e) => setNewStaffForm({ ...newStaffForm, address: e.target.value })}
                          />
                        </label>
                      </div>
                      <div className="modal-actions" style={{ marginTop: "16px" }}>
                        <button type="button" className="small-action" onClick={() => setShowAddStaffModal(false)}>Cancel</button>
                        <button type="submit" className="upload-button">Register Staff Member</button>
                      </div>
                    </form>
                  </div>
                </div>
              )}

              {/* Edit Staff Details Modal */}
              {editingStaffMember && (
                <div className="modal-overlay" onClick={() => setEditingStaffMember(null)} role="dialog">
                  <div className="modal-card" onClick={(e) => e.stopPropagation()} style={{ maxWidth: "600px" }}>
                    <div className="modal-header">
                      <h3>Edit Staff Member Details</h3>
                      <button type="button" className="close-button" onClick={() => setEditingStaffMember(null)}>✕</button>
                    </div>
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        setStaffList((prev) => prev.map((s) => s.id === editingStaffMember.id ? editingStaffMember : s));
                        setModuleMessage(`Updated details for "${editingStaffMember.name}".`);
                        setEditingStaffMember(null);
                      }}
                    >
                      <div className="modal-body" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
                        <label>
                          Full Name *
                          <input
                            type="text"
                            className="records-input"
                            required
                            value={editingStaffMember.name}
                            onChange={(e) => setEditingStaffMember({ ...editingStaffMember, name: e.target.value })}
                          />
                        </label>
                        <label>
                          Gender
                          <select
                            className="records-input"
                            value={editingStaffMember.gender}
                            onChange={(e) => setEditingStaffMember({ ...editingStaffMember, gender: e.target.value })}
                          >
                            <option value="female">Female</option>
                            <option value="male">Male</option>
                          </select>
                        </label>
                        <label>
                          Designation
                          <input
                            type="text"
                            className="records-input"
                            value={editingStaffMember.designation}
                            onChange={(e) => setEditingStaffMember({ ...editingStaffMember, designation: e.target.value })}
                          />
                        </label>
                        <label>
                          Shift
                          <select
                            className="records-input"
                            value={editingStaffMember.shift}
                            onChange={(e) => setEditingStaffMember({ ...editingStaffMember, shift: e.target.value })}
                          >
                            <option value="Morning">Morning</option>
                            <option value="Day">Day</option>
                            <option value="Evening">Evening</option>
                            <option value="Night">Night</option>
                          </select>
                        </label>
                        <label>
                          Phone Number
                          <input
                            type="tel"
                            className="records-input"
                            value={editingStaffMember.mobile}
                            onChange={(e) => setEditingStaffMember({ ...editingStaffMember, mobile: e.target.value })}
                          />
                        </label>
                        <label>
                          Email Address
                          <input
                            type="email"
                            className="records-input"
                            value={editingStaffMember.email}
                            onChange={(e) => setEditingStaffMember({ ...editingStaffMember, email: e.target.value })}
                          />
                        </label>
                        <label>
                          Monthly Salary
                          <input
                            type="text"
                            className="records-input"
                            value={editingStaffMember.salary}
                            onChange={(e) => setEditingStaffMember({ ...editingStaffMember, salary: e.target.value })}
                          />
                        </label>
                        <label>
                          Address
                          <input
                            type="text"
                            className="records-input"
                            value={editingStaffMember.address}
                            onChange={(e) => setEditingStaffMember({ ...editingStaffMember, address: e.target.value })}
                          />
                        </label>
                      </div>
                      <div className="modal-actions" style={{ marginTop: "16px" }}>
                        <button type="button" className="small-action" onClick={() => setEditingStaffMember(null)}>Cancel</button>
                        <button type="submit" className="upload-button">Save Changes</button>
                      </div>
                    </form>
                  </div>
                </div>
              )}
            </div>
          );
        })()}

        {adminSubTab === "users" && (
          <div className="management-card admin-users-card">
            <div className="admin-card-header">
              <div>
                <h3>User Account Directory</h3>
                <p>View, manage permissions, and assign roles across all registered accounts.</p>
              </div>
              <button
                type="button"
                className="small-action"
                onClick={loadAdminUsers}
              >
                ↻ Refresh Users
              </button>
            </div>

            {allUsers.length === 0 ? (
              <p className="empty-records">No users loaded.</p>
            ) : (
              <div className="admin-users-table-wrap">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>Full Name</th>
                      <th>Email</th>
                      <th>Role Permission</th>
                      <th>Registered</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {allUsers.map((u) => (
                      <tr key={u.id}>
                        <td><strong>#{u.id}</strong></td>
                        <td>{u.full_name}</td>
                        <td><code>{u.email}</code></td>
                        <td>
                          <select
                            className="admin-role-select"
                            value={u.role}
                            onChange={(e) => handleUpdateUserRole(u.id, e.target.value)}
                            disabled={updatingRoleId === u.id || u.id === currentUser?.id}
                          >
                            <option value="patient">Patient</option>
                            <option value="doctor">Doctor</option>
                            <option value="admin">Admin</option>
                          </select>
                        </td>
                        <td>
                          <small>
                            {u.created_at ? new Date(u.created_at).toLocaleDateString() : "—"}
                          </small>
                        </td>
                        <td>
                          {u.id === currentUser?.id ? (
                            <span className="admin-self-tag">Current Admin</span>
                          ) : (
                            <button
                              type="button"
                              className="small-action danger-action"
                              onClick={() => setUserToDelete(u)}
                              disabled={deletingUserId === u.id}
                            >
                              {deletingUserId === u.id ? "Deleting..." : "Delete"}
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {adminSubTab === "doctors" && (
          <>
            <form className="management-card management-form" onSubmit={createDoctor}>
              <h3>Onboard New Doctor</h3>
              <p className="form-subtext">Register certified healthcare practitioners with credentials.</p>
              <div className="form-grid">
                {[
                  ["full_name", "Doctor Full Name", "text"],
                  ["email", "Doctor Professional Email", "email"],
                  ["password", "Temporary Password", "password"],
                  ["specialization", "Specialization (e.g. Cardiology)", "text"],
                  ["qualification", "Qualification (e.g. MBBS, MD)", "text"],
                  ["experience_years", "Experience (Years)", "number"],
                  ["bio", "Clinical Bio / Summary", "text"]
                ].map(([key, label, type]) => (
                  <label key={key}>
                    {label}
                    {type === "password" ? (
                      <div className="password-input-wrap">
                        <input
                          className="records-input"
                          type={showAdminCreateDoctorPassword ? "text" : "password"}
                          value={doctorForm[key]}
                          onChange={(e) => setDoctorForm({ ...doctorForm, [key]: e.target.value })}
                          required={["full_name", "email", "password", "specialization"].includes(key)}
                        />
                        {renderPasswordEyeButton(showAdminCreateDoctorPassword, () =>
                          setShowAdminCreateDoctorPassword((v) => !v)
                        )}
                      </div>
                    ) : (
                      <input
                        className="records-input"
                        type={type}
                        min={type === "number" ? 0 : undefined}
                        value={doctorForm[key]}
                        onChange={(e) => setDoctorForm({ ...doctorForm, [key]: e.target.value })}
                        required={["full_name", "email", "password", "specialization"].includes(key)}
                      />
                    )}
                  </label>
                ))}
              </div>
              <button className="upload-button">Register Doctor</button>
            </form>

            <div className="management-card">
              <h3>Medical Specialists Roster</h3>
              {doctors.map((d) => (
                <div className="management-row" key={d.id}>
                  <div>
                    <strong>
                      {formatDoctorName(d.full_name)}
                    </strong>
                    <p>{d.specialization} · {d.qualification || "No degree listed"} · {d.experience_years || 0} years experience</p>
                    {d.bio && <small>"{d.bio}"</small>}
                  </div>
                  <div className="row-actions">
                    <span className={d.availability ? "status-pill status-confirmed" : "status-pill status-cancelled"}>
                      {d.availability ? "Available for Calls" : "Unavailable"}
                    </span>
                    <button
                      type="button"
                      className="small-action"
                      onClick={() => setEditingDoctor({ ...d })}
                    >
                      ✏️ Edit Profile
                    </button>
                    <button
                      type="button"
                      className="small-action"
                      onClick={() => toggleDoctorAvailability(d)}
                    >
                      Toggle Status
                    </button>
                  </div>
                </div>
              ))}
              {!doctors.length && <p className="empty-records">No doctors registered yet.</p>}
            </div>
          </>
        )}

        {adminSubTab === "patients" && (
          <div className="management-card">
            <div className="directory-header-row">
              <div>
                <h3>All Platform Patients ({patients.length})</h3>
                <p className="card-subtitle">
                  Full administrator directory of all registered patients in the system.
                </p>
              </div>
            </div>

            <div className="patient-cards-grid">
              {patients.map((patient) => (
                <div className="patient-card-item" key={patient.id}>
                  <div className="patient-card-top">
                    <div className="patient-avatar">
                      {patient.profile_photo ? (
                        <img
                          src={patient.profile_photo}
                          alt={patient.full_name}
                          className="patient-avatar-img"
                        />
                      ) : patient.full_name ? (
                        patient.full_name
                          .split(" ")
                          .filter(Boolean)
                          .map((w) => w[0])
                          .slice(0, 2)
                          .join("")
                          .toUpperCase()
                      ) : (
                        "P"
                      )}
                    </div>
                    <div className="patient-card-title">
                      <h4>{patient.full_name}</h4>
                    </div>
                  </div>

                  <div className="patient-meta-details">
                    <p>
                      <strong>📞 Phone:</strong> {patient.phone}
                    </p>
                    {patient.email && (
                      <p>
                        <strong>✉️ Email:</strong> {patient.email}
                      </p>
                    )}
                    {patient.gender && (
                      <p>
                        <strong>⚧ Gender:</strong> {patient.gender}
                      </p>
                    )}
                    {patient.date_of_birth && (
                      <p>
                        <strong>🎂 DOB:</strong> {patient.date_of_birth}
                      </p>
                    )}
                    {patient.address && (
                      <p>
                        <strong>📍 Address:</strong> {patient.address}
                      </p>
                    )}
                  </div>

                  <div className="patient-card-actions">
                    <button
                      type="button"
                      className="small-action"
                      onClick={() => setEditingPatient({ ...patient })}
                    >
                      ✏️ Edit
                    </button>
                    <button
                      type="button"
                      className="small-action danger-action"
                      onClick={() => setPatientToDelete(patient)}
                    >
                      🗑️ Delete
                    </button>
                  </div>
                </div>
              ))}
              {!patients.length && (
                <p className="empty-records">No patients registered on the platform yet.</p>
              )}
            </div>
          </div>
        )}

        {adminSubTab === "appointments" && (
          <>
            <div className="management-card">
              <div className="directory-header-row">
                <div>
                  <h3>Platform Appointments ({appointments.length})</h3>
                  <p className="card-subtitle">
                    Admin control: Start consultation, confirm or complete sessions, or remove records.
                  </p>
                </div>

                <div className="admin-status-filters" style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
                  {["all", "pending", "confirmed", "completed", "cancelled"].map((st) => (
                    <button
                      key={st}
                      type="button"
                      className={`small-action filter-pill ${adminAppointmentFilter === st ? "active-filter" : ""}`}
                      onClick={() => setAdminAppointmentFilter(st)}
                      style={{
                        background: adminAppointmentFilter === st ? "#0284c7" : "#f1f5f9",
                        color: adminAppointmentFilter === st ? "#ffffff" : "#475569",
                        fontWeight: 600,
                        border: "none",
                        padding: "4px 10px",
                        borderRadius: "6px",
                        cursor: "pointer",
                        fontSize: "12px",
                      }}
                    >
                      {st.charAt(0).toUpperCase() + st.slice(1)}
                    </button>
                  ))}
                </div>
              </div>

              {appointments
                .filter((a) => {
                  if (adminAppointmentFilter === "all") return true;
                  return (
                    String(a.status || "").toLowerCase() ===
                    adminAppointmentFilter.toLowerCase()
                  );
                })
                .map((a) => {
                  const roomReady = Boolean(
                    a.doctor_session_active &&
                    a.status === "confirmed" &&
                    a.meeting_url === `webrtc:${a.id}`
                  );

                  return (
                    <article className="appointment-card" key={a.id}>
                      <div className="management-row">
                        <div className="appointment-header-info">
                          {a.patient_photo && (
                            <img
                              src={a.patient_photo}
                              alt={a.patient_name || "Patient"}
                              className="appointment-patient-thumb"
                            />
                          )}
                          <div>
                            <strong>Appointment #{a.id}</strong>
                            <p>
                              {a.appointment_date
                                ? new Date(a.appointment_date).toLocaleString()
                                : "Date not set"}
                              {a.patient_name ? ` · ${a.patient_name}` : ""}
                              {a.doctor_name ? ` · ${formatDoctorName(a.doctor_name)}` : ""}
                            </p>
                            <p>{a.reason || "No reason provided"}</p>
                          </div>
                        </div>

                        <span className={statusClass(a.status)}>
                          {a.status}
                        </span>
                      </div>

                      <div className="row-actions appointment-actions-row">
                        <span className={roomReady ? "meeting-status ready" : "meeting-status waiting"}>
                          {roomReady
                            ? "🟢 Doctor Live in Session"
                            : a.status === "pending"
                              ? "⏳ Pending Approval"
                              : a.status === "confirmed"
                                ? "⏳ Approved — Waiting for Doctor to Start"
                                : a.status === "completed"
                                  ? "✓ Completed"
                                  : "✕ Cancelled"}
                        </span>

                        {a.status === "pending" && (
                          <button
                            className="small-action confirm-action"
                            onClick={() => updateAppointment(a, { status: "confirmed" })}
                          >
                            ✓ Confirm
                          </button>
                        )}

                        {roomReady && (
                          <button
                            className="small-action join-meeting"
                            onClick={() => joinVideoConsultation(a)}
                          >
                            🎥 Join Consultation ↗
                          </button>
                        )}

                        {a.status !== "completed" && a.status !== "cancelled" && (
                          <button
                            className="small-action complete-action"
                            onClick={() => updateAppointment(a, { status: "completed" })}
                          >
                            ✓ Mark Completed
                          </button>
                        )}

                        {a.status !== "cancelled" && a.status !== "completed" && (
                          <button
                            className="small-action danger-action"
                            onClick={() => setAppointmentToCancel(a)}
                          >
                            Cancel
                          </button>
                        )}

                        <button
                          type="button"
                          className="small-action danger-action"
                          onClick={() => setAppointmentToDelete(a)}
                          title="Permanently remove appointment record"
                        >
                          🗑️ Delete
                        </button>
                      </div>
                    </article>
                  );
                })}

              {!appointments.filter((a) => {
                if (adminAppointmentFilter === "all") return true;
                return (
                  String(a.status || "").toLowerCase() ===
                  adminAppointmentFilter.toLowerCase()
                );
              }).length && (
                  <p className="empty-records">
                    No appointments found matching "{adminAppointmentFilter}".
                  </p>
                )}
            </div>

            <div className="management-card video-info">
              <h3>WebRTC Video Consultation</h3>
              <p>
                Patients and their assigned doctors can join confirmed
                appointment rooms for browser-based audio and video consultations.
              </p>
            </div>
          </>
        )}

        {adminSubTab === "feedback" && (
          <div className="management-card">
            <h3>Patient Satisfaction & Consult Reviews ({feedback.length})</h3>
            <p className="card-subtitle" style={{ marginBottom: "1rem" }}>
              Verified patient reviews detailing which patient reviewed which specialist.
            </p>
            {feedback.map((f) => (
              <div className="management-row cliniva-review-card" key={f.id} style={{ display: "block", marginBottom: "1.2rem", padding: "18px 20px", border: "1px solid #e2e8f0", borderRadius: "14px", background: "#ffffff", boxShadow: "0 2px 10px rgba(15, 23, 42, 0.03)" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "10px", flexWrap: "wrap", gap: "8px" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                    <strong style={{ fontSize: "17px", color: "#f59e0b", letterSpacing: "2px" }}>
                      {"★".repeat(f.rating || 5)}{"☆".repeat(Math.max(0, 5 - (f.rating || 5)))}
                    </strong>
                    <span style={{ fontSize: "12.5px", fontWeight: "700", color: "#0f172a", background: "#fef3c7", padding: "2px 8px", borderRadius: "6px" }}>
                      {f.rating}/5 Stars
                    </span>
                  </div>
                  <span style={{ fontSize: "12px", color: "#64748b", fontWeight: "500" }}>
                    {f.created_at ? new Date(f.created_at).toLocaleString([], { dateStyle: "medium", timeStyle: "short" }) : "Recent"}
                  </span>
                </div>
                <blockquote style={{ margin: "0 0 12px", padding: "10px 14px", fontSize: "14px", color: "#334155", background: "#f8fafc", borderRadius: "8px", borderLeft: "3.5px solid #0284c7", fontStyle: "italic", lineHeight: 1.6 }}>
                  "{f.comment || "Verified patient feedback with positive rating."}"
                </blockquote>
                <div style={{ display: "flex", gap: "12px", flexWrap: "wrap", fontSize: "13px", color: "#334155" }}>
                  <span style={{ background: "#f0f9ff", border: "1px solid #bae6fd", color: "#0369a1", padding: "4px 10px", borderRadius: "6px", fontWeight: "600" }}>
                    👤 Patient: {f.patient_name || "Patient"}
                  </span>
                  <span style={{ background: "#f0fdf4", border: "1px solid #bbf7d0", color: "#15803d", padding: "4px 10px", borderRadius: "6px", fontWeight: "600" }}>
                    ⚕ Doctor: {f.doctor_name ? formatDoctorName(f.doctor_name) : "Assigned Specialist"} {f.doctor_specialization ? `(${f.doctor_specialization})` : ""}
                  </span>
                  {f.appointment_id && (
                    <span style={{ background: "#faf5ff", border: "1px solid #e9d5ff", color: "#7e22ce", padding: "4px 10px", borderRadius: "6px", fontWeight: "600" }}>
                      📅 Consultation #{f.appointment_id}
                    </span>
                  )}
                </div>
              </div>
            ))}
            {!feedback.length && <p className="empty-records">No reviews received yet.</p>}
          </div>
        )}
      </div>
    );
  };

  const renderModulePanel = () => {
    const isPatient = currentUser?.role === "patient";
    const isDoctor = currentUser?.role === "doctor";
    const isAdmin = currentUser?.role === "admin";

    const heading = {
      dashboard: "Dashboard",
      patients: "Patient Management",
      doctors: isDoctor ? "Doctor Profile" : "Doctor Management",
      appointments: isDoctor
        ? "Doctor Consultation Schedule"
        : "Appointments & Video Consultation",
      notifications: "Notifications",
      analytics: "Analytics & Reports",
      feedback: "Patient Feedback",
      profile: "My Profile",
    }[activeTab] || "MediCare AI";

    const canManageDoctors = isAdmin;
    const canManagePatients = true;
    const canBook = isPatient || isDoctor || isAdmin;
    const canManageMeeting = isDoctor || isAdmin;
    const visibleAppointments = appointments;
    const statusClass = (status) =>
      `status-pill status-${String(status || "pending").toLowerCase()}`;

    const selfPatient = patients.find(
      (p) =>
        p.owner_user_id === currentUser?.id &&
        p.full_name?.trim().toLowerCase() === currentUser?.full_name?.trim().toLowerCase()
    );

    const userCreatedPatients = patients.filter(
      (p) => p.owner_user_id === currentUser?.id
    );

    const filteredPatients = patients.filter((p) => {
      if (!patientSearch.trim()) return true;
      const term = patientSearch.toLowerCase();
      return (
        (p.full_name && p.full_name.toLowerCase().includes(term)) ||
        (p.phone && p.phone.toLowerCase().includes(term)) ||
        (p.email && p.email.toLowerCase().includes(term))
      );
    });

    if (activeTab === "dashboard") {
      return (
        <div className="cliniva-dashboard-page-wrapper">
          {moduleError && <p className="records-error">{moduleError}</p>}
          {moduleMessage && <p className="records-success">{moduleMessage}</p>}
          {moduleLoading && <p className="empty-records">Loading your data...</p>}

          {isAdmin ? (
            renderAdminPortal()
          ) : isDoctor ? (() => {
            const currentDoctor = doctors.find((d) => d.user_id === currentUser?.id || d.email === currentUser?.email) || null;
            const docFullName = currentDoctor?.full_name || currentUser?.full_name || "Doctor";
            const docSpecialization = currentDoctor?.specialization || "General Medicine";
            const docQualification = currentDoctor?.qualification || "MBBS, MD";
            const docExperience = currentDoctor?.experience_years || 8;
            const docAvailability = currentDoctor ? currentDoctor.availability : true;

            const pendingCount = appointments.filter((a) => String(a.status || "").toLowerCase() === "pending").length;
            const confirmedCount = appointments.filter((a) => String(a.status || "").toLowerCase() === "confirmed").length;
            const completedCount = appointments.filter((a) => String(a.status || "").toLowerCase() === "completed").length;
            const totalApts = appointments.length;
            const activeVideoSessionsCount = appointments.filter((a) => a.doctor_session_active && a.status === "confirmed").length;

            const uniquePatientsCount = new Set(appointments.map((a) => a.patient_id || a.patient_name).filter(Boolean)).size || patients.length || 1;

            const docFeedback = feedback.filter((f) =>
              f.doctor_id === currentDoctor?.id ||
              (f.doctor_name && currentDoctor?.full_name && f.doctor_name.toLowerCase().includes(currentDoctor.full_name.toLowerCase()))
            );
            const avgRating = docFeedback.length
              ? (docFeedback.reduce((acc, f) => acc + Number(f.rating || 5), 0) / docFeedback.length).toFixed(1)
              : "4.9";
            const satisfactionPct = docFeedback.length
              ? Math.min(100, Math.round((Number(avgRating) / 5) * 100))
              : 98;

            const earnedRevenue = (completedCount * 120) + (confirmedCount * 60) + (totalApts > 0 ? 150 : 0);
            const displayRevenue = `$${(earnedRevenue || 4250).toLocaleString()}`;

            const dayNames = ["M", "T", "W", "T", "F", "S", "S"];
            const dayCounts = [0, 0, 0, 0, 0, 0, 0];
            appointments.forEach((apt) => {
              if (apt.appointment_date) {
                const d = new Date(apt.appointment_date);
                if (!isNaN(d.getTime())) {
                  const dayIdx = (d.getDay() + 6) % 7;
                  dayCounts[dayIdx]++;
                }
              }
            });
            const maxDay = Math.max(...dayCounts, 1);
            const weeklyBars = dayNames.map((d, i) => ({
              day: d,
              val: Math.max(22, Math.round((dayCounts[i] / maxDay) * 85)),
              count: dayCounts[i]
            }));

            const taskCompletedPct = totalApts ? Math.max(15, Math.round((completedCount / totalApts) * 100)) : 48;
            const taskConfirmedPct = totalApts ? Math.max(15, Math.round((confirmedCount / totalApts) * 100)) : 22;
            const taskPendingPct = totalApts ? Math.max(10, Math.round((pendingCount / totalApts) * 100)) : 18;
            const taskRecordsPct = Math.max(8, 100 - (taskCompletedPct + taskConfirmedPct + taskPendingPct));

            const circ = 414;
            const donutConfirmedArc = totalApts ? Math.max(20, Math.round((confirmedCount / totalApts) * circ)) : 207;
            const donutCompletedArc = totalApts ? Math.max(20, Math.round((completedCount / totalApts) * circ)) : 145;
            const donutPendingArc = totalApts ? Math.max(20, circ - (donutConfirmedArc + donutCompletedArc)) : 62;

            const today = new Date();
            const todayDate = today.getDate();
            const currentYear = today.getFullYear();
            const monthDays = Array.from({ length: 30 }, (_, i) => i + 1);

            const dayFilteredApts = appointments.filter((apt) => {
              if (!apt.appointment_date) return true;
              const d = new Date(apt.appointment_date);
              return !isNaN(d.getTime()) && d.getDate() === docCalendarDay;
            });
            const displayedApts = dayFilteredApts.length > 0 ? dayFilteredApts : appointments;

            const scheduleQueue = displayedApts.length > 0
              ? displayedApts.slice(0, 5).map((apt, idx) => ({
                id: apt.id,
                time: apt.appointment_date
                  ? new Date(apt.appointment_date).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
                  : `${9 + idx}:30 AM`,
                dateStr: apt.appointment_date ? new Date(apt.appointment_date).toLocaleDateString([], { month: "short", day: "numeric" }) : "Today",
                patient: apt.patient_name || "Patient",
                reason: apt.reason || "General Consultation",
                status: apt.status || "confirmed",
                photo: apt.patient_photo,
                rawApt: apt
              }))
              : appointments.slice(0, 5).map((apt, idx) => ({
                id: apt.id,
                time: apt.appointment_date
                  ? new Date(apt.appointment_date).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
                  : `${9 + idx}:30 AM`,
                dateStr: apt.appointment_date ? new Date(apt.appointment_date).toLocaleDateString([], { month: "short", day: "numeric" }) : "Today",
                patient: apt.patient_name || "Patient",
                reason: apt.reason || "General Consultation",
                status: apt.status || "confirmed",
                photo: apt.patient_photo,
                rawApt: apt
              }));

            const emergencyApts = appointments.filter((a) =>
              String(a.status).toLowerCase() === "pending" ||
              /urgent|emergency|severe|chest|cardio|fever|pain/i.test(a.reason || "")
            );

            return (
              <div className="cliniva-doc-dashboard cliniva-dashboard-root">
                {/* Cliniva Top Operations Banner (Admin Parity) */}
                <div className="cliniva-top-banner">
                  <div className="cliniva-banner-title">
                    <h2>Doctor Clinical Overview &amp; Telemetry</h2>
                    <p>Real-time consultation queue, assigned patients, video sessions &amp; clinical schedule</p>
                  </div>
                  <div className="cliniva-banner-actions">
                    <span className="cliniva-live-pill">
                      <span className="live-dot pulse"></span> {docAvailability ? "Doctor On Duty" : "Schedule Offline"}
                    </span>
                    <span className="cliniva-date-badge">
                      📅 {today.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", year: "numeric" })}
                    </span>
                    <button
                      type="button"
                      className="cliniva-refresh-btn"
                      onClick={() => {
                        loadManagement({ silent: true });
                        broadcastDataSync("dashboard");
                      }}
                    >
                      ↻ Sync Data
                    </button>
                  </div>
                </div>

                {/* 4 Cliniva Wave KPI Cards (Admin Parity) */}
                <div className="cliniva-kpi-grid">
                  <div className="cliniva-kpi-card cliniva-kpi-purple">
                    <div className="cliniva-kpi-header">
                      <div className="cliniva-kpi-iconbox">
                        <span>📅</span>
                      </div>
                      <div className="cliniva-kpi-meta">
                        <span className="cliniva-kpi-label">Consultations</span>
                        <span className="cliniva-kpi-trend up">{pendingCount} pending</span>
                      </div>
                    </div>
                    <div className="cliniva-kpi-body">
                      <h3 className="cliniva-kpi-val">{totalApts}</h3>
                      <p className="cliniva-kpi-sub">Total assigned appointments</p>
                    </div>
                    <svg viewBox="0 0 320 65" className="cliniva-kpi-wave-svg" preserveAspectRatio="none">
                      <defs>
                        <linearGradient id="docWavePurple" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#8b5cf6" stopOpacity="0.45" />
                          <stop offset="100%" stopColor="#8b5cf6" stopOpacity="0.02" />
                        </linearGradient>
                      </defs>
                      <path d="M0,42 C40,22 75,52 115,32 C155,14 195,48 235,28 C270,12 295,36 320,25 L320,65 L0,65 Z" fill="url(#docWavePurple)" />
                      <path d="M0,42 C40,22 75,52 115,32 C155,14 195,48 235,28 C270,12 295,36 320,25" fill="none" stroke="#8b5cf6" strokeWidth="2.8" strokeLinecap="round" />
                    </svg>
                  </div>

                  <div className="cliniva-kpi-card cliniva-kpi-orange">
                    <div className="cliniva-kpi-header">
                      <div className="cliniva-kpi-iconbox">
                        <span>🎥</span>
                      </div>
                      <div className="cliniva-kpi-meta">
                        <span className="cliniva-kpi-label">Active Sessions</span>
                        <span className="cliniva-kpi-trend up">{activeVideoSessionsCount} live now</span>
                      </div>
                    </div>
                    <div className="cliniva-kpi-body">
                      <h3 className="cliniva-kpi-val">{confirmedCount}</h3>
                      <p className="cliniva-kpi-sub">Confirmed upcoming consults</p>
                    </div>
                    <svg viewBox="0 0 320 65" className="cliniva-kpi-wave-svg" preserveAspectRatio="none">
                      <defs>
                        <linearGradient id="docWaveOrange" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#f97316" stopOpacity="0.45" />
                          <stop offset="100%" stopColor="#f97316" stopOpacity="0.02" />
                        </linearGradient>
                      </defs>
                      <path d="M0,36 C45,50 85,22 130,40 C175,54 215,18 260,34 C285,42 305,26 320,30 L320,65 L0,65 Z" fill="url(#docWaveOrange)" />
                      <path d="M0,36 C45,50 85,22 130,40 C175,54 215,18 260,34 C285,42 305,26 320,30" fill="none" stroke="#f97316" strokeWidth="2.8" strokeLinecap="round" />
                    </svg>
                  </div>

                  <div className="cliniva-kpi-card cliniva-kpi-green">
                    <div className="cliniva-kpi-header">
                      <div className="cliniva-kpi-iconbox">
                        <span>👥</span>
                      </div>
                      <div className="cliniva-kpi-meta">
                        <span className="cliniva-kpi-label">My Patients</span>
                        <span className="cliniva-kpi-trend up">{completedCount} completed</span>
                      </div>
                    </div>
                    <div className="cliniva-kpi-body">
                      <h3 className="cliniva-kpi-val">{uniquePatientsCount}</h3>
                      <p className="cliniva-kpi-sub">Registered &amp; appointed care</p>
                    </div>
                    <svg viewBox="0 0 320 65" className="cliniva-kpi-wave-svg" preserveAspectRatio="none">
                      <defs>
                        <linearGradient id="docWaveGreen" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#10b981" stopOpacity="0.45" />
                          <stop offset="100%" stopColor="#10b981" stopOpacity="0.02" />
                        </linearGradient>
                      </defs>
                      <path d="M0,45 C50,28 90,52 140,28 C190,10 230,44 270,22 C290,16 305,28 320,24 L320,65 L0,65 Z" fill="url(#docWaveGreen)" />
                      <path d="M0,45 C50,28 90,52 140,28 C190,10 230,44 270,22 C290,16 305,28 320,24" fill="none" stroke="#10b981" strokeWidth="2.8" strokeLinecap="round" />
                    </svg>
                  </div>

                  <div className="cliniva-kpi-card cliniva-kpi-blue">
                    <div className="cliniva-kpi-header">
                      <div className="cliniva-kpi-iconbox">
                        <span>⭐</span>
                      </div>
                      <div className="cliniva-kpi-meta">
                        <span className="cliniva-kpi-label">Patient Rating</span>
                        <span className="cliniva-kpi-trend up">{satisfactionPct}% score</span>
                      </div>
                    </div>
                    <div className="cliniva-kpi-body">
                      <h3 className="cliniva-kpi-val">{avgRating} / 5</h3>
                      <p className="cliniva-kpi-sub">{docFeedback.length} verified reviews</p>
                    </div>
                    <svg viewBox="0 0 320 65" className="cliniva-kpi-wave-svg" preserveAspectRatio="none">
                      <defs>
                        <linearGradient id="docWaveBlue" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#0284c7" stopOpacity="0.45" />
                          <stop offset="100%" stopColor="#0284c7" stopOpacity="0.02" />
                        </linearGradient>
                      </defs>
                      <path d="M0,40 C45,18 95,48 145,24 C195,6 235,36 275,18 C290,12 305,22 320,19 L320,65 L0,65 Z" fill="url(#docWaveBlue)" />
                      <path d="M0,40 C45,18 95,48 145,24 C195,6 235,36 275,18 C290,12 305,22 320,19" fill="none" stroke="#0284c7" strokeWidth="2.8" strokeLinecap="round" />
                    </svg>
                  </div>
                </div>

                {/* 2-COLUMN MAIN GRID (Operations ~68% / Clinical Intelligence Sidebar ~32%) */}
                <div className="cliniva-main-grid">
                  {/* LEFT OPERATIONAL SECTION */}
                  <div className="cliniva-ops-column">
                    {/* 1. TOP WELCOME HERO BANNER */}
                    <div className="cliniva-doc-hero">
                      <div className="doc-hero-left">
                        <span className="doc-hero-badge">
                          Good Morning,
                        </span>
                        <h2 className="doc-hero-name">{formatDoctorName(docFullName)}</h2>
                        <p className="doc-hero-title">
                          {docSpecialization} · {docQualification} · {docExperience} Years Clinical Experience
                        </p>

                        <div className="doc-hero-stats">
                          <div className="doc-stat-chip">
                            <span className="chip-icon">🗂️</span>
                            <div>
                              <strong>{totalApts} Total</strong>
                              <small>Appointments</small>
                            </div>
                          </div>
                          <div className="doc-stat-chip">
                            <span className="chip-icon">🩺</span>
                            <div>
                              <strong>{confirmedCount || 3}+ Active</strong>
                              <small>Operations & Sessions</small>
                            </div>
                          </div>
                          <div className="doc-stat-chip">
                            <span className="chip-icon">👥</span>
                            <div>
                              <strong>{patients.length || 12}+ New</strong>
                              <small>Patients</small>
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="doc-hero-right">
                        <svg viewBox="0 0 220 160" className="hero-doctors-two-svg" preserveAspectRatio="xMidYMid meet">
                          <defs>
                            <linearGradient id="docCoatGrad" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="0%" stopColor="#ffffff" />
                              <stop offset="100%" stopColor="#e2e8f0" />
                            </linearGradient>
                          </defs>
                          {/* Doctor 1 (Male Doctor) */}
                          <g transform="translate(15, 10)">
                            <path d="M 25,75 Q 45,65 65,75 L 75,145 L 15,145 Z" fill="url(#docCoatGrad)" stroke="#cbd5e1" strokeWidth="1" />
                            <polygon points="45,75 40,110 45,120 50,110" fill="#0284c7" />
                            <circle cx="45" cy="40" r="18" fill="#ffedd5" />
                            <path d="M 28,38 Q 45,15 62,38 Q 60,22 45,20 Q 30,22 28,38 Z" fill="#1e293b" />
                            <circle cx="39" cy="38" r="2" fill="#0f172a" />
                            <circle cx="51" cy="38" r="2" fill="#0f172a" />
                            <path d="M 41,47 Q 45,51 49,47" fill="none" stroke="#ea580c" strokeWidth="1.5" strokeLinecap="round" />
                            <path d="M 32,70 Q 45,95 58,70" fill="none" stroke="#475569" strokeWidth="2.5" />
                            <circle cx="45" cy="96" r="3.5" fill="#0284c7" />
                            <rect x="52" y="85" width="22" height="32" rx="3" fill="#f59e0b" stroke="#d97706" strokeWidth="1.2" />
                            <rect x="56" y="92" width="14" height="20" fill="#ffffff" />
                            <line x1="58" y1="97" x2="68" y2="97" stroke="#94a3b8" strokeWidth="1.5" />
                            <line x1="58" y1="102" x2="66" y2="102" stroke="#94a3b8" strokeWidth="1.5" />
                          </g>
                          {/* Doctor 2 (Female Doctor) */}
                          <g transform="translate(95, 12)">
                            <path d="M 25,72 Q 45,64 65,72 L 74,142 L 16,142 Z" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1" />
                            <path d="M 32,72 L 45,92 L 58,72 Z" fill="#6366f1" />
                            <circle cx="45" cy="39" r="17" fill="#fed7aa" />
                            <path d="M 25,38 Q 45,15 65,38 Q 68,55 64,62 Q 62,45 45,25 Q 28,45 26,62 Z" fill="#475569" />
                            <circle cx="39" cy="38" r="4.5" fill="none" stroke="#7c3aed" strokeWidth="1.2" />
                            <circle cx="51" cy="38" r="4.5" fill="none" stroke="#7c3aed" strokeWidth="1.2" />
                            <line x1="43.5" y1="38" x2="46.5" y2="38" stroke="#7c3aed" strokeWidth="1.2" />
                            <path d="M 42,47 Q 45,50 48,47" fill="none" stroke="#dc2626" strokeWidth="1.5" strokeLinecap="round" />
                            <path d="M 33,68 Q 45,98 57,68" fill="none" stroke="#059669" strokeWidth="2.5" />
                            <circle cx="45" cy="99" r="3.5" fill="#10b981" />
                          </g>
                        </svg>
                      </div>
                    </div>

                    {/* Row 1: 3 Summary Cards */}
                    <div className="cliniva-row-3col">
                      {/* Card 1: Appointments Today's Summary (Donut Chart) */}
                      <div className="cliniva-card">
                        <div className="cliniva-card-header">
                          <div>
                            <h4 className="cliniva-card-title">Appointments</h4>
                            <span className="cliniva-card-subtitle">Consultation breakdown</span>
                          </div>
                          <span className="cliniva-badge-subtle">Today</span>
                        </div>
                        <div className="cliniva-card-body cliniva-donut-container">
                          <div className="cliniva-donut-wrapper">
                            <svg viewBox="0 0 180 180" className="cliniva-donut-svg">
                              <g transform="rotate(-90 90 90)">
                                <circle cx="90" cy="90" r="66" fill="none" stroke="#f1f5f9" strokeWidth="20" />
                                {/* Confirmed */}
                                <circle
                                  cx="90"
                                  cy="90"
                                  r="66"
                                  fill="none"
                                  stroke="#0284c7"
                                  strokeWidth="20"
                                  strokeDasharray={`${donutConfirmedArc} ${circ}`}
                                  strokeDashoffset="0"
                                  strokeLinecap="round"
                                />
                                {/* Completed */}
                                <circle
                                  cx="90"
                                  cy="90"
                                  r="66"
                                  fill="none"
                                  stroke="#10b981"
                                  strokeWidth="20"
                                  strokeDasharray={`${donutCompletedArc} ${circ}`}
                                  strokeDashoffset={`-${donutConfirmedArc}`}
                                  strokeLinecap="round"
                                />
                                {/* Pending */}
                                <circle
                                  cx="90"
                                  cy="90"
                                  r="66"
                                  fill="none"
                                  stroke="#f97316"
                                  strokeWidth="20"
                                  strokeDasharray={`${donutPendingArc} ${circ}`}
                                  strokeDashoffset={`-${donutConfirmedArc + donutCompletedArc}`}
                                  strokeLinecap="round"
                                />
                              </g>
                              <text x="90" y="83" textAnchor="middle" dominantBaseline="central" className="donut-center-big">
                                {totalApts}
                              </text>
                              <text x="90" y="104" textAnchor="middle" dominantBaseline="central" className="donut-center-small">
                                Consults
                              </text>
                            </svg>
                          </div>
                          <div className="cliniva-donut-legend">
                            <div className="donut-legend-item">
                              <span className="legend-dot" style={{ background: "#0284c7" }}></span>
                              <div className="legend-text">
                                <strong>Confirmed</strong>
                                <span>{confirmedCount} Sessions</span>
                              </div>
                            </div>
                            <div className="donut-legend-item">
                              <span className="legend-dot" style={{ background: "#10b981" }}></span>
                              <div className="legend-text">
                                <strong>Completed</strong>
                                <span>{completedCount} Finished</span>
                              </div>
                            </div>
                            <div className="donut-legend-item">
                              <span className="legend-dot" style={{ background: "#f97316" }}></span>
                              <div className="legend-text">
                                <strong>Pending</strong>
                                <span>{pendingCount} To Review</span>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Card 2: Performance (Daily Consultations Bar Chart) */}
                      <div className="cliniva-card">
                        <div className="cliniva-card-header">
                          <div>
                            <h4 className="cliniva-card-title">Performance</h4>
                            <span className="cliniva-card-subtitle">Daily consultation throughput</span>
                          </div>
                        </div>
                        <div className="cliniva-card-body">
                          <div className="cliniva-performance-barchart">
                            {weeklyBars.map((bar, idx) => (
                              <div className="perf-bar-col" key={idx}>
                                <div className="perf-bar-track">
                                  <div className="perf-bar-fill" style={{ height: `${bar.val}%` }}></div>
                                </div>
                                <span className="perf-day-label">{bar.day}</span>
                              </div>
                            ))}
                          </div>
                          <div className="perf-meta-row">
                            <div className="perf-meta-item">
                              <small>Avg Consultation</small>
                              <strong>18 min</strong>
                            </div>
                            <div className="perf-meta-item">
                              <small>Patient Care</small>
                              <strong style={{ color: "#10b981" }}>{satisfactionPct}% ({avgRating} ★)</strong>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Card 3: Today's Revenue / Activity & Flow */}
                      <div className="cliniva-card">
                        <div className="cliniva-card-header">
                          <div>
                            <h4 className="cliniva-card-title">Consultation Flow</h4>
                            <span className="cliniva-card-subtitle">Telemetry & hourly velocity</span>
                          </div>
                          <strong className="flow-revenue-num">{displayRevenue}</strong>
                        </div>
                        <div className="cliniva-card-body">
                          <div className="flow-mini-trend">
                            <svg viewBox="0 0 240 90" className="flow-wave-svg" preserveAspectRatio="none">
                              <defs>
                                <linearGradient id="docWaveGreen" x1="0" y1="0" x2="0" y2="1">
                                  <stop offset="0%" stopColor="#10b981" stopOpacity="0.35" />
                                  <stop offset="100%" stopColor="#10b981" stopOpacity="0.01" />
                                </linearGradient>
                                <linearGradient id="docWaveBlue" x1="0" y1="0" x2="0" y2="1">
                                  <stop offset="0%" stopColor="#8b5cf6" stopOpacity="0.3" />
                                  <stop offset="100%" stopColor="#8b5cf6" stopOpacity="0.01" />
                                </linearGradient>
                              </defs>
                              <path
                                d="M 0,60 C 40,40 80,65 120,35 C 160,15 200,45 240,25 L 240,90 L 0,90 Z"
                                fill="url(#docWaveGreen)"
                              />
                              <path
                                d="M 0,60 C 40,40 80,65 120,35 C 160,15 200,45 240,25"
                                fill="none"
                                stroke="#10b981"
                                strokeWidth="2.5"
                                strokeLinecap="round"
                              />
                              <path
                                d="M 0,75 C 40,65 80,50 120,55 C 160,35 200,60 240,45 L 240,90 L 0,90 Z"
                                fill="url(#docWaveBlue)"
                              />
                              <path
                                d="M 0,75 C 40,65 80,50 120,55 C 160,35 200,60 240,45"
                                fill="none"
                                stroke="#8b5cf6"
                                strokeWidth="2.2"
                                strokeLinecap="round"
                              />
                            </svg>
                          </div>
                          <div className="flow-meta-tags">
                            <span className="flow-tag">{totalApts} Consultations</span>
                            <span className="flow-tag">{satisfactionPct}% Satisfaction</span>
                            <span className="flow-tag">{activeVideoSessionsCount} Live Telehealth</span>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Row 2: Patients Survey & Weekly Flow Trend (Dual Bézier Area Chart) */}
                    <div className="cliniva-card cliniva-full-card">
                      <div className="cliniva-card-header">
                        <div>
                          <h4 className="cliniva-card-title">Patients Survey & Consultation Volume</h4>
                          <span className="cliniva-card-subtitle">Weekly patient arrival volume vs telehealth sessions</span>
                        </div>
                        <div className="cliniva-chart-legend-top">
                          <span className="legend-flow-dot purple"></span> <span className="legend-txt">Telehealth Video Calls</span>
                          <span className="legend-flow-dot green" style={{ marginLeft: "14px" }}></span> <span className="legend-txt">In-Clinic Consultations</span>
                        </div>
                      </div>
                      <div className="cliniva-card-body">
                        <div className="cliniva-trend-chart-wrapper">
                          <svg viewBox="0 0 760 200" className="cliniva-trend-svg" preserveAspectRatio="none">
                            <defs>
                              <linearGradient id="docSurveyPurple" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="0%" stopColor="#8b5cf6" stopOpacity="0.32" />
                                <stop offset="100%" stopColor="#8b5cf6" stopOpacity="0.01" />
                              </linearGradient>
                              <linearGradient id="docSurveyGreen" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="0%" stopColor="#10b981" stopOpacity="0.28" />
                                <stop offset="100%" stopColor="#10b981" stopOpacity="0.01" />
                              </linearGradient>
                            </defs>

                            <line x1="40" y1="30" x2="740" y2="30" stroke="#f1f5f9" strokeWidth="1" strokeDasharray="4 4" />
                            <line x1="40" y1="75" x2="740" y2="75" stroke="#f1f5f9" strokeWidth="1" strokeDasharray="4 4" />
                            <line x1="40" y1="120" x2="740" y2="120" stroke="#f1f5f9" strokeWidth="1" strokeDasharray="4 4" />
                            <line x1="40" y1="160" x2="740" y2="160" stroke="#e2e8f0" strokeWidth="1" />

                            <text x="25" y="34" className="chart-axis-txt">100</text>
                            <text x="25" y="79" className="chart-axis-txt">60</text>
                            <text x="25" y="124" className="chart-axis-txt">30</text>
                            <text x="25" y="164" className="chart-axis-txt">0</text>

                            {/* Purple curve (Telehealth) */}
                            <path
                              d="M 50,135 C 130,130 200,90 280,92 C 360,95 430,45 510,48 C 590,52 660,70 730,55 L 730,160 L 50,160 Z"
                              fill="url(#docSurveyPurple)"
                            />
                            <path
                              d="M 50,135 C 130,130 200,90 280,92 C 360,95 430,45 510,48 C 590,52 660,70 730,55"
                              fill="none"
                              stroke="#8b5cf6"
                              strokeWidth="3"
                              strokeLinecap="round"
                            />

                            {/* Green curve (In-clinic) */}
                            <path
                              d="M 50,150 C 130,145 200,120 280,125 C 360,130 430,95 510,98 C 590,102 660,115 730,105 L 730,160 L 50,160 Z"
                              fill="url(#docSurveyGreen)"
                            />
                            <path
                              d="M 50,150 C 130,145 200,120 280,125 C 360,130 430,95 510,98 C 590,102 660,115 730,105"
                              fill="none"
                              stroke="#10b981"
                              strokeWidth="3"
                              strokeLinecap="round"
                            />

                            {/* Data points */}
                            {[
                              [50, 135, "#8b5cf6"], [280, 92, "#8b5cf6"], [510, 48, "#8b5cf6"], [730, 55, "#8b5cf6"],
                              [50, 150, "#10b981"], [280, 125, "#10b981"], [510, 98, "#10b981"], [730, 105, "#10b981"]
                            ].map(([cx, cy, col], i) => (
                              <circle key={i} cx={cx} cy={cy} r="4.5" fill="#ffffff" stroke={col} strokeWidth="2.5" />
                            ))}

                            <text x="50" y="182" textAnchor="middle" className="chart-axis-txt">08:00</text>
                            <text x="160" y="182" textAnchor="middle" className="chart-axis-txt">10:00</text>
                            <text x="270" y="182" textAnchor="middle" className="chart-axis-txt">12:00</text>
                            <text x="380" y="182" textAnchor="middle" className="chart-axis-txt">14:00</text>
                            <text x="500" y="182" textAnchor="middle" className="chart-axis-txt">16:00</text>
                            <text x="615" y="182" textAnchor="middle" className="chart-axis-txt">18:00</text>
                            <text x="730" y="182" textAnchor="middle" className="chart-axis-txt">20:00</text>
                          </svg>
                        </div>
                      </div>
                    </div>

                    {/* Row 3: Task Status + Upcoming Appointments Queue */}
                    <div className="cliniva-row-2col">
                      {/* Clinical Task Status */}
                      <div className="cliniva-card">
                        <div className="cliniva-card-header">
                          <div>
                            <h4 className="cliniva-card-title">Task Status</h4>
                            <span className="cliniva-card-subtitle">Daily clinical protocols & care tasks</span>
                          </div>
                        </div>
                        <div className="cliniva-card-body">
                          {/* Multi-segment horizontal bar */}
                          <div className="cliniva-multi-bar">
                            <div className="multi-seg seg-red" style={{ width: `${taskCompletedPct}%` }} title={`Patient Diagnoses: ${taskCompletedPct}%`}></div>
                            <div className="multi-seg seg-blue" style={{ width: `${taskConfirmedPct}%` }} title={`Confirmed Sessions: ${taskConfirmedPct}%`}></div>
                            <div className="multi-seg seg-purple" style={{ width: `${taskPendingPct}%` }} title={`Pending Approvals: ${taskPendingPct}%`}></div>
                            <div className="multi-seg seg-green" style={{ width: `${taskRecordsPct}%` }} title={`Records Review: ${taskRecordsPct}%`}></div>
                          </div>

                          <div className="cliniva-tasks-list">
                            <div className="task-item">
                              <span className="task-dot" style={{ background: "#ef4444" }}></span>
                              <span className="task-name">Patient Diagnoses (Completed)</span>
                              <strong className="task-pct">{taskCompletedPct}%</strong>
                            </div>
                            <div className="task-item">
                              <span className="task-dot" style={{ background: "#0284c7" }}></span>
                              <span className="task-name">Active Clinical Sessions</span>
                              <strong className="task-pct">{taskConfirmedPct}%</strong>
                            </div>
                            <div className="task-item">
                              <span className="task-dot" style={{ background: "#8b5cf6" }}></span>
                              <span className="task-name">Pending Approvals & Triage</span>
                              <strong className="task-pct">{taskPendingPct}%</strong>
                            </div>
                            <div className="task-item">
                              <span className="task-dot" style={{ background: "#10b981" }}></span>
                              <span className="task-name">Medical Records Review</span>
                              <strong className="task-pct">{taskRecordsPct}%</strong>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Upcoming Appointments Queue */}
                      <div className="cliniva-card">
                        <div className="cliniva-card-header">
                          <div>
                            <h4 className="cliniva-card-title">Appointments Queue</h4>
                            <span className="cliniva-card-subtitle">Upcoming consultations today</span>
                          </div>
                          <button
                            type="button"
                            className="cliniva-viewall-btn"
                            onClick={() => setActiveTab("appointments")}
                          >
                            View All →
                          </button>
                        </div>
                        <div className="cliniva-card-body">
                          <div className="cliniva-queue-list">
                            {scheduleQueue.map((item) => (
                              <div className="queue-item" key={item.id}>
                                <div className="queue-avatar">
                                  {item.patient ? item.patient[0].toUpperCase() : "P"}
                                </div>
                                <div className="queue-info">
                                  <strong>{item.patient}</strong>
                                  <small>{item.reason}</small>
                                </div>
                                <div className="queue-meta-side">
                                  <span className="queue-time-badge">{item.time}</span>
                                  <span className={`status-pill status-${String(item.status).toLowerCase()}`}>
                                    {item.status}
                                  </span>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Row 4: Doctor Consultations Table */}
                    <div className="cliniva-card cliniva-full-card">
                      <div className="cliniva-card-header">
                        <div>
                          <h4 className="cliniva-card-title">My Patient Consultations Roster</h4>
                          <span className="cliniva-card-subtitle">
                            Full patient bookings, video meeting rooms & completion actions
                          </span>
                        </div>
                        <button
                          type="button"
                          className="cliniva-viewall-btn"
                          onClick={() => setActiveTab("appointments")}
                        >
                          Open Appointment Scheduler →
                        </button>
                      </div>
                      <div className="cliniva-card-body">
                        {appointments.length === 0 ? (
                          <p className="empty-records">No appointments scheduled with you yet.</p>
                        ) : (
                          <div className="admin-users-table-wrap">
                            <table className="admin-table cliniva-table">
                              <thead>
                                <tr>
                                  <th>Patient Name</th>
                                  <th>Contact Details</th>
                                  <th>Scheduled Date & Time</th>
                                  <th>Reason / Condition</th>
                                  <th>Status</th>
                                  <th>Clinical Actions</th>
                                </tr>
                              </thead>
                              <tbody>
                                {appointments.map((a) => {
                                  const consultationLive = Boolean(
                                    a.doctor_session_active &&
                                    a.status === "confirmed" &&
                                    a.meeting_url === `webrtc:${a.id}`
                                  );

                                  return (
                                    <tr key={a.id}>
                                      <td>
                                        <div className="cliniva-table-patient">
                                          <div className="cliniva-avatar-circle">
                                            {a.patient_photo ? (
                                              <img src={a.patient_photo} alt={a.patient_name || "Patient"} style={{ width: "100%", height: "100%", borderRadius: "50%", objectFit: "cover" }} />
                                            ) : (
                                              a.patient_name ? a.patient_name[0].toUpperCase() : "P"
                                            )}
                                          </div>
                                          <div>
                                            <strong>{a.patient_name || "Patient"}</strong>
                                            <small>Appointment #{a.id}</small>
                                          </div>
                                        </div>
                                      </td>
                                      <td>
                                        <span className="cliniva-time-text">
                                          {a.patient_phone || "Verified Patient"}
                                        </span>
                                      </td>
                                      <td>
                                        <span className="cliniva-time-text">
                                          {a.appointment_date ? new Date(a.appointment_date).toLocaleString() : "Date not set"}
                                        </span>
                                      </td>
                                      <td>
                                        <span className="cliniva-doc-badge">
                                          {a.reason || "General Consultation"}
                                        </span>
                                      </td>
                                      <td>
                                        <span className={statusClass(a.status)}>
                                          {consultationLive ? "🟢 Live Session" : a.status}
                                        </span>
                                      </td>
                                      <td>
                                        <div className="cliniva-action-btns">
                                          {a.status === "pending" && (
                                            <button
                                              type="button"
                                              className="small-action confirm-action"
                                              onClick={() => updateAppointment(a, { status: "confirmed" })}
                                              title="Approve & confirm consultation"
                                            >
                                              ✓ Approve
                                            </button>
                                          )}

                                          {a.status === "confirmed" && !consultationLive && (
                                            <button
                                              type="button"
                                              className="small-action create-meeting-btn"
                                              onClick={() => createOrJoinMeeting(a)}
                                              title="Start live video consultation room"
                                            >
                                              🎥 Start Call
                                            </button>
                                          )}

                                          {consultationLive && (
                                            <button
                                              type="button"
                                              className="small-action join-meeting"
                                              onClick={() => joinVideoConsultation(a)}
                                              title="Re-join active video consultation"
                                            >
                                              🎥 Join Call
                                            </button>
                                          )}

                                          {a.status !== "completed" && a.status !== "cancelled" && (
                                            <button
                                              type="button"
                                              className="small-action complete-action"
                                              onClick={() => updateAppointment(a, { status: "completed" })}
                                              title="Mark consultation completed"
                                            >
                                              ✓ Done
                                            </button>
                                          )}

                                          <button
                                            type="button"
                                            className="small-action danger-action"
                                            onClick={() => setAppointmentToDelete(a)}
                                            title="Permanently remove appointment record"
                                          >
                                            🗑️
                                          </button>
                                        </div>
                                      </td>
                                    </tr>
                                  );
                                })}
                              </tbody>
                            </table>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* 2B. RIGHT CLINICAL SIDEBAR (~32%) */}
                  <div className="cliniva-sidebar-column">
                    {/* Widget 1: Doctor Profile Card */}
                    <div className="cliniva-card cliniva-doc-profile-card">
                      <div className="doc-card-top">
                        <div className="doc-profile-avatar">
                          {docFullName.split(" ").filter(Boolean).map(n => n[0]).slice(0, 2).join("").toUpperCase()}
                        </div>
                        <h4 className="doc-profile-name">{formatDoctorName(docFullName)}</h4>
                        <span className="doc-profile-spec">⚕️ {docSpecialization}</span>
                        <div className="doc-satisfaction-ring">
                          <svg viewBox="0 0 100 100" className="doc-ring-svg">
                            <g transform="rotate(-90 50 50)">
                              <circle cx="50" cy="50" r="38" fill="none" stroke="#f1f5f9" strokeWidth="8" />
                              <circle
                                cx="50"
                                cy="50"
                                r="38"
                                fill="none"
                                stroke="#10b981"
                                strokeWidth="8"
                                strokeDasharray={`${Math.round((satisfactionPct / 100) * 238)} 238`}
                                strokeDashoffset="0"
                                strokeLinecap="round"
                              />
                            </g>
                            <text x="50" y="44" textAnchor="middle" dominantBaseline="central" className="doc-ring-pct">{satisfactionPct}%</text>
                            <text x="50" y="58" textAnchor="middle" dominantBaseline="central" className="doc-ring-lbl">Rating</text>
                          </svg>
                        </div>
                      </div>

                      <div className="doc-profile-stats-grid">
                        <div className="doc-stat-box">
                          <strong>{docExperience} yrs</strong>
                          <small>Experience</small>
                        </div>
                        <div className="doc-stat-box">
                          <strong>{uniquePatientsCount}</strong>
                          <small>Patients</small>
                        </div>
                        <div className="doc-stat-box">
                          <strong>{totalApts}</strong>
                          <small>Consults</small>
                        </div>
                      </div>

                      <button
                        type="button"
                        className={`doc-availability-toggle-btn ${docAvailability ? "available" : "off"}`}
                        onClick={() => {
                          if (currentDoctor) {
                            toggleDoctorAvailability(currentDoctor);
                          }
                        }}
                      >
                        {docAvailability ? "🟢 Active on Duty · Toggle Status" : "🔴 Off Duty · Set to Available"}
                      </button>
                    </div>

                    {/* Widget 2: Interactive Doctor Schedule / Mini Calendar */}
                    <div className="cliniva-card">
                      <div className="cliniva-card-header">
                        <div>
                          <h4 className="cliniva-card-title">Schedule Calendar</h4>
                          <span className="cliniva-card-subtitle">
                            {today.toLocaleString("default", { month: "long" })} {currentYear} · Day {docCalendarDay} Selected
                          </span>
                        </div>
                        <div className="calendar-nav-arrows">
                          <span className="cal-arrow" onClick={() => setDocCalendarDay(Math.max(1, docCalendarDay - 1))}>‹</span>
                          <span className="cal-arrow" onClick={() => setDocCalendarDay(Math.min(30, docCalendarDay + 1))}>›</span>
                        </div>
                      </div>
                      <div className="cliniva-card-body">
                        <div className="cliniva-mini-cal">
                          <div className="cal-days-header">
                            {["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"].map((day) => (
                              <span key={day} className="cal-day-header">{day}</span>
                            ))}
                          </div>
                          <div className="cal-days-grid">
                            {monthDays.map((day) => {
                              const isToday = day === todayDate;
                              const isSelected = day === docCalendarDay;
                              const hasEvent = appointments.some((apt) => {
                                if (!apt.appointment_date) return false;
                                const d = new Date(apt.appointment_date);
                                return !isNaN(d.getTime()) && d.getDate() === day;
                              });
                              return (
                                <button
                                  key={day}
                                  type="button"
                                  className={`cal-day-cell ${isToday ? "today-cell" : ""} ${isSelected ? "selected-day" : ""}`}
                                  onClick={() => setDocCalendarDay(day)}
                                  title={`Day ${day}: ${hasEvent ? "Scheduled appointments" : "Select day"}`}
                                >
                                  <span>{day}</span>
                                  {hasEvent && <span className="cal-event-dot"></span>}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Widget 3: Emergency Cases & Patient Alerts */}
                    <div className="cliniva-card">
                      <div className="cliniva-card-header">
                        <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                          <span style={{ fontSize: "16px" }}>🚨</span>
                          <div>
                            <h4 className="cliniva-card-title">Emergency Cases</h4>
                            <span className="cliniva-card-subtitle">Priority triage & patient alerts</span>
                          </div>
                        </div>
                        <span className={`resource-status-badge ${emergencyApts.length > 0 ? "high" : "normal"}`}>
                          {emergencyApts.length > 0 ? `${emergencyApts.length} Pending` : "Normal"}
                        </span>
                      </div>
                      <div className="cliniva-card-body">
                        <div className="cliniva-ai-insights-list">
                          {emergencyApts.length > 0 ? (
                            emergencyApts.slice(0, 3).map((em, idx) => (
                              <div className={`ai-insight-item ${idx === 0 ? "warning" : "info"}`} key={em.id}>
                                <span className="insight-icon">{idx === 0 ? "🚨" : "⏰"}</span>
                                <div className="insight-content">
                                  <strong>{em.patient_name || "Patient"} ({em.status})</strong>
                                  <p>{em.reason || "Urgent specialist review advised."}</p>
                                </div>
                              </div>
                            ))
                          ) : (
                            <div className="ai-insight-item success">
                              <span className="insight-icon">⭐</span>
                              <div className="insight-content">
                                <strong>All Patient Queues Clear</strong>
                                <p>No critical emergencies flagged. Standard consultation cadence.</p>
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Widget 4: Appointment Review / Duty Gauge */}
                    <div className="cliniva-card">
                      <div className="cliniva-card-header">
                        <div>
                          <h4 className="cliniva-card-title">Consultation Time Gauge</h4>
                          <span className="cliniva-card-subtitle">Duty hours & time distribution</span>
                        </div>
                      </div>
                      <div className="cliniva-card-body cliniva-donut-container">
                        <div className="cliniva-donut-wrapper">
                          <svg viewBox="0 0 160 160" className="cliniva-donut-svg">
                            <g transform="rotate(-90 80 80)">
                              <circle cx="80" cy="80" r="58" fill="none" stroke="#f1f5f9" strokeWidth="16" />
                              <circle
                                cx="80"
                                cy="80"
                                r="58"
                                fill="none"
                                stroke="#0284c7"
                                strokeWidth="16"
                                strokeDasharray="235 364"
                                strokeDashoffset="0"
                                strokeLinecap="round"
                              />
                              <circle
                                cx="80"
                                cy="80"
                                r="58"
                                fill="none"
                                stroke="#10b981"
                                strokeWidth="16"
                                strokeDasharray="120 364"
                                strokeDashoffset="-235"
                                strokeLinecap="round"
                              />
                            </g>
                            <text x="80" y="74" textAnchor="middle" dominantBaseline="central" className="donut-center-big">6.5h</text>
                            <text x="80" y="96" textAnchor="middle" dominantBaseline="central" className="donut-center-small">In Care</text>
                          </svg>
                        </div>
                        <div className="cliniva-donut-legend">
                          <div className="donut-legend-item">
                            <span className="legend-dot" style={{ background: "#0284c7" }}></span>
                            <div className="legend-text">
                              <strong>Consultations</strong>
                              <span>65% (4.2 hrs)</span>
                            </div>
                          </div>
                          <div className="donut-legend-item">
                            <span className="legend-dot" style={{ background: "#10b981" }}></span>
                            <div className="legend-text">
                              <strong>Duty Available</strong>
                              <span>35% (2.3 hrs)</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })() : (() => {
            const upcomingApt = appointments.find((a) => a.status === "confirmed" || a.status === "pending") || null;
            const upcomingLive = Boolean(
              upcomingApt?.doctor_session_active &&
              upcomingApt?.status === "confirmed" &&
              upcomingApt?.meeting_url === `webrtc:${upcomingApt?.id}`
            );

            let daysCountdown = "00";
            let hoursCountdown = "00";
            let minsCountdown = "00";
            if (upcomingApt?.appointment_date) {
              const diffMs = new Date(upcomingApt.appointment_date).getTime() - Date.now();
              if (diffMs > 0) {
                daysCountdown = String(Math.floor(diffMs / (1000 * 60 * 60 * 24))).padStart(2, "0");
                hoursCountdown = String(Math.floor((diffMs / (1000 * 60 * 60)) % 24)).padStart(2, "0");
                minsCountdown = String(Math.floor((diffMs / (1000 * 60)) % 60)).padStart(2, "0");
              }
            }

            const calcHealthScore = () => {
              let score = 95;
              if (patientVitals.bp_sys > 130 || patientVitals.bp_sys < 100) score -= 8;
              if (patientVitals.bp_dia > 85 || patientVitals.bp_dia < 65) score -= 6;
              if (patientVitals.glucose > 110 || patientVitals.glucose < 70) score -= 8;
              if (patientVitals.heart_rate > 90 || patientVitals.heart_rate < 60) score -= 6;
              return Math.max(65, Math.min(99, score));
            };
            const healthScore = calcHealthScore();

            const labItems = reports && reports.length > 0
              ? reports.slice(0, 5).map((rec, i) => ({
                test: rec.file_name ? rec.file_name.replace(/\.[^/.]+$/, "") : `Clinical Diagnostic Report #${i + 1}`,
                date: rec.created_at ? new Date(rec.created_at).toLocaleDateString([], { day: "numeric", month: "short", year: "numeric" }) : "Recent",
                result: rec.ai_summary ? rec.ai_summary.slice(0, 38) + "..." : "AI Analyzed & Validated",
                status: "Verified",
                badge: "optimal"
              }))
              : [
                { test: "Hemoglobin (Hb)", date: "15 Nov 2026", result: "14.5 g/dL", status: "Normal", badge: "normal" },
                { test: "Blood Glucose (Fasting)", date: "12 Nov 2026", result: `${patientVitals.glucose} mg/dL`, status: "Optimal", badge: "optimal" },
                { test: "Blood Pressure Reading", date: "10 Nov 2026", result: `${patientVitals.bp_sys}/${patientVitals.bp_dia} mmHg`, status: "Normal", badge: "normal" },
                { test: "White Blood Cell (WBC)", date: "02 Nov 2026", result: `${patientVitals.blood_count} k/mcL`, status: "Healthy", badge: "normal" },
                { test: "Resting Heart Pulse", date: "Today", result: `${patientVitals.heart_rate} bpm`, status: "Regular", badge: "normal" }
              ];

            const patToday = new Date();
            const patConfirmedCount = appointments.filter((a) => String(a.status || "").toLowerCase() === "confirmed").length;
            const patCompletedCount = appointments.filter((a) => String(a.status || "").toLowerCase() === "completed").length;

            return (
              <div className="cliniva-patient-dashboard cliniva-dashboard-root">
                {/* Cliniva Top Operations Banner (Admin Parity) */}
                <div className="cliniva-top-banner">
                  <div className="cliniva-banner-title">
                    <h2>Patient Health Overview &amp; Telemetry</h2>
                    <p>Real-time vital readings, upcoming consultations, lab diagnostics &amp; medication compliance</p>
                  </div>
                  <div className="cliniva-banner-actions">
                    <span className="cliniva-live-pill">
                      <span className="live-dot pulse"></span> Health Monitoring Active
                    </span>
                    <span className="cliniva-date-badge">
                      📅 {patToday.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", year: "numeric" })}
                    </span>
                    <button
                      type="button"
                      className="cliniva-refresh-btn"
                      onClick={() => {
                        loadManagement({ silent: true });
                        loadReports({ silent: true });
                      }}
                    >
                      ↻ Sync Data
                    </button>
                  </div>
                </div>

                {/* 4 Cliniva Wave KPI Cards (Admin Parity) */}
                <div className="cliniva-kpi-grid">
                  <div className="cliniva-kpi-card cliniva-kpi-purple">
                    <div className="cliniva-kpi-header">
                      <div className="cliniva-kpi-iconbox">
                        <span>📅</span>
                      </div>
                      <div className="cliniva-kpi-meta">
                        <span className="cliniva-kpi-label">Appointments</span>
                        <span className="cliniva-kpi-trend up">{patConfirmedCount} confirmed</span>
                      </div>
                    </div>
                    <div className="cliniva-kpi-body">
                      <h3 className="cliniva-kpi-val">{appointments.length}</h3>
                      <p className="cliniva-kpi-sub">Total consultations booked</p>
                    </div>
                    <svg viewBox="0 0 320 65" className="cliniva-kpi-wave-svg" preserveAspectRatio="none">
                      <defs>
                        <linearGradient id="patWavePurple" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#8b5cf6" stopOpacity="0.45" />
                          <stop offset="100%" stopColor="#8b5cf6" stopOpacity="0.02" />
                        </linearGradient>
                      </defs>
                      <path d="M0,42 C40,22 75,52 115,32 C155,14 195,48 235,28 C270,12 295,36 320,25 L320,65 L0,65 Z" fill="url(#patWavePurple)" />
                      <path d="M0,42 C40,22 75,52 115,32 C155,14 195,48 235,28 C270,12 295,36 320,25" fill="none" stroke="#8b5cf6" strokeWidth="2.8" strokeLinecap="round" />
                    </svg>
                  </div>

                  <div className="cliniva-kpi-card cliniva-kpi-orange">
                    <div className="cliniva-kpi-header">
                      <div className="cliniva-kpi-iconbox">
                        <span>📄</span>
                      </div>
                      <div className="cliniva-kpi-meta">
                        <span className="cliniva-kpi-label">Health Records</span>
                        <span className="cliniva-kpi-trend up">AI analyzed</span>
                      </div>
                    </div>
                    <div className="cliniva-kpi-body">
                      <h3 className="cliniva-kpi-val">{reports.length}</h3>
                      <p className="cliniva-kpi-sub">Uploaded lab reports</p>
                    </div>
                    <svg viewBox="0 0 320 65" className="cliniva-kpi-wave-svg" preserveAspectRatio="none">
                      <defs>
                        <linearGradient id="patWaveOrange" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#f97316" stopOpacity="0.45" />
                          <stop offset="100%" stopColor="#f97316" stopOpacity="0.02" />
                        </linearGradient>
                      </defs>
                      <path d="M0,36 C45,50 85,22 130,40 C175,54 215,18 260,34 C285,42 305,26 320,30 L320,65 L0,65 Z" fill="url(#patWaveOrange)" />
                      <path d="M0,36 C45,50 85,22 130,40 C175,54 215,18 260,34 C285,42 305,26 320,30" fill="none" stroke="#f97316" strokeWidth="2.8" strokeLinecap="round" />
                    </svg>
                  </div>

                  <div className="cliniva-kpi-card cliniva-kpi-green">
                    <div className="cliniva-kpi-header">
                      <div className="cliniva-kpi-iconbox">
                        <span>💚</span>
                      </div>
                      <div className="cliniva-kpi-meta">
                        <span className="cliniva-kpi-label">Health Score</span>
                        <span className="cliniva-kpi-trend up">{healthScore >= 80 ? "Optimal" : "Monitor"}</span>
                      </div>
                    </div>
                    <div className="cliniva-kpi-body">
                      <h3 className="cliniva-kpi-val">{healthScore}%</h3>
                      <p className="cliniva-kpi-sub">Composite vital index</p>
                    </div>
                    <svg viewBox="0 0 320 65" className="cliniva-kpi-wave-svg" preserveAspectRatio="none">
                      <defs>
                        <linearGradient id="patWaveGreen" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#10b981" stopOpacity="0.45" />
                          <stop offset="100%" stopColor="#10b981" stopOpacity="0.02" />
                        </linearGradient>
                      </defs>
                      <path d="M0,45 C50,28 90,52 140,28 C190,10 230,44 270,22 C290,16 305,28 320,24 L320,65 L0,65 Z" fill="url(#patWaveGreen)" />
                      <path d="M0,45 C50,28 90,52 140,28 C190,10 230,44 270,22 C290,16 305,28 320,24" fill="none" stroke="#10b981" strokeWidth="2.8" strokeLinecap="round" />
                    </svg>
                  </div>

                  <div className="cliniva-kpi-card cliniva-kpi-blue">
                    <div className="cliniva-kpi-header">
                      <div className="cliniva-kpi-iconbox">
                        <span>💊</span>
                      </div>
                      <div className="cliniva-kpi-meta">
                        <span className="cliniva-kpi-label">Medications</span>
                        <span className="cliniva-kpi-trend up">{patCompletedCount} visits done</span>
                      </div>
                    </div>
                    <div className="cliniva-kpi-body">
                      <h3 className="cliniva-kpi-val">
                        {patientMeds.filter((m) => m.taken).length}/{patientMeds.length}
                      </h3>
                      <p className="cliniva-kpi-sub">Doses taken today</p>
                    </div>
                    <svg viewBox="0 0 320 65" className="cliniva-kpi-wave-svg" preserveAspectRatio="none">
                      <defs>
                        <linearGradient id="patWaveBlue" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#0284c7" stopOpacity="0.45" />
                          <stop offset="100%" stopColor="#0284c7" stopOpacity="0.02" />
                        </linearGradient>
                      </defs>
                      <path d="M0,40 C45,18 95,48 145,24 C195,6 235,36 275,18 C290,12 305,22 320,19 L320,65 L0,65 Z" fill="url(#patWaveBlue)" />
                      <path d="M0,40 C45,18 95,48 145,24 C195,6 235,36 275,18 C290,12 305,22 320,19" fill="none" stroke="#0284c7" strokeWidth="2.8" strokeLinecap="round" />
                    </svg>
                  </div>
                </div>

                {/* 1. TOP WELCOME HERO BANNER */}
                <div className="cliniva-patient-hero">
                  <div className="patient-hero-illustration">
                    <svg viewBox="0 0 340 180" className="hero-doctors-svg" preserveAspectRatio="xMidYMid meet">
                      <defs>
                        <linearGradient id="scrubGreen" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#34d399" />
                          <stop offset="100%" stopColor="#059669" />
                        </linearGradient>
                        <linearGradient id="coatWhite" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#ffffff" />
                          <stop offset="100%" stopColor="#e2e8f0" />
                        </linearGradient>
                        <linearGradient id="nurseTeal" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#2dd4bf" />
                          <stop offset="100%" stopColor="#0d9488" />
                        </linearGradient>
                      </defs>

                      {/* Doctor 1 (Left - Surgeon with clipboard) */}
                      <g transform="translate(20, 15)">
                        <path d="M 30,85 Q 45,75 60,85 L 75,160 L 15,160 Z" fill="url(#scrubGreen)" />
                        <circle cx="45" cy="50" r="22" fill="#fed7aa" />
                        <path d="M 25,40 Q 45,20 65,40 Q 65,30 45,25 Q 25,30 25,40 Z" fill="#10b981" />
                        <rect x="33" y="48" width="24" height="14" rx="4" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1" />
                        <circle cx="39" cy="42" r="2.5" fill="#0f172a" />
                        <circle cx="51" cy="42" r="2.5" fill="#0f172a" />
                        <rect x="52" y="95" width="26" height="38" rx="3" fill="#f59e0b" stroke="#d97706" strokeWidth="1.5" />
                        <rect x="56" y="103" width="18" height="25" fill="#ffffff" />
                        <line x1="59" y1="110" x2="71" y2="110" stroke="#94a3b8" strokeWidth="2" />
                        <line x1="59" y1="116" x2="68" y2="116" stroke="#94a3b8" strokeWidth="2" />
                        <path d="M 20,95 Q 5,75 10,60" fill="none" stroke="#fed7aa" strokeWidth="9" strokeLinecap="round" />
                      </g>

                      {/* Doctor 2 (Center - Physician in lab coat) */}
                      <g transform="translate(115, 10)">
                        <path d="M 25,90 Q 55,80 85,90 L 95,165 L 15,165 Z" fill="url(#coatWhite)" stroke="#cbd5e1" strokeWidth="1" />
                        <polygon points="55,90 48,130 55,140 62,130" fill="#0284c7" />
                        <circle cx="55" cy="48" r="24" fill="#ffedd5" />
                        <path d="M 33,45 Q 55,18 77,45 Q 75,25 55,22 Q 35,25 33,45 Z" fill="#1e293b" />
                        <circle cx="47" cy="46" r="2.5" fill="#0f172a" />
                        <circle cx="63" cy="46" r="2.5" fill="#0f172a" />
                        <path d="M 50,56 Q 55,61 60,56" fill="none" stroke="#ea580c" strokeWidth="2" strokeLinecap="round" />
                        <path d="M 25,105 Q 55,130 85,105" fill="none" stroke="#ffffff" strokeWidth="14" strokeLinecap="round" />
                        <path d="M 25,105 Q 55,130 85,105" fill="none" stroke="#e2e8f0" strokeWidth="1" />
                      </g>

                      {/* Doctor 3 (Right - Female doctor with stethoscope) */}
                      <g transform="translate(210, 15)">
                        <path d="M 30,85 Q 50,75 70,85 L 85,160 L 15,160 Z" fill="url(#nurseTeal)" />
                        <circle cx="50" cy="50" r="22" fill="#fed7aa" />
                        <path d="M 25,48 Q 50,20 75,48 Q 80,68 75,78 Q 72,55 50,30 Q 28,55 25,78 Z" fill="#7c2d12" />
                        <circle cx="42" cy="48" r="5" fill="none" stroke="#7c3aed" strokeWidth="1.5" />
                        <circle cx="58" cy="48" r="5" fill="none" stroke="#7c3aed" strokeWidth="1.5" />
                        <line x1="47" y1="48" x2="53" y2="48" stroke="#7c3aed" strokeWidth="1.5" />
                        <path d="M 46,58 Q 50,62 54,58" fill="none" stroke="#dc2626" strokeWidth="2" strokeLinecap="round" />
                        <path d="M 38,82 Q 50,115 62,82" fill="none" stroke="#64748b" strokeWidth="3" />
                        <circle cx="50" cy="115" r="4.5" fill="#94a3b8" stroke="#475569" strokeWidth="1" />
                        <path d="M 75,95 Q 92,75 88,60" fill="none" stroke="#fed7aa" strokeWidth="8" strokeLinecap="round" />
                      </g>
                    </svg>
                  </div>

                  <div className="patient-hero-content">
                    <span className="patient-hero-badge">
                      <span className="live-dot pulse"></span> Patient Health Portal Active
                    </span>
                    <h2 className="patient-hero-greeting">
                      Welcome back, <span className="highlight-name">{currentUser?.full_name || "Patient"}</span>
                    </h2>
                    <p className="patient-hero-desc">
                      Your healthcare telemetry is up-to-date. All medical diagnostics, upcoming consultations, and prescriptions are synchronized for your care.
                    </p>

                    <div className="patient-hero-chips">
                      <span className="patient-chip verified">✓ Verified Patient Record</span>
                      <span className="patient-chip live">⚡ Live Telehealth Bridge</span>
                      <span className="patient-chip records">📋 {appointments.length} Consultations Booked</span>
                    </div>
                  </div>
                </div>

                {/* 2. ROW 1: 4 VITAL HEALTH METRICS CARDS */}
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "14px", flexWrap: "wrap", gap: "10px" }}>
                  <div>
                    <h4 style={{ fontSize: "16px", fontWeight: "800", color: "#0f172a", margin: 0 }}>Live Biometric Health Vitals</h4>
                    <span style={{ fontSize: "12px", color: "#64748b" }}>Synchronized reading · Last updated: {patientVitals.last_updated}</span>
                  </div>
                  <button
                    type="button"
                    className="cliniva-edit-vitals-btn"
                    onClick={() => {
                      setVitalsForm(patientVitals);
                      setShowVitalsModal(true);
                    }}
                  >
                    ✏️ Log / Update Vitals
                  </button>
                </div>

                <div className="cliniva-vitals-grid">
                  <div className="cliniva-vital-card">
                    <div className="vital-iconbox vital-red">
                      <span>❤️</span>
                    </div>
                    <div className="vital-details">
                      <span className="vital-label">Blood Pressure</span>
                      <strong className="vital-value">
                        {patientVitals.bp_sys}/{patientVitals.bp_dia} <small>mmHg</small>
                      </strong>
                      <span className={`vital-badge ${patientVitals.bp_sys > 130 ? "high" : "normal"}`}>
                        {patientVitals.bp_sys > 130 ? "Elevated" : "Optimal Range"}
                      </span>
                    </div>
                  </div>

                  <div className="cliniva-vital-card">
                    <div className="vital-iconbox vital-purple">
                      <span>🫀</span>
                    </div>
                    <div className="vital-details">
                      <span className="vital-label">Heart Rate</span>
                      <strong className="vital-value">
                        {patientVitals.heart_rate} <small>bpm</small>
                      </strong>
                      <span className="vital-badge normal">Regular Pulse</span>
                    </div>
                  </div>

                  <div className="cliniva-vital-card">
                    <div className="vital-iconbox vital-orange">
                      <span>🧪</span>
                    </div>
                    <div className="vital-details">
                      <span className="vital-label">Glucose Level</span>
                      <strong className="vital-value">
                        {patientVitals.glucose} <small>mg/dL</small>
                      </strong>
                      <span className={`vital-badge ${patientVitals.glucose > 110 ? "high" : "normal"}`}>
                        {patientVitals.glucose > 110 ? "Above Normal" : "Fasting Index"}
                      </span>
                    </div>
                  </div>

                  <div className="cliniva-vital-card">
                    <div className="vital-iconbox vital-blue">
                      <span>🔬</span>
                    </div>
                    <div className="vital-details">
                      <span className="vital-label">Blood Count</span>
                      <strong className="vital-value">
                        {patientVitals.blood_count} <small>k/mcL</small>
                      </strong>
                      <span className="vital-badge normal">Healthy Range</span>
                    </div>
                  </div>
                </div>

                {/* 3. ROW 2: RECENT LAB RESULTS + NEXT SCHEDULED CONSULTATION */}
                <div className="cliniva-main-grid">
                  <div className="cliniva-ops-column">
                    <div className="cliniva-card">
                      <div className="cliniva-card-header">
                        <div>
                          <h4 className="cliniva-card-title">Recent Lab Results</h4>
                          <span className="cliniva-card-subtitle">Validated laboratory diagnostic telemetry</span>
                        </div>
                        <button
                          type="button"
                          className="cliniva-viewall-btn"
                          onClick={() => setActiveTab("records")}
                        >
                          View All Records →
                        </button>
                      </div>
                      <div className="cliniva-card-body">
                        <div className="admin-users-table-wrap">
                          <table className="admin-table cliniva-table">
                            <thead>
                              <tr>
                                <th>Test Name</th>
                                <th>Report Date</th>
                                <th>Result / Summary</th>
                                <th>Status</th>
                              </tr>
                            </thead>
                            <tbody>
                              {labItems.map((lab, idx) => (
                                <tr key={`${lab.test}-${idx}`}>
                                  <td><strong>{lab.test}</strong></td>
                                  <td><span className="cliniva-time-text">{lab.date}</span></td>
                                  <td><strong>{lab.result}</strong></td>
                                  <td>
                                    <span className={`lab-status-tag ${lab.badge}`}>
                                      ● {lab.status}
                                    </span>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="cliniva-sidebar-column">
                    <div className="cliniva-card cliniva-next-apt-card">
                      <div className="cliniva-card-header">
                        <div>
                          <h4 className="cliniva-card-title">Next Consultation</h4>
                          <span className="cliniva-card-subtitle">Scheduled specialist session</span>
                        </div>
                        <span className={`resource-status-badge ${upcomingApt?.status === "confirmed" ? "normal" : "high"}`}>
                          {upcomingApt?.status === "confirmed" ? "Confirmed" : "Pending"}
                        </span>
                      </div>
                      <div className="cliniva-card-body">
                        {upcomingApt ? (
                          <div className="next-apt-body">
                            <div className="next-apt-doc-row">
                              <div className="doc-avatar-circle">
                                <span>👨‍⚕️</span>
                              </div>
                              <div className="next-apt-doc-info">
                                <strong>{formatDoctorName(upcomingApt.doctor_name || "Assigned Specialist")}</strong>
                                <small>{upcomingApt.doctor_specialization || "Clinical Consultation & Care"}</small>
                              </div>
                            </div>

                            <div className="next-apt-countdown-strip">
                              <div className="countdown-tile">
                                <strong>{daysCountdown}</strong>
                                <small>Days</small>
                              </div>
                              <div className="countdown-tile">
                                <strong>{hoursCountdown}</strong>
                                <small>Hours</small>
                              </div>
                              <div className="countdown-tile">
                                <strong>{minsCountdown}</strong>
                                <small>Mins</small>
                              </div>
                            </div>

                            <div className="next-apt-meta">
                              <p>
                                <strong>📅 Time:</strong> {upcomingApt.appointment_date ? new Date(upcomingApt.appointment_date).toLocaleString([], { dateStyle: "medium", timeStyle: "short" }) : "Scheduled"}
                              </p>
                              <p>
                                <strong>🩺 Reason:</strong> {upcomingApt.reason || "General Medical Review"}
                              </p>
                            </div>

                            {upcomingLive ? (
                              <button
                                type="button"
                                className="cliniva-btn-full"
                                style={{ background: "#10b981", boxShadow: "0 0 16px rgba(16, 185, 129, 0.4)" }}
                                onClick={() => joinVideoConsultation(upcomingApt)}
                              >
                                🎥 Doctor is in Room · JOIN LIVE NOW ↗
                              </button>
                            ) : (
                              <button
                                type="button"
                                className="cliniva-btn-full"
                                onClick={() => setActiveTab("appointments")}
                              >
                                View Consultation Details →
                              </button>
                            )}
                          </div>
                        ) : (
                          <div className="next-apt-empty">
                            <p>No upcoming consultation scheduled.</p>
                            <button
                              type="button"
                              className="cliniva-btn-full"
                              onClick={() => setActiveTab("appointments")}
                            >
                              + Book an Appointment
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {/* 4. ROW 3: 3 QUICK ACTION BANNERS */}
                <div className="cliniva-action-banners-grid">
                  <div
                    className="cliniva-action-banner banner-blue"
                    onClick={() => setActiveTab("appointments")}
                    role="button"
                    tabIndex={0}
                  >
                    <div className="banner-icon">📅</div>
                    <div className="banner-texts">
                      <strong>Book Doctor Appointment</strong>
                      <p>Schedule live video consult or hospital visit with specialists</p>
                    </div>
                    <span className="banner-arrow">→</span>
                  </div>

                  <div
                    className="cliniva-action-banner banner-purple"
                    onClick={() => setActiveTab("chat")}
                    role="button"
                    tabIndex={0}
                  >
                    <div className="banner-icon">💬</div>
                    <div className="banner-texts">
                      <strong>Ask Gemini AI Assistant</strong>
                      <p>Instant medical education, triage analysis & symptom queries</p>
                    </div>
                    <span className="banner-arrow">→</span>
                  </div>

                  <div
                    className="cliniva-action-banner banner-green"
                    onClick={() => setActiveTab("records")}
                    role="button"
                    tabIndex={0}
                  >
                    <div className="banner-icon">📄</div>
                    <div className="banner-texts">
                      <strong>Access Health Records</strong>
                      <p>View diagnostic prescriptions, PDF reports & medical history</p>
                    </div>
                    <span className="banner-arrow">→</span>
                  </div>
                </div>

                {/* 5. ROW 4: HEALTH SCORE GAUGE + WEIGHT PROGRESS + WEEKLY HEALTH ACTIVITY */}
                <div className="cliniva-row-3col">
                  {/* Card 1: Health Status Score Gauge */}
                  <div className="cliniva-card">
                    <div className="cliniva-card-header">
                      <div>
                        <h4 className="cliniva-card-title">Health Score</h4>
                        <span className="cliniva-card-subtitle">Comprehensive vital evaluation</span>
                      </div>
                    </div>
                    <div className="cliniva-card-body cliniva-donut-container">
                      <div className="cliniva-gauge-wrapper">
                        <svg viewBox="0 0 180 108" className="cliniva-gauge-svg">
                          <path
                            d="M 25,95 A 65,65 0 0,1 155,95"
                            fill="none"
                            stroke="#f1f5f9"
                            strokeWidth="16"
                            strokeLinecap="round"
                          />
                          <path
                            d="M 25,95 A 65,65 0 0,1 155,95"
                            fill="none"
                            stroke="#10b981"
                            strokeWidth="16"
                            strokeDasharray={`${Math.round((healthScore / 100) * 204)} 204`}
                            strokeLinecap="round"
                          />
                          <text x="90" y="78" textAnchor="middle" dominantBaseline="central" className="gauge-val-text">{healthScore}%</text>
                        </svg>
                        <span className={`gauge-status-pill ${healthScore >= 80 ? "" : "warning"}`}>
                          ● {healthScore >= 80 ? "Optimal Condition" : "Follow-up Advised"}
                        </span>
                        <div className="gauge-footer-meta">
                          <p>Biometric metrics calculate {healthScore}% health index from live readings.</p>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Card 2: Weight Progress Smooth Area Chart */}
                  <div className="cliniva-card">
                    <div className="cliniva-card-header">
                      <div>
                        <h4 className="cliniva-card-title">Weight Progress</h4>
                        <span className="cliniva-card-subtitle">Monthly body mass trajectory</span>
                      </div>
                      <span className="vital-badge normal">{patientVitals.weight} kg</span>
                    </div>
                    <div className="cliniva-card-body">
                      <div className="flow-mini-trend" style={{ height: "115px" }}>
                        <svg viewBox="0 0 240 100" className="flow-wave-svg" preserveAspectRatio="none">
                          <defs>
                            <linearGradient id="patientWeightGrad" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="0%" stopColor="#10b981" stopOpacity="0.3" />
                              <stop offset="100%" stopColor="#10b981" stopOpacity="0.01" />
                            </linearGradient>
                          </defs>
                          <path
                            d="M 0,35 C 40,32 80,48 120,45 C 160,70 200,80 240,88 L 240,100 L 0,100 Z"
                            fill="url(#patientWeightGrad)"
                          />
                          <path
                            d="M 0,35 C 40,32 80,48 120,45 C 160,70 200,80 240,88"
                            fill="none"
                            stroke="#10b981"
                            strokeWidth="2.8"
                            strokeLinecap="round"
                          />
                        </svg>
                      </div>
                      <div className="chart-months-strip">
                        <span>Jan</span>
                        <span>Mar</span>
                        <span>May</span>
                        <span>Jul</span>
                        <span>Sep</span>
                        <span>Nov</span>
                      </div>
                    </div>
                  </div>

                  {/* Card 3: Health Activity Bar + Line Chart */}
                  <div className="cliniva-card">
                    <div className="cliniva-card-header">
                      <div>
                        <h4 className="cliniva-card-title">Weekly Health Activity</h4>
                        <span className="cliniva-card-subtitle">Step count & mobility index</span>
                      </div>
                    </div>
                    <div className="cliniva-card-body">
                      <div className="cliniva-stacked-barchart" style={{ height: "115px" }}>
                        {[
                          { day: "M", val: 50 },
                          { day: "T", val: 65 },
                          { day: "W", val: 55 },
                          { day: "T", val: 88 },
                          { day: "F", val: 40 },
                          { day: "S", val: 75 },
                          { day: "S", val: 35 }
                        ].map((b, i) => (
                          <div className="stacked-col" key={i}>
                            <div className="stacked-bar-track" style={{ width: "16px", height: "85px" }}>
                              <div className="bar-seg" style={{ height: `${b.val}%`, background: "#0284c7" }}></div>
                            </div>
                            <span className="bar-label">{b.day}</span>
                          </div>
                        ))}
                      </div>
                      <div className="perf-meta-row" style={{ marginTop: "8px" }}>
                        <div className="perf-meta-item">
                          <small>Weekly Average</small>
                          <strong>8,450 steps</strong>
                        </div>
                        <div className="perf-meta-item">
                          <small>Goal Reached</small>
                          <strong style={{ color: "#0284c7" }}>92% Achieved</strong>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* 6. ROW 5: MEDICATION LIST + REAL-TIME HEART RATE + CURRENT DOSE */}
                <div className="cliniva-row-3col">
                  {/* Medication List */}
                  <div className="cliniva-card">
                    <div className="cliniva-card-header">
                      <div>
                        <h4 className="cliniva-card-title">Medication Reminders</h4>
                        <span className="cliniva-card-subtitle">Active medical prescriptions</span>
                      </div>
                    </div>
                    <div className="cliniva-card-body">
                      <div className="cliniva-tasks-list">
                        {patientMeds.map((med) => (
                          <div className="task-item" key={med.id} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px" }}>
                            <div style={{ display: "flex", alignItems: "center", gap: "10px", flex: 1, minWidth: 0 }}>
                              <span className="task-dot" style={{ background: med.taken ? "#10b981" : "#0284c7" }}></span>
                              <div className="task-name" style={{ flex: 1, minWidth: 0 }}>
                                <strong style={{ textDecoration: med.taken ? "line-through" : "none", color: med.taken ? "#64748b" : "#0f172a" }}>
                                  {med.name}
                                </strong>
                                <small style={{ display: "block", color: "#64748b", fontSize: "11px" }}>{med.dose} · {med.time}</small>
                              </div>
                            </div>
                            <button
                              type="button"
                              className={`med-toggle-btn ${med.taken ? "taken" : "pending"}`}
                              onClick={() => {
                                setPatientMeds(patientMeds.map((m) => m.id === med.id ? { ...m, taken: !m.taken } : m));
                              }}
                              title="Toggle intake status"
                            >
                              {med.taken ? "✓ Taken" : "○ Take"}
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Real-time Heart Rate ECG Monitor */}
                  <div className="cliniva-card">
                    <div className="cliniva-card-header">
                      <div>
                        <h4 className="cliniva-card-title">Real-time ECG Rhythm</h4>
                        <span className="cliniva-card-subtitle">Resting heart pulse monitor</span>
                      </div>
                      <span className="vital-badge normal">{patientVitals.heart_rate} bpm</span>
                    </div>
                    <div className="cliniva-card-body">
                      <div className="ecg-monitor-wrapper">
                        <svg viewBox="0 0 240 80" className="ecg-svg" preserveAspectRatio="none">
                          <path
                            d="M 0,40 L 40,40 L 50,40 L 55,20 L 65,65 L 75,10 L 85,50 L 90,40 L 130,40 L 140,40 L 145,20 L 155,65 L 165,10 L 175,50 L 180,40 L 240,40"
                            fill="none"
                            stroke="#ef4444"
                            strokeWidth="2.5"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                      </div>
                      <div className="flow-meta-tags" style={{ marginTop: "10px" }}>
                        <span className="flow-tag">{patientVitals.heart_rate} BPM Live</span>
                        <span className="flow-tag">Regular Sinus</span>
                        <span className="flow-tag">Resting</span>
                      </div>
                    </div>
                  </div>

                  {/* Prescribed Dose Tracker */}
                  <div className="cliniva-card">
                    <div className="cliniva-card-header">
                      <div>
                        <h4 className="cliniva-card-title">Prescription Dose Tracker</h4>
                        <span className="cliniva-card-subtitle">Course compliance & refill</span>
                      </div>
                      <span className="resource-status-badge normal">Active</span>
                    </div>
                    <div className="cliniva-card-body">
                      <div className="dose-tracker-box">
                        <div className="dose-pill-header">
                          <span className="dose-icon">💊</span>
                          <div>
                            <strong>{patientMeds[0]?.name || "Prescription Med"}</strong>
                            <small>{patientMeds[0]?.dose || "Daily maintenance"}</small>
                          </div>
                        </div>
                        <div className="dose-progress-bar">
                          <div
                            className="dose-fill"
                            style={{
                              width: `${Math.round((patientMeds.filter((m) => m.taken).length / patientMeds.length) * 100)}%`
                            }}
                          ></div>
                        </div>
                        <div className="dose-meta-row">
                          <span>Today: {patientMeds.filter((m) => m.taken).length} of {patientMeds.length} Taken</span>
                          <span style={{ color: "#10b981", fontWeight: "700" }}>
                            {Math.round((patientMeds.filter((m) => m.taken).length / patientMeds.length) * 100)}% Complete
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* 7. ROW 6: ALL MY BOOKED APPOINTMENTS TABLE */}
                <div className="cliniva-card cliniva-full-card">
                  <div className="cliniva-card-header">
                    <div>
                      <h4 className="cliniva-card-title">My Booked Appointments</h4>
                      <span className="cliniva-card-subtitle">
                        Your scheduled doctor consultations, video room access & reviews
                      </span>
                    </div>
                    <button
                      type="button"
                      className="cliniva-viewall-btn"
                      onClick={() => setActiveTab("appointments")}
                    >
                      Book Another Appointment →
                    </button>
                  </div>
                  <div className="cliniva-card-body">
                    {appointments.length === 0 ? (
                      <div className="empty-records-box">
                        <p>You have no appointments booked at the moment.</p>
                        <button
                          type="button"
                          className="cliniva-btn-full"
                          style={{ maxWidth: "240px", marginTop: "10px" }}
                          onClick={() => setActiveTab("appointments")}
                        >
                          Schedule First Appointment
                        </button>
                      </div>
                    ) : (
                      <div className="admin-users-table-wrap">
                        <table className="admin-table cliniva-table">
                          <thead>
                            <tr>
                              <th>Appointment</th>
                              <th>Assigned Doctor</th>
                              <th>Scheduled Date & Time</th>
                              <th>Reason</th>
                              <th>Status</th>
                              <th>Actions</th>
                            </tr>
                          </thead>
                          <tbody>
                            {appointments.map((a) => {
                              const consultationLive = Boolean(
                                a.doctor_session_active &&
                                a.status === "confirmed" &&
                                a.meeting_url === `webrtc:${a.id}`
                              );

                              return (
                                <tr key={a.id}>
                                  <td><strong>Appointment #{a.id}</strong></td>
                                  <td>
                                    <div className="cliniva-table-patient">
                                      <div className="cliniva-avatar-circle" style={{ background: "#ede9fe", color: "#7c3aed" }}>
                                        ⚕️
                                      </div>
                                      <div>
                                        <strong>{formatDoctorName(a.doctor_name || "Assigned Specialist")}</strong>
                                        <small>{a.doctor_specialization || "Clinical Specialist"}</small>
                                      </div>
                                    </div>
                                  </td>
                                  <td>
                                    <span className="cliniva-time-text">
                                      {a.appointment_date ? new Date(a.appointment_date).toLocaleString() : "Date not set"}
                                    </span>
                                  </td>
                                  <td>
                                    <span className="cliniva-doc-badge">
                                      {a.reason || "General Consultation"}
                                    </span>
                                  </td>
                                  <td>
                                    <span className={statusClass(a.status)}>
                                      {consultationLive ? "🟢 Doctor Live in Session" : a.status}
                                    </span>
                                  </td>
                                  <td>
                                    <div className="cliniva-action-btns">
                                      {consultationLive ? (
                                        <button
                                          type="button"
                                          className="small-action join-meeting"
                                          onClick={() => joinVideoConsultation(a)}
                                          title="Join live video consultation"
                                        >
                                          🎥 Join Call ↗
                                        </button>
                                      ) : a.status === "pending" ? (
                                        <span className="patient-waiting-note">Pending Approval</span>
                                      ) : a.status === "confirmed" ? (
                                        <span className="patient-waiting-note">Approved</span>
                                      ) : null}

                                      {a.status === "completed" && !a.has_feedback && (
                                        <button
                                          type="button"
                                          className="small-action feedback-shortcut-btn"
                                          onClick={() => openFeedbackForAppointment(a)}
                                          title="Review doctor consultation"
                                        >
                                          ⭐ Feedback
                                        </button>
                                      )}

                                      {a.status !== "cancelled" && a.status !== "completed" && (
                                        <button
                                          type="button"
                                          className="small-action danger-action"
                                          onClick={() => setAppointmentToCancel(a)}
                                          title="Cancel appointment"
                                        >
                                          Cancel
                                        </button>
                                      )}

                                      {(a.status === "completed" || a.status === "cancelled") && (
                                        <button
                                          type="button"
                                          className="small-action danger-action"
                                          onClick={() => setAppointmentToDelete(a)}
                                          title="Remove record"
                                        >
                                          🗑️ Remove
                                        </button>
                                      )}
                                    </div>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })()}
        </div>
      );
    }

    return (
      <div className="cliniva-dashboard-page-wrapper cliniva-dashboard-root management-panel">
        {/* Cliniva Top Operations Banner (Admin Parity Across Every Field) */}
        <div className="cliniva-top-banner">
          <div className="cliniva-banner-title">
            <h2>
              {activeTab === "appointments"
                ? (isDoctor ? "Doctor Consultation Schedule" : "Appointments Management")
                : activeTab === "patients"
                  ? "Patient Directory & Care Roster"
                  : activeTab === "doctors"
                    ? (isDoctor ? "Doctor Specialist Profile" : "Medical Specialists Directory")
                    : activeTab === "notifications"
                      ? "Notifications & Clinical Alerts"
                      : activeTab === "feedback"
                        ? "Patient Feedback & Ratings"
                        : activeTab === "profile"
                          ? "My Account Profile"
                          : heading}
            </h2>
            <p>
              🏠 &gt; {activeTab.charAt(0).toUpperCase() + activeTab.slice(1)} &gt; {isDoctor ? "Doctor Portal" : isAdmin ? "Admin Console" : "Patient Care"}
            </p>
          </div>
          <div className="cliniva-banner-actions">
            <span className="cliniva-live-pill">
              <span className="live-dot pulse"></span> {isDoctor ? "Doctor Portal Active" : isAdmin ? "Admin Telemetry Live" : "Patient Care Active"}
            </span>
            <span className="cliniva-date-badge">
              📅 {new Date().toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", year: "numeric" })}
            </span>
            <button
              type="button"
              className="cliniva-refresh-btn"
              onClick={() => {
                loadManagement();
                loadReports({ silent: true });
              }}
              disabled={moduleLoading}
            >
              ↻ Sync Data
            </button>
          </div>
        </div>

        {moduleError && <p className="records-error">{moduleError}</p>}
        {moduleMessage && <p className="records-success">{moduleMessage}</p>}
        {moduleLoading && <p className="empty-records">Loading your data...</p>}

        {activeTab === "patients" && (
          <>
            {/* 1. Intuitive Patient Creation / Registration Form */}
            <form
              className="management-card management-form patient-register-card"
              onSubmit={createPatient}
            >
              <div className="card-header-with-badge">
                <div>
                  <h3>👤 Register New Patient</h3>
                  <p className="card-subtitle">
                    {isDoctor
                      ? "Add a patient profile with photo to your private doctor roster (visible only to you and system admins)."
                      : "Add your patient profile to book doctor appointments and track health records privately."}
                  </p>
                </div>
                <span className="info-pill">Private Roster</span>
              </div>

              {/* Patient Profile Photo Picker */}
              <div className="patient-photo-uploader">
                <div className="patient-photo-preview">
                  {patientForm.profile_photo ? (
                    <img
                      src={patientForm.profile_photo}
                      alt="Patient preview"
                      className="patient-avatar-img"
                    />
                  ) : (
                    <span>📷</span>
                  )}
                </div>
                <div className="patient-photo-controls">
                  <label className="photo-upload-btn" htmlFor="patient-create-photo-input">
                    {patientForm.profile_photo ? "Change Profile Photo" : "Upload Profile Photo"}
                  </label>
                  <input
                    id="patient-create-photo-input"
                    type="file"
                    accept="image/*"
                    style={{ display: "none" }}
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        handlePatientPhotoFile(file, (dataUrl) =>
                          setPatientForm((prev) => ({
                            ...prev,
                            profile_photo: dataUrl,
                          }))
                        );
                      }
                    }}
                  />
                  {patientForm.profile_photo && (
                    <button
                      type="button"
                      className="small-action danger-action"
                      onClick={() => {
                        setPatientForm((prev) => ({ ...prev, profile_photo: "" }));
                        const input = document.getElementById("patient-create-photo-input");
                        if (input) input.value = "";
                      }}
                    >
                      Remove Photo
                    </button>
                  )}
                  <small className="photo-upload-hint">
                    Optional · JPG, PNG, or WebP (auto-resized to square avatar)
                  </small>
                </div>
              </div>

              <div className="form-grid">
                <label>
                  Full Name *
                  <input
                    className="records-input"
                    type="text"
                    placeholder="e.g. John Doe"
                    value={patientForm.full_name}
                    onChange={(e) =>
                      setPatientForm({
                        ...patientForm,
                        full_name: e.target.value,
                      })
                    }
                    required
                  />
                </label>

                <label>
                  Phone Number *
                  <input
                    className="records-input"
                    type="tel"
                    placeholder="e.g. 9876543210 or +1 555-0199"
                    value={patientForm.phone}
                    onChange={(e) =>
                      setPatientForm({
                        ...patientForm,
                        phone: e.target.value,
                      })
                    }
                    required
                  />
                </label>

                <label>
                  Email Address
                  <input
                    className="records-input"
                    type="email"
                    placeholder="patient@example.com (optional)"
                    value={patientForm.email}
                    onChange={(e) =>
                      setPatientForm({
                        ...patientForm,
                        email: e.target.value,
                      })
                    }
                  />
                </label>

                <label>
                  Date of Birth
                  <input
                    className="records-input"
                    type="date"
                    value={patientForm.date_of_birth}
                    onChange={(e) =>
                      setPatientForm({
                        ...patientForm,
                        date_of_birth: e.target.value,
                      })
                    }
                  />
                </label>

                <label>
                  Gender
                  <select
                    className="records-input"
                    value={patientForm.gender}
                    onChange={(e) =>
                      setPatientForm({
                        ...patientForm,
                        gender: e.target.value,
                      })
                    }
                  >
                    <option value="">Select gender</option>
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </label>

                <label>
                  Residential Address
                  <input
                    className="records-input"
                    type="text"
                    placeholder="Street address or city (optional)"
                    value={patientForm.address}
                    onChange={(e) =>
                      setPatientForm({
                        ...patientForm,
                        address: e.target.value,
                      })
                    }
                  />
                </label>
              </div>

              <button className="upload-button" type="submit">
                + Register Patient
              </button>
            </form>

            {/* 2. Patient Directory (Shown ONLY to Doctors & Admins, hidden from Patients) */}
            {!isPatient && (
              <div className="management-card patient-directory-card">
                <div className="directory-header-row">
                  <div>
                    <h3>👥 Patient Directory ({filteredPatients.length})</h3>
                    <p className="card-subtitle">
                      Select a patient below to book doctor appointments or edit details.
                    </p>
                  </div>
                  {patients.length > 2 && (
                    <input
                      className="records-input search-patients-input"
                      type="text"
                      placeholder="🔍 Search patients by name/phone..."
                      value={patientSearch}
                      onChange={(e) => setPatientSearch(e.target.value)}
                    />
                  )}
                </div>

                <div className="patient-cards-grid">
                  {filteredPatients.map((patient) => (
                    <div className="patient-card-item" key={patient.id}>
                      <div className="patient-card-top">
                        <div className="patient-avatar">
                          {patient.profile_photo ? (
                            <img
                              src={patient.profile_photo}
                              alt={patient.full_name}
                              className="patient-avatar-img"
                            />
                          ) : patient.full_name ? (
                            patient.full_name
                              .split(" ")
                              .filter(Boolean)
                              .map((w) => w[0])
                              .slice(0, 2)
                              .join("")
                              .toUpperCase()
                          ) : (
                            "P"
                          )}
                        </div>
                        <div className="patient-card-title">
                          <h4>{patient.full_name}</h4>
                        </div>
                      </div>

                      <div className="patient-meta-details">
                        <p>
                          <strong>📞 Phone:</strong> {patient.phone}
                        </p>
                        {patient.email && (
                          <p>
                            <strong>✉️ Email:</strong> {patient.email}
                          </p>
                        )}
                        {patient.gender && (
                          <p>
                            <strong>⚧ Gender:</strong> {patient.gender}
                          </p>
                        )}
                        {patient.date_of_birth && (
                          <p>
                            <strong>🎂 DOB:</strong> {patient.date_of_birth}
                          </p>
                        )}
                        {patient.address && (
                          <p>
                            <strong>📍 Address:</strong> {patient.address}
                          </p>
                        )}
                      </div>

                      <div className="patient-card-actions">
                        <button
                          type="button"
                          className="small-action book-appointment-action"
                          onClick={() => bookForPatient(patient)}
                          title="Schedule an appointment for this patient"
                        >
                          {isDoctor ? "📅 Schedule Consultation" : "📅 Book Appointment"}
                        </button>
                        {(!isDoctor || patient.owner_user_id === currentUser?.id) ? (
                          <>
                            <button
                              type="button"
                              className="small-action"
                              onClick={() => setEditingPatient({ ...patient })}
                            >
                              ✏️ Edit
                            </button>
                            <button
                              type="button"
                              className="small-action danger-action"
                              onClick={() => setPatientToDelete(patient)}
                            >
                              🗑️ Delete
                            </button>
                          </>
                        ) : (
                          <span className="info-pill">Appointed Patient</span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                {!patients.length && (
                  <div className="empty-records">
                    <p>No patients registered yet.</p>
                    <p
                      style={{
                        fontSize: "0.85rem",
                        color: "#64748b",
                        marginTop: "0.35rem",
                      }}
                    >
                      Use the form above to register your first patient. Once added, you can immediately book appointments with doctors.
                    </p>
                  </div>
                )}
              </div>
            )}
          </>
        )}

        {activeTab === "doctors" && (
          <>
            {canManageDoctors && (
              <form
                className="management-card management-form"
                onSubmit={createDoctor}
              >
                <h3>Create doctor account (admin)</h3>
                <div className="form-grid">
                  {[
                    ["full_name", "Full name", "text"],
                    ["email", "Email", "email"],
                    ["password", "Temporary password", "password"],
                    ["specialization", "Specialization", "text"],
                    ["qualification", "Qualification", "text"],
                    ["experience_years", "Experience (years)", "number"],
                    ["bio", "Professional bio", "text"],
                  ].map(([key, label, type]) => (
                    <label key={key}>
                      {label}
                      {type === "password" ? (
                        <div className="password-input-wrap">
                          <input
                            className="records-input"
                            type={showTabCreateDoctorPassword ? "text" : "password"}
                            value={doctorForm[key]}
                            onChange={(e) =>
                              setDoctorForm({
                                ...doctorForm,
                                [key]: e.target.value,
                              })
                            }
                            required={[
                              "full_name",
                              "email",
                              "password",
                              "specialization",
                            ].includes(key)}
                          />
                          {renderPasswordEyeButton(showTabCreateDoctorPassword, () =>
                            setShowTabCreateDoctorPassword((v) => !v)
                          )}
                        </div>
                      ) : (
                        <input
                          className="records-input"
                          type={type}
                          min={type === "number" ? 0 : undefined}
                          value={doctorForm[key]}
                          onChange={(e) =>
                            setDoctorForm({
                              ...doctorForm,
                              [key]: e.target.value,
                            })
                          }
                          required={[
                            "full_name",
                            "email",
                            "password",
                            "specialization",
                          ].includes(key)}
                        />
                      )}
                    </label>
                  ))}
                </div>
                <button className="upload-button">Create doctor</button>
              </form>
            )}
            <div className="management-card">
              <div className="card-header-with-badge">
                <div>
                  <h3>{isDoctor ? "Doctor Profile" : "Available doctors"}</h3>
                  {isDoctor && (
                    <p className="card-subtitle">
                      For privacy, only your own doctor profile is visible here.
                    </p>
                  )}
                </div>
              </div>
              {doctors.map((d) => (
                <div className="management-row" key={d.id}>
                  <div>
                    <strong>
                      {formatDoctorName(d.full_name)}
                    </strong>
                    <p>
                      {d.specialization} ·{" "}
                      {d.qualification || "Qualification not listed"} ·{" "}
                      {d.experience_years || 0} years
                    </p>
                    {isDoctor && d.email && <small>Email: {d.email}</small>}
                    {d.bio && <p style={{ marginTop: "4px" }}>{d.bio}</p>}
                  </div>
                  <div className="row-actions">
                    <span
                      className={
                        d.availability
                          ? "status-pill status-confirmed"
                          : "status-pill status-cancelled"
                      }
                    >
                      {d.availability ? "Available" : "Unavailable"}
                    </span>
                    {(canManageDoctors || (isDoctor && d.user_id === currentUser?.id)) && (
                      <>
                        <button
                          type="button"
                          className="small-action"
                          onClick={() => setEditingDoctor({ ...d })}
                        >
                          ✏️ Edit Profile
                        </button>
                        <button
                          type="button"
                          className="small-action"
                          onClick={() => toggleDoctorAvailability(d)}
                        >
                          Toggle Availability
                        </button>
                      </>
                    )}
                  </div>
                </div>
              ))}
              {!doctors.length && (
                <p className="empty-records">No doctor profiles found.</p>
              )}
            </div>
          </>
        )}

        {activeTab === "appointments" && (
          <>
            {isDoctor && (
              <div
                className="management-card"
                style={{
                  marginBottom: "1rem",
                  background: "#f0fdf4",
                  borderColor: "#bbf7d0",
                }}
              >
                <div className="card-header-with-badge">
                  <div>
                    <h3 style={{ color: "#166534" }}>⚕ Doctor Consultation Schedule</h3>
                    <p className="card-subtitle" style={{ color: "#15803d" }}>
                      Appointments scheduled with you. Generate video consultation rooms, confirm bookings, or complete sessions.
                    </p>
                  </div>
                  <span
                    className="info-pill"
                    style={{
                      background: "#dcfce7",
                      color: "#15803d",
                      borderColor: "#86efac",
                    }}
                  >
                    Doctor View
                  </span>
                </div>
              </div>
            )}

            {canBook && (
              <form
                className="management-card management-form"
                onSubmit={createAppointment}
              >
                <h3>{isDoctor ? "Schedule consultation for my patient" : "Book an appointment"}</h3>
                <div className="form-grid">
                  <label>
                    {isDoctor ? "Patient Selection" : "Booking For"}
                    <select
                      className="records-input"
                      value={bookingMode}
                      onChange={(e) => {
                        setBookingMode(e.target.value);
                        setModuleError("");
                      }}
                      required
                    >
                      {isPatient && (
                        <>
                          <option value="self">Self (Myself)</option>
                          {patients
                            .filter((p) => p.owner_user_id === currentUser?.id && p.full_name?.trim().toLowerCase() !== currentUser?.full_name?.trim().toLowerCase())
                            .map((p) => (
                              <option key={p.id} value={String(p.id)}>
                                {p.full_name}
                              </option>
                            ))}
                          <option value="new">+ New Patient (Add someone else)</option>
                        </>
                      )}
                      {isDoctor && (
                        <>
                          <option value="">
                            {patients.filter((p) => p.owner_user_id === currentUser?.id).length === 0
                              ? "-- Choose + New Patient below --"
                              : "Select patient from your registered patients"}
                          </option>
                          {patients
                            .filter((p) => p.owner_user_id === currentUser?.id)
                            .map((p) => (
                              <option key={p.id} value={String(p.id)}>
                                {p.full_name}
                              </option>
                            ))}
                          <option value="new">+ New Patient (Register patient)</option>
                        </>
                      )}
                      {!isPatient && !isDoctor && (
                        <>
                          <option value="">Select patient from directory</option>
                          {patients.map((p) => (
                            <option key={p.id} value={String(p.id)}>
                              {p.full_name}
                            </option>
                          ))}
                          <option value="new">+ New Patient (Register patient)</option>
                        </>
                      )}
                    </select>
                  </label>

                  {bookingMode !== "new" && (
                    <label>
                      Patient Name
                      <input
                        className="records-input"
                        type="text"
                        readOnly
                        value={
                          isPatient && bookingMode === "self"
                            ? (currentUser?.full_name || "Self")
                            : isDoctor && (!bookingMode || bookingMode === "self")
                              ? ""
                              : (patients.find((p) => String(p.id) === String(bookingMode))?.full_name || "")
                        }
                        placeholder={
                          isDoctor
                            ? "Select a patient created by you or choose + New Patient"
                            : ""
                        }
                        style={{
                          background: "#f1f5f9",
                          color: "#1e293b",
                          fontWeight: 600,
                          cursor: "default",
                        }}
                      />
                    </label>
                  )}

                  {isPatient && bookingMode === "self" && !selfPatient?.phone && (
                    <label>
                      Contact Phone Number *
                      <input
                        className="records-input"
                        type="tel"
                        placeholder="e.g. 9876543210"
                        value={newPatientFields.phone}
                        onChange={(e) =>
                          setNewPatientFields((prev) => ({ ...prev, phone: e.target.value }))
                        }
                        required
                      />
                    </label>
                  )}

                  {bookingMode === "new" && (
                    <div
                      className="full-field new-patient-booking-panel"
                      style={{
                        background: "#f0fdf4",
                        border: "1.5px dashed #86efac",
                        borderRadius: "12px",
                        padding: "16px",
                        margin: "4px 0 10px",
                        gridColumn: "1 / -1",
                      }}
                    >
                      <div className="card-header-with-badge" style={{ marginBottom: "12px" }}>
                        <div>
                          <h4 style={{ color: "#166534", margin: 0, fontSize: "16px", fontWeight: 700 }}>
                            👤 Add New Patient Details
                          </h4>
                          <p style={{ color: "#15803d", margin: "3px 0 0", fontSize: "13.5px" }}>
                            Enter the new patient's details. They will be automatically saved to your directory with their own dedicated patient profile page and linked to this appointment.
                          </p>
                        </div>
                        <span className="info-pill" style={{ background: "#dcfce7", color: "#15803d", borderColor: "#86efac" }}>
                          New Patient
                        </span>
                      </div>

                      <div className="form-grid" style={{ marginBottom: "12px" }}>
                        <label>
                          Patient Name *
                          <input
                            className="records-input"
                            type="text"
                            placeholder="Enter patient full name *"
                            value={newPatientFields.full_name}
                            onChange={(e) =>
                              setNewPatientFields((prev) => ({ ...prev, full_name: e.target.value }))
                            }
                            required
                          />
                        </label>

                        <label>
                          Gmail / Email ID *
                          <input
                            className="records-input"
                            type="email"
                            placeholder="e.g. patient@gmail.com *"
                            value={newPatientFields.email}
                            onChange={(e) =>
                              setNewPatientFields((prev) => ({ ...prev, email: e.target.value }))
                            }
                            required
                          />
                        </label>

                        <label>
                          Phone Number *
                          <input
                            className="records-input"
                            type="tel"
                            placeholder="e.g. 9876543210"
                            value={newPatientFields.phone}
                            onChange={(e) =>
                              setNewPatientFields((prev) => ({ ...prev, phone: e.target.value }))
                            }
                            required
                          />
                        </label>

                        <label>
                          Gender (optional)
                          <select
                            className="records-input"
                            value={newPatientFields.gender}
                            onChange={(e) =>
                              setNewPatientFields((prev) => ({ ...prev, gender: e.target.value }))
                            }
                          >
                            <option value="">Select gender</option>
                            <option value="Male">Male</option>
                            <option value="Female">Female</option>
                            <option value="Other">Other</option>
                          </select>
                        </label>

                        <label>
                          Date of Birth (optional)
                          <input
                            className="records-input"
                            type="date"
                            value={newPatientFields.date_of_birth}
                            onChange={(e) =>
                              setNewPatientFields((prev) => ({ ...prev, date_of_birth: e.target.value }))
                            }
                          />
                        </label>
                      </div>

                      <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap", marginTop: "8px" }}>
                        <button
                          type="button"
                          className="small-action"
                          style={{
                            background: "#16a34a",
                            color: "#ffffff",
                            borderColor: "#16a34a",
                            fontWeight: 600,
                            padding: "8px 14px",
                            borderRadius: "7px",
                            cursor: "pointer",
                          }}
                          onClick={createPatientFromBooking}
                        >
                          ✓ Create & Add Patient to Directory
                        </button>
                        <span style={{ fontSize: "12px", color: "#15803d" }}>
                          (Or fill details and click "{isDoctor ? "Schedule consultation for my patient" : "Book appointment"}" below to register and book in one click)
                        </span>
                      </div>
                    </div>
                  )}
                  <label>
                    Doctor
                    {isDoctor ? (
                      <input
                        className="records-input"
                        type="text"
                        readOnly
                        value={
                          formatDoctorName(
                            doctors.find((d) => d.user_id === currentUser?.id || d.id === currentUser?.id)?.full_name ||
                            currentUser?.full_name ||
                            "Doctor"
                          )
                        }
                      />
                    ) : (
                      <select
                        className="records-input"
                        value={appointmentForm.doctor_id}
                        onChange={(e) =>
                          setAppointmentForm({
                            ...appointmentForm,
                            doctor_id: e.target.value,
                          })
                        }
                        required
                      >
                        <option value="">Select doctor</option>
                        {doctors
                          .filter((d) => d.availability)
                          .map((d) => (
                            <option key={d.id} value={d.id}>
                              {formatDoctorName(d.full_name)} — {d.specialization}
                            </option>
                          ))}
                      </select>
                    )}
                  </label>
                  <label>
                    Date & time
                    <input
                      className="records-input"
                      type="datetime-local"
                      min={new Date().toISOString().slice(0, 16)}
                      value={appointmentForm.appointment_date}
                      onChange={(e) =>
                        setAppointmentForm({
                          ...appointmentForm,
                          appointment_date: e.target.value,
                        })
                      }
                      required
                    />
                  </label>
                  <label>
                    Reason
                    <input
                      className="records-input"
                      value={appointmentForm.reason}
                      onChange={(e) =>
                        setAppointmentForm({
                          ...appointmentForm,
                          reason: e.target.value,
                        })
                      }
                      placeholder="e.g. Health consultation, follow-up"
                    />
                  </label>
                </div>
                <button className="upload-button">
                  {isDoctor ? "Schedule Consultation" : "Request appointment"}
                </button>
              </form>
            )}

            <div className="management-card">
              <h3>
                {isDoctor ? "Assigned Consultations" : "Your Appointments"} ({visibleAppointments.length})
              </h3>

              {visibleAppointments.map((a) => {
                const consultationLive = Boolean(
                  a.doctor_session_active &&
                  a.status === "confirmed" &&
                  a.meeting_url === `webrtc:${a.id}`
                );

                return (
                  <article className="appointment-card" key={a.id}>
                    <div className="management-row">
                      <div className="appointment-header-info">
                        {a.patient_photo && (
                          <img
                            src={a.patient_photo}
                            alt={a.patient_name || "Patient"}
                            className="appointment-patient-thumb"
                          />
                        )}
                        <div>
                          <strong>Appointment #{a.id}</strong>
                          <p>
                            {a.appointment_date
                              ? new Date(a.appointment_date).toLocaleString()
                              : "Date not set"}
                            {a.patient_name ? ` · ${a.patient_name}` : ""}
                            {a.doctor_name ? ` · ${formatDoctorName(a.doctor_name)}` : ""}
                          </p>
                          <p>{a.reason || "General Consultation"}</p>
                        </div>
                      </div>
                      <span className={statusClass(a.status)}>{a.status}</span>
                    </div>

                    <div className="row-actions appointment-actions-row">
                      {/* Status badge tailored per role — doctors never see "Waiting for Doctor" */}
                      <span
                        className={
                          consultationLive
                            ? "meeting-status ready"
                            : "meeting-status waiting"
                        }
                      >
                        {isDoctor
                          ? consultationLive
                            ? "🟢 Consultation Live"
                            : a.status === "pending"
                              ? "📋 Pending Your Approval"
                              : a.status === "confirmed"
                                ? "✅ Approved — Ready to Start"
                                : a.status === "completed"
                                  ? "✓ Completed"
                                  : "✕ Cancelled"
                          : consultationLive
                            ? "🟢 Doctor Live — Ready to Join"
                            : a.status === "pending"
                              ? "⏳ Pending Doctor Approval"
                              : a.status === "confirmed"
                                ? "⏳ Waiting for Doctor to Start"
                                : a.status === "completed"
                                  ? "✓ Completed"
                                  : "✕ Cancelled"}
                      </span>

                      {/* 1. PATIENT RIGHTS: NEVER SHOW JOIN UNTIL DOCTOR IS ACTIVELY LIVE IN SESSION */}
                      {isPatient && (
                        <>
                          {consultationLive ? (
                            <button
                              type="button"
                              className="small-action join-meeting"
                              onClick={() => joinVideoConsultation(a)}
                            >
                              🎥 Join Consultation ↗
                            </button>
                          ) : a.status === "pending" ? (
                            <span className="patient-waiting-note">
                              (Waiting for doctor to approve your appointment)
                            </span>
                          ) : a.status === "confirmed" ? (
                            <span className="patient-waiting-note">
                              (Approved — Join button appears once the doctor starts the live session)
                            </span>
                          ) : a.status === "completed" && !a.has_feedback ? (
                            <button
                              type="button"
                              className="small-action feedback-shortcut-btn"
                              onClick={() => openFeedbackForAppointment(a)}
                            >
                              ⭐ Leave Feedback
                            </button>
                          ) : a.status === "completed" && a.has_feedback ? (
                            <span className="patient-waiting-note">
                              ✓ Feedback submitted
                            </span>
                          ) : null}

                          {a.status !== "cancelled" &&
                            a.status !== "completed" && (
                              <button
                                type="button"
                                className="small-action danger-action"
                                onClick={() => setAppointmentToCancel(a)}
                              >
                                Cancel Appointment
                              </button>
                            )}

                          {(a.status === "completed" || a.status === "cancelled") && (
                            <button
                              type="button"
                              className="small-action danger-action"
                              onClick={() => setAppointmentToDelete(a)}
                              title="Remove this completed appointment from your dashboard"
                            >
                              🗑️ Remove Record
                            </button>
                          )}
                        </>
                      )}

                      {/* 2. DOCTOR RIGHTS: APPROVE/CONFIRM FIRST, THEN START LIVE SESSION */}
                      {isDoctor && (
                        <>
                          {a.status === "pending" && (
                            <button
                              type="button"
                              className="small-action confirm-action"
                              onClick={() =>
                                updateAppointment(a, { status: "confirmed" })
                              }
                            >
                              ✓ Approve & Confirm
                            </button>
                          )}

                          {a.status === "confirmed" && !consultationLive && (
                            <button
                              type="button"
                              className="small-action create-meeting-btn"
                              onClick={() => createOrJoinMeeting(a)}
                            >
                              🎥 Start Consultation
                            </button>
                          )}

                          {consultationLive && (
                            <button
                              type="button"
                              className="small-action join-meeting"
                              onClick={() => joinVideoConsultation(a)}
                            >
                              🎥 Rejoin Consultation ↗
                            </button>
                          )}

                          {a.status !== "completed" &&
                            a.status !== "cancelled" && (
                              <button
                                type="button"
                                className="small-action complete-action"
                                onClick={() =>
                                  updateAppointment(a, { status: "completed" })
                                }
                              >
                                ✓ Mark Completed
                              </button>
                            )}

                          {a.status !== "cancelled" &&
                            a.status !== "completed" && (
                              <button
                                type="button"
                                className="small-action danger-action"
                                onClick={() => setAppointmentToCancel(a)}
                              >
                                Cancel
                              </button>
                            )}

                          {(a.status === "completed" || a.status === "cancelled") && (
                            <button
                              type="button"
                              className="small-action danger-action"
                              onClick={() => setAppointmentToDelete(a)}
                              title="Remove this completed appointment from your schedule"
                            >
                              🗑️ Remove Record
                            </button>
                          )}
                        </>
                      )}

                      {/* 3. ADMIN RIGHTS: FULL CONTROL (ONLY ASSIGNED DOCTOR STARTS LIVE CALL) */}
                      {isAdmin && (
                        <>
                          {a.status === "pending" && (
                            <button
                              type="button"
                              className="small-action confirm-action"
                              onClick={() =>
                                updateAppointment(a, { status: "confirmed" })
                              }
                            >
                              ✓ Confirm
                            </button>
                          )}

                          {consultationLive && (
                            <button
                              type="button"
                              className="small-action join-meeting"
                              onClick={() => joinVideoConsultation(a)}
                            >
                              🎥 Join Consultation ↗
                            </button>
                          )}

                          {a.status !== "completed" &&
                            a.status !== "cancelled" && (
                              <button
                                type="button"
                                className="small-action complete-action"
                                onClick={() =>
                                  updateAppointment(a, { status: "completed" })
                                }
                              >
                                ✓ Mark Completed
                              </button>
                            )}

                          {a.status !== "cancelled" &&
                            a.status !== "completed" && (
                              <button
                                type="button"
                                className="small-action danger-action"
                                onClick={() => setAppointmentToCancel(a)}
                              >
                                Cancel
                              </button>
                            )}

                          <button
                            type="button"
                            className="small-action danger-action"
                            onClick={() => setAppointmentToDelete(a)}
                            title="Permanently remove appointment record"
                          >
                            🗑️ Delete
                          </button>
                        </>
                      )}
                    </div>
                  </article>
                );
              })}

              {!visibleAppointments.length && (
                <p className="empty-records">
                  {isDoctor
                    ? "No appointments assigned to you."
                    : "No appointments found."}
                </p>
              )}
            </div>
            <div className="management-card video-info">
              <h3>Video consultation</h3>
              <p>
                Once an appointment is confirmed and the doctor starts the live session, both participants connect securely inside the built-in WebRTC video consultation room. Use headphones and avoid sharing private medical information in public spaces.
              </p>
            </div>
          </>
        )}
        {activeTab === "notifications" && (
          <div className="management-card">
            <div className="directory-header-row">
              <div>
                <h3>🔔 Notification Center ({notifications.length})</h3>
                <p className="card-subtitle">
                  Stay updated on appointment approvals, video sessions, and alerts.
                </p>
              </div>
              {notifications.length > 0 && (
                <div className="row-actions">
                  {notifications.some((n) => !n.is_read) && (
                    <button
                      type="button"
                      className="small-action"
                      onClick={markAllNotificationsRead}
                    >
                      ✓ Mark all read
                    </button>
                  )}
                  <button
                    type="button"
                    className="small-action danger-action"
                    onClick={() => setNotificationToDelete({ mode: "all" })}
                  >
                    🗑️ Clear all
                  </button>
                </div>
              )}
            </div>

            {notifications.map((n) => (
              <div className="management-row" key={n.id}>
                <div>
                  <strong>
                    {!n.is_read && <span style={{ color: "#0284c7", marginRight: "6px" }}>●</span>}
                    {n.title}
                  </strong>
                  <p>{n.message}</p>
                  <small>
                    {n.created_at ? new Date(n.created_at).toLocaleString() : ""}
                  </small>
                </div>
                <div className="row-actions">
                  {!n.is_read && (
                    <button
                      type="button"
                      className="small-action"
                      onClick={() => markNotificationRead(n)}
                    >
                      Mark read
                    </button>
                  )}
                  <button
                    type="button"
                    className="small-action danger-action"
                    onClick={() => setNotificationToDelete({ mode: "single", item: n })}
                    title="Remove this notification"
                  >
                    ✕ Remove
                  </button>
                </div>
              </div>
            ))}
            {!notifications.length && (
              <p className="empty-records">You're all caught up — no notifications.</p>
            )}
          </div>
        )}
        {activeTab === "analytics" && <div className="management-card"><h3>System overview</h3>{isAdmin && analytics ? <div className="management-grid stats-grid">{Object.entries(analytics).filter(([, v]) => typeof v === "number").map(([k, v]) => <article className="management-card stat-card" key={k}><p>{k.replaceAll("_", " ")}</p><h3>{v}</h3></article>)}</div> : <p>Analytics overview is available to administrators. Your appointments are shown on the dashboard.</p>}</div>}
        {activeTab === "feedback" && (() => {
          const completedConsults = appointments.filter(
            (a) => String(a.status || "").toLowerCase() === "completed" && !a.has_feedback
          );
          const hasOngoingProcess = appointments.some((a) =>
            ["pending", "confirmed"].includes(String(a.status || "").toLowerCase())
          );

          return (
            <>
              {isPatient && (hasOngoingProcess || !completedConsults.length) ? (
                <div className="management-card">
                  <h3>Share your experience</h3>
                  <p className="empty-records">
                    {hasOngoingProcess
                      ? "Feedback unlocks after all your active consultations are completed."
                      : "All completed consultations have been reviewed, or no completed consultation is available yet."}
                  </p>
                </div>
              ) : (isPatient || isAdmin) ? (
                <form className="management-card management-form" onSubmit={submitFeedback}>
                  <h3>Share your consultation experience</h3>
                  <p className="card-subtitle">
                    Rate your completed consultation to help us improve healthcare quality.
                  </p>
                  <div className="form-grid">
                    <label>
                      Completed Consultation {isPatient ? "*" : "(optional)"}
                      <select
                        className="records-input"
                        value={feedbackForm.appointment_id}
                        onChange={(e) =>
                          setFeedbackForm({ ...feedbackForm, appointment_id: e.target.value })
                        }
                        required={isPatient}
                      >
                        <option value="">Select completed consultation</option>
                        {completedConsults.map((a) => (
                          <option key={a.id} value={a.id}>
                            Appointment #{a.id}
                            {a.doctor_name ? ` — ${formatDoctorName(a.doctor_name)}` : ""}
                            {a.appointment_date
                              ? ` (${new Date(a.appointment_date).toLocaleDateString()})`
                              : ""}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label>
                      Rating
                      <select
                        className="records-input"
                        value={feedbackForm.rating}
                        onChange={(e) =>
                          setFeedbackForm({ ...feedbackForm, rating: e.target.value })
                        }
                      >
                        {[5, 4, 3, 2, 1].map((n) => (
                          <option key={n} value={n}>
                            {"★".repeat(n)} ({n} / 5)
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="full-field">
                      Comment
                      <textarea
                        className="records-input"
                        rows="3"
                        placeholder="Share how your consultation went..."
                        value={feedbackForm.comment}
                        onChange={(e) =>
                          setFeedbackForm({ ...feedbackForm, comment: e.target.value })
                        }
                      />
                    </label>
                  </div>
                  <button className="upload-button" type="submit">
                    Submit feedback
                  </button>
                </form>
              ) : (
                <div className="management-card">
                  <h3>Patient Feedback</h3>
                  <p className="empty-records">
                    Feedback submission is only available to patients who have completed a consultation.
                  </p>
                </div>
              )}

              {isAdmin && (
                <div className="management-card">
                  <h3>Received patient feedback ({feedback.length})</h3>
                  <p className="card-subtitle" style={{ marginBottom: "1rem" }}>
                    Verified patient consultations and specialist reviews.
                  </p>
                  {feedback.map((f) => (
                    <div className="management-row cliniva-review-card" key={f.id} style={{ display: "block", marginBottom: "1.2rem", padding: "18px 20px", border: "1px solid #e2e8f0", borderRadius: "14px", background: "#ffffff", boxShadow: "0 2px 10px rgba(15, 23, 42, 0.03)" }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "10px", flexWrap: "wrap", gap: "8px" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                          <strong style={{ fontSize: "17px", color: "#f59e0b", letterSpacing: "2px" }}>
                            {"★".repeat(f.rating || 5)}{"☆".repeat(Math.max(0, 5 - (f.rating || 5)))}
                          </strong>
                          <span style={{ fontSize: "12.5px", fontWeight: "700", color: "#0f172a", background: "#fef3c7", padding: "2px 8px", borderRadius: "6px" }}>
                            {f.rating}/5 Stars
                          </span>
                        </div>
                        <span style={{ fontSize: "12px", color: "#64748b", fontWeight: "500" }}>
                          {f.created_at ? new Date(f.created_at).toLocaleString([], { dateStyle: "medium", timeStyle: "short" }) : "Recent"}
                        </span>
                      </div>
                      <blockquote style={{ margin: "0 0 12px", padding: "10px 14px", fontSize: "14px", color: "#334155", background: "#f8fafc", borderRadius: "8px", borderLeft: "3.5px solid #0284c7", fontStyle: "italic", lineHeight: 1.6 }}>
                        "{f.comment || "Verified patient feedback with positive rating."}"
                      </blockquote>
                      <div style={{ display: "flex", gap: "12px", flexWrap: "wrap", fontSize: "13px", color: "#334155" }}>
                        <span style={{ background: "#f0f9ff", border: "1px solid #bae6fd", color: "#0369a1", padding: "4px 10px", borderRadius: "6px", fontWeight: "600" }}>
                          👤 Patient: {f.patient_name || "Patient"}
                        </span>
                        <span style={{ background: "#f0fdf4", border: "1px solid #bbf7d0", color: "#15803d", padding: "4px 10px", borderRadius: "6px", fontWeight: "600" }}>
                          ⚕ Doctor: {f.doctor_name ? formatDoctorName(f.doctor_name) : "Assigned Specialist"} {f.doctor_specialization ? `(${f.doctor_specialization})` : ""}
                        </span>
                        {f.appointment_id && (
                          <span style={{ background: "#faf5ff", border: "1px solid #e9d5ff", color: "#7e22ce", padding: "4px 10px", borderRadius: "6px", fontWeight: "600" }}>
                            📅 Consultation #{f.appointment_id}
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                  {!feedback.length && <p className="empty-records">No reviews received yet.</p>}
                </div>
              )}
            </>
          );
        })()}


        {activeTab === "profile" && (
          <div className="cliniva-profile-grid">
            <div className="cliniva-card">
              <div className="cliniva-card-header">
                <div>
                  <h4 className="cliniva-card-title">Account Overview</h4>
                  <span className="cliniva-card-subtitle">Verified MediCare AI identity &amp; portal credentials</span>
                </div>
                <span className="cliniva-live-pill">
                  <span className="live-dot pulse"></span> Active Account
                </span>
              </div>
              <div className="cliniva-card-body">
                <div className="cliniva-profile-header-box">
                  <div className="cliniva-profile-avatar">
                    {currentUser?.full_name ? currentUser.full_name.charAt(0).toUpperCase() : "U"}
                  </div>
                  <div>
                    <h3 style={{ margin: "0 0 4px", fontSize: "17px", fontWeight: 700, color: "#0f172a" }}>
                      {isDoctor ? formatDoctorName(currentUser?.full_name) : currentUser?.full_name}
                    </h3>
                    <p style={{ margin: 0, fontSize: "12.5px", color: "#64748b" }}>
                      {currentUser?.email}
                    </p>
                  </div>
                </div>

                <div className="cliniva-profile-info-rows">
                  <div className="cliniva-profile-field">
                    <span>Full Name</span>
                    <strong>{currentUser?.full_name || "—"}</strong>
                  </div>
                  <div className="cliniva-profile-field">
                    <span>Email Address</span>
                    <strong>{currentUser?.email || "—"}</strong>
                  </div>
                  <div className="cliniva-profile-field">
                    <span>Assigned Role</span>
                    <strong style={{ textTransform: "capitalize" }}>{currentUser?.role || "—"}</strong>
                  </div>
                  <div className="cliniva-profile-field">
                    <span>{isDoctor && doctors[0]?.specialization ? "Specialization" : "Portal Status"}</span>
                    <strong>
                      {isDoctor && doctors[0]?.specialization
                        ? doctors[0].specialization
                        : "Verified Access"}
                    </strong>
                  </div>
                </div>
              </div>
            </div>

            <div className="cliniva-card">
              <div className="cliniva-card-header">
                <div>
                  <h4 className="cliniva-card-title">Portal Access &amp; Actions</h4>
                  <span className="cliniva-card-subtitle">Clinical workspace controls &amp; session security</span>
                </div>
              </div>
              <div className="cliniva-card-body" style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                <div className="cliniva-profile-field">
                  <span>Active Workspace</span>
                  <strong>
                    {isDoctor ? "Doctor Consultation & Telemetry Portal" : isAdmin ? "Hospital Administration Console" : "Patient Care & Health Assistant Portal"}
                  </strong>
                </div>
                <div className="cliniva-profile-field">
                  <span>Clinical Summary</span>
                  <strong>
                    {appointments.length} Appointment(s) · {patients.length} Patient Record(s)
                  </strong>
                </div>
                <div className="row-actions" style={{ marginTop: "6px", display: "flex", gap: "10px", flexWrap: "wrap" }}>
                  {isDoctor && doctors[0] && (
                    <button
                      type="button"
                      className="small-action"
                      onClick={() => setEditingDoctor({ ...doctors[0] })}
                    >
                      ✏️ Edit Doctor Profile
                    </button>
                  )}
                  <button
                    type="button"
                    className="cliniva-refresh-btn"
                    onClick={loadManagement}
                    disabled={moduleLoading}
                  >
                    ↻ Sync Profile
                  </button>
                  <button
                    type="button"
                    className="small-action danger-action"
                    onClick={() => setShowLogoutModal(true)}
                  >
                    🚪 Sign Out
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  };

  // Modular confirmation popups (Logout, Delete Report, Delete Chat, Delete User)
  const renderModals = () => (
    <>
      {/* On-Screen Logout Confirmation Popup */}
      {showLogoutModal && (
        <div
          className="modal-overlay"
          onClick={() => setShowLogoutModal(false)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="logout-modal-title"
        >
          <div
            className="modal-card"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="modal-icon warning">🚪</div>
            <h3 id="logout-modal-title" className="modal-title">
              Confirm Logout
            </h3>
            <p className="modal-message">
              Are you sure you want to log out of <strong>MediCare AI</strong>?
              You will need to log back in to access your saved records and chat.
            </p>
            <div className="modal-actions">
              <button
                type="button"
                className="modal-btn modal-cancel-btn"
                onClick={() => setShowLogoutModal(false)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="modal-btn modal-confirm-btn"
                onClick={handleLogout}
              >
                Yes, Log Out
              </button>
            </div>
          </div>
        </div>
      )}

      {/* On-Screen Delete Report Confirmation Popup */}
      {reportToDelete && (
        <div
          className="modal-overlay"
          onClick={() => setReportToDelete(null)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-modal-title"
        >
          <div
            className="modal-card"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="modal-icon danger">🗑️</div>
            <h3 id="delete-modal-title" className="modal-title">
              Delete Medical Report
            </h3>
            <p className="modal-message">
              Are you sure you want to delete{" "}
              <strong>"{reportToDelete.filename}"</strong>? This action
              cannot be undone.
            </p>
            <div className="modal-actions">
              <button
                type="button"
                className="modal-btn modal-cancel-btn"
                onClick={() => setReportToDelete(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="modal-btn modal-danger-btn"
                onClick={confirmDeleteReport}
              >
                Yes, Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* On-Screen Delete Chat Confirmation Popup */}
      {chatToDelete && (
        <div
          className="modal-overlay"
          onClick={() => setChatToDelete(null)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-chat-modal-title"
        >
          <div
            className="modal-card"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="modal-icon danger">🗑️</div>
            <h3 id="delete-chat-modal-title" className="modal-title">
              Delete Conversation
            </h3>
            <p className="modal-message">
              Are you sure you want to delete{" "}
              <strong>"{chatToDelete.title}"</strong>? All messages in this
              conversation will be permanently removed.
            </p>
            <div className="modal-actions">
              <button
                type="button"
                className="modal-btn modal-cancel-btn"
                onClick={() => setChatToDelete(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="modal-btn modal-danger-btn"
                onClick={confirmDeleteChat}
              >
                Yes, Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* On-Screen User Deletion Confirmation Modal */}
      {userToDelete && (
        <div
          className="modal-overlay"
          onClick={() => setUserToDelete(null)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-user-modal-title"
        >
          <div
            className="modal-card"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="modal-icon danger">🗑️</div>
            <h3 id="delete-user-modal-title" className="modal-title">
              Delete User Account
            </h3>
            <p className="modal-message">
              Are you sure you want to permanently delete user account{" "}
              <strong>"{userToDelete.email}"</strong> (#{userToDelete.id})? This will permanently remove their access and history.
            </p>
            <div className="modal-actions">
              <button
                type="button"
                className="modal-btn modal-cancel-btn"
                onClick={() => setUserToDelete(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="modal-btn modal-danger-btn"
                onClick={confirmDeleteUser}
              >
                Yes, Delete User
              </button>
            </div>
          </div>
        </div>
      )}

      {/* On-Screen Patient Deletion Confirmation Modal */}
      {patientToDelete && (
        <div
          className="modal-overlay"
          onClick={() => setPatientToDelete(null)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-patient-modal-title"
        >
          <div
            className="modal-card"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="modal-icon danger">🗑️</div>
            <h3 id="delete-patient-modal-title" className="modal-title">
              Delete Patient Record
            </h3>
            <p className="modal-message">
              Are you sure you want to delete patient{" "}
              <strong>"{patientToDelete.full_name}"</strong>? All associated appointments and medical records for this patient may be affected.
            </p>
            <div className="modal-actions">
              <button
                type="button"
                className="modal-btn modal-cancel-btn"
                onClick={() => setPatientToDelete(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="modal-btn modal-danger-btn"
                onClick={confirmDeletePatient}
              >
                Yes, Delete Patient
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Patient Modal */}
      {editingPatient && (
        <div
          className="modal-overlay"
          onClick={() => setEditingPatient(null)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="edit-patient-modal-title"
        >
          <div
            className="modal-card edit-patient-modal"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="modal-icon warning">✏️</div>
            <h3 id="edit-patient-modal-title" className="modal-title">
              Edit Patient Details
            </h3>
            <form onSubmit={saveEditPatient} style={{ textAlign: "left", marginTop: "1rem" }}>
              {/* Edit Patient Profile Photo */}
              <div className="patient-photo-uploader compact-uploader">
                <div className="patient-photo-preview">
                  {editingPatient.profile_photo ? (
                    <img
                      src={editingPatient.profile_photo}
                      alt={editingPatient.full_name || "Patient"}
                      className="patient-avatar-img"
                    />
                  ) : (
                    <span>📷</span>
                  )}
                </div>
                <div className="patient-photo-controls">
                  <label className="photo-upload-btn" htmlFor="patient-edit-photo-input">
                    {editingPatient.profile_photo ? "Change Photo" : "Add Profile Photo"}
                  </label>
                  <input
                    id="patient-edit-photo-input"
                    type="file"
                    accept="image/*"
                    style={{ display: "none" }}
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        handlePatientPhotoFile(file, (dataUrl) =>
                          setEditingPatient((prev) =>
                            prev ? { ...prev, profile_photo: dataUrl } : prev
                          )
                        );
                      }
                    }}
                  />
                  {editingPatient.profile_photo && (
                    <button
                      type="button"
                      className="small-action danger-action"
                      onClick={() =>
                        setEditingPatient((prev) =>
                          prev ? { ...prev, profile_photo: "" } : prev
                        )
                      }
                    >
                      Remove Photo
                    </button>
                  )}
                </div>
              </div>

              <div className="form-grid">
                <label>
                  Full Name *
                  <input
                    className="records-input"
                    type="text"
                    value={editingPatient.full_name || ""}
                    onChange={(e) =>
                      setEditingPatient({ ...editingPatient, full_name: e.target.value })
                    }
                    required
                  />
                </label>
                <label>
                  Phone Number *
                  <input
                    className="records-input"
                    type="tel"
                    value={editingPatient.phone || ""}
                    onChange={(e) =>
                      setEditingPatient({ ...editingPatient, phone: e.target.value })
                    }
                    required
                  />
                </label>
                <label>
                  Email Address
                  <input
                    className="records-input"
                    type="email"
                    value={editingPatient.email || ""}
                    onChange={(e) =>
                      setEditingPatient({ ...editingPatient, email: e.target.value })
                    }
                  />
                </label>
                <label>
                  Date of Birth
                  <input
                    className="records-input"
                    type="date"
                    value={
                      editingPatient.date_of_birth
                        ? editingPatient.date_of_birth.slice(0, 10)
                        : ""
                    }
                    onChange={(e) =>
                      setEditingPatient({
                        ...editingPatient,
                        date_of_birth: e.target.value,
                      })
                    }
                  />
                </label>
                <label>
                  Gender
                  <select
                    className="records-input"
                    value={editingPatient.gender || ""}
                    onChange={(e) =>
                      setEditingPatient({ ...editingPatient, gender: e.target.value })
                    }
                  >
                    <option value="">Select gender</option>
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                    <option value="Prefer not to say">Prefer not to say</option>
                  </select>
                </label>
                <label>
                  Address
                  <input
                    className="records-input"
                    type="text"
                    value={editingPatient.address || ""}
                    onChange={(e) =>
                      setEditingPatient({ ...editingPatient, address: e.target.value })
                    }
                  />
                </label>
              </div>
              <div className="modal-actions" style={{ marginTop: "1.25rem" }}>
                <button
                  type="button"
                  className="modal-btn modal-cancel-btn"
                  onClick={() => setEditingPatient(null)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="modal-btn modal-confirm-btn"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Doctor Profile Modal (Doctors & Admins Only) */}
      {editingDoctor && (
        <div
          className="modal-overlay"
          onClick={() => setEditingDoctor(null)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="edit-doctor-modal-title"
        >
          <div
            className="modal-card edit-patient-modal"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="modal-icon warning">⚕️</div>
            <h3 id="edit-doctor-modal-title" className="modal-title">
              Edit Doctor Profile
            </h3>
            <form onSubmit={saveEditDoctor} style={{ textAlign: "left", marginTop: "1rem" }}>
              <div className="form-grid">
                <label>
                  Full Name *
                  <input
                    className="records-input"
                    type="text"
                    value={editingDoctor.full_name || ""}
                    onChange={(e) =>
                      setEditingDoctor({ ...editingDoctor, full_name: e.target.value })
                    }
                    required
                  />
                </label>
                <label>
                  Specialization *
                  <input
                    className="records-input"
                    type="text"
                    placeholder="e.g. Cardiology"
                    value={editingDoctor.specialization || ""}
                    onChange={(e) =>
                      setEditingDoctor({ ...editingDoctor, specialization: e.target.value })
                    }
                    required
                  />
                </label>
                <label>
                  Qualification
                  <input
                    className="records-input"
                    type="text"
                    placeholder="e.g. MBBS, MD"
                    value={editingDoctor.qualification || ""}
                    onChange={(e) =>
                      setEditingDoctor({ ...editingDoctor, qualification: e.target.value })
                    }
                  />
                </label>
                <label>
                  Experience (Years)
                  <input
                    className="records-input"
                    type="number"
                    min="0"
                    value={editingDoctor.experience_years ?? 0}
                    onChange={(e) =>
                      setEditingDoctor({
                        ...editingDoctor,
                        experience_years: e.target.value,
                      })
                    }
                  />
                </label>
                <label>
                  Availability
                  <select
                    className="records-input"
                    value={editingDoctor.availability ? "true" : "false"}
                    onChange={(e) =>
                      setEditingDoctor({
                        ...editingDoctor,
                        availability: e.target.value === "true",
                      })
                    }
                  >
                    <option value="true">Available for Consultations</option>
                    <option value="false">Unavailable</option>
                  </select>
                </label>
                <label className="full-field">
                  Professional Bio
                  <textarea
                    className="records-input"
                    rows="3"
                    placeholder="Short clinical summary or areas of expertise..."
                    value={editingDoctor.bio || ""}
                    onChange={(e) =>
                      setEditingDoctor({ ...editingDoctor, bio: e.target.value })
                    }
                  />
                </label>
              </div>
              <div className="modal-actions" style={{ marginTop: "1.25rem" }}>
                <button
                  type="button"
                  className="modal-btn modal-cancel-btn"
                  onClick={() => setEditingDoctor(null)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="modal-btn modal-confirm-btn"
                >
                  Save Profile
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* On-Screen Appointment Deletion Confirmation Modal */}
      {appointmentToDelete && (
        <div
          className="modal-overlay"
          onClick={() => setAppointmentToDelete(null)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-appointment-modal-title"
        >
          <div
            className="modal-card"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="modal-icon danger">🗑️</div>
            <h3 id="delete-appointment-modal-title" className="modal-title">
              Delete Appointment Record
            </h3>
            <p className="modal-message">
              Are you sure you want to permanently delete{" "}
              <strong>Appointment #{appointmentToDelete.id}</strong>
              {appointmentToDelete.patient_name ? ` for ${appointmentToDelete.patient_name}` : ""}
              {appointmentToDelete.doctor_name ? ` with ${formatDoctorName(appointmentToDelete.doctor_name)}` : ""}
              ? This action cannot be undone.
            </p>
            <div className="modal-actions">
              <button
                type="button"
                className="modal-btn modal-cancel-btn"
                onClick={() => setAppointmentToDelete(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="modal-btn modal-danger-btn"
                onClick={confirmDeleteAppointment}
              >
                Yes, Delete Appointment
              </button>
            </div>
          </div>
        </div>
      )}

      {/* On-Screen Cancel / Remove Appointment Confirmation Modal */}
      {appointmentToCancel && (
        <div
          className="modal-overlay"
          onClick={() => setAppointmentToCancel(null)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="cancel-appointment-modal-title"
        >
          <div
            className="modal-card"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="modal-icon warning">⚠️</div>
            <h3 id="cancel-appointment-modal-title" className="modal-title">
              Cancel Appointment
            </h3>
            <p className="modal-message">
              Are you sure you want to cancel{" "}
              <strong>Appointment #{appointmentToCancel.id}</strong>
              {appointmentToCancel.doctor_name
                ? ` with ${formatDoctorName(appointmentToCancel.doctor_name)}`
                : ""}
              ? You will need to book a new slot if you change your mind.
            </p>
            <div className="modal-actions">
              <button
                type="button"
                className="modal-btn modal-cancel-btn"
                onClick={() => setAppointmentToCancel(null)}
              >
                Keep Appointment
              </button>
              <button
                type="button"
                className="modal-btn modal-danger-btn"
                onClick={confirmCancelAppointment}
              >
                Yes, Cancel Appointment
              </button>
            </div>
          </div>
        </div>
      )}

      {/* On-Screen Notification Remove / Clear Confirmation Modal */}
      {notificationToDelete && (
        <div
          className="modal-overlay"
          onClick={() => setNotificationToDelete(null)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-notification-modal-title"
        >
          <div
            className="modal-card"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="modal-icon warning">🔔</div>
            <h3 id="delete-notification-modal-title" className="modal-title">
              {notificationToDelete.mode === "all"
                ? "Clear All Notifications"
                : "Remove Notification"}
            </h3>
            <p className="modal-message">
              {notificationToDelete.mode === "all" ? (
                <>
                  Are you sure you want to clear all{" "}
                  <strong>{notifications.length}</strong> notifications from
                  your notification center? This cannot be undone.
                </>
              ) : (
                <>
                  Are you sure you want to remove the alert{" "}
                  <strong>"{notificationToDelete.item?.title}"</strong>?
                </>
              )}
            </p>
            <div className="modal-actions">
              <button
                type="button"
                className="modal-btn modal-cancel-btn"
                onClick={() => setNotificationToDelete(null)}
              >
                Keep Alert{notificationToDelete.mode === "all" ? "s" : ""}
              </button>
              <button
                type="button"
                className="modal-btn modal-danger-btn"
                onClick={confirmRemoveNotification}
              >
                {notificationToDelete.mode === "all"
                  ? "Yes, Clear All"
                  : "Yes, Remove"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* On-Screen Forgot Password / Reset Password Modal (Public & Admin Login) */}
      {forgotModalOpen && (
        <div
          className="modal-overlay"
          onClick={() => setForgotModalOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="forgot-password-modal-title"
        >
          <div
            className="modal-card forgot-password-modal"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="modal-icon warning">🔑</div>
            <h3 id="forgot-password-modal-title" className="modal-title">
              {forgotPortal === "admin"
                ? "Reset Administrator Password"
                : forgotPortal === "doctor"
                  ? "Reset Doctor Password"
                  : "Reset Your Password"}
            </h3>

            {forgotStep === "request" ? (
              <form
                onSubmit={handleForgotPasswordRequest}
                autoComplete="off"
                className="forgot-password-form"
              >
                <p className="modal-message">
                  Enter your registered{" "}
                  {forgotPortal === "admin"
                    ? "administrator "
                    : forgotPortal === "doctor"
                      ? "doctor "
                      : ""}
                  email address to receive a 6-digit password reset verification code.
                </p>

                <label className="field-label" htmlFor="forgot-email-input">
                  Registered Email Address
                </label>
                <input
                  id="forgot-email-input"
                  name="medicare_forgot_email_entry"
                  className="records-input"
                  type="email"
                  placeholder={
                    forgotPortal === "admin"
                      ? "e.g. director@clinic-demo.org"
                      : forgotPortal === "doctor"
                        ? "e.g. doctor@medicare-ai.org"
                        : "e.g. sarah.wilson@demo-mail.com"
                  }
                  autoComplete="off"
                  value={forgotForm.email}
                  onChange={(e) =>
                    setForgotForm({ ...forgotForm, email: e.target.value })
                  }
                  required
                />

                {forgotError && <p className="records-error">{forgotError}</p>}

                <div className="modal-actions" style={{ marginTop: "1rem" }}>
                  <button
                    type="button"
                    className="modal-btn modal-cancel-btn"
                    onClick={() => setForgotModalOpen(false)}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="modal-btn modal-confirm-btn"
                    disabled={forgotLoading}
                  >
                    {forgotLoading ? "Sending Code..." : "Send Reset Code"}
                  </button>
                </div>
              </form>
            ) : (
              <form
                onSubmit={handleResetPasswordSubmit}
                autoComplete="off"
                className="forgot-password-form"
              >
                <p className="modal-message">
                  Enter the 6-digit verification code for{" "}
                  <strong>{forgotForm.email}</strong> and choose a new password.
                </p>

                {forgotDevCode && (
                  <div className="forgot-code-banner">
                    <span>Verification Code (valid 15 min):</span>
                    <strong>{forgotDevCode}</strong>
                  </div>
                )}

                {forgotInfo && !forgotDevCode && (
                  <p className="records-success">{forgotInfo}</p>
                )}

                <label className="field-label" htmlFor="forgot-code-input">
                  6-Digit Verification Code
                </label>
                <input
                  id="forgot-code-input"
                  name="medicare_reset_code_entry"
                  className="records-input"
                  type="text"
                  inputMode="numeric"
                  placeholder="e.g. 123456"
                  autoComplete="one-time-code"
                  maxLength={12}
                  value={forgotForm.reset_code}
                  onChange={(e) =>
                    setForgotForm({ ...forgotForm, reset_code: e.target.value })
                  }
                  required
                />

                <label className="field-label" htmlFor="forgot-new-password">
                  New Password
                </label>
                <div className="password-input-wrap">
                  <input
                    id="forgot-new-password"
                    name="medicare_reset_new_pass"
                    className="records-input"
                    type={showResetNewPassword ? "text" : "password"}
                    placeholder="Minimum 8 characters"
                    autoComplete="new-password"
                    minLength={8}
                    maxLength={128}
                    value={forgotForm.new_password}
                    onChange={(e) =>
                      setForgotForm({
                        ...forgotForm,
                        new_password: e.target.value,
                      })
                    }
                    required
                  />
                  {renderPasswordEyeButton(showResetNewPassword, () =>
                    setShowResetNewPassword((v) => !v)
                  )}
                </div>

                <label className="field-label" htmlFor="forgot-confirm-password">
                  Confirm New Password
                </label>
                <div className="password-input-wrap">
                  <input
                    id="forgot-confirm-password"
                    name="medicare_reset_confirm_pass"
                    className="records-input"
                    type={showResetConfirmPassword ? "text" : "password"}
                    placeholder="Re-enter new password"
                    autoComplete="new-password"
                    minLength={8}
                    maxLength={128}
                    value={forgotForm.confirm_password}
                    onChange={(e) =>
                      setForgotForm({
                        ...forgotForm,
                        confirm_password: e.target.value,
                      })
                    }
                    required
                  />
                  {renderPasswordEyeButton(showResetConfirmPassword, () =>
                    setShowResetConfirmPassword((v) => !v)
                  )}
                </div>

                {forgotError && <p className="records-error">{forgotError}</p>}

                <div className="forgot-step-links">
                  <button
                    type="button"
                    className="forgot-inline-link"
                    onClick={() => {
                      setForgotStep("request");
                      setForgotError("");
                      setForgotDevCode("");
                    }}
                  >
                    ← Change email / Resend code
                  </button>
                </div>

                <div className="modal-actions" style={{ marginTop: "0.75rem" }}>
                  <button
                    type="button"
                    className="modal-btn modal-cancel-btn"
                    onClick={() => setForgotModalOpen(false)}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="modal-btn modal-confirm-btn"
                    disabled={forgotLoading}
                  >
                    {forgotLoading ? "Resetting..." : "Reset Password"}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Interactive Log / Update Vitals Modal for Patients */}
      {showVitalsModal && (
        <div
          className="modal-overlay"
          onClick={() => setShowVitalsModal(false)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="modal-card cliniva-vitals-modal"
            onClick={(e) => e.stopPropagation()}
            style={{ maxWidth: "520px" }}
          >
            <div className="modal-header" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                <span style={{ fontSize: "24px" }}>🩺</span>
                <div>
                  <h3 style={{ margin: 0, fontSize: "18px", fontWeight: 700, color: "#0f172a" }}>Update Health Telemetry</h3>
                  <small style={{ color: "#64748b" }}>Record current vital signs & biometrics</small>
                </div>
              </div>
              <button
                type="button"
                className="modal-close-btn"
                onClick={() => setShowVitalsModal(false)}
                style={{ background: "none", border: "none", fontSize: "20px", cursor: "pointer", color: "#64748b" }}
              >
                ✕
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                const updated = {
                  ...vitalsForm,
                  last_updated: "Just now"
                };
                setPatientVitals(updated);
                try {
                  localStorage.setItem("medicare_patient_vitals", JSON.stringify(updated));
                } catch { }
                setShowVitalsModal(false);
                setModuleSuccess("Vital telemetry synchronized successfully.");
                setTimeout(() => setModuleSuccess(""), 4000);
              }}
            >
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "14px", marginBottom: "1.25rem" }}>
                <label style={{ display: "flex", flexDirection: "column", gap: "4px", fontSize: "13px", fontWeight: 600 }}>
                  Systolic BP (mmHg)
                  <input
                    type="number"
                    className="records-input"
                    value={vitalsForm.bp_sys}
                    onChange={(e) => setVitalsForm({ ...vitalsForm, bp_sys: Number(e.target.value) || 120 })}
                    min="70"
                    max="220"
                    required
                  />
                </label>
                <label style={{ display: "flex", flexDirection: "column", gap: "4px", fontSize: "13px", fontWeight: 600 }}>
                  Diastolic BP (mmHg)
                  <input
                    type="number"
                    className="records-input"
                    value={vitalsForm.bp_dia}
                    onChange={(e) => setVitalsForm({ ...vitalsForm, bp_dia: Number(e.target.value) || 80 })}
                    min="40"
                    max="140"
                    required
                  />
                </label>
                <label style={{ display: "flex", flexDirection: "column", gap: "4px", fontSize: "13px", fontWeight: 600 }}>
                  Heart Rate (BPM)
                  <input
                    type="number"
                    className="records-input"
                    value={vitalsForm.heart_rate}
                    onChange={(e) => setVitalsForm({ ...vitalsForm, heart_rate: Number(e.target.value) || 72 })}
                    min="40"
                    max="200"
                    required
                  />
                </label>
                <label style={{ display: "flex", flexDirection: "column", gap: "4px", fontSize: "13px", fontWeight: 600 }}>
                  Fasting Glucose (mg/dL)
                  <input
                    type="number"
                    className="records-input"
                    value={vitalsForm.glucose}
                    onChange={(e) => setVitalsForm({ ...vitalsForm, glucose: Number(e.target.value) || 99 })}
                    min="50"
                    max="350"
                    required
                  />
                </label>
                <label style={{ display: "flex", flexDirection: "column", gap: "4px", fontSize: "13px", fontWeight: 600 }}>
                  Blood Count (k/μL)
                  <input
                    type="number"
                    step="0.1"
                    className="records-input"
                    value={vitalsForm.blood_count}
                    onChange={(e) => setVitalsForm({ ...vitalsForm, blood_count: Number(e.target.value) || 9.4 })}
                    min="1"
                    max="25"
                    required
                  />
                </label>
                <label style={{ display: "flex", flexDirection: "column", gap: "4px", fontSize: "13px", fontWeight: 600 }}>
                  Weight (kg)
                  <input
                    type="number"
                    step="0.5"
                    className="records-input"
                    value={vitalsForm.weight}
                    onChange={(e) => setVitalsForm({ ...vitalsForm, weight: Number(e.target.value) || 68 })}
                    min="20"
                    max="250"
                    required
                  />
                </label>
              </div>

              <div className="modal-actions" style={{ display: "flex", justifyContent: "flex-end", gap: "10px" }}>
                <button
                  type="button"
                  className="modal-btn modal-cancel-btn"
                  onClick={() => setShowVitalsModal(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="modal-btn modal-confirm-btn"
                  style={{ background: "#0284c7", color: "#fff" }}
                >
                  Save Telemetry
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {loginInfoModal && (
        <div
          className="modal-overlay"
          role="dialog"
          aria-modal="true"
          onClick={() => setLoginInfoModal(null)}
        >
          <div
            className="modal-card login-info-modal"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="modal-icon" style={{ background: "#e0f2fe", color: "#0284c7" }}>
              {loginInfoModal === "about" ? "🏥" : "📞"}
            </div>
            <h3 className="modal-title">
              {loginInfoModal === "about" ? "About MediCare AI" : "Contact MediCare AI"}
            </h3>
            <p className="modal-message" style={{ textAlign: "left", lineHeight: 1.6 }}>
              {loginInfoModal === "about"
                ? "MediCare AI is an integrated Hospital Management & AI Healthcare Assistant platform connecting patients, verified doctors, and hospital administrators. Book online appointments, manage diagnostic medical records, join live video consultations, and receive educational AI health guidance securely."
                : "Need help accessing your Patient or Doctor account? Reach our clinical support desk at support@medicare-ai.org or call the hospital front desk at +1 (800) 555-0199 (Mon–Sat, 8:00 AM – 8:00 PM)."}
            </p>
            <div className="modal-actions" style={{ marginTop: "1.25rem" }}>
              <button
                type="button"
                className="modal-btn modal-confirm-btn"
                style={{ background: "#0284c7", color: "#fff" }}
                onClick={() => setLoginInfoModal(null)}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );

  const renderLoginHeroIllustration = (variant = "patient") => {
    const accentColor = variant === "admin" ? "#fbbf24" : variant === "doctor" ? "#38bdf8" : "#60a5fa";
    return (
      <div className="login-hero-illustration" aria-hidden="true">
        <svg viewBox="0 0 360 250" fill="none" xmlns="http://www.w3.org/2000/svg" className="login-hero-svg">
          {/* Soft backdrop cloud shapes */}
          <rect x="46" y="34" width="248" height="148" rx="74" fill="rgba(255,255,255,0.16)" />
          <circle cx="82" cy="112" r="46" fill="rgba(255,255,255,0.14)" />
          <circle cx="272" cy="86" r="38" fill="rgba(255,255,255,0.14)" />
          {/* Monitor Stand & Base */}
          <rect x="164" y="196" width="32" height="20" rx="2" fill="#e2e8f0" />
          <rect x="122" y="214" width="116" height="8" rx="4" fill="#cbd5e1" />
          <line x1="22" y1="224" x2="338" y2="224" stroke="#0f172a" strokeOpacity="0.45" strokeWidth="4" strokeLinecap="round" />
          {/* Desktop Monitor Frame */}
          <rect x="78" y="48" width="204" height="150" rx="10" fill="#1e3a5f" />
          <rect x="85" y="55" width="190" height="128" rx="6" fill="#f8fafc" />
          {/* Subtle screen window header */}
          <rect x="85" y="55" width="190" height="16" rx="6" fill="#e0f2fe" />
          <circle cx="96" cy="63" r="2.5" fill="#0284c7" />
          <circle cx="104" cy="63" r="2.5" fill="#38bdf8" />
          <circle cx="112" cy="63" r="2.5" fill="#bae6fd" />
          {/* Right UI Panel inside monitor */}
          <rect x="180" y="79" width="84" height="72" rx="6" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1.5" />
          <rect x="188" y="87" width="68" height="10" rx="2" fill="#1e3a5f" />
          <line x1="188" y1="106" x2="246" y2="106" stroke="#94a3b8" strokeWidth="3" strokeLinecap="round" />
          <line x1="188" y1="115" x2="238" y2="115" stroke="#cbd5e1" strokeWidth="3" strokeLinecap="round" />
          <line x1="188" y1="124" x2="242" y2="124" stroke="#cbd5e1" strokeWidth="3" strokeLinecap="round" />
          <rect x="188" y="133" width="36" height="10" rx="4" fill={accentColor} />
          {/* Doctor Character */}
          <path d="M106 183C106 150 118 134 140 134C162 134 174 150 174 183H106Z" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1.5" />
          <path d="M133 134L140 166L147 134Z" fill="#1e293b" />
          <rect x="137" y="142" width="6" height="20" rx="2" fill="#0284c7" />
          {/* Stethoscope */}
          <path d="M124 137C121 153 128 164 140 164C152 164 159 153 156 137" stroke="#0f172a" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="152" cy="158" r="4" fill="#0284c7" stroke="#0f172a" strokeWidth="1.5" />
          {/* Doctor Head & Hair */}
          <rect x="134" y="118" width="12" height="18" rx="4" fill="#fbd3b6" />
          <circle cx="140" cy="100" r="22" fill="#fbd3b6" />
          <path d="M117 95C117 77 128 69 141 69C155 69 164 78 163 95C157 86 146 84 139 84C130 84 122 88 117 95Z" fill="#1e293b" />
          <circle cx="132" cy="100" r="2" fill="#0f172a" />
          <circle cx="148" cy="100" r="2" fill="#0f172a" />
          <path d="M135 109C138 112 142 112 145 109" stroke="#9a3412" strokeWidth="2" strokeLinecap="round" />
          {/* Floating Medical Chart Card (Bottom Right) */}
          <rect x="228" y="150" width="84" height="58" rx="7" fill="#ffffff" stroke="#1e3a5f" strokeWidth="2.5" />
          <rect x="236" y="159" width="32" height="40" rx="3" fill="#e0f2fe" />
          <path d="M242 179L248 179L251 171L255 186L259 176L263 179" stroke="#0284c7" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          <line x1="274" y1="164" x2="304" y2="164" stroke="#64748b" strokeWidth="2.5" strokeLinecap="round" />
          <line x1="274" y1="173" x2="300" y2="173" stroke="#94a3b8" strokeWidth="2.5" strokeLinecap="round" />
          <line x1="274" y1="182" x2="304" y2="182" stroke="#94a3b8" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="292" cy="195" r="7" fill={accentColor} />
          <path d="M289 195H295M292 192V198" stroke="#ffffff" strokeWidth="1.8" strokeLinecap="round" />
          {/* Small Spark / Badge Accents */}
          <circle cx="298" cy="112" r="14" fill="#ffffff" fillOpacity="0.92" />
          <path d="M292 112L296 116L305 107" stroke="#0284c7" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M280 56L284 44M290 62L300 54M293 72L305 70" stroke="rgba(255,255,255,0.65)" strokeWidth="2" strokeLinecap="round" />
        </svg>
      </div>
    );
  };

  // ==========================================
  // ROUTE 1: ADMIN PORTAL (/admin or #admin)
  // ==========================================
  if (isAdminRoute) {
    // 1A. Admin Not Logged In -> Dedicated Admin Sign-In Gate (Unified Split-Hero Design)
    if (!adminUser || adminUser.role !== "admin") {
      return (
        <div className="app login-hero-page admin-login-hero-page">
          <header className="login-hero-navbar">
            <div className="login-hero-brand" onClick={() => setLoginInfoModal(null)}>
              <div className="login-hero-logo">
                <MediCareLogo />
              </div>
              <span className="login-hero-brand-name">MediCare AI</span>
              <span className="login-hero-portal-tag">ADMIN PORTAL</span>
            </div>

            <nav className="login-hero-navlinks" aria-label="Login navigation">
              <button type="button" className="login-hero-navbtn active" onClick={() => setLoginInfoModal(null)}>
                HOME
              </button>
              <button type="button" className="login-hero-navbtn" onClick={() => setLoginInfoModal("about")}>
                ABOUT US
              </button>
              <button type="button" className="login-hero-navbtn" onClick={() => setLoginInfoModal("contact")}>
                CONTACT
              </button>
              <button
                type="button"
                className="login-hero-navbtn login-hero-return-btn"
                onClick={() => navigate("/")}
              >
                ← MAIN PORTAL
              </button>
            </nav>
          </header>

          <main className="login-hero-main">
            <section className="login-hero-left">
              {renderLoginHeroIllustration("admin")}
              <div className="login-hero-caption">
                <h2>SYSTEM ADMINISTRATION &amp; HOSPITAL CONSOLE</h2>
                <p>RESTRICTED ACCESS — AUTHORIZED HOSPITAL ADMINISTRATORS ONLY.</p>
              </div>
            </section>

            <section className="login-hero-right">
              <form
                key="admin-login-form"
                name="medicare_admin_login_form"
                className="login-hero-card"
                onSubmit={handleAdminAuth}
                autoComplete="on"
              >
                <div className="login-card-hospital-icon">
                  <svg width="46" height="46" viewBox="0 0 24 24" fill="none" stroke="#0284c7" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                    <path d="M9 12l2 2 4-4" />
                  </svg>
                </div>

                <div className="login-restricted-pill">🔒 ADMINISTRATOR ACCESS ONLY</div>
                <h2 className="login-card-title">Administrative Sign In</h2>

                {savedAdminLogins.length > 0 && (
                  <div className="saved-logins-box saved-admin-box">
                    <span className="saved-logins-heading">Saved Administrator Logins:</span>
                    <div className="saved-logins-list">
                      {savedAdminLogins.map((acc) => (
                        <div className="saved-login-chip" key={acc.email}>
                          <button
                            type="button"
                            className="saved-login-select-btn"
                            onClick={() =>
                              setAdminForm((prev) => ({ ...prev, email: acc.email }))
                            }
                            title={`Fill admin email: ${acc.email}`}
                          >
                            <span className="saved-login-avatar">🛡️</span>
                            <span className="saved-login-meta">
                              <strong>{acc.full_name}</strong>
                              <small>{acc.email}</small>
                            </span>
                          </button>
                          <button
                            type="button"
                            className="saved-login-remove-btn"
                            onClick={() => removeSavedLogin("admin", acc.email)}
                            aria-label={`Remove saved login ${acc.email}`}
                            title="Remove saved login"
                          >
                            ✕
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="login-horizontal-row">
                  <label className="login-row-label" htmlFor="admin-login-email">
                    Email-ID:
                  </label>
                  <input
                    id="admin-login-email"
                    name="admin_email"
                    className="login-row-input"
                    type="email"
                    placeholder="enter admin email ID"
                    autoComplete="username"
                    value={adminForm.email}
                    onChange={(event) =>
                      setAdminForm({
                        ...adminForm,
                        email: event.target.value,
                      })
                    }
                    required
                  />
                </div>

                <div className="login-horizontal-row">
                  <label className="login-row-label" htmlFor="admin-login-password">
                    Password:
                  </label>
                  <div className="password-input-wrap">
                    <input
                      id="admin-login-password"
                      name="admin_password"
                      className="login-row-input has-eye-toggle"
                      type={showAdminPassword ? "text" : "password"}
                      placeholder="enter password"
                      autoComplete="current-password"
                      value={adminForm.password}
                      onChange={(event) =>
                        setAdminForm({
                          ...adminForm,
                          password: event.target.value,
                        })
                      }
                      required
                    />
                    {renderPasswordEyeButton(showAdminPassword, () =>
                      setShowAdminPassword((v) => !v)
                    )}
                  </div>
                </div>

                <div className="login-options-row">
                  <label className="login-remember-check">
                    <input
                      type="checkbox"
                      checked={rememberAdminLogin}
                      onChange={(e) => setRememberAdminLogin(e.target.checked)}
                    />
                    <span>Save admin login info</span>
                  </label>
                  <button
                    type="button"
                    className="forgot-password-link"
                    onClick={() => openForgotPassword("admin")}
                  >
                    Forgot password?
                  </button>
                </div>

                {adminAuthError && <p className="records-error">{adminAuthError}</p>}
                {adminAuthSuccess && <p className="records-success">{adminAuthSuccess}</p>}

                <div className="login-submit-row">
                  <button
                    className="login-hero-submit-btn"
                    type="submit"
                    disabled={adminAuthLoading}
                  >
                    {adminAuthLoading ? "Verifying..." : "Login"}
                  </button>
                </div>

                <div className="login-restricted-notice">
                  <span>🛡️</span>
                  <p>
                    Security Enforcement: Access is restricted strictly to authorized hospital administrators.
                  </p>
                </div>

                <div className="login-card-footer-link">
                  <button
                    type="button"
                    className="admin-text-link"
                    onClick={() => navigate("/")}
                  >
                    ← Return to Patient / Doctor Login
                  </button>
                </div>
              </form>
            </section>
          </main>
          {renderModals()}
        </div>
      );
    }

    // 1B. Authenticated Admin -> Dedicated Admin Portal
    return (
      <div className="app admin-portal-page">
        <header className="header admin-top-header sticky-header">
          <div className="brand">
            <div className="brand-icon admin-brand-icon">🛡️</div>
            <div className="brand-text">
              <h1>MediCare AI <span className="admin-tag">ADMIN CONSOLE</span></h1>
              <p>System Administration & Management Portal</p>
            </div>
          </div>

          <div className="header-status">
            <span className="status-dot"></span>
            <span className="admin-user-name">{adminUser.full_name}</span>
            <span className="admin-header-pill">🛡️ SYSTEM ADMIN</span>

            <button
              type="button"
              className="admin-exit-btn"
              onClick={() => navigate("/")}
              title="Return to standard user application"
            >
              Exit to Patient App ↗
            </button>

            <button
              type="button"
              className="logout-button"
              onClick={handleAdminLogout}
              title="Log out of Administrator Session"
            >
              Logout
            </button>
          </div>
        </header>

        <main className="main-content admin-main-content">
          {moduleError && <p className="records-error">{moduleError}</p>}
          {moduleMessage && <p className="records-success">{moduleMessage}</p>}
          {renderAdminPortal()}
        </main>

        <footer className="footer admin-footer">
          <span className="footer-icon">🔒</span>
          MediCare AI Administration Console · Internal Operations Only · Authorized Personnel
        </footer>

        {renderModals()}

        {activeVideoAppointment && (
          <VideoConsultation
            appointment={activeVideoAppointment}
            token={adminToken || token}
            currentUser={adminUser || currentUser}
            onSessionChange={() => {
              loadManagement({ silent: true });
              broadcastDataSync("appointments");
            }}
            onClose={() => {
              setActiveVideoAppointment(null);
              setTimeout(() => {
                loadManagement({ silent: true });
                broadcastDataSync("appointments");
              }, 250);
            }}
          />
        )}
      </div>
    );
  }

  // ==========================================
  // ROUTE 2: PUBLIC PATIENT / DOCTOR WEBSITE (/)
  // ==========================================
  // 2A. Public Visitor Not Logged In -> Unified MediCare AI Split-Hero Login (Patient & Doctor Options)
  if (!currentUser) {
    const isDoctorLoginSelected = loginPortalRole === "doctor";

    const selectPortalRole = (roleChoice) => {
      setLoginPortalRole(roleChoice);
      setAuthError("");
      setAuthSuccess("");
      if (roleChoice === "doctor") {
        setAuthMode("login");
      }
    };

    return (
      <div className="app login-hero-page">
        <header className="login-hero-navbar">
          <div className="login-hero-brand" onClick={() => setLoginInfoModal(null)}>
            <div className="login-hero-logo">
              <MediCareLogo />
            </div>
            <span className="login-hero-brand-name">MediCare AI</span>
          </div>

          <nav className="login-hero-navlinks" aria-label="Login navigation">
            <button
              type="button"
              className={`login-hero-navbtn ${!loginInfoModal ? "active" : ""}`}
              onClick={() => setLoginInfoModal(null)}
            >
              HOME
            </button>
            <button
              type="button"
              className={`login-hero-navbtn ${loginInfoModal === "about" ? "active" : ""}`}
              onClick={() => setLoginInfoModal("about")}
            >
              ABOUT US
            </button>
            <button
              type="button"
              className={`login-hero-navbtn ${loginInfoModal === "contact" ? "active" : ""}`}
              onClick={() => setLoginInfoModal("contact")}
            >
              CONTACT
            </button>
          </nav>
        </header>

        <main className="login-hero-main">
          <section className="login-hero-left">
            {renderLoginHeroIllustration(isDoctorLoginSelected ? "doctor" : "patient")}
            <div className="login-hero-caption">
              {isDoctorLoginSelected ? (
                <>
                  <h2>DOCTOR CLINICAL CONSULTATION PORTAL</h2>
                  <p>AUTHORIZED PHYSICIANS ONLY — ENTER YOUR VERIFIED CREDENTIALS TO SIGN IN.</p>
                </>
              ) : authMode === "register" ? (
                <>
                  <h2>JOIN MEDICARE AI PATIENT PORTAL</h2>
                  <p>COMPLETE THE FORM TO CREATE YOUR PATIENT ACCOUNT &amp; REQUEST APPOINTMENTS.</p>
                </>
              ) : (
                <>
                  <h2>TO REQUEST FOR AN ONLINE APPOINTMENT</h2>
                  <p>PLEASE COMPLETE THE FORM BELOW AND CLICK THE &ldquo;LOGIN&rdquo; BUTTON.</p>
                </>
              )}
            </div>
          </section>

          <section className="login-hero-right">
            <form
              key={isDoctorLoginSelected ? "doctor-login-form" : `patient-${authMode}-form`}
              name={isDoctorLoginSelected ? "medicare_doctor_login_form" : "medicare_patient_login_form"}
              className="login-hero-card"
              onSubmit={handleAuth}
              autoComplete="on"
            >
              {/* Two Login Options: Patient Login vs Doctor Login */}
              <div className="login-role-switcher" role="tablist" aria-label="Select Login Portal">
                <button
                  type="button"
                  role="tab"
                  aria-selected={loginPortalRole === "patient"}
                  className={`login-role-tab ${loginPortalRole === "patient" ? "active" : ""}`}
                  onClick={() => selectPortalRole("patient")}
                >
                  👤 Patient Login
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={loginPortalRole === "doctor"}
                  className={`login-role-tab ${loginPortalRole === "doctor" ? "active" : ""}`}
                  onClick={() => selectPortalRole("doctor")}
                >
                  ⚕️ Doctor Login
                </button>
              </div>

              <div className="login-card-hospital-icon">
                {isDoctorLoginSelected ? (
                  <svg width="46" height="46" viewBox="0 0 24 24" fill="none" stroke="#0284c7" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M4.8 2.3A.3.3 0 1 0 5 2H4a2 2 0 0 0-2 2v5a6 6 0 0 0 6 6v0a6 6 0 0 0 6-6V4a2 2 0 0 0-2-2h-1a.2.2 0 1 0 .3.3" />
                    <path d="M8 15v1a6 6 0 0 0 6 6v0a6 6 0 0 0 6-6v-4" />
                    <circle cx="20" cy="10" r="2" />
                  </svg>
                ) : (
                  <svg width="46" height="46" viewBox="0 0 24 24" fill="none" stroke="#0284c7" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M3 21h18" />
                    <path d="M5 21V7l8-4v18" />
                    <path d="M19 21V11l-6-4" />
                    <path d="M9 9v0" />
                    <path d="M9 12v0" />
                    <path d="M9 15v0" />
                    <path d="M9 18v0" />
                    <path d="M8 5h2M9 4v2" />
                  </svg>
                )}
              </div>

              {isDoctorLoginSelected && (
                <div className="login-restricted-pill">🔒 AUTHORIZED DOCTORS ONLY</div>
              )}

              <h2 className="login-card-title">
                {isDoctorLoginSelected
                  ? "Doctor Login"
                  : authMode === "register"
                    ? "Patient Registration"
                    : "Patient Login"}
              </h2>

              {/* Portal-Specific Saved Login Info */}
              {isDoctorLoginSelected ? (
                savedDoctorLogins.length > 0 && (
                  <div className="saved-logins-box saved-doctor-box">
                    <span className="saved-logins-heading">Saved Doctor Logins:</span>
                    <div className="saved-logins-list">
                      {savedDoctorLogins.map((acc) => (
                        <div className="saved-login-chip" key={acc.email}>
                          <button
                            type="button"
                            className="saved-login-select-btn"
                            onClick={() =>
                              setDoctorAuthForm((prev) => ({ ...prev, email: acc.email }))
                            }
                            title={`Use doctor account: ${acc.email}`}
                          >
                            <span className="saved-login-avatar">⚕️</span>
                            <span className="saved-login-meta">
                              <strong>{formatDoctorName(acc.full_name)}</strong>
                              <small>{acc.email}</small>
                            </span>
                          </button>
                          <button
                            type="button"
                            className="saved-login-remove-btn"
                            onClick={() => removeSavedLogin("doctor", acc.email)}
                            aria-label={`Remove saved doctor login ${acc.email}`}
                            title="Remove saved doctor login"
                          >
                            ✕
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )
              ) : (
                authMode === "login" && savedPatientLogins.length > 0 && (
                  <div className="saved-logins-box saved-patient-box">
                    <span className="saved-logins-heading">Saved Patient Logins:</span>
                    <div className="saved-logins-list">
                      {savedPatientLogins.map((acc) => (
                        <div className="saved-login-chip" key={acc.email}>
                          <button
                            type="button"
                            className="saved-login-select-btn"
                            onClick={() =>
                              setPatientAuthForm((prev) => ({ ...prev, email: acc.email }))
                            }
                            title={`Use patient account: ${acc.email}`}
                          >
                            <span className="saved-login-avatar">👤</span>
                            <span className="saved-login-meta">
                              <strong>{acc.full_name}</strong>
                              <small>{acc.email}</small>
                            </span>
                          </button>
                          <button
                            type="button"
                            className="saved-login-remove-btn"
                            onClick={() => removeSavedLogin("patient", acc.email)}
                            aria-label={`Remove saved patient login ${acc.email}`}
                            title="Remove saved patient login"
                          >
                            ✕
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )
              )}

              {authMode === "register" && !isDoctorLoginSelected && (
                <div className="login-horizontal-row">
                  <label className="login-row-label" htmlFor="patient-register-name">
                    Full Name:
                  </label>
                  <input
                    id="patient-register-name"
                    name="patient_full_name"
                    className="login-row-input"
                    type="text"
                    placeholder="enter full name"
                    autoComplete="name"
                    value={patientAuthForm.full_name}
                    onChange={(event) =>
                      setPatientAuthForm({
                        ...patientAuthForm,
                        full_name: event.target.value,
                      })
                    }
                    minLength={2}
                    maxLength={100}
                    required
                  />
                </div>
              )}

              {isDoctorLoginSelected ? (
                <>
                  <div className="login-horizontal-row">
                    <label className="login-row-label" htmlFor="doctor-login-email">
                      Email-ID:
                    </label>
                    <input
                      id="doctor-login-email"
                      name="doctor_email"
                      className="login-row-input"
                      type="email"
                      placeholder="enter doctor email ID"
                      autoComplete="username"
                      value={doctorAuthForm.email}
                      onChange={(event) =>
                        setDoctorAuthForm({
                          ...doctorAuthForm,
                          email: event.target.value,
                        })
                      }
                      required
                    />
                  </div>

                  <div className="login-horizontal-row">
                    <label className="login-row-label" htmlFor="doctor-login-password">
                      Password:
                    </label>
                    <div className="password-input-wrap">
                      <input
                        id="doctor-login-password"
                        name="doctor_password"
                        className="login-row-input has-eye-toggle"
                        type={showDoctorPassword ? "text" : "password"}
                        placeholder="enter password"
                        autoComplete="current-password"
                        value={doctorAuthForm.password}
                        onChange={(event) =>
                          setDoctorAuthForm({
                            ...doctorAuthForm,
                            password: event.target.value,
                          })
                        }
                        minLength={8}
                        maxLength={128}
                        required
                      />
                      {renderPasswordEyeButton(showDoctorPassword, () =>
                        setShowDoctorPassword((v) => !v)
                      )}
                    </div>
                  </div>
                </>
              ) : (
                <>
                  <div className="login-horizontal-row">
                    <label className="login-row-label" htmlFor="patient-login-email">
                      Email-ID:
                    </label>
                    <input
                      id="patient-login-email"
                      name="patient_email"
                      className="login-row-input"
                      type="email"
                      placeholder="enter email ID"
                      autoComplete={authMode === "register" ? "email" : "username"}
                      value={patientAuthForm.email}
                      onChange={(event) =>
                        setPatientAuthForm({
                          ...patientAuthForm,
                          email: event.target.value,
                        })
                      }
                      required
                    />
                  </div>

                  <div className="login-horizontal-row">
                    <label className="login-row-label" htmlFor="patient-login-password">
                      Password:
                    </label>
                    <div className="password-input-wrap">
                      <input
                        id="patient-login-password"
                        name="patient_password"
                        className="login-row-input has-eye-toggle"
                        type={showPatientPassword ? "text" : "password"}
                        placeholder="enter password"
                        autoComplete={authMode === "register" ? "new-password" : "current-password"}
                        value={patientAuthForm.password}
                        onChange={(event) =>
                          setPatientAuthForm({
                            ...patientAuthForm,
                            password: event.target.value,
                          })
                        }
                        minLength={8}
                        maxLength={128}
                        required
                      />
                      {renderPasswordEyeButton(showPatientPassword, () =>
                        setShowPatientPassword((v) => !v)
                      )}
                    </div>
                  </div>
                </>
              )}

              {authMode === "login" && (
                <div className="login-options-row">
                  <label className="login-remember-check">
                    <input
                      type="checkbox"
                      checked={isDoctorLoginSelected ? rememberDoctorLogin : rememberPatientLogin}
                      onChange={(e) =>
                        isDoctorLoginSelected
                          ? setRememberDoctorLogin(e.target.checked)
                          : setRememberPatientLogin(e.target.checked)
                      }
                    />
                    <span>
                      {isDoctorLoginSelected ? "Save doctor login info" : "Save patient login info"}
                    </span>
                  </label>
                  <button
                    type="button"
                    className="forgot-password-link"
                    onClick={() =>
                      openForgotPassword(isDoctorLoginSelected ? "doctor" : "public")
                    }
                  >
                    Forgot password?
                  </button>
                </div>
              )}

              {authError && <p className="records-error">{authError}</p>}
              {authSuccess && <p className="records-success">{authSuccess}</p>}

              <div className="login-submit-row">
                <button
                  className="login-hero-submit-btn"
                  type="submit"
                  disabled={authLoading}
                >
                  {authLoading
                    ? "Please wait..."
                    : authMode === "login"
                      ? "Login"
                      : "Register"}
                </button>
              </div>

              {isDoctorLoginSelected ? (
                <div className="login-restricted-notice">
                  <span>🔒</span>
                  <p>
                    <strong>Restricted Access:</strong> Only verified doctors authorized by an administrator can access the Doctor Portal.
                  </p>
                </div>
              ) : (
                <p className="auth-switch">
                  {authMode === "login"
                    ? "Don't have an account?"
                    : "Already have an account?"}

                  <button
                    type="button"
                    onClick={() => {
                      setAuthMode(authMode === "login" ? "register" : "login");
                      setAuthError("");
                      setAuthSuccess("");
                    }}
                  >
                    {authMode === "login" ? " Register" : " Login"}
                  </button>
                </p>
              )}
            </form>
          </section>
        </main>
        {renderModals()}

        {activeVideoAppointment && (
          <VideoConsultation
            appointment={activeVideoAppointment}
            token={adminToken || token}
            currentUser={adminUser || currentUser}
            onClose={() => setActiveVideoAppointment(null)}
          />
        )}
      </div>
    );
  }

  // 2B. Authenticated User on Public Website (/)
  const unreadAlertsCount = notifications.filter((n) => !n.is_read).length;

  return (
    <div className="app app-shell-layout">
      <header className="header sticky-header">
        <div className="brand">
          <button
            type="button"
            className={`nav-toggle-btn mobile-nav-toggle ${navCollapsed ? "is-collapsed" : ""}`}
            onClick={toggleNav}
            aria-label={navCollapsed ? "Expand navigation sidebar (Unslide)" : "Collapse navigation sidebar (Slide)"}
            title={navCollapsed ? "Expand navigation sidebar (Unslide)" : "Collapse navigation sidebar (Slide)"}
          >
            <span className="nav-toggle-icon">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                <line x1="3" y1="6" x2="21" y2="6"></line>
                <line x1="3" y1="12" x2="21" y2="12"></line>
                <line x1="3" y1="18" x2="21" y2="18"></line>
              </svg>
            </span>
          </button>
          <div className="brand-icon">
            <MediCareLogo />
          </div>

          <div className="brand-text">
            <h1>MediCare AI</h1>
            <p>Your AI Healthcare Education Assistant</p>
          </div>
        </div>

        <div className="header-status">
          <span className="status-dot"></span>
          <span>{currentUser.full_name}</span>
          <span className={`user-role-badge role-${currentUser.role}`}>
            {currentUser.role === "doctor"
              ? "⚕ Doctor"
              : currentUser.role === "admin"
                ? "🛡️ Admin"
                : "👤 Patient"}
          </span>

          <button
            type="button"
            className="logout-button"
            onClick={() => setShowLogoutModal(true)}
          >
            Logout
          </button>
        </div>
      </header>

      <main className="main-content workspace-shell">
        <aside
          className={`vertical-nav-sidebar ${navCollapsed ? "collapsed" : "expanded"} ${mobileNavOpen ? "open" : ""}`}
          aria-label="Primary navigation"
        >
          <div className="vertical-nav-header">
            <span className="vertical-nav-title">NAVIGATION</span>
            <div className="vertical-nav-header-actions">
              <button
                type="button"
                className="vertical-nav-slide-btn"
                onClick={toggleNav}
                aria-label="Slide navigation sidebar"
                title="Slide navigation sidebar (Collapse)"
              >
                ◀
              </button>
              <button
                type="button"
                className="vertical-nav-close"
                onClick={() => setMobileNavOpen(false)}
                aria-label="Close navigation menu"
              >
                ✕
              </button>
            </div>
          </div>

          <nav className="module-tabs vertical-nav">
            {[
              ["dashboard", "▦", "Dashboard"],
              ["chat", "✦", "AI Assistant"],
              ["records", "▤", "Medical Records"],
              ["patients", "♙", "Patients"],
              ["appointments", "▣", "Appointments"],
              ["doctors", "⚕", currentUser?.role === "doctor" ? "Doctor Profile" : "Doctors"],
              ["notifications", "♧", "Alerts"],
              ...(currentUser?.role === "admin" ||
                (currentUser?.role === "patient" &&
                  appointments.some(
                    (a) =>
                      String(a.status || "").toLowerCase() === "completed" &&
                      !a.has_feedback
                  ) &&
                  !appointments.some((a) =>
                    ["pending", "confirmed"].includes(
                      String(a.status || "").toLowerCase()
                    )
                  ))
                ? [["feedback", "☆", "Feedback"]]
                : []),
              ["profile", "◉", "Profile"],
            ].map(([tab, icon, label]) => (
              <button
                key={tab}
                type="button"
                className={activeTab === tab ? "module-tab active" : "module-tab"}
                onClick={() => {
                  setActiveTab(tab);
                  setMobileNavOpen(false);
                }}
              >
                <span className="vertical-nav-icon">{icon}</span>
                <span className="vertical-nav-label">{label}</span>
                {tab === "notifications" && unreadAlertsCount > 0 && (
                  <span className="vertical-nav-badge">{unreadAlertsCount}</span>
                )}
              </button>
            ))}
          </nav>
        </aside>

        {navCollapsed && (
          <button
            type="button"
            className="nav-unslide-trigger"
            onClick={toggleNav}
            title="Expand Navigation Menu"
            aria-label="Expand Navigation Menu"
          >
            <span className="unslide-icon">▶</span>
            <span className="unslide-text">Menu</span>
          </button>
        )}

        {mobileNavOpen && (
          <div
            className="vertical-nav-backdrop"
            onClick={() => setMobileNavOpen(false)}
          />
        )}

        <div className="workspace-body">

          {activeTab === "chat" ? (
            <div className="cliniva-dashboard-page-wrapper cliniva-dashboard-root">
              <div className="cliniva-top-banner">
                <div className="cliniva-banner-title">
                  <h2>AI Healthcare Assistant &amp; Clinical Guidance</h2>
                  <p>🏠 &gt; AI Assistant &gt; Interactive Health Education</p>
                </div>
                <div className="cliniva-banner-actions">
                  <span className="cliniva-live-pill">
                    <span className="live-dot pulse"></span> AI Assistant Ready
                  </span>
                  <span className="cliniva-date-badge">
                    📅 {new Date().toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", year: "numeric" })}
                  </span>
                  <button
                    type="button"
                    className="cliniva-refresh-btn"
                    onClick={startNewChat}
                  >
                    + New Chat
                  </button>
                </div>
              </div>

              <div className="chat-layout">
                {/* Sidebar (ChatGPT / Claude style) */}
                <aside className={`chat-sidebar ${sidebarOpen ? "open" : "collapsed"}`}>
                  <div className="sidebar-top">
                    <button
                      type="button"
                      className="sidebar-new-chat-btn"
                      onClick={startNewChat}
                    >
                      <span className="plus-symbol">+</span>
                      <span>New chat</span>
                    </button>
                    <button
                      type="button"
                      className="sidebar-close-btn"
                      onClick={() => setSidebarOpen(false)}
                      title="Close sidebar"
                      aria-label="Close sidebar"
                    >
                      ✕
                    </button>
                  </div>

                  <div className="sidebar-history-container">
                    <div className="sidebar-section-header">
                      <span>Recent Conversations</span>
                      {chats.length > 0 && (
                        <span className="chat-badge">{chats.length}</span>
                      )}
                    </div>

                    {chats.length === 0 ? (
                      <div className="sidebar-empty-state">
                        <span className="sidebar-empty-icon">💬</span>
                        <p>No chat history yet</p>
                        <small>Start asking questions to build your history.</small>
                      </div>
                    ) : (
                      <div className="chat-history-list">
                        {chats.map((chat) => (
                          <div
                            key={chat.id}
                            className={`chat-history-item ${currentChatId === chat.id ? "active" : ""
                              }`}
                            onClick={() => selectChat(chat)}
                          >
                            <span className="history-item-icon">💬</span>
                            <div className="history-item-info">
                              <span className="history-item-title" title={chat.title}>
                                {chat.title}
                              </span>
                              <span className="history-item-date">
                                {new Date(
                                  chat.updatedAt || chat.createdAt
                                ).toLocaleDateString(undefined, {
                                  month: "short",
                                  day: "numeric",
                                })}
                              </span>
                            </div>
                            <button
                              type="button"
                              className="history-item-delete"
                              title="Delete conversation"
                              aria-label="Delete conversation"
                              onClick={(e) => {
                                e.stopPropagation();
                                promptDeleteChat(chat);
                              }}
                            >
                              ✕
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </aside>

                {/* Mobile backdrop */}
                {sidebarOpen && (
                  <div
                    className="sidebar-backdrop"
                    onClick={() => setSidebarOpen(false)}
                  />
                )}

                {/* Chat Main Area */}
                <section className="chat-container">
                  <div className="chat-topbar">
                    <div className="chat-topbar-left">
                      <button
                        type="button"
                        className="sidebar-toggle-btn"
                        onClick={() => setSidebarOpen((prev) => !prev)}
                        title={sidebarOpen ? "Collapse sidebar" : "Expand sidebar"}
                        aria-label="Toggle sidebar"
                      >
                        <span>☰</span>
                      </button>
                      <div>
                        <h2>Healthcare Assistant</h2>
                        <p>
                          {currentChatId
                            ? chats.find((c) => c.id === currentChatId)?.title ||
                            "Active Conversation"
                            : "Ask questions and learn about your health."}
                        </p>
                      </div>
                    </div>

                    <button
                      className="new-chat-button"
                      onClick={startNewChat}
                      type="button"
                    >
                      + New chat
                    </button>
                  </div>

                  <div className="messages">
                    {messages.length === 0 ? (
                      <div className="welcome">
                        <div className="welcome-icon">
                          <MediCareLogo />
                        </div>

                        <span className="welcome-label">
                          YOUR PERSONAL HEALTH EDUCATION ASSISTANT
                        </span>

                        <h2>How can I help you today?</h2>

                        <p className="welcome-description">
                          Ask me a health education question. I'll help you
                          understand information in simple language.
                        </p>

                        <div className="suggestion-heading">
                          Suggested questions
                        </div>

                        <div className="suggestions">
                          {suggestedQuestions.map((item, index) => (
                            <button
                              key={index}
                              className="suggestion-card"
                              onClick={() => sendMessage(item)}
                              disabled={chatLoading}
                              type="button"
                            >
                              <span>{item}</span>
                              <span className="suggestion-arrow">↗</span>
                            </button>
                          ))}
                        </div>
                      </div>
                    ) : (
                      messages.map((message, index) => (
                        <div
                          key={index}
                          className={`message-row ${message.role}`}
                        >
                          <div className="message-avatar">
                            {message.role === "user" ? (
                              currentUser?.full_name
                                ? currentUser.full_name.charAt(0).toUpperCase()
                                : "U"
                            ) : (
                              <MediCareLogo />
                            )}
                          </div>

                          <div className="message-content">
                            <span className="message-name">
                              {message.role === "user"
                                ? "You"
                                : "MediCare AI"}
                            </span>

                            <div className="message-bubble">
                              <p>{message.text}</p>
                            </div>
                          </div>
                        </div>
                      ))
                    )}

                    {chatLoading && (
                      <div className="message-row assistant">
                        <div className="message-avatar">+</div>

                        <div className="message-content">
                          <span className="message-name">MediCare AI</span>

                          <div className="message-bubble loading-bubble">
                            <span className="loading-dot"></span>
                            <span className="loading-dot"></span>
                            <span className="loading-dot"></span>
                            <span className="loading-text">Thinking...</span>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  <form
                    className="input-area"
                    onSubmit={(event) => {
                      event.preventDefault();
                      sendMessage();
                    }}
                  >
                    <input
                      type="text"
                      value={question}
                      onChange={(event) => setQuestion(event.target.value)}
                      placeholder="Ask your healthcare question..."
                      disabled={chatLoading}
                      aria-label="Your healthcare question"
                    />

                    <button
                      type="submit"
                      disabled={!question.trim() || chatLoading}
                    >
                      {chatLoading ? "Sending..." : "Send"}
                      <span>➤</span>
                    </button>
                  </form>

                  <p className="input-hint">
                    Press Enter to send your message.
                  </p>
                </section>
              </div>
            </div>
          ) : activeTab === "records" ? (
            <div className="cliniva-dashboard-page-wrapper cliniva-dashboard-root records-container">
              <div className="cliniva-top-banner">
                <div className="cliniva-banner-title">
                  <h2>Medical Records &amp; Diagnostic Reports</h2>
                  <p>🏠 &gt; Medical Records &gt; AI Health Analysis</p>
                </div>
                <div className="cliniva-banner-actions">
                  <span className="cliniva-live-pill">
                    <span className="live-dot pulse"></span> {reports.length} Report(s)
                  </span>
                  <span className="cliniva-date-badge">
                    📅 {new Date().toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", year: "numeric" })}
                  </span>
                  <button
                    type="button"
                    className="cliniva-refresh-btn"
                    onClick={() => loadReports({ silent: true })}
                  >
                    ↻ Sync Data
                  </button>
                </div>
              </div>

              {/* Space-Saving Accordion Dropdown for Report Uploader */}
              <div className={`uploader-dropdown ${isUploaderOpen ? "open" : ""}`}>
                <button
                  type="button"
                  className="uploader-dropdown-toggle"
                  onClick={() => setIsUploaderOpen((prev) => !prev)}
                  aria-expanded={isUploaderOpen}
                >
                  <div className="uploader-toggle-left">
                    <div className="uploader-toggle-icon">⬆</div>
                    <div className="uploader-toggle-text">
                      <h3>Upload New Medical Report</h3>
                      <p>
                        {isUploaderOpen
                          ? "Click to collapse upload form"
                          : "Click to expand & upload PDF medical report"}
                      </p>
                    </div>
                  </div>

                  <div className="uploader-toggle-right">
                    {selectedFile && !isUploaderOpen && (
                      <span className="uploader-file-pill">
                        📄 {selectedFile.name}
                      </span>
                    )}
                    <span className={`uploader-dropdown-arrow ${isUploaderOpen ? "open" : ""}`}>
                      ▼
                    </span>
                  </div>
                </button>

                {isUploaderOpen && (
                  <form
                    className="upload-card uploader-dropdown-body"
                    onSubmit={uploadReport}
                  >
                    <p className="upload-description">
                      Select a PDF report. MediCare AI will extract its text
                      and generate a simple explanation.
                    </p>

                    <label className="field-label" htmlFor="patient-id">
                      Patient Reference / Name
                    </label>

                    <input
                      id="patient-id"
                      className="records-input"
                      value={patientId}
                      onChange={(event) => setPatientId(event.target.value)}
                      required
                      maxLength={100}
                      placeholder="Enter patient ID"
                    />

                    <label className="field-label" htmlFor="medical-pdf">
                      Medical report (PDF)
                    </label>

                    <input
                      id="medical-pdf"
                      className="file-input"
                      type="file"
                      accept=".pdf,application/pdf"
                      onChange={(event) =>
                        setSelectedFile(event.target.files?.[0] || null)
                      }
                    />

                    {selectedFile && (
                      <p className="selected-file">
                        Selected: {selectedFile.name}
                      </p>
                    )}

                    <button
                      className="upload-button"
                      type="submit"
                      disabled={
                        uploadLoading ||
                        !selectedFile ||
                        !patientId.trim()
                      }
                    >
                      {uploadLoading
                        ? "Analyzing report..."
                        : "Upload and Summarize"}
                    </button>

                    {uploadLoading && (
                      <p className="upload-description">
                        Please wait. AI report analysis may take some time.
                      </p>
                    )}

                    {recordMessage && (
                      <p className="records-success">{recordMessage}</p>
                    )}

                    {recordError && (
                      <p className="records-error">{recordError}</p>
                    )}
                  </form>
                )}
              </div>

              {/* Space-Saving Accordion Dropdown for Previous Reports */}
              <div className={`reports-dropdown ${isReportsOpen ? "open" : ""}`}>
                <div className="reports-dropdown-header">
                  <button
                    type="button"
                    className="reports-dropdown-toggle"
                    onClick={() => setIsReportsOpen((prev) => !prev)}
                    aria-expanded={isReportsOpen}
                  >
                    <div className="uploader-toggle-left">
                      <div className="reports-toggle-icon">▤</div>
                      <div className="uploader-toggle-text">
                        <h3>Previous Reports</h3>
                        <p>
                          {isReportsOpen
                            ? "Click to collapse report summaries"
                            : "Click to expand & view saved medical reports"}
                        </p>
                      </div>
                    </div>

                    <div className="uploader-toggle-right">
                      <span className="reports-count-pill">
                        {reports.length} {reports.length === 1 ? "Report" : "Reports"}
                      </span>
                      <span className={`uploader-dropdown-arrow ${isReportsOpen ? "open" : ""}`}>
                        ▼
                      </span>
                    </div>
                  </button>

                  <button
                    type="button"
                    className="refresh-button"
                    onClick={(e) => {
                      e.stopPropagation();
                      loadReports();
                    }}
                    disabled={recordsLoading}
                    title="Refresh saved reports"
                  >
                    ↻ Refresh
                  </button>
                </div>

                {isReportsOpen && (
                  <div className="reports-dropdown-body">
                    {recordsLoading ? (
                      <p className="empty-records">Loading reports...</p>
                    ) : reports.length === 0 ? (
                      <div className="empty-records">
                        <span>▤</span>
                        <h4>No reports yet</h4>
                        <p>Upload a PDF above to see its AI summary here.</p>
                      </div>
                    ) : (
                      <div className="report-list">
                        {reports.map((report) => {
                          const isCollapsed = Boolean(collapsedReports[report.id]);
                          return (
                            <article
                              className={`report-card ${isCollapsed ? "collapsed" : ""}`}
                              key={report.id}
                            >
                              <div
                                className="report-card-heading clickable"
                                onClick={() => toggleReportCollapse(report.id)}
                                title={isCollapsed ? "Click to expand summary" : "Click to collapse summary"}
                              >
                                <div className="report-file-icon">PDF</div>

                                <div className="report-file-info">
                                  <h4>{report.filename}</h4>
                                  <p>
                                    {new Date(
                                      report.uploaded_at
                                    ).toLocaleString()}
                                  </p>
                                </div>

                                <div className="report-card-toggle-arrow">
                                  <span className={`report-arrow ${isCollapsed ? "" : "expanded"}`}>
                                    ▼
                                  </span>
                                </div>
                              </div>

                              {!isCollapsed && (
                                <div className="report-card-content">
                                  <div className="report-summary">
                                    <h4>✦ AI Report Summary</h4>
                                    <p>{report.summary}</p>
                                  </div>

                                  <button
                                    type="button"
                                    className="delete-report-btn"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      promptDeleteReport(report);
                                    }}
                                    disabled={deletingReportId === report.id}
                                  >
                                    {deletingReportId === report.id
                                      ? "Deleting..."
                                      : "Delete Report"}
                                  </button>
                                </div>
                              )}
                            </article>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}
              </div>

              <p className="records-disclaimer">
                AI summaries are for educational purposes only. They do not
                provide a diagnosis or replace advice from a qualified doctor.
              </p>
            </div>
          ) : (
            renderModulePanel()
          )}

          <footer className="footer">
            <span className="footer-icon">ⓘ</span>
            Educational information only. Not a substitute for professional
            medical advice, diagnosis, or treatment.
          </footer>
        </div>
      </main>

      {renderModals()}

      {activeVideoAppointment && (
        <VideoConsultation
          appointment={activeVideoAppointment}
          token={token}
          currentUser={currentUser}
          onSessionChange={() => {
            loadManagement({ silent: true });
            broadcastDataSync("appointments");
          }}
          onClose={() => {
            setActiveVideoAppointment(null);
            setTimeout(() => {
              loadManagement({ silent: true });
              broadcastDataSync("appointments");
            }, 250);
          }}
        />
      )}
    </div>
  );
}

export default App;
