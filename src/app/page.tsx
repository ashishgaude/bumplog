"use client";

import type { User } from "@supabase/supabase-js";
import type { FormEvent, ReactNode } from "react";
import { useEffect, useMemo, useState } from "react";
import {
  CalendarDays,
  Check,
  ChevronDown,
  ChevronRight,
  Clock3,
  Pencil,
  FileText,
  FlaskConical,
  LayoutDashboard,
  LogOut,
  Menu,
  NotebookPen,
  Plus,
  Pill,
  Trash2,
  type LucideIcon,
  Wallet,
  X,
} from "lucide-react";
import { isSupabaseConfigured, supabase } from "../lib/supabase";
import { TimelineView, type TimelineItem } from "../components/timeline/TimelineView";
import { CustomDateTimeInput } from "../components/ui/CustomDateTimeInput";
import { CustomSelect } from "../components/ui/CustomSelect";

type LinkedRecordType =
  | "appointment"
  | "test_scan"
  | "prescription"
  | "document"
  | "note"
  | "none";
type AppointmentStatus = "scheduled" | "completed" | "cancelled";
type TestScanStatus = "scheduled" | "completed" | "cancelled" | "pending_report";
type ExpenseCategory =
  | "consultation"
  | "tests_scans"
  | "medicines"
  | "supplements"
  | "hospital"
  | "travel"
  | "other";
type ExpenseLinkedType = "none" | "appointment" | "test_scan";


type Appointment = {
  id: string;
  title: string;
  doctor_name: string | null;
  starts_at: string;
  status: AppointmentStatus;
  notes: string | null;
};

type TestScan = {
  id: string;
  title: string;
  test_type: string | null;
  due_on: string | null;
  status: TestScanStatus;
  notes: string | null;
  appointment_id: string | null;
  image_path: string | null;
  result_image_path: string | null;
  receipt_image_path: string | null;
};

type Prescription = {
  id: string;
  medicine_name: string | null;
  image_path: string | null;
  appointment_id: string | null;
  instructions: string | null;
  prescribed_at: string | null;
};

type DocumentItem = {
  id: string;
  title: string;
  category: string;
  storage_path: string;
  created_at: string;
};

type NoteItem = {
  id: string;
  note_date: string;
  symptoms: string | null;
  note: string;
};

type Expense = {
  id: string;
  spent_on: string;
  amount: string;
  category: ExpenseCategory;
  note: string | null;
};

type AppointmentQuestion = {
  id: string;
  appointment_id: string;
  question_text: string;
  answer_text: string | null;
  created_at: string;
};

type AppUser = {
  user_id: string;
  username: string;
  is_active: boolean;
};
type AutoTimelineItem = TimelineItem;

const expenseCategories: ExpenseCategory[] = [
  "consultation",
  "tests_scans",
  "medicines",
  "supplements",
  "hospital",
  "travel",
  "other",
];

const linkedTypes: LinkedRecordType[] = [
  "none",
  "appointment",
  "test_scan",
  "prescription",
  "document",
  "note",
];
const expenseLinkedTypes: ExpenseLinkedType[] = ["none", "appointment", "test_scan"];

const tabs = [
  "dashboard",
  "appointments",
  "tests_scans",
  "prescriptions",
  "documents",
  "timeline",
  "notes",
  "expenses",
] as const;

type Tab = (typeof tabs)[number];
type FormTab = Extract<Tab, "appointments" | "tests_scans" | "prescriptions" | "documents" | "notes" | "expenses">;
const mobilePrimaryTabs: Tab[] = ["dashboard", "appointments", "tests_scans", "expenses"];
const tabMeta: Record<Tab, { label: string; icon: LucideIcon }> = {
  dashboard: { label: "Dashboard", icon: LayoutDashboard },
  appointments: { label: "Appointments", icon: CalendarDays },
  tests_scans: { label: "Tests scans", icon: FlaskConical },
  prescriptions: { label: "Prescriptions", icon: Pill },
  documents: { label: "Documents", icon: FileText },
  timeline: { label: "Timeline", icon: Clock3 },
  notes: { label: "Notes", icon: NotebookPen },
  expenses: { label: "Expenses", icon: Wallet },
};
const usernameDomain = import.meta.env.VITE_AUTH_USERNAME_DOMAIN ?? "bumplog.local";
const storageBucket = import.meta.env.VITE_SUPABASE_STORAGE_BUCKET ?? "bumplog-files";
const appLogoUrl = `${import.meta.env.BASE_URL}bumplog-logo-app.svg`;

function toDateTimeInputValue(date: Date) {
  const tzOffset = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - tzOffset).toISOString().slice(0, 16);
}

function getLocalDateTimeNow() {
  if (typeof window === "undefined") return "";
  return toDateTimeInputValue(new Date());
}

function getLocalToday() {
  if (typeof window === "undefined") return "";
  return new Date().toISOString().slice(0, 10);
}

function getLocalMonth() {
  if (typeof window === "undefined") return "";
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

function usernameToEmail(username: string) {
  const cleaned = username.trim().toLowerCase();
  if (cleaned.includes("@")) return cleaned;
  return `${cleaned}@${usernameDomain}`;
}

const appointmentStatusToneClasses: Record<AppointmentStatus, string> = {
  scheduled: "bg-amber-50 text-amber-800 border-amber-200",
  completed: "bg-emerald-50 text-emerald-800 border-emerald-200",
  cancelled: "bg-rose-50 text-rose-800 border-rose-200",
};

const testScanStatusToneClasses: Record<TestScanStatus, string> = {
  scheduled: "bg-amber-50 text-amber-800 border-amber-200",
  completed: "bg-emerald-50 text-emerald-800 border-emerald-200",
  cancelled: "bg-rose-50 text-rose-800 border-rose-200",
  pending_report: "bg-violet-50 text-violet-800 border-violet-200",
};

export default function Home() {
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(isSupabaseConfigured);
  const [authUsername, setAuthUsername] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [accessCheckLoading, setAccessCheckLoading] = useState(false);
  const [hasAppAccess, setHasAppAccess] = useState(true);

  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [testsScans, setTestsScans] = useState<TestScan[]>([]);
  const [prescriptions, setPrescriptions] = useState<Prescription[]>([]);
  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [notes, setNotes] = useState<NoteItem[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [appointmentQuestions, setAppointmentQuestions] = useState<AppointmentQuestion[]>([]);

  const [activeTab, setActiveTab] = useState<Tab>("dashboard");
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [openFormsByTab, setOpenFormsByTab] = useState<Record<FormTab, boolean>>({
    appointments: false,
    tests_scans: false,
    prescriptions: false,
    documents: false,
    notes: false,
    expenses: false,
  });
  const [loadingData, setLoadingData] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string>("");
  const [errorMessage, setErrorMessage] = useState<string>("");
  const [editingAppointmentId, setEditingAppointmentId] = useState<string | null>(null);
  const [editingTestScanId, setEditingTestScanId] = useState<string | null>(null);
  const [editingPrescriptionId, setEditingPrescriptionId] = useState<string | null>(null);
  const [testScanSignedUrls, setTestScanSignedUrls] = useState<Record<string, string[]>>({});
  const [testScanResultSignedUrls, setTestScanResultSignedUrls] = useState<Record<string, string[]>>({});
  const [testScanReceiptSignedUrls, setTestScanReceiptSignedUrls] = useState<Record<string, string[]>>({});
  const [prescriptionSignedUrls, setPrescriptionSignedUrls] = useState<Record<string, string[]>>({});
  const [documentSignedUrls, setDocumentSignedUrls] = useState<Record<string, string[]>>({});

  const [appointmentForm, setAppointmentForm] = useState({
    title: "",
    doctorName: "",
    startsAt: getLocalDateTimeNow(),
    status: "scheduled" as AppointmentStatus,
    notes: "",
  });
  const [testScanForm, setTestScanForm] = useState({
    appointmentId: "",
    title: "",
    testType: "",
    dueOn: "",
    status: "scheduled" as TestScanStatus,
    notes: "",
  });
  const [testScanFile, setTestScanFile] = useState<File[]>([]);
  const [testScanResultFile, setTestScanResultFile] = useState<File[]>([]);
  const [testScanReceiptFile, setTestScanReceiptFile] = useState<File[]>([]);
  const [testScanRequestPaths, setTestScanRequestPaths] = useState<string[]>([]);
  const [testScanResultPaths, setTestScanResultPaths] = useState<string[]>([]);
  const [testScanReceiptPaths, setTestScanReceiptPaths] = useState<string[]>([]);
  const [prescriptionForm, setPrescriptionForm] = useState({
    appointmentId: "",
    instructions: "",
    prescribedAt: getLocalDateTimeNow(),
  });
  const [prescriptionFiles, setPrescriptionFiles] = useState<File[]>([]);
  const [documentForm, setDocumentForm] = useState({
    title: "",
    category: "",
    linkedType: "none" as LinkedRecordType,
    linkedId: "",
  });
  const [documentFiles, setDocumentFiles] = useState<File[]>([]);
  const [noteForm, setNoteForm] = useState({
    noteDate: getLocalToday(),
    symptoms: "",
    note: "",
  });
  const [expenseForm, setExpenseForm] = useState({
    spentOn: getLocalDateTimeNow(),
    amount: "",
    category: "consultation" as ExpenseCategory,
    note: "",
    linkedType: "none" as ExpenseLinkedType,
    linkedId: "",
  });
  const [questionDraftByAppointment, setQuestionDraftByAppointment] = useState<Record<string, string>>({});
  const [answerDraftByQuestion, setAnswerDraftByQuestion] = useState<Record<string, string>>({});
  const [questionInputOpenByAppointment, setQuestionInputOpenByAppointment] = useState<Record<string, boolean>>({});
  const [answerInputOpenByQuestion, setAnswerInputOpenByQuestion] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (!supabase) {
      return;
    }

    supabase.auth.getSession().then(({ data }) => {
      setUser(data.session?.user ?? null);
      setAuthLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      if (!session?.user) {
        setHasAppAccess(true);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    const client = supabase;
    if (!client || !user) {
      setAccessCheckLoading(false);
      return;
    }

    const verifyAccess = async () => {
      setAccessCheckLoading(true);
      clearMessages();
      const { data, error } = await client
        .schema("bumplog")
        .from("app_users")
        .select("user_id, username, is_active")
        .eq("user_id", user.id)
        .maybeSingle();

      if (error) {
        setHasAppAccess(false);
        setErrorMessage(error.message);
        setAccessCheckLoading(false);
        return;
      }

      const appUser = (data ?? null) as AppUser | null;
      if (!appUser || appUser.is_active !== true) {
        setHasAppAccess(false);
        setErrorMessage("Your account is not approved for BumpLog access. Ask admin to add you in bumplog.app_users.");
        setAccessCheckLoading(false);
        return;
      }

      setHasAppAccess(true);
      setStatusMessage(`Welcome ${appUser.username}`);
      setAccessCheckLoading(false);
    };

    verifyAccess();
  }, [user]);

  useEffect(() => {
    const client = supabase;
    if (!client || !user || !hasAppAccess) {
      return;
    }

    const loadFamilyData = async () => {
      setLoadingData(true);
      setErrorMessage("");
      const db = client.schema("bumplog");
      const [
        appointmentsRes,
        testsScansRes,
        prescriptionsRes,
        documentsRes,
        notesRes,
        expensesRes,
        appointmentQuestionsRes,
      ] = await Promise.all([
        db
          .from("appointments")
          .select("id, title, doctor_name, starts_at, status, notes")
          .eq("owner_user_id", user.id)
          .order("starts_at", { ascending: true }),
        db
          .from("tests_scans")
          .select("id, title, test_type, due_on, status, notes, appointment_id, image_path, result_image_path, receipt_image_path")
          .eq("owner_user_id", user.id)
          .order("due_on", { ascending: true }),
        db
          .from("prescriptions")
          .select("id, medicine_name, image_path, appointment_id, instructions, prescribed_at")
          .eq("owner_user_id", user.id)
          .order("created_at", { ascending: false }),
        db
          .from("documents")
          .select("id, title, category, storage_path, created_at")
          .eq("owner_user_id", user.id)
          .order("created_at", { ascending: false }),
        db
          .from("notes")
          .select("id, note_date, symptoms, note")
          .eq("owner_user_id", user.id)
          .order("note_date", { ascending: false }),
        db
          .from("expenses")
          .select("id, spent_on, amount, category, note")
          .eq("owner_user_id", user.id)
          .order("spent_on", { ascending: false }),
        db
          .from("appointment_questions")
          .select("id, appointment_id, question_text, answer_text, created_at")
          .eq("owner_user_id", user.id)
          .order("created_at", { ascending: true }),
      ]);

      const error =
        appointmentsRes.error ??
        testsScansRes.error ??
        prescriptionsRes.error ??
        documentsRes.error ??
        notesRes.error ??
        expensesRes.error ??
        appointmentQuestionsRes.error;

      if (error) {
        setErrorMessage(error.message);
      } else {
        setAppointments((appointmentsRes.data ?? []) as Appointment[]);
        setTestsScans((testsScansRes.data ?? []) as TestScan[]);
        setPrescriptions((prescriptionsRes.data ?? []) as Prescription[]);
        setDocuments((documentsRes.data ?? []) as DocumentItem[]);
        setNotes((notesRes.data ?? []) as NoteItem[]);
        setExpenses((expensesRes.data ?? []) as Expense[]);
        setAppointmentQuestions((appointmentQuestionsRes.data ?? []) as AppointmentQuestion[]);
      }

      setLoadingData(false);
    };

    loadFamilyData();
  }, [user, hasAppAccess]);

  const currentMonthSpent = useMemo(() => {
    const monthKey = getLocalMonth();
    if (!monthKey) return 0;
    return expenses.reduce((sum, item) => {
      if (item.spent_on.startsWith(monthKey)) {
        return sum + Number(item.amount);
      }
      return sum;
    }, 0);
  }, [expenses]);

  const appointmentTitleById = useMemo(() => {
    return new Map(appointments.map((item) => [item.id, item.title]));
  }, [appointments]);

  const appointmentQuestionsByAppointmentId = useMemo(() => {
    return appointmentQuestions.reduce<Record<string, AppointmentQuestion[]>>((accumulator, item) => {
      accumulator[item.appointment_id] = accumulator[item.appointment_id] ?? [];
      accumulator[item.appointment_id].push(item);
      return accumulator;
    }, {});
  }, [appointmentQuestions]);
  const welcomeMatch = statusMessage.match(/^Welcome\s+(.+)$/);
  const welcomeUsername = welcomeMatch?.[1] ?? "";

  const autoTimelineItems = useMemo<AutoTimelineItem[]>(() => {
    const items: AutoTimelineItem[] = [];

    appointments.forEach((item) => {
      items.push({
        id: `appointment-${item.id}`,
        title: `Appointment: ${item.title}`,
        statusLabel: item.status,
        statusClassName: appointmentStatusToneClasses[item.status],
        subtitle: item.doctor_name ? `Dr. ${item.doctor_name}` : "No doctor name",
        date: item.starts_at,
        type: "appointment",
      });
    });

    testsScans.forEach((item) => {
      if (!item.due_on) return;
      items.push({
        id: `test-scan-${item.id}`,
        title: `Test/Scan: ${item.title}`,
        statusLabel: item.status,
        statusClassName: testScanStatusToneClasses[item.status],
        subtitle: item.test_type ?? "No test type",
        date: item.due_on,
        type: "test_scan",
      });
    });

    prescriptions.forEach((item) => {
      const appointment = appointments.find((appt) => appt.id === item.appointment_id);
      const eventDate = item.prescribed_at ?? appointment?.starts_at ?? null;
      if (!eventDate) return;
      items.push({
        id: `prescription-${item.id}`,
        title: `Prescription uploaded`,
        subtitle: appointment?.title ?? "No appointment",
        date: eventDate,
        type: "prescription",
      });
    });

    documents.forEach((item) => {
      items.push({
        id: `document-${item.id}`,
        title: `Document: ${item.title}`,
        subtitle: item.category,
        date: item.created_at,
        type: "document",
      });
    });

    notes.forEach((item) => {
      items.push({
        id: `note-${item.id}`,
        title: "Symptom note",
        subtitle: item.note,
        date: item.note_date,
        type: "note",
      });
    });

    expenses.forEach((item) => {
      items.push({
        id: `expense-${item.id}`,
        title: `Expense: ₹${Number(item.amount).toFixed(2)}`,
        subtitle: item.category,
        date: item.spent_on,
        type: "expense",
      });
    });

    return items.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [appointments, testsScans, prescriptions, documents, notes, expenses]);

  const clearMessages = () => {
    setStatusMessage("");
    setErrorMessage("");
  };

  const setFormOpen = (tab: FormTab, isOpen: boolean) => {
    setOpenFormsByTab((current) => ({ ...current, [tab]: isOpen }));
  };

  const jumpToAddTab = (tab: FormTab) => {
    setActiveTab(tab);
    setFormOpen(tab, true);
  };

  const resetTestScanForm = () => {
    setTestScanForm({
      appointmentId: "",
      title: "",
      testType: "",
      dueOn: "",
      status: "scheduled",
      notes: "",
    });
    setTestScanFile([]);
    setTestScanResultFile([]);
    setTestScanReceiptFile([]);
    setTestScanRequestPaths([]);
    setTestScanResultPaths([]);
    setTestScanReceiptPaths([]);
    setEditingTestScanId(null);
  };

  const normalizeFileName = (fileName: string) =>
    fileName.toLowerCase().replace(/[^a-z0-9._-]+/g, "-");

  const uploadToStorage = async (
    file: File,
    folder: "tests-scans" | "prescriptions" | "documents",
  ): Promise<string | null> => {
    if (!supabase || !user) return null;
    const objectPath = `${user.id}/${folder}/${Date.now()}-${normalizeFileName(file.name)}`;
    const { error: uploadError } = await supabase.storage
      .from(storageBucket)
      .upload(objectPath, file, { upsert: false, cacheControl: "3600" });

    if (uploadError) {
      setErrorMessage(uploadError.message);
      return null;
    }

    return objectPath;
  };

  const uploadFilesToStorage = async (
    files: File[],
    folder: "tests-scans" | "prescriptions" | "documents",
  ): Promise<string[] | null> => {
    const uploaded: string[] = [];
    for (const file of files) {
      const path = await uploadToStorage(file, folder);
      if (!path) return null;
      uploaded.push(path);
    }
    return uploaded;
  };

  const extractStorageObjectPath = (value: string | null | undefined): string | null => {
    if (!value) return null;
    if (!value.startsWith("http://") && !value.startsWith("https://")) return value;
    const marker = `${storageBucket}/`;
    const index = value.indexOf(marker);
    if (index === -1) return null;
    return decodeURIComponent(value.slice(index + marker.length));
  };

  const parseStoragePaths = (value: string | null | undefined): string[] => {
    if (!value) return [];
    const trimmed = value.trim();
    if (trimmed.startsWith("[")) {
      try {
        const parsed = JSON.parse(trimmed);
        if (Array.isArray(parsed)) {
          return parsed
            .map((item) => extractStorageObjectPath(typeof item === "string" ? item : ""))
            .filter((item): item is string => Boolean(item));
        }
      } catch {
        return [];
      }
    }
    const path = extractStorageObjectPath(trimmed);
    return path ? [path] : [];
  };

  const encodeStoragePaths = (paths: string[]): string | null => {
    if (paths.length === 0) return null;
    if (paths.length === 1) return paths[0];
    return JSON.stringify(paths);
  };

  useEffect(() => {
    const client = supabase;
    if (!client || !hasAppAccess) return;

    const resolveSignedUrls = async () => {
      const createSignedUrls = async (paths: string[]) => {
        const urls = await Promise.all(
          paths.map(async (path) => {
            const { data, error } = await client.storage
              .from(storageBucket)
              .createSignedUrl(path, 60 * 60);
            return error || !data?.signedUrl ? "" : data.signedUrl;
          }),
        );
        return urls.filter(Boolean);
      };

      const testScanEntries = await Promise.all(
        testsScans.map(async (item) => {
          const urls = await createSignedUrls(parseStoragePaths(item.image_path));
          return [item.id, urls] as const;
        }),
      );

      const testScanResultEntries = await Promise.all(
        testsScans.map(async (item) => {
          const urls = await createSignedUrls(parseStoragePaths(item.result_image_path));
          return [item.id, urls] as const;
        }),
      );

      const testScanReceiptEntries = await Promise.all(
        testsScans.map(async (item) => {
          const urls = await createSignedUrls(parseStoragePaths(item.receipt_image_path));
          return [item.id, urls] as const;
        }),
      );

      const prescriptionEntries = await Promise.all(
        prescriptions.map(async (item) => {
          const urls = await createSignedUrls(parseStoragePaths(item.image_path));
          return [item.id, urls] as const;
        }),
      );

      const documentEntries = await Promise.all(
        documents.map(async (item) => {
          const urls = await createSignedUrls(parseStoragePaths(item.storage_path));
          return [item.id, urls] as const;
        }),
      );

      setTestScanSignedUrls(Object.fromEntries(testScanEntries.filter((entry) => entry[1].length > 0)));
      setTestScanResultSignedUrls(
        Object.fromEntries(testScanResultEntries.filter((entry) => entry[1].length > 0)),
      );
      setTestScanReceiptSignedUrls(
        Object.fromEntries(testScanReceiptEntries.filter((entry) => entry[1].length > 0)),
      );
      setPrescriptionSignedUrls(
        Object.fromEntries(prescriptionEntries.filter((entry) => entry[1].length > 0)),
      );
      setDocumentSignedUrls(
        Object.fromEntries(documentEntries.filter((entry) => entry[1].length > 0)),
      );
    };

    resolveSignedUrls();
  }, [testsScans, prescriptions, documents, hasAppAccess]);

  const reloadFamilyData = async () => {
    if (!supabase || !user || !hasAppAccess) return;
    clearMessages();
    const db = supabase.schema("bumplog");
    const [appointmentsRes, testsScansRes, prescriptionsRes, documentsRes, notesRes, expensesRes, appointmentQuestionsRes] =
      await Promise.all([
        db
          .from("appointments")
          .select("id, title, doctor_name, starts_at, status, notes")
          .eq("owner_user_id", user.id)
          .order("starts_at", { ascending: true }),
        db
          .from("tests_scans")
          .select("id, title, test_type, due_on, status, notes, appointment_id, image_path, result_image_path, receipt_image_path")
          .eq("owner_user_id", user.id)
          .order("due_on", { ascending: true }),
        db
          .from("prescriptions")
          .select("id, medicine_name, image_path, appointment_id, instructions, prescribed_at")
          .eq("owner_user_id", user.id)
          .order("created_at", { ascending: false }),
        db
          .from("documents")
          .select("id, title, category, storage_path, created_at")
          .eq("owner_user_id", user.id)
          .order("created_at", { ascending: false }),
        db
          .from("notes")
          .select("id, note_date, symptoms, note")
          .eq("owner_user_id", user.id)
          .order("note_date", { ascending: false }),
        db
          .from("expenses")
          .select("id, spent_on, amount, category, note")
          .eq("owner_user_id", user.id)
          .order("spent_on", { ascending: false }),
        db
          .from("appointment_questions")
          .select("id, appointment_id, question_text, answer_text, created_at")
          .eq("owner_user_id", user.id)
          .order("created_at", { ascending: true }),
      ]);

    const error =
      appointmentsRes.error ??
      testsScansRes.error ??
      prescriptionsRes.error ??
      documentsRes.error ??
      notesRes.error ??
      expensesRes.error ??
      appointmentQuestionsRes.error;
    if (error) {
      setErrorMessage(error.message);
      return;
    }

    setAppointments((appointmentsRes.data ?? []) as Appointment[]);
    setTestsScans((testsScansRes.data ?? []) as TestScan[]);
    setPrescriptions((prescriptionsRes.data ?? []) as Prescription[]);
    setDocuments((documentsRes.data ?? []) as DocumentItem[]);
    setNotes((notesRes.data ?? []) as NoteItem[]);
    setExpenses((expensesRes.data ?? []) as Expense[]);
    setAppointmentQuestions((appointmentQuestionsRes.data ?? []) as AppointmentQuestion[]);
  };

  const handleAuthSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!supabase) return;
    clearMessages();
    const email = usernameToEmail(authUsername);
    if (!/^[a-z0-9._-]{3,}$/i.test(authUsername.trim()) && !authUsername.includes("@")) {
      setErrorMessage("Username must be at least 3 chars and only letters, numbers, dot, underscore, hyphen.");
      return;
    }

    const { error } =
      await supabase.auth.signInWithPassword({
        email,
        password: authPassword,
      });
    if (error) {
      setErrorMessage(error.message);
      return;
    }
    setStatusMessage("Signed in successfully.");
    setAuthPassword("");
  };

  const handleSignOut = async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
    setHasAppAccess(true);
    setTestScanSignedUrls({});
    setTestScanResultSignedUrls({});
    setTestScanReceiptSignedUrls({});
    setPrescriptionSignedUrls({});
    setDocumentSignedUrls({});
    setStatusMessage("Signed out.");
  };

  const handleAddAppointmentQuestion = async (appointmentId: string) => {
    if (!supabase || !user) return;
    clearMessages();
    const questionText = questionDraftByAppointment[appointmentId]?.trim() ?? "";
    if (!questionText) {
      setErrorMessage("Please enter a question.");
      return;
    }

    const { error } = await supabase.schema("bumplog").from("appointment_questions").insert({
      owner_user_id: user.id,
      appointment_id: appointmentId,
      question_text: questionText,
      answer_text: null,
      created_by: user.id,
    });
    if (error) {
      setErrorMessage(error.message);
      return;
    }

    setQuestionDraftByAppointment((current) => ({ ...current, [appointmentId]: "" }));
    setQuestionInputOpenByAppointment((current) => ({ ...current, [appointmentId]: false }));
    setStatusMessage("Question added.");
    await reloadFamilyData();
  };

  const handleSaveAppointmentAnswer = async (question: AppointmentQuestion) => {
    if (!supabase) return;
    clearMessages();
    const answerText = (answerDraftByQuestion[question.id] ?? question.answer_text ?? "").trim();

    const { error } = await supabase
      .schema("bumplog")
      .from("appointment_questions")
      .update({ answer_text: answerText || null })
      .eq("id", question.id);
    if (error) {
      setErrorMessage(error.message);
      return;
    }

    setStatusMessage("Answer saved.");
    setAnswerInputOpenByQuestion((current) => ({ ...current, [question.id]: false }));
    setAnswerDraftByQuestion((current) => ({ ...current, [question.id]: answerText }));
    await reloadFamilyData();
  };

  const handleDelete = async (table: string, id: string) => {
    if (!supabase) return;
    clearMessages();
    const { error } = await supabase.schema("bumplog").from(table).delete().eq("id", id);
    if (error) {
      setErrorMessage(error.message);
      return;
    }
    setStatusMessage("Deleted.");
    if (table === "appointments" && editingAppointmentId === id) {
      setEditingAppointmentId(null);
      setAppointmentForm({
        title: "",
        doctorName: "",
        startsAt: getLocalDateTimeNow(),
        status: "scheduled",
        notes: "",
      });
    }
    if (table === "tests_scans" && editingTestScanId === id) {
      resetTestScanForm();
    }
    if (table === "prescriptions" && editingPrescriptionId === id) {
      setEditingPrescriptionId(null);
      setPrescriptionForm({
        appointmentId: "",
        instructions: "",
        prescribedAt: getLocalDateTimeNow(),
      });
      setPrescriptionFiles([]);
    }
    await reloadFamilyData();
  };

  if (!isSupabaseConfigured) {
    return (
      <main className="relative isolate mx-auto max-w-3xl p-8">
        <BackgroundGraphics />
        <div className="flex items-center gap-3">
          <img src={appLogoUrl} alt="BumpLog logo" className="h-16 w-16" />
          <h1 className="brand-title text-2xl font-semibold">BumpLog</h1>
        </div>
        <p className="mt-4 rounded-md border border-amber-300 bg-amber-50 p-4 text-amber-900">
          Supabase credentials are missing. Add VITE_SUPABASE_URL and
          VITE_SUPABASE_ANON_KEY in .env.
        </p>
      </main>
    );
  }

  if (authLoading) {
    return (
      <main className="relative isolate mx-auto max-w-3xl p-8">
        <BackgroundGraphics />
        Loading...
      </main>
    );
  }

  if (!user) {
    return (
      <main className="relative isolate mx-auto min-h-screen max-w-md px-6 py-12">
        <BackgroundGraphics />
        <div className="flex items-center gap-3">
          <img src={appLogoUrl} alt="BumpLog logo" className="h-20 w-20" />
          <h1 className="brand-title text-3xl font-semibold">BumpLog</h1>
        </div>
        <p className="mt-2 text-sm text-slate-600">
          Pregnancy tracker for appointments, tests, prescriptions, docs, notes,
          timeline, and expenses.
        </p>
        <form onSubmit={handleAuthSubmit} className="mt-6 space-y-3 rounded-xl border border-[#d7d0c3] bg-[#fbf8f2]/95 p-4">
          <label className="block text-sm font-medium">Username</label>
          <input
            type="text"
            required
            value={authUsername}
            onChange={(event) => setAuthUsername(event.target.value)}
            className="w-full rounded-md border px-3 py-2"
            placeholder="ashish"
            autoComplete="username"
          />
          <label className="block text-sm font-medium">Password</label>
          <input
            type="password"
            required
            minLength={6}
            value={authPassword}
            onChange={(event) => setAuthPassword(event.target.value)}
            className="w-full rounded-md border px-3 py-2"
            placeholder="••••••••"
            autoComplete="current-password"
          />
          <button type="submit" className="w-full rounded-md border border-[#211d1a] bg-[#211d1a] px-4 py-2 text-[#f8f6f1] hover:bg-[#342d28]">
            Sign in
          </button>
          <p className="text-xs text-slate-500">
            Username signs in as {`username@${usernameDomain}`} unless you enter a full email.
          </p>
        </form>
        {statusMessage && (
          <p className="mt-3 rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
            {statusMessage}
          </p>
        )}
        {errorMessage && <p className="mt-3 text-sm text-red-700">{errorMessage}</p>}
      </main>
    );
  }

  if (accessCheckLoading) {
    return (
      <main className="relative isolate mx-auto max-w-3xl p-8">
        <BackgroundGraphics />
        Checking access...
      </main>
    );
  }

  if (!hasAppAccess) {
    return (
      <main className="relative isolate mx-auto min-h-screen max-w-xl px-6 py-12">
        <BackgroundGraphics />
        <div className="flex items-center gap-3">
          <img src={appLogoUrl} alt="BumpLog logo" className="h-20 w-20" />
          <h1 className="brand-title text-3xl font-semibold">BumpLog</h1>
        </div>
        <p className="mt-4 rounded-md border border-red-300 bg-red-50 p-4 text-red-800">
          You are signed in, but this account is not approved for BumpLog.
          Ask admin to add your auth user in bumplog.app_users with is_active=true.
        </p>
        {errorMessage && <p className="mt-3 text-sm text-red-700">{errorMessage}</p>}
        <button
          onClick={handleSignOut}
          className="mt-4 rounded-md border px-4 py-2 text-sm"
        >
          <span className="inline-flex items-center gap-1">
            <LogOut className="h-4 w-4" />
            Sign out
          </span>
        </button>
      </main>
    );
  }

  return (
    <main className="relative isolate mx-auto min-h-screen w-full max-w-7xl px-4 py-6 pb-32 sm:px-8 lg:pb-6">
      <BackgroundGraphics />
      <header className="relative mb-6 overflow-hidden rounded-[24px] border border-[#3a322d] bg-[#211d1a] px-5 py-5 text-[#f5efe6] shadow-lg">
        <div className="pointer-events-none absolute inset-0 bg-black/20" />
        <div className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full border border-white/10" />
        <div className="pointer-events-none absolute bottom-[-52px] right-[22%] h-56 w-56 rounded-full border border-white/10" />
        <div className="relative flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <img src={appLogoUrl} alt="BumpLog logo" className="h-20 w-20" />
          <div>
          <h1 className="brand-title text-2xl font-semibold text-[#f8f2ea] sm:text-3xl">BumpLog</h1>
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-end gap-2">
          <button
            onClick={handleSignOut}
            className="rounded-full border border-white/25 bg-white/10 px-3 py-2 text-sm text-[#f8f2ea] hover:bg-white/15 sm:px-4"
            aria-label="Sign out"
            title="Sign out"
          >
            <span className="inline-flex items-center gap-1">
              <LogOut className="h-4 w-4" />
              <span className="hidden sm:inline">Sign out</span>
            </span>
          </button>
        </div>
        </div>
      </header>

      {statusMessage &&
        (welcomeMatch ? (
          <div className="mb-3 flex items-center justify-between gap-3 rounded-xl border border-[#d7d0c3] bg-[#fbf8f2] px-3 py-2 text-sm text-[#3e2f27]">
            <p>
              <span className="mr-1">👋</span>
              Welcome back{welcomeUsername ? `, ${welcomeUsername}` : ""}
            </p>
            <button
              type="button"
              onClick={() => setStatusMessage("")}
              className="rounded-full border border-[#d7d0c3] bg-white p-1 text-slate-600 hover:bg-[#f1ece2]"
              aria-label="Dismiss welcome message"
              title="Dismiss"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        ) : (
          <p className="mb-3 rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
            {statusMessage}
          </p>
        ))}
      {errorMessage && <p className="mb-3 text-sm text-red-700">{errorMessage}</p>}
      {loadingData && <p className="mb-3 text-sm text-slate-500">Refreshing data...</p>}

      <>
        <div className="grid gap-6 lg:grid-cols-[220px_1fr]">
          <aside className="hidden lg:block">
            <nav className="grid gap-2 lg:sticky lg:top-6">
              {tabs.map((tab) => (
                (() => {
                  const Icon = tabMeta[tab].icon;
                  return (
                    <button
                      key={tab}
                      onClick={() => setActiveTab(tab)}
                      className={`rounded-lg px-3 py-2 text-sm text-left ${
                        activeTab === tab
                          ? "border border-[#3a322d] bg-[#211d1a] text-[#f5efe6]"
                          : "border border-[#d7d0c3] bg-[#fbf8f2] text-slate-700 hover:bg-[#f1ece2]"
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        <Icon className="h-4 w-4" />
                        {tabMeta[tab].label}
                      </span>
                    </button>
                  );
                })()
              ))}
            </nav>
          </aside>

          <div className="space-y-4">
          {activeTab === "dashboard" && (
            <section className="space-y-4">
              <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
                <DashboardCard title="Appointments" value={appointments.length} />
                <DashboardCard title="Tests & scans" value={testsScans.length} />
                <DashboardCard title="Prescriptions" value={prescriptions.length} />
                <DashboardCard title="Documents" value={documents.length} />
                <DashboardCard title="Notes" value={notes.length} />
                <DashboardCard title="Expenses this month" value={`₹${currentMonthSpent.toFixed(2)}`} />
              </div>
              <article className="rounded-2xl border border-[#d7d0c3] bg-[#fbf8f2] p-4 shadow-sm">
                <h3 className="text-sm font-semibold text-slate-700">Quick add</h3>
                <p className="mt-1 text-xs text-slate-500">
                  Add a new entry directly by jumping to the right tab.
                </p>
                <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                  <button
                    onClick={() => jumpToAddTab("appointments")}
                    className="rounded-xl border border-[#d7d0c3] bg-[#f1ece2] px-3 py-2 text-sm text-left hover:bg-[#e8e1d3]"
                  >
                    + Add appointment
                  </button>
                  <button
                    onClick={() => jumpToAddTab("tests_scans")}
                    className="rounded-xl border border-[#d7d0c3] bg-[#f1ece2] px-3 py-2 text-sm text-left hover:bg-[#e8e1d3]"
                  >
                    + Add test/scan
                  </button>
                  <button
                    onClick={() => jumpToAddTab("prescriptions")}
                    className="rounded-xl border border-[#d7d0c3] bg-[#f1ece2] px-3 py-2 text-sm text-left hover:bg-[#e8e1d3]"
                  >
                    + Add prescription file
                  </button>
                  <button
                    onClick={() => jumpToAddTab("documents")}
                    className="rounded-xl border border-[#d7d0c3] bg-[#f1ece2] px-3 py-2 text-sm text-left hover:bg-[#e8e1d3]"
                  >
                    + Add document
                  </button>
                  <button
                    onClick={() => jumpToAddTab("notes")}
                    className="rounded-xl border border-[#d7d0c3] bg-[#f1ece2] px-3 py-2 text-sm text-left hover:bg-[#e8e1d3]"
                  >
                    + Add note
                  </button>
                  <button
                    onClick={() => jumpToAddTab("expenses")}
                    className="rounded-xl border border-[#d7d0c3] bg-[#f1ece2] px-3 py-2 text-sm text-left hover:bg-[#e8e1d3]"
                  >
                    + Add expense
                  </button>
                </div>
              </article>
            </section>
          )}

          {activeTab === "appointments" && (
            <section className="grid gap-4 lg:grid-cols-[340px_1fr]">
              <CollapsibleFormSection
                title="appointment"
                isOpen={openFormsByTab.appointments || Boolean(editingAppointmentId)}
                onToggle={() => setFormOpen("appointments", !openFormsByTab.appointments)}
              >
                <FormCard title={editingAppointmentId ? "Edit appointment" : "Add appointment"}>
                  <form
                  onSubmit={async (event) => {
                    event.preventDefault();
                    if (!supabase || !user) return;
                    clearMessages();
                    const payload = {
                      owner_user_id: user.id,
                      title: appointmentForm.title,
                      doctor_name: appointmentForm.doctorName || null,
                      starts_at: new Date(appointmentForm.startsAt).toISOString(),
                      status: appointmentForm.status,
                      notes: appointmentForm.notes || null,
                    };
                    const { error } = editingAppointmentId
                      ? await supabase
                          .schema("bumplog")
                          .from("appointments")
                          .update(payload)
                          .eq("id", editingAppointmentId)
                      : await supabase
                          .schema("bumplog")
                          .from("appointments")
                          .insert({ ...payload, created_by: user.id });
                    if (error) return setErrorMessage(error.message);
                    setAppointmentForm({
                      title: "",
                      doctorName: "",
                      startsAt: getLocalDateTimeNow(),
                      status: "scheduled",
                      notes: "",
                    });
                    setEditingAppointmentId(null);
                    setStatusMessage(editingAppointmentId ? "Appointment updated." : "Appointment added.");
                    await reloadFamilyData();
                  }}
                  className="space-y-2"
                >
                  <input
                    required
                    placeholder="Title"
                    value={appointmentForm.title}
                    onChange={(event) =>
                      setAppointmentForm((current) => ({ ...current, title: event.target.value }))
                    }
                    className="w-full rounded-md border px-3 py-2"
                  />
                  <input
                    placeholder="Doctor name"
                    value={appointmentForm.doctorName}
                    onChange={(event) =>
                      setAppointmentForm((current) => ({ ...current, doctorName: event.target.value }))
                    }
                    className="w-full rounded-md border px-3 py-2"
                  />
                  <CustomDateTimeInput
                    type="datetime-local"
                    required
                    value={appointmentForm.startsAt}
                    onChange={(event) =>
                      setAppointmentForm((current) => ({ ...current, startsAt: event.target.value }))
                    }
                  />
                  <CustomSelect
                    value={appointmentForm.status}
                    onChange={(event) =>
                      setAppointmentForm((current) => ({
                        ...current,
                        status: event.target.value as AppointmentStatus,
                      }))
                    }
                    className={appointmentStatusToneClasses[appointmentForm.status]}
                  >
                    <option value="scheduled">scheduled</option>
                    <option value="completed">completed</option>
                    <option value="cancelled">cancelled</option>
                  </CustomSelect>
                  <textarea
                    placeholder="Notes"
                    value={appointmentForm.notes}
                    onChange={(event) =>
                      setAppointmentForm((current) => ({ ...current, notes: event.target.value }))
                    }
                    className="w-full rounded-md border px-3 py-2"
                  />
                  <button type="submit" className="rounded-md border border-[#211d1a] bg-[#211d1a] px-4 py-2 text-[#f8f6f1] hover:bg-[#342d28]">
                    {editingAppointmentId ? "Update" : "Save"}
                  </button>
                  {editingAppointmentId && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingAppointmentId(null);
                        setAppointmentForm({
                          title: "",
                          doctorName: "",
                          startsAt: getLocalDateTimeNow(),
                          status: "scheduled",
                          notes: "",
                        });
                      }}
                      className="ml-2 rounded-md border px-4 py-2"
                    >
                      Cancel
                    </button>
                  )}
                  </form>
                </FormCard>
              </CollapsibleFormSection>
              <article className="rounded-2xl border border-[#d7d0c3] bg-[#fbf8f2] p-4 shadow-sm">
                <h3 className="mb-3 text-lg font-semibold">Appointments</h3>
                <ul className="space-y-2">
                  {appointments.length === 0 && (
                    <li className="text-sm text-slate-500">No records yet.</li>
                  )}
                  {appointments.map((item) => (
                    <li
                      key={item.id}
                      className="flex items-start justify-between gap-3 rounded-xl border bg-white/80 p-3"
                    >
                      <div>
                        <p className="font-medium">{item.title}</p>
                        <div className="mt-1 flex flex-wrap items-center gap-2 text-sm text-slate-600">
                          <span className="text-slate-600">{new Date(item.starts_at).toLocaleString()}</span>
                          <span
                            className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium ${appointmentStatusToneClasses[item.status]}`}
                          >
                            {item.status}
                          </span>
                          {item.doctor_name && <span>{`Dr. ${item.doctor_name}`}</span>}
                        </div>
                        <div className="mt-3 space-y-2 rounded-lg border border-[#e4ded2] bg-white/70 p-2">
                          <div className="flex items-center justify-between">
                            <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">
                              Visit questions
                            </p>
                            <button
                              type="button"
                              onClick={() =>
                                setQuestionInputOpenByAppointment((current) => ({
                                  ...current,
                                  [item.id]: !current[item.id],
                                }))
                              }
                              className="rounded-full border border-[#d7d0c3] bg-[#fbf8f2] p-1 text-slate-700 hover:bg-[#f1ece2]"
                              aria-label="Add question"
                              title="Add question"
                            >
                              {questionInputOpenByAppointment[item.id] ? (
                                <X className="h-4 w-4" />
                              ) : (
                                <Plus className="h-4 w-4" />
                              )}
                            </button>
                          </div>
                          {(appointmentQuestionsByAppointmentId[item.id] ?? []).length === 0 && (
                            <p className="text-xs text-slate-500">No questions yet.</p>
                          )}
                          {(appointmentQuestionsByAppointmentId[item.id] ?? []).map((question) => (
                            <div key={question.id} className="rounded-md border bg-[#fbf8f2] p-2">
                              <p className="text-sm font-medium text-slate-700">{question.question_text}</p>
                              {!answerInputOpenByQuestion[question.id] ? (
                                <div className="mt-2 flex flex-wrap items-center gap-2">
                                  <p className="text-sm text-slate-600">
                                    {question.answer_text?.trim() || "No answer yet"}
                                  </p>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setAnswerInputOpenByQuestion((current) => ({
                                        ...current,
                                        [question.id]: true,
                                      }));
                                      setAnswerDraftByQuestion((current) => ({
                                        ...current,
                                        [question.id]: current[question.id] ?? question.answer_text ?? "",
                                      }));
                                    }}
                                    className="rounded-full border border-[#d7d0c3] bg-white p-1 text-slate-700 hover:bg-[#f1ece2]"
                                    aria-label={question.answer_text ? "Edit answer" : "Add answer"}
                                    title={question.answer_text ? "Edit answer" : "Add answer"}
                                  >
                                    <Pencil className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                              ) : (
                                <div className="mt-2 flex flex-wrap items-center gap-2">
                                  <input
                                    value={answerDraftByQuestion[question.id] ?? ""}
                                    onChange={(event) =>
                                      setAnswerDraftByQuestion((current) => ({
                                        ...current,
                                        [question.id]: event.target.value,
                                      }))
                                    }
                                    placeholder="Add answer later"
                                    className="min-w-[220px] flex-1 rounded-md border px-2 py-1 text-sm"
                                  />
                                  <button
                                    type="button"
                                    onClick={() => handleSaveAppointmentAnswer(question)}
                                    className="rounded-full border border-[#211d1a] bg-[#211d1a] p-1 text-[#f8f6f1] hover:bg-[#342d28]"
                                    aria-label="Save answer"
                                    title="Save answer"
                                  >
                                    <Check className="h-3.5 w-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setAnswerInputOpenByQuestion((current) => ({
                                        ...current,
                                        [question.id]: false,
                                      }))
                                    }
                                    className="rounded-full border border-[#d7d0c3] bg-white p-1 text-slate-700 hover:bg-[#f1ece2]"
                                    aria-label="Cancel answer editing"
                                    title="Cancel"
                                  >
                                    <X className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                              )}
                            </div>
                          ))}
                          {questionInputOpenByAppointment[item.id] && (
                            <div className="flex flex-wrap items-center gap-2">
                              <input
                                value={questionDraftByAppointment[item.id] ?? ""}
                                onChange={(event) =>
                                  setQuestionDraftByAppointment((current) => ({
                                    ...current,
                                    [item.id]: event.target.value,
                                  }))
                                }
                                placeholder="Add a question for this visit"
                                className="min-w-[220px] flex-1 rounded-md border px-2 py-1 text-sm"
                              />
                              <button
                                type="button"
                                onClick={() => handleAddAppointmentQuestion(item.id)}
                                className="rounded-md border border-[#211d1a] bg-[#211d1a] px-2 py-1 text-xs text-[#f8f6f1] hover:bg-[#342d28]"
                              >
                                Save
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <button
                          onClick={() => {
                            setEditingAppointmentId(item.id);
                            setFormOpen("appointments", true);
                            setAppointmentForm({
                              title: item.title,
                              doctorName: item.doctor_name ?? "",
                              startsAt: toDateTimeInputValue(new Date(item.starts_at)),
                              status: item.status,
                              notes: item.notes ?? "",
                            });
                          }}
                          aria-label="Edit appointment"
                          title="Edit appointment"
                          className="rounded border px-2 py-1 text-slate-700"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleDelete("appointments", item.id)}
                          aria-label="Delete appointment"
                          title="Delete appointment"
                          className="rounded border px-2 py-1 text-red-700"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              </article>
            </section>
          )}

          {activeTab === "tests_scans" && (
            <section className="grid gap-4 lg:grid-cols-[340px_1fr]">
              <CollapsibleFormSection
                title="test/scan"
                isOpen={openFormsByTab.tests_scans || Boolean(editingTestScanId)}
                onToggle={() => setFormOpen("tests_scans", !openFormsByTab.tests_scans)}
              >
                <FormCard title={editingTestScanId ? "Edit test/scan" : "Add test/scan"}>
                  <form
                  onSubmit={async (event) => {
                    event.preventDefault();
                    if (!supabase || !user) return;
                    clearMessages();
                    const editingItem = editingTestScanId
                      ? testsScans.find((item) => item.id === editingTestScanId) ?? null
                      : null;
                    let requestPaths = editingTestScanId
                      ? testScanRequestPaths
                      : parseStoragePaths(editingItem?.image_path);
                    if (testScanFile.length > 0) {
                      const uploadedPaths = await uploadFilesToStorage(testScanFile, "tests-scans");
                      if (!uploadedPaths) return;
                      requestPaths = uploadedPaths;
                    }
                    let resultPaths = editingTestScanId
                      ? testScanResultPaths
                      : parseStoragePaths(editingItem?.result_image_path);
                    if (testScanResultFile.length > 0) {
                      const uploadedPaths = await uploadFilesToStorage(testScanResultFile, "tests-scans");
                      if (!uploadedPaths) return;
                      resultPaths = uploadedPaths;
                    }
                    let receiptPaths = editingTestScanId
                      ? testScanReceiptPaths
                      : parseStoragePaths(editingItem?.receipt_image_path);
                    if (testScanReceiptFile.length > 0) {
                      const uploadedPaths = await uploadFilesToStorage(testScanReceiptFile, "tests-scans");
                      if (!uploadedPaths) return;
                      receiptPaths = uploadedPaths;
                    }
                    const payload = {
                      owner_user_id: user.id,
                      appointment_id: testScanForm.appointmentId || null,
                      title: testScanForm.title,
                      test_type: testScanForm.testType || null,
                      due_on: testScanForm.dueOn ? new Date(testScanForm.dueOn).toISOString() : null,
                      status: testScanForm.status,
                      image_path: encodeStoragePaths(requestPaths),
                      result_image_path: encodeStoragePaths(resultPaths),
                      receipt_image_path: encodeStoragePaths(receiptPaths),
                      notes: testScanForm.notes || null,
                    };
                    const { error } = editingTestScanId
                      ? await supabase
                          .schema("bumplog")
                          .from("tests_scans")
                          .update(payload)
                          .eq("id", editingTestScanId)
                      : await supabase
                          .schema("bumplog")
                          .from("tests_scans")
                          .insert({ ...payload, created_by: user.id });
                    if (error) return setErrorMessage(error.message);
                    resetTestScanForm();
                    setStatusMessage(editingTestScanId ? "Test/scan updated." : "Test/scan added.");
                    await reloadFamilyData();
                  }}
                  className="space-y-2"
                >
                  <CustomSelect
                    value={testScanForm.appointmentId}
                    onChange={(event) =>
                      setTestScanForm((current) => ({ ...current, appointmentId: event.target.value }))
                    }
                  >
                    <option value="">Link to appointment (optional)</option>
                    {appointments.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.title} ({new Date(item.starts_at).toLocaleDateString()})
                      </option>
                    ))}
                  </CustomSelect>
                  <input
                    required
                    placeholder="Title"
                    value={testScanForm.title}
                    onChange={(event) =>
                      setTestScanForm((current) => ({ ...current, title: event.target.value }))
                    }
                    className="w-full rounded-md border px-3 py-2"
                  />
                  <input
                    placeholder="Type"
                    value={testScanForm.testType}
                    onChange={(event) =>
                      setTestScanForm((current) => ({ ...current, testType: event.target.value }))
                    }
                    className="w-full rounded-md border px-3 py-2"
                  />
                  <CustomDateTimeInput
                    type="datetime-local"
                    value={testScanForm.dueOn}
                    onChange={(event) =>
                      setTestScanForm((current) => ({ ...current, dueOn: event.target.value }))
                    }
                  />
                  <CustomSelect
                    value={testScanForm.status}
                    onChange={(event) =>
                      setTestScanForm((current) => ({
                        ...current,
                        status: event.target.value as TestScanStatus,
                      }))
                    }
                    className={testScanStatusToneClasses[testScanForm.status]}
                  >
                    <option value="scheduled">scheduled</option>
                    <option value="completed">completed</option>
                    <option value="cancelled">cancelled</option>
                    <option value="pending_report">pending_report</option>
                  </CustomSelect>
                  <textarea
                    placeholder="Notes"
                    value={testScanForm.notes}
                    onChange={(event) =>
                      setTestScanForm((current) => ({ ...current, notes: event.target.value }))
                    }
                    className="w-full rounded-md border px-3 py-2"
                  />
                  <p className="text-xs text-slate-500">Test/scan request file (image/pdf, optional)</p>
                  {editingTestScanId && testScanRequestPaths.length > 0 && (
                    <div className="mb-1 space-y-1">
                      {testScanRequestPaths.map((path) => (
                        <div key={`request-${path}`} className="flex items-center justify-between rounded-md border bg-white/70 px-2 py-1 text-xs">
                          <span className="truncate pr-2">{path.split("/").pop() ?? path}</span>
                          <button
                            type="button"
                            onClick={() =>
                              setTestScanRequestPaths((current) => current.filter((item) => item !== path))
                            }
                            className="rounded border px-1 py-0.5 text-red-700"
                          >
                            Remove
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                  <input
                    type="file"
                    accept="image/*,application/pdf"
                    multiple
                    onChange={(event) =>
                      setTestScanFile(Array.from(event.target.files ?? []))
                    }
                    className="w-full rounded-md border px-3 py-2"
                  />
                  <p className="text-xs text-slate-500">Test/scan result file (image/pdf, optional)</p>
                  {editingTestScanId && testScanResultPaths.length > 0 && (
                    <div className="mb-1 space-y-1">
                      {testScanResultPaths.map((path) => (
                        <div key={`result-${path}`} className="flex items-center justify-between rounded-md border bg-white/70 px-2 py-1 text-xs">
                          <span className="truncate pr-2">{path.split("/").pop() ?? path}</span>
                          <button
                            type="button"
                            onClick={() =>
                              setTestScanResultPaths((current) => current.filter((item) => item !== path))
                            }
                            className="rounded border px-1 py-0.5 text-red-700"
                          >
                            Remove
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                  <input
                    type="file"
                    accept="image/*,application/pdf"
                    multiple
                    onChange={(event) =>
                      setTestScanResultFile(Array.from(event.target.files ?? []))
                    }
                    className="w-full rounded-md border px-3 py-2"
                  />
                  <p className="text-xs text-slate-500">Test/scan receipt file (image/pdf, optional)</p>
                  {editingTestScanId && testScanReceiptPaths.length > 0 && (
                    <div className="mb-1 space-y-1">
                      {testScanReceiptPaths.map((path) => (
                        <div key={`receipt-${path}`} className="flex items-center justify-between rounded-md border bg-white/70 px-2 py-1 text-xs">
                          <span className="truncate pr-2">{path.split("/").pop() ?? path}</span>
                          <button
                            type="button"
                            onClick={() =>
                              setTestScanReceiptPaths((current) => current.filter((item) => item !== path))
                            }
                            className="rounded border px-1 py-0.5 text-red-700"
                          >
                            Remove
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                  <input
                    type="file"
                    accept="image/*,application/pdf"
                    multiple
                    onChange={(event) =>
                      setTestScanReceiptFile(Array.from(event.target.files ?? []))
                    }
                    className="w-full rounded-md border px-3 py-2"
                  />
                  <button type="submit" className="rounded-md border border-[#211d1a] bg-[#211d1a] px-4 py-2 text-[#f8f6f1] hover:bg-[#342d28]">
                    {editingTestScanId ? "Update" : "Save"}
                  </button>
                  {editingTestScanId && (
                    <button
                      type="button"
                      onClick={resetTestScanForm}
                      className="ml-2 rounded-md border px-4 py-2"
                    >
                      Cancel
                    </button>
                  )}
                  </form>
                </FormCard>
              </CollapsibleFormSection>
              <ListCard
                title="Tests & scans"
                items={testsScans.map((item) => ({
                  id: item.id,
                  title: item.title,
                  statusLabel: item.status,
                  statusClassName: testScanStatusToneClasses[item.status],
                  subtitle: `${item.due_on ? `due ${new Date(item.due_on).toLocaleString()}` : ""}${item.test_type ? `${item.due_on ? " • " : ""}${item.test_type}` : ""}${item.appointment_id ? `${item.due_on || item.test_type ? " • " : ""}${appointmentTitleById.get(item.appointment_id) ?? "Linked appointment"}` : ""}` || "No schedule details",
                  links: [
                    ...(testScanSignedUrls[item.id]?.map((url, index) => ({
                      url,
                      label: `Request ${index + 1}`,
                    })) ?? []),
                    ...(testScanResultSignedUrls[item.id]?.map((url, index) => ({
                      url,
                      label: `Result ${index + 1}`,
                    })) ?? []),
                    ...(testScanReceiptSignedUrls[item.id]?.map((url, index) => ({
                      url,
                      label: `Receipt ${index + 1}`,
                    })) ?? []),
                  ],
                }))}
                onEdit={(id) => {
                  const record = testsScans.find((item) => item.id === id);
                  if (!record) return;
                  setEditingTestScanId(id);
                  setFormOpen("tests_scans", true);
                  setTestScanForm({
                    appointmentId: record.appointment_id ?? "",
                    title: record.title,
                    testType: record.test_type ?? "",
                    dueOn: record.due_on ? toDateTimeInputValue(new Date(record.due_on)) : "",
                    status: record.status,
                    notes: record.notes ?? "",
                  });
                  setTestScanFile([]);
                  setTestScanResultFile([]);
                  setTestScanReceiptFile([]);
                  setTestScanRequestPaths(parseStoragePaths(record.image_path));
                  setTestScanResultPaths(parseStoragePaths(record.result_image_path));
                  setTestScanReceiptPaths(parseStoragePaths(record.receipt_image_path));
                }}
                onDelete={(id) => handleDelete("tests_scans", id)}
              />
            </section>
          )}

          {activeTab === "prescriptions" && (
            <section className="grid gap-4 lg:grid-cols-[340px_1fr]">
              <CollapsibleFormSection
                title="prescription file"
                isOpen={openFormsByTab.prescriptions || Boolean(editingPrescriptionId)}
                onToggle={() => setFormOpen("prescriptions", !openFormsByTab.prescriptions)}
              >
                <FormCard title={editingPrescriptionId ? "Edit prescription file" : "Add prescription file"}>
                  <form
                  onSubmit={async (event) => {
                    event.preventDefault();
                    if (!supabase || !user) return;
                    clearMessages();
                    if (editingPrescriptionId) {
                      const editingItem = prescriptions.find((item) => item.id === editingPrescriptionId) ?? null;
                      if (!editingItem) {
                        setErrorMessage("Prescription not found.");
                        return;
                      }

                      let nextImagePath = editingItem.image_path;
                      let nextMedicineName = editingItem.medicine_name ?? "Prescription file";
                      if (prescriptionFiles.length > 0) {
                        const uploadedPaths = await uploadFilesToStorage([prescriptionFiles[0]], "prescriptions");
                        if (!uploadedPaths) return;
                        nextImagePath = uploadedPaths[0];
                        nextMedicineName =
                          prescriptionFiles[0]?.name ||
                          uploadedPaths[0].split("/").filter(Boolean).pop() ||
                          "Prescription file";
                      }

                      const { error } = await supabase
                        .schema("bumplog")
                        .from("prescriptions")
                        .update({
                          appointment_id: prescriptionForm.appointmentId,
                          instructions: prescriptionForm.instructions || null,
                          prescribed_at: prescriptionForm.prescribedAt
                            ? new Date(prescriptionForm.prescribedAt).toISOString()
                            : null,
                          image_path: nextImagePath,
                          medicine_name: nextMedicineName,
                        })
                        .eq("id", editingPrescriptionId);
                      if (error) return setErrorMessage(error.message);
                    } else {
                      if (prescriptionFiles.length === 0) {
                        setErrorMessage("Please select one or more prescription files.");
                        return;
                      }
                      const uploadedPaths = await uploadFilesToStorage(prescriptionFiles, "prescriptions");
                      if (!uploadedPaths) return;
                      const payloadRows = uploadedPaths.map((imagePath, index) => {
                        const sourceFile = prescriptionFiles[index];
                        const derivedName =
                          sourceFile?.name || imagePath.split("/").filter(Boolean).pop() || "Prescription file";
                        return {
                          owner_user_id: user.id,
                          medicine_name: derivedName,
                          image_path: imagePath,
                          appointment_id: prescriptionForm.appointmentId,
                          instructions: prescriptionForm.instructions || null,
                          prescribed_at: prescriptionForm.prescribedAt
                            ? new Date(prescriptionForm.prescribedAt).toISOString()
                            : null,
                          created_by: user.id,
                        };
                      });
                      const { error } = await supabase.schema("bumplog").from("prescriptions").insert(payloadRows);
                      if (error) return setErrorMessage(error.message);
                      setStatusMessage(`${payloadRows.length} prescription file(s) added.`);
                    }
                    setPrescriptionForm({
                      appointmentId: "",
                      instructions: "",
                      prescribedAt: getLocalDateTimeNow(),
                    });
                    setEditingPrescriptionId(null);
                    setPrescriptionFiles([]);
                    if (editingPrescriptionId) {
                      setStatusMessage("Prescription updated.");
                    }
                    await reloadFamilyData();
                  }}
                  className="space-y-2"
                >
                  <CustomSelect
                    required
                    value={prescriptionForm.appointmentId}
                    onChange={(event) =>
                      setPrescriptionForm((current) => ({
                        ...current,
                        appointmentId: event.target.value,
                      }))
                    }
                  >
                    <option value="">Select appointment</option>
                    {appointments.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.title} ({new Date(item.starts_at).toLocaleDateString()})
                      </option>
                    ))}
                  </CustomSelect>
                  <CustomDateTimeInput
                    type="datetime-local"
                    required
                    value={prescriptionForm.prescribedAt}
                    onChange={(event) =>
                      setPrescriptionForm((current) => ({
                        ...current,
                        prescribedAt: event.target.value,
                      }))
                    }
                  />
                  <input
                    required={!editingPrescriptionId}
                    type="file"
                    accept="image/*,application/pdf"
                    multiple
                    onChange={(event) =>
                      setPrescriptionFiles(Array.from(event.target.files ?? []))
                    }
                    className="w-full rounded-md border px-3 py-2"
                  />
                  <textarea
                    placeholder="Notes (optional)"
                    value={prescriptionForm.instructions}
                    onChange={(event) =>
                      setPrescriptionForm((current) => ({
                        ...current,
                        instructions: event.target.value,
                      }))
                    }
                    className="w-full rounded-md border px-3 py-2"
                  />
                  <button type="submit" className="rounded-md border border-[#211d1a] bg-[#211d1a] px-4 py-2 text-[#f8f6f1] hover:bg-[#342d28]">
                    {editingPrescriptionId ? "Update" : "Save"}
                  </button>
                  {editingPrescriptionId && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingPrescriptionId(null);
                        setPrescriptionForm({
                          appointmentId: "",
                          instructions: "",
                          prescribedAt: getLocalDateTimeNow(),
                        });
                        setPrescriptionFiles([]);
                      }}
                      className="ml-2 rounded-md border px-4 py-2"
                    >
                      Cancel
                    </button>
                  )}
                  </form>
                </FormCard>
              </CollapsibleFormSection>
              <ListCard
                title="Prescriptions"
                items={prescriptions.map((item) => ({
                  id: item.id,
                  title: item.medicine_name ?? "Prescription file",
                  subtitle: `${item.prescribed_at ? new Date(item.prescribed_at).toLocaleString() : "No date/time"} • ${parseStoragePaths(item.image_path).length} file(s) • ${
                    item.appointment_id
                      ? appointmentTitleById.get(item.appointment_id) ?? "Linked appointment"
                      : "No appointment"
                  }`,
                  links: (prescriptionSignedUrls[item.id] ?? []).map((url, index) => ({
                    url,
                    label: `View file ${index + 1}`,
                  })),
                }))}
                onEdit={(id) => {
                  const record = prescriptions.find((item) => item.id === id);
                  if (!record) return;
                  setEditingPrescriptionId(id);
                  setFormOpen("prescriptions", true);
                  setPrescriptionForm({
                    appointmentId: record.appointment_id ?? "",
                    instructions: record.instructions ?? "",
                    prescribedAt: record.prescribed_at
                      ? toDateTimeInputValue(new Date(record.prescribed_at))
                      : getLocalDateTimeNow(),
                  });
                  setPrescriptionFiles([]);
                }}
                onDelete={(id) => handleDelete("prescriptions", id)}
              />
            </section>
          )}

          {activeTab === "documents" && (
            <section className="grid gap-4 lg:grid-cols-[340px_1fr]">
              <CollapsibleFormSection
                title="document"
                isOpen={openFormsByTab.documents}
                onToggle={() => setFormOpen("documents", !openFormsByTab.documents)}
              >
                <FormCard title="Add document metadata">
                  <form
                  onSubmit={async (event) => {
                    event.preventDefault();
                    if (!supabase || !user) return;
                    clearMessages();
                    if (documentFiles.length === 0) {
                      setErrorMessage("Please select one or more document files.");
                      return;
                    }
                    const uploadedPaths = await uploadFilesToStorage(documentFiles, "documents");
                    if (!uploadedPaths) return;
                    const payloadRows = uploadedPaths.map((storagePath, index) => ({
                      owner_user_id: user.id,
                      title: documentFiles.length > 1
                        ? `${documentForm.title} (${index + 1})`
                        : documentForm.title,
                      category: documentForm.category,
                      storage_path: storagePath,
                      linked_type: documentForm.linkedType,
                      linked_id: documentForm.linkedId || null,
                      uploaded_by: user.id,
                    }));
                    const { error } = await supabase.schema("bumplog").from("documents").insert(payloadRows);
                    if (error) return setErrorMessage(error.message);
                    setDocumentForm({
                      title: "",
                      category: "",
                      linkedType: "none",
                      linkedId: "",
                    });
                    setDocumentFiles([]);
                    setStatusMessage(`${payloadRows.length} document(s) added.`);
                    await reloadFamilyData();
                  }}
                  className="space-y-2"
                >
                  <input
                    required
                    placeholder="Title"
                    value={documentForm.title}
                    onChange={(event) =>
                      setDocumentForm((current) => ({ ...current, title: event.target.value }))
                    }
                    className="w-full rounded-md border px-3 py-2"
                  />
                  <input
                    required
                    placeholder="Category (report, bill, etc.)"
                    value={documentForm.category}
                    onChange={(event) =>
                      setDocumentForm((current) => ({ ...current, category: event.target.value }))
                    }
                    className="w-full rounded-md border px-3 py-2"
                  />
                  <input
                    required
                    type="file"
                    accept="image/*,application/pdf"
                    multiple
                    onChange={(event) =>
                      setDocumentFiles(Array.from(event.target.files ?? []))
                    }
                    className="w-full rounded-md border px-3 py-2"
                  />
                  <CustomSelect
                    value={documentForm.linkedType}
                    onChange={(event) =>
                      setDocumentForm((current) => ({
                        ...current,
                        linkedType: event.target.value as LinkedRecordType,
                      }))
                    }
                  >
                    {linkedTypes.map((option) => (
                      <option key={option} value={option}>
                        {option}
                      </option>
                    ))}
                  </CustomSelect>
                  <input
                    placeholder="Linked record id (optional)"
                    value={documentForm.linkedId}
                    onChange={(event) =>
                      setDocumentForm((current) => ({ ...current, linkedId: event.target.value }))
                    }
                    className="w-full rounded-md border px-3 py-2"
                  />
                  <button type="submit" className="rounded-md border border-[#211d1a] bg-[#211d1a] px-4 py-2 text-[#f8f6f1] hover:bg-[#342d28]">
                    Save
                  </button>
                  </form>
                </FormCard>
              </CollapsibleFormSection>
              <ListCard
                title="Documents"
                items={documents.map((item) => ({
                  id: item.id,
                  title: item.title,
                  subtitle: `${item.category} • ${parseStoragePaths(item.storage_path).length} file(s)`,
                  links: (documentSignedUrls[item.id] ?? []).map((url, index) => ({
                    url,
                    label: `Open file ${index + 1}`,
                  })),
                }))}
                onDelete={(id) => handleDelete("documents", id)}
              />
            </section>
          )}

          {activeTab === "timeline" && (
            <section>
              <TimelineView items={autoTimelineItems} />
            </section>
          )}

          {activeTab === "notes" && (
            <section className="grid gap-4 lg:grid-cols-[340px_1fr]">
              <CollapsibleFormSection
                title="note"
                isOpen={openFormsByTab.notes}
                onToggle={() => setFormOpen("notes", !openFormsByTab.notes)}
              >
                <FormCard title="Add note/symptom">
                  <form
                  onSubmit={async (event) => {
                    event.preventDefault();
                    if (!supabase || !user) return;
                    clearMessages();
                    const { error } = await supabase.schema("bumplog").from("notes").insert({
                      owner_user_id: user.id,
                      note_date: noteForm.noteDate,
                      symptoms: noteForm.symptoms || null,
                      note: noteForm.note,
                      created_by: user.id,
                    });
                    if (error) return setErrorMessage(error.message);
                    setNoteForm({
                      noteDate: getLocalToday(),
                      symptoms: "",
                      note: "",
                    });
                    setStatusMessage("Note added.");
                    await reloadFamilyData();
                  }}
                  className="space-y-2"
                >
                  <CustomDateTimeInput
                    type="date"
                    required
                    value={noteForm.noteDate}
                    onChange={(event) =>
                      setNoteForm((current) => ({ ...current, noteDate: event.target.value }))
                    }
                  />
                  <input
                    placeholder="Symptoms"
                    value={noteForm.symptoms}
                    onChange={(event) =>
                      setNoteForm((current) => ({ ...current, symptoms: event.target.value }))
                    }
                    className="w-full rounded-md border px-3 py-2"
                  />
                  <textarea
                    required
                    placeholder="Note"
                    value={noteForm.note}
                    onChange={(event) =>
                      setNoteForm((current) => ({ ...current, note: event.target.value }))
                    }
                    className="w-full rounded-md border px-3 py-2"
                  />
                  <button type="submit" className="rounded-md border border-[#211d1a] bg-[#211d1a] px-4 py-2 text-[#f8f6f1] hover:bg-[#342d28]">
                    Save
                  </button>
                  </form>
                </FormCard>
              </CollapsibleFormSection>
              <ListCard
                title="Notes"
                items={notes.map((item) => ({
                  id: item.id,
                  title: item.note_date,
                  subtitle: `${item.symptoms ?? "No symptoms"} • ${item.note}`,
                }))}
                onDelete={(id) => handleDelete("notes", id)}
              />
            </section>
          )}

          {activeTab === "expenses" && (
            <section className="grid gap-4 lg:grid-cols-[340px_1fr]">
              <CollapsibleFormSection
                title="expense"
                isOpen={openFormsByTab.expenses}
                onToggle={() => setFormOpen("expenses", !openFormsByTab.expenses)}
              >
                <FormCard title="Add expense">
                  <form
                  onSubmit={async (event) => {
                    event.preventDefault();
                    if (!supabase || !user) return;
                    clearMessages();
                    if (expenseForm.linkedType !== "none" && !expenseForm.linkedId) {
                      setErrorMessage("Select an appointment or test/scan to link this expense.");
                      return;
                    }
                    const { error } = await supabase.schema("bumplog").from("expenses").insert({
                      owner_user_id: user.id,
                      spent_on: new Date(expenseForm.spentOn).toISOString(),
                      amount: Number(expenseForm.amount),
                      currency: "INR",
                      category: expenseForm.category,
                      note: expenseForm.note || null,
                      linked_type: expenseForm.linkedType,
                      linked_id: expenseForm.linkedType === "none" ? null : expenseForm.linkedId,
                      created_by: user.id,
                    });
                    if (error) return setErrorMessage(error.message);
                    setExpenseForm({
                      spentOn: getLocalDateTimeNow(),
                      amount: "",
                      category: "consultation",
                      note: "",
                      linkedType: "none",
                      linkedId: "",
                    });
                    setStatusMessage("Expense added.");
                    await reloadFamilyData();
                  }}
                  className="space-y-2"
                >
                  <CustomDateTimeInput
                    type="datetime-local"
                    required
                    value={expenseForm.spentOn}
                    onChange={(event) =>
                      setExpenseForm((current) => ({ ...current, spentOn: event.target.value }))
                    }
                  />
                  <input
                    required
                    type="number"
                    step="0.01"
                    min="0.01"
                    placeholder="Amount"
                    value={expenseForm.amount}
                    onChange={(event) =>
                      setExpenseForm((current) => ({ ...current, amount: event.target.value }))
                    }
                    className="w-full rounded-md border px-3 py-2"
                  />
                  <CustomSelect
                    value={expenseForm.category}
                    onChange={(event) =>
                      setExpenseForm((current) => ({
                        ...current,
                        category: event.target.value as ExpenseCategory,
                      }))
                    }
                  >
                    {expenseCategories.map((category) => (
                      <option key={category} value={category}>
                        {category}
                      </option>
                    ))}
                  </CustomSelect>
                  <textarea
                    placeholder="Note"
                    value={expenseForm.note}
                    onChange={(event) =>
                      setExpenseForm((current) => ({ ...current, note: event.target.value }))
                    }
                    className="w-full rounded-md border px-3 py-2"
                  />
                  <CustomSelect
                    value={expenseForm.linkedType}
                    onChange={(event) =>
                      setExpenseForm((current) => ({
                        ...current,
                        linkedType: event.target.value as ExpenseLinkedType,
                        linkedId: "",
                      }))
                    }
                  >
                    {expenseLinkedTypes.map((option) => (
                      <option key={option} value={option}>
                        {option}
                      </option>
                    ))}
                  </CustomSelect>
                  {expenseForm.linkedType === "appointment" && (
                    <CustomSelect
                      required
                      value={expenseForm.linkedId}
                      onChange={(event) =>
                        setExpenseForm((current) => ({ ...current, linkedId: event.target.value }))
                      }
                    >
                      <option value="">Select appointment</option>
                      {appointments.map((item) => (
                        <option key={item.id} value={item.id}>
                          {item.title} ({new Date(item.starts_at).toLocaleDateString()})
                        </option>
                      ))}
                    </CustomSelect>
                  )}
                  {expenseForm.linkedType === "test_scan" && (
                    <CustomSelect
                      required
                      value={expenseForm.linkedId}
                      onChange={(event) =>
                        setExpenseForm((current) => ({ ...current, linkedId: event.target.value }))
                      }
                    >
                      <option value="">Select test/scan</option>
                      {testsScans.map((item) => (
                        <option key={item.id} value={item.id}>
                          {item.title}
                          {item.due_on ? ` (${item.due_on})` : ""}
                        </option>
                      ))}
                    </CustomSelect>
                  )}
                  <button type="submit" className="rounded-md border border-[#211d1a] bg-[#211d1a] px-4 py-2 text-[#f8f6f1] hover:bg-[#342d28]">
                    Save
                  </button>
                  </form>
                </FormCard>
              </CollapsibleFormSection>
              <ListCard
                title="Expenses"
                items={expenses.map((item) => ({
                  id: item.id,
                  title: `₹${Number(item.amount).toFixed(2)} • ${item.category}`,
                  subtitle: `${new Date(item.spent_on).toLocaleString()}${item.note ? ` • ${item.note}` : ""}`,
                }))}
                onDelete={(id) => handleDelete("expenses", id)}
              />
            </section>
          )}
          </div>
        </div>

        <nav className="fixed inset-x-0 bottom-0 z-30 border-t bg-white/95 px-2 py-2 backdrop-blur lg:hidden">
          {isMobileMenuOpen && (
            <div className="absolute inset-x-0 bottom-full border-t border-x bg-white p-2 shadow-lg">
              <div className="grid grid-cols-2 gap-2">
                {tabs
                  .filter((tab) => !mobilePrimaryTabs.includes(tab))
                  .map((tab) => {
                    const Icon = tabMeta[tab].icon;
                    return (
                      <button
                        key={`mobile-more-${tab}`}
                        onClick={() => {
                          setActiveTab(tab);
                          setIsMobileMenuOpen(false);
                        }}
                        className={`rounded-md px-2 py-2 text-xs ${
                          activeTab === tab
                          ? "border border-[#3a322d] bg-[#211d1a] text-[#f5efe6]"
                          : "border border-[#d7d0c3] bg-[#fbf8f2] text-slate-700"
                        }`}
                      >
                        <span className="flex items-center justify-center gap-1">
                          <Icon className="h-3.5 w-3.5" />
                          {tabMeta[tab].label}
                        </span>
                      </button>
                    );
                  })}
              </div>
              <button
                onClick={handleSignOut}
                className="mt-2 flex w-full items-center justify-center gap-2 rounded-md border border-[#3a322d] bg-[#211d1a] px-3 py-2 text-sm text-[#f5efe6]"
              >
                <LogOut className="h-4 w-4" />
                Sign out
              </button>
            </div>
          )}
          <div className="mx-auto grid max-w-7xl grid-cols-5 gap-1">
            {mobilePrimaryTabs.map((tab) => {
              const Icon = tabMeta[tab].icon;
              return (
                <button
                  key={`mobile-${tab}`}
                  onClick={() => {
                    setActiveTab(tab);
                    setIsMobileMenuOpen(false);
                  }}
                  aria-label={tabMeta[tab].label}
                  title={tabMeta[tab].label}
                  className={`rounded-md px-2 py-2 ${
                    activeTab === tab
                      ? "border border-[#3a322d] bg-[#211d1a] text-[#f5efe6]"
                      : "border border-[#d7d0c3] bg-[#fbf8f2] text-slate-700"
                  }`}
                >
                  <span className="flex items-center justify-center">
                    <Icon className="h-4 w-4" />
                  </span>
                </button>
              );
            })}
            <button
              onClick={() => setIsMobileMenuOpen((current) => !current)}
              aria-label="More"
              title="More"
              className={`rounded-md px-2 py-2 ${
                isMobileMenuOpen || !mobilePrimaryTabs.includes(activeTab)
                  ? "border border-[#3a322d] bg-[#211d1a] text-[#f5efe6]"
                  : "border border-[#d7d0c3] bg-[#fbf8f2] text-slate-700"
              }`}
            >
              <span className="flex items-center justify-center">
                <Menu className="h-4 w-4" />
              </span>
            </button>
          </div>
        </nav>
      </>
    </main>
  );
}

function BackgroundGraphics() {
  return (
    <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
      <div className="absolute inset-0 bg-[#f5f1e9]" />
      <div className="absolute left-[8%] top-[16%] h-[54vh] w-[54vh] rounded-full border border-[#e1d8cb]" />
      <div className="absolute right-[5%] top-[44%] h-[40vh] w-[40vh] rounded-full border border-[#e6ded2]" />
    </div>
  );
}

function DashboardCard({ title, value }: { title: string; value: string | number }) {
  const styles: Record<string, { icon: LucideIcon; iconTone: string }> = {
    Appointments: { icon: CalendarDays, iconTone: "text-[#211d1a] bg-[#f1ece2]" },
    "Tests & scans": { icon: FlaskConical, iconTone: "text-[#211d1a] bg-[#f1ece2]" },
    Prescriptions: { icon: Pill, iconTone: "text-[#211d1a] bg-[#f1ece2]" },
    Documents: { icon: FileText, iconTone: "text-[#211d1a] bg-[#f1ece2]" },
    Notes: { icon: NotebookPen, iconTone: "text-[#211d1a] bg-[#f1ece2]" },
    "Expenses this month": { icon: Wallet, iconTone: "text-[#211d1a] bg-[#f1ece2]" },
  };
  const style = styles[title] ?? { icon: LayoutDashboard, iconTone: "text-[#211d1a] bg-[#f1ece2]" };
  const Icon = style.icon;

  return (
    <article className="rounded-2xl border border-[#d7d0c3] bg-[#fbf8f2] p-4 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <h3 className="text-sm font-medium text-slate-600">{title}</h3>
        <span className={`rounded-xl p-2 ${style.iconTone}`}>
          <Icon className="h-4 w-4" />
        </span>
      </div>
      <p className="mt-4 text-2xl font-semibold text-slate-800">{value}</p>
    </article>
  );
}

function CollapsibleFormSection({
  title,
  isOpen,
  onToggle,
  children,
}: {
  title: string;
  isOpen: boolean;
  onToggle: () => void;
  children: ReactNode;
}) {
  return (
    <section className="space-y-2">
      <button
        type="button"
        onClick={onToggle}
        className="inline-flex items-center gap-1 rounded-xl border border-[#d7d0c3] bg-[#fbf8f2] px-3 py-2 text-sm text-slate-700 hover:bg-[#f1ece2]"
      >
        {isOpen ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
        {isOpen ? `Hide ${title}` : `Add ${title}`}
      </button>
      {isOpen && children}
    </section>
  );
}

function FormCard({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <article className="rounded-2xl border border-[#d7d0c3] bg-[#fbf8f2] p-4 shadow-sm">
      <h3 className="mb-3 text-lg font-semibold text-slate-700">{title}</h3>
      {children}
    </article>
  );
}

function ListCard({
  title,
  items,
  onEdit,
  onDelete,
}: {
  title: string;
  items: Array<{
    id: string;
    title: string;
    subtitle: string;
    statusLabel?: string;
    statusClassName?: string;
    linkUrl?: string;
    linkLabel?: string;
    secondaryLinkUrl?: string;
    secondaryLinkLabel?: string;
    links?: Array<{ url: string; label: string }>;
  }>;
  onEdit?: (id: string) => void;
  onDelete?: (id: string) => void;
}) {
  return (
    <article className="rounded-2xl border border-[#d7d0c3] bg-[#fbf8f2] p-4 shadow-sm">
      <h3 className="mb-3 text-lg font-semibold text-slate-700">{title}</h3>
      <ul className="space-y-2">
        {items.length === 0 && <li className="text-sm text-slate-500">No records yet.</li>}
        {items.map((item) => (
          <li key={item.id} className="flex items-start justify-between gap-3 rounded-xl border border-[#d7d0c3] bg-[#f1ece2]/70 p-3">
            <div>
              <p className="font-medium">{item.title}</p>
              {item.statusLabel && (
                <p className="mt-1">
                  <span
                    className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium ${item.statusClassName ?? "border-slate-200 bg-slate-50 text-slate-700"}`}
                  >
                    {item.statusLabel}
                  </span>
                </p>
              )}
              <p className="text-sm text-slate-600">{item.subtitle}</p>
              {item.linkUrl && (
                <a
                  href={item.linkUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-1 inline-block text-xs text-[#2f564d] underline"
                >
                  {item.linkLabel ?? "Open"}
                </a>
              )}
              {item.secondaryLinkUrl && (
                <a
                  href={item.secondaryLinkUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-1 ml-3 inline-block text-xs text-[#2f564d] underline"
                >
                  {item.secondaryLinkLabel ?? "Open"}
                </a>
              )}
              {item.links && item.links.length > 0 && (
                <div className="mt-1 flex flex-wrap gap-2">
                  {item.links.map((link, index) => (
                    <a
                      key={`${item.id}-link-${index}`}
                      href={link.url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-block text-xs text-[#2f564d] underline"
                    >
                      {link.label}
                    </a>
                  ))}
                </div>
              )}
            </div>
            {(onEdit || onDelete) && (
              <div className="flex gap-2">
                {onEdit && (
                  <button
                    onClick={() => onEdit(item.id)}
                    aria-label={`Edit ${item.title}`}
                    title="Edit"
                    className="rounded border px-2 py-1 text-slate-700"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                )}
                {onDelete && (
                  <button
                    onClick={() => onDelete(item.id)}
                    aria-label={`Delete ${item.title}`}
                    title="Delete"
                    className="rounded border px-2 py-1 text-red-700"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
            )}
          </li>
        ))}
      </ul>
    </article>
  );
}
