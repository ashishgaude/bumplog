"use client";

import type { User } from "@supabase/supabase-js";
import type { FormEvent, ReactNode } from "react";
import { useEffect, useMemo, useState } from "react";
import { isSupabaseConfigured, supabase } from "../lib/supabase";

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
};

type Prescription = {
  id: string;
  medicine_name: string | null;
  image_path: string | null;
  appointment_id: string | null;
  instructions: string | null;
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

type AppUser = {
  user_id: string;
  username: string;
  is_active: boolean;
};
type AutoTimelineItem = {
  id: string;
  title: string;
  subtitle: string;
  date: string;
};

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
const usernameDomain = import.meta.env.VITE_AUTH_USERNAME_DOMAIN ?? "bumplog.local";
const storageBucket = import.meta.env.VITE_SUPABASE_STORAGE_BUCKET ?? "bumplog-files";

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

function emailToUsername(email: string | null | undefined) {
  if (!email) return "";
  const suffix = `@${usernameDomain}`;
  if (email.endsWith(suffix)) {
    return email.slice(0, -suffix.length);
  }
  return email;
}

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

  const [activeTab, setActiveTab] = useState<Tab>("dashboard");
  const [loadingData, setLoadingData] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string>("");
  const [errorMessage, setErrorMessage] = useState<string>("");
  const [editingAppointmentId, setEditingAppointmentId] = useState<string | null>(null);
  const [editingTestScanId, setEditingTestScanId] = useState<string | null>(null);
  const [testScanSignedUrls, setTestScanSignedUrls] = useState<Record<string, string>>({});
  const [testScanResultSignedUrls, setTestScanResultSignedUrls] = useState<Record<string, string>>({});
  const [prescriptionSignedUrls, setPrescriptionSignedUrls] = useState<Record<string, string>>({});
  const [documentSignedUrls, setDocumentSignedUrls] = useState<Record<string, string>>({});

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
  const [testScanFile, setTestScanFile] = useState<File | null>(null);
  const [testScanResultFile, setTestScanResultFile] = useState<File | null>(null);
  const [prescriptionForm, setPrescriptionForm] = useState({
    appointmentId: "",
    instructions: "",
  });
  const [prescriptionFile, setPrescriptionFile] = useState<File | null>(null);
  const [documentForm, setDocumentForm] = useState({
    title: "",
    category: "",
    linkedType: "none" as LinkedRecordType,
    linkedId: "",
  });
  const [documentFile, setDocumentFile] = useState<File | null>(null);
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
      ] = await Promise.all([
        db
          .from("appointments")
          .select("id, title, doctor_name, starts_at, status, notes")
          .eq("owner_user_id", user.id)
          .order("starts_at", { ascending: true }),
        db
          .from("tests_scans")
          .select("id, title, test_type, due_on, status, notes, appointment_id, image_path, result_image_path")
          .eq("owner_user_id", user.id)
          .order("due_on", { ascending: true }),
        db
          .from("prescriptions")
          .select("id, medicine_name, image_path, appointment_id, instructions")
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
      ]);

      const error =
        appointmentsRes.error ??
        testsScansRes.error ??
        prescriptionsRes.error ??
        documentsRes.error ??
        notesRes.error ??
        expensesRes.error;

      if (error) {
        setErrorMessage(error.message);
      } else {
        setAppointments((appointmentsRes.data ?? []) as Appointment[]);
        setTestsScans((testsScansRes.data ?? []) as TestScan[]);
        setPrescriptions((prescriptionsRes.data ?? []) as Prescription[]);
        setDocuments((documentsRes.data ?? []) as DocumentItem[]);
        setNotes((notesRes.data ?? []) as NoteItem[]);
        setExpenses((expensesRes.data ?? []) as Expense[]);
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

  const autoTimelineItems = useMemo<AutoTimelineItem[]>(() => {
    const items: AutoTimelineItem[] = [];

    appointments.forEach((item) => {
      items.push({
        id: `appointment-${item.id}`,
        title: `Appointment: ${item.title}`,
        subtitle: `${item.status}${item.doctor_name ? ` • Dr. ${item.doctor_name}` : ""}`,
        date: item.starts_at,
      });
    });

    testsScans.forEach((item) => {
      if (!item.due_on) return;
      items.push({
        id: `test-scan-${item.id}`,
        title: `Test/Scan: ${item.title}`,
        subtitle: item.status,
        date: item.due_on,
      });
    });

    prescriptions.forEach((item) => {
      const appointment = appointments.find((appt) => appt.id === item.appointment_id);
      if (!appointment) return;
      items.push({
        id: `prescription-${item.id}`,
        title: `Prescription uploaded`,
        subtitle: appointment.title,
        date: appointment.starts_at,
      });
    });

    documents.forEach((item) => {
      items.push({
        id: `document-${item.id}`,
        title: `Document: ${item.title}`,
        subtitle: item.category,
        date: item.created_at,
      });
    });

    notes.forEach((item) => {
      items.push({
        id: `note-${item.id}`,
        title: "Symptom note",
        subtitle: item.note,
        date: item.note_date,
      });
    });

    expenses.forEach((item) => {
      items.push({
        id: `expense-${item.id}`,
        title: `Expense: ₹${Number(item.amount).toFixed(2)}`,
        subtitle: item.category,
        date: item.spent_on,
      });
    });

    return items.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [appointments, testsScans, prescriptions, documents, notes, expenses]);

  const clearMessages = () => {
    setStatusMessage("");
    setErrorMessage("");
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
    setTestScanFile(null);
    setTestScanResultFile(null);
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

  const extractStorageObjectPath = (value: string | null | undefined): string | null => {
    if (!value) return null;
    if (!value.startsWith("http://") && !value.startsWith("https://")) return value;
    const marker = `${storageBucket}/`;
    const index = value.indexOf(marker);
    if (index === -1) return null;
    return decodeURIComponent(value.slice(index + marker.length));
  };

  useEffect(() => {
    const client = supabase;
    if (!client || !hasAppAccess) return;

    const resolveSignedUrls = async () => {
      const testScanEntries = await Promise.all(
        testsScans.map(async (item) => {
          const objectPath = extractStorageObjectPath(item.image_path);
          if (!objectPath) return [item.id, ""] as const;
          const { data, error } = await client.storage
            .from(storageBucket)
            .createSignedUrl(objectPath, 60 * 60);
          if (error || !data?.signedUrl) return [item.id, ""] as const;
          return [item.id, data.signedUrl] as const;
        }),
      );

      const testScanResultEntries = await Promise.all(
        testsScans.map(async (item) => {
          const objectPath = extractStorageObjectPath(item.result_image_path);
          if (!objectPath) return [item.id, ""] as const;
          const { data, error } = await client.storage
            .from(storageBucket)
            .createSignedUrl(objectPath, 60 * 60);
          if (error || !data?.signedUrl) return [item.id, ""] as const;
          return [item.id, data.signedUrl] as const;
        }),
      );

      const prescriptionEntries = await Promise.all(
        prescriptions.map(async (item) => {
          const objectPath = extractStorageObjectPath(item.image_path);
          if (!objectPath) return [item.id, ""] as const;
          const { data, error } = await client.storage
            .from(storageBucket)
            .createSignedUrl(objectPath, 60 * 60);
          if (error || !data?.signedUrl) return [item.id, ""] as const;
          return [item.id, data.signedUrl] as const;
        }),
      );

      const documentEntries = await Promise.all(
        documents.map(async (item) => {
          const objectPath = extractStorageObjectPath(item.storage_path);
          if (!objectPath) return [item.id, ""] as const;
          const { data, error } = await client.storage
            .from(storageBucket)
            .createSignedUrl(objectPath, 60 * 60);
          if (error || !data?.signedUrl) return [item.id, ""] as const;
          return [item.id, data.signedUrl] as const;
        }),
      );

      setTestScanSignedUrls(Object.fromEntries(testScanEntries.filter((entry) => entry[1])));
      setTestScanResultSignedUrls(
        Object.fromEntries(testScanResultEntries.filter((entry) => entry[1])),
      );
      setPrescriptionSignedUrls(
        Object.fromEntries(prescriptionEntries.filter((entry) => entry[1])),
      );
      setDocumentSignedUrls(Object.fromEntries(documentEntries.filter((entry) => entry[1])));
    };

    resolveSignedUrls();
  }, [testsScans, prescriptions, documents, hasAppAccess]);

  const reloadFamilyData = async () => {
    if (!supabase || !user || !hasAppAccess) return;
    clearMessages();
    const db = supabase.schema("bumplog");
    const [appointmentsRes, testsScansRes, prescriptionsRes, documentsRes, notesRes, expensesRes] =
      await Promise.all([
        db
          .from("appointments")
          .select("id, title, doctor_name, starts_at, status, notes")
          .eq("owner_user_id", user.id)
          .order("starts_at", { ascending: true }),
        db
          .from("tests_scans")
          .select("id, title, test_type, due_on, status, notes, appointment_id, image_path, result_image_path")
          .eq("owner_user_id", user.id)
          .order("due_on", { ascending: true }),
        db
          .from("prescriptions")
          .select("id, medicine_name, image_path, appointment_id, instructions")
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
      ]);

    const error =
      appointmentsRes.error ??
      testsScansRes.error ??
      prescriptionsRes.error ??
      documentsRes.error ??
      notesRes.error ??
      expensesRes.error;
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
    setPrescriptionSignedUrls({});
    setDocumentSignedUrls({});
    setStatusMessage("Signed out.");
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
    await reloadFamilyData();
  };

  if (!isSupabaseConfigured) {
    return (
      <main className="mx-auto max-w-3xl p-8">
        <h1 className="text-2xl font-bold">BumpLog</h1>
        <p className="mt-4 rounded-md border border-amber-300 bg-amber-50 p-4 text-amber-900">
          Supabase credentials are missing. Add VITE_SUPABASE_URL and
          VITE_SUPABASE_ANON_KEY in .env.
        </p>
      </main>
    );
  }

  if (authLoading) {
    return <main className="mx-auto max-w-3xl p-8">Loading...</main>;
  }

  if (!user) {
    return (
      <main className="mx-auto min-h-screen max-w-md px-6 py-12">
        <h1 className="text-3xl font-bold">BumpLog</h1>
        <p className="mt-2 text-sm text-slate-600">
          Pregnancy tracker for appointments, tests, prescriptions, docs, notes,
          timeline, and expenses.
        </p>
        <form onSubmit={handleAuthSubmit} className="mt-6 space-y-3 rounded-lg border p-4">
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
          <button type="submit" className="w-full rounded-md bg-slate-900 px-4 py-2 text-white">
            Sign in
          </button>
          <p className="text-xs text-slate-500">
            Username signs in as {`username@${usernameDomain}`} unless you enter a full email.
          </p>
        </form>
        {statusMessage && <p className="mt-3 text-sm text-emerald-700">{statusMessage}</p>}
        {errorMessage && <p className="mt-3 text-sm text-red-700">{errorMessage}</p>}
      </main>
    );
  }

  if (accessCheckLoading) {
    return <main className="mx-auto max-w-3xl p-8">Checking access...</main>;
  }

  if (!hasAppAccess) {
    return (
      <main className="mx-auto min-h-screen max-w-xl px-6 py-12">
        <h1 className="text-3xl font-bold">BumpLog</h1>
        <p className="mt-4 rounded-md border border-red-300 bg-red-50 p-4 text-red-800">
          You are signed in, but this account is not approved for BumpLog.
          Ask admin to add your auth user in bumplog.app_users with is_active=true.
        </p>
        {errorMessage && <p className="mt-3 text-sm text-red-700">{errorMessage}</p>}
        <button
          onClick={handleSignOut}
          className="mt-4 rounded-md border px-4 py-2 text-sm"
        >
          Sign out
        </button>
      </main>
    );
  }

  return (
    <main className="mx-auto min-h-screen w-full max-w-7xl px-4 py-6 sm:px-8">
      <header className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold">BumpLog</h1>
          <p className="text-sm text-slate-600">Signed in as {emailToUsername(user.email)}</p>
        </div>
        <button onClick={handleSignOut} className="rounded-md border px-4 py-2 text-sm">
          Sign out
        </button>
      </header>

      <p className="mb-6 text-sm text-slate-600">Personal mode is enabled.</p>

      {statusMessage && <p className="mb-3 text-sm text-emerald-700">{statusMessage}</p>}
      {errorMessage && <p className="mb-3 text-sm text-red-700">{errorMessage}</p>}
      {loadingData && <p className="mb-3 text-sm text-slate-500">Refreshing data...</p>}

      <>
          <nav className="mb-6 flex flex-wrap gap-2">
            {tabs.map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`rounded-md px-3 py-1.5 text-sm ${
                  activeTab === tab ? "bg-slate-900 text-white" : "border"
                }`}
              >
                {tab.replaceAll("_", " ")}
              </button>
            ))}
          </nav>

          {activeTab === "dashboard" && (
            <section className="grid gap-4 md:grid-cols-3">
              <DashboardCard title="Appointments" value={appointments.length} />
              <DashboardCard title="Tests & scans" value={testsScans.length} />
              <DashboardCard title="Prescriptions" value={prescriptions.length} />
              <DashboardCard title="Documents" value={documents.length} />
              <DashboardCard title="Notes" value={notes.length} />
              <DashboardCard title="Expenses this month" value={`₹${currentMonthSpent.toFixed(2)}`} />
            </section>
          )}

          {activeTab === "appointments" && (
            <section className="grid gap-4 lg:grid-cols-[340px_1fr]">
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
                  <input
                    type="datetime-local"
                    required
                    value={appointmentForm.startsAt}
                    onChange={(event) =>
                      setAppointmentForm((current) => ({ ...current, startsAt: event.target.value }))
                    }
                    className="w-full rounded-md border px-3 py-2"
                  />
                  <select
                    value={appointmentForm.status}
                    onChange={(event) =>
                      setAppointmentForm((current) => ({
                        ...current,
                        status: event.target.value as AppointmentStatus,
                      }))
                    }
                    className="w-full rounded-md border px-3 py-2"
                  >
                    <option value="scheduled">scheduled</option>
                    <option value="completed">completed</option>
                    <option value="cancelled">cancelled</option>
                  </select>
                  <textarea
                    placeholder="Notes"
                    value={appointmentForm.notes}
                    onChange={(event) =>
                      setAppointmentForm((current) => ({ ...current, notes: event.target.value }))
                    }
                    className="w-full rounded-md border px-3 py-2"
                  />
                  <button type="submit" className="rounded-md bg-slate-900 px-4 py-2 text-white">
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
              <article className="rounded-lg border p-4">
                <h3 className="mb-3 text-lg font-semibold">Appointments</h3>
                <ul className="space-y-2">
                  {appointments.length === 0 && (
                    <li className="text-sm text-slate-500">No records yet.</li>
                  )}
                  {appointments.map((item) => (
                    <li
                      key={item.id}
                      className="flex items-start justify-between gap-3 rounded-md border p-3"
                    >
                      <div>
                        <p className="font-medium">{item.title}</p>
                        <p className="text-sm text-slate-600">
                          {`${new Date(item.starts_at).toLocaleString()} • ${item.status}${
                            item.doctor_name ? ` • Dr. ${item.doctor_name}` : ""
                          }`}
                        </p>
                      </div>
                      <div className="flex gap-2">
                        <button
                          onClick={() => {
                            setEditingAppointmentId(item.id);
                            setAppointmentForm({
                              title: item.title,
                              doctorName: item.doctor_name ?? "",
                              startsAt: toDateTimeInputValue(new Date(item.starts_at)),
                              status: item.status,
                              notes: item.notes ?? "",
                            });
                          }}
                          className="rounded border px-2 py-1 text-xs"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => handleDelete("appointments", item.id)}
                          className="rounded border px-2 py-1 text-xs text-red-700"
                        >
                          Delete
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
              <FormCard title={editingTestScanId ? "Edit test/scan" : "Add test/scan"}>
                <form
                  onSubmit={async (event) => {
                    event.preventDefault();
                    if (!supabase || !user) return;
                    clearMessages();
                    const editingItem = editingTestScanId
                      ? testsScans.find((item) => item.id === editingTestScanId) ?? null
                      : null;
                    let imagePath = editingItem?.image_path ?? null;
                    if (testScanFile) {
                      const uploadedPath = await uploadToStorage(testScanFile, "tests-scans");
                      if (!uploadedPath) return;
                      imagePath = uploadedPath;
                    }
                    let resultImagePath = editingItem?.result_image_path ?? null;
                    if (testScanResultFile) {
                      const uploadedPath = await uploadToStorage(testScanResultFile, "tests-scans");
                      if (!uploadedPath) return;
                      resultImagePath = uploadedPath;
                    }
                    const payload = {
                      owner_user_id: user.id,
                      appointment_id: testScanForm.appointmentId || null,
                      title: testScanForm.title,
                      test_type: testScanForm.testType || null,
                      due_on: testScanForm.dueOn ? new Date(testScanForm.dueOn).toISOString() : null,
                      status: testScanForm.status,
                      image_path: imagePath,
                      result_image_path: resultImagePath,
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
                  <select
                    value={testScanForm.appointmentId}
                    onChange={(event) =>
                      setTestScanForm((current) => ({ ...current, appointmentId: event.target.value }))
                    }
                    className="w-full rounded-md border px-3 py-2"
                  >
                    <option value="">Link to appointment (optional)</option>
                    {appointments.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.title} ({new Date(item.starts_at).toLocaleDateString()})
                      </option>
                    ))}
                  </select>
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
                  <input
                    type="datetime-local"
                    value={testScanForm.dueOn}
                    onChange={(event) =>
                      setTestScanForm((current) => ({ ...current, dueOn: event.target.value }))
                    }
                    className="w-full rounded-md border px-3 py-2"
                  />
                  <select
                    value={testScanForm.status}
                    onChange={(event) =>
                      setTestScanForm((current) => ({
                        ...current,
                        status: event.target.value as TestScanStatus,
                      }))
                    }
                    className="w-full rounded-md border px-3 py-2"
                  >
                    <option value="scheduled">scheduled</option>
                    <option value="completed">completed</option>
                    <option value="cancelled">cancelled</option>
                    <option value="pending_report">pending_report</option>
                  </select>
                  <textarea
                    placeholder="Notes"
                    value={testScanForm.notes}
                    onChange={(event) =>
                      setTestScanForm((current) => ({ ...current, notes: event.target.value }))
                    }
                    className="w-full rounded-md border px-3 py-2"
                  />
                  <p className="text-xs text-slate-500">Test/scan request page image (optional)</p>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(event) =>
                      setTestScanFile(event.target.files?.[0] ?? null)
                    }
                    className="w-full rounded-md border px-3 py-2"
                  />
                  <p className="text-xs text-slate-500">Test/scan result image (optional)</p>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(event) =>
                      setTestScanResultFile(event.target.files?.[0] ?? null)
                    }
                    className="w-full rounded-md border px-3 py-2"
                  />
                  <button type="submit" className="rounded-md bg-slate-900 px-4 py-2 text-white">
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
              <ListCard
                title="Tests & scans"
                items={testsScans.map((item) => ({
                  id: item.id,
                  title: item.title,
                  subtitle: `${item.status}${item.due_on ? ` • due ${new Date(item.due_on).toLocaleString()}` : ""}${item.test_type ? ` • ${item.test_type}` : ""}${item.appointment_id ? ` • ${appointmentTitleById.get(item.appointment_id) ?? "Linked appointment"}` : ""}`,
                  linkUrl: testScanSignedUrls[item.id],
                  linkLabel: "View request image",
                  secondaryLinkUrl: testScanResultSignedUrls[item.id],
                  secondaryLinkLabel: "View result image",
                }))}
                onEdit={(id) => {
                  const record = testsScans.find((item) => item.id === id);
                  if (!record) return;
                  setEditingTestScanId(id);
                  setTestScanForm({
                    appointmentId: record.appointment_id ?? "",
                    title: record.title,
                    testType: record.test_type ?? "",
                    dueOn: record.due_on ? toDateTimeInputValue(new Date(record.due_on)) : "",
                    status: record.status,
                    notes: record.notes ?? "",
                  });
                  setTestScanFile(null);
                  setTestScanResultFile(null);
                }}
                onDelete={(id) => handleDelete("tests_scans", id)}
              />
            </section>
          )}

          {activeTab === "prescriptions" && (
            <section className="grid gap-4 lg:grid-cols-[340px_1fr]">
              <FormCard title="Add prescription image">
                <form
                  onSubmit={async (event) => {
                    event.preventDefault();
                    if (!supabase || !user) return;
                    clearMessages();
                    if (!prescriptionFile) {
                      setErrorMessage("Please select a prescription image.");
                      return;
                    }
                    const imagePath = await uploadToStorage(prescriptionFile, "prescriptions");
                    if (!imagePath) return;
                    const derivedName =
                      prescriptionFile.name || imagePath.split("/").filter(Boolean).pop() || "Prescription image";
                    const { error } = await supabase.schema("bumplog").from("prescriptions").insert({
                      owner_user_id: user.id,
                      medicine_name: derivedName,
                      image_path: imagePath,
                      appointment_id: prescriptionForm.appointmentId,
                      instructions: prescriptionForm.instructions || null,
                      created_by: user.id,
                    });
                    if (error) return setErrorMessage(error.message);
                    setPrescriptionForm({
                      appointmentId: "",
                      instructions: "",
                    });
                    setPrescriptionFile(null);
                    setStatusMessage("Prescription image added.");
                    await reloadFamilyData();
                  }}
                  className="space-y-2"
                >
                  <select
                    required
                    value={prescriptionForm.appointmentId}
                    onChange={(event) =>
                      setPrescriptionForm((current) => ({
                        ...current,
                        appointmentId: event.target.value,
                      }))
                    }
                    className="w-full rounded-md border px-3 py-2"
                  >
                    <option value="">Select appointment</option>
                    {appointments.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.title} ({new Date(item.starts_at).toLocaleDateString()})
                      </option>
                    ))}
                  </select>
                  <input
                    required
                    type="file"
                    accept="image/*"
                    onChange={(event) =>
                      setPrescriptionFile(event.target.files?.[0] ?? null)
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
                  <button type="submit" className="rounded-md bg-slate-900 px-4 py-2 text-white">
                    Save
                  </button>
                </form>
              </FormCard>
              <ListCard
                title="Prescriptions"
                items={prescriptions.map((item) => ({
                  id: item.id,
                  title: item.medicine_name ?? "Prescription image",
                  subtitle: `${item.image_path ?? "No image path"} • ${
                    item.appointment_id
                      ? appointmentTitleById.get(item.appointment_id) ?? "Linked appointment"
                      : "No appointment"
                  }`,
                  linkUrl: prescriptionSignedUrls[item.id],
                  linkLabel: "View image",
                }))}
                onDelete={(id) => handleDelete("prescriptions", id)}
              />
            </section>
          )}

          {activeTab === "documents" && (
            <section className="grid gap-4 lg:grid-cols-[340px_1fr]">
              <FormCard title="Add document metadata">
                <form
                  onSubmit={async (event) => {
                    event.preventDefault();
                    if (!supabase || !user) return;
                    clearMessages();
                    if (!documentFile) {
                      setErrorMessage("Please select a document file.");
                      return;
                    }
                    const storagePath = await uploadToStorage(documentFile, "documents");
                    if (!storagePath) return;
                    const { error } = await supabase.schema("bumplog").from("documents").insert({
                      owner_user_id: user.id,
                      title: documentForm.title,
                      category: documentForm.category,
                      storage_path: storagePath,
                      linked_type: documentForm.linkedType,
                      linked_id: documentForm.linkedId || null,
                      uploaded_by: user.id,
                    });
                    if (error) return setErrorMessage(error.message);
                    setDocumentForm({
                      title: "",
                      category: "",
                      linkedType: "none",
                      linkedId: "",
                    });
                    setDocumentFile(null);
                    setStatusMessage("Document metadata added.");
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
                    onChange={(event) =>
                      setDocumentFile(event.target.files?.[0] ?? null)
                    }
                    className="w-full rounded-md border px-3 py-2"
                  />
                  <select
                    value={documentForm.linkedType}
                    onChange={(event) =>
                      setDocumentForm((current) => ({
                        ...current,
                        linkedType: event.target.value as LinkedRecordType,
                      }))
                    }
                    className="w-full rounded-md border px-3 py-2"
                  >
                    {linkedTypes.map((option) => (
                      <option key={option} value={option}>
                        {option}
                      </option>
                    ))}
                  </select>
                  <input
                    placeholder="Linked record id (optional)"
                    value={documentForm.linkedId}
                    onChange={(event) =>
                      setDocumentForm((current) => ({ ...current, linkedId: event.target.value }))
                    }
                    className="w-full rounded-md border px-3 py-2"
                  />
                  <button type="submit" className="rounded-md bg-slate-900 px-4 py-2 text-white">
                    Save
                  </button>
                </form>
              </FormCard>
              <ListCard
                title="Documents"
                items={documents.map((item) => ({
                  id: item.id,
                  title: item.title,
                  subtitle: `${item.category} • ${item.storage_path}`,
                  linkUrl: documentSignedUrls[item.id],
                  linkLabel: "Open file",
                }))}
                onDelete={(id) => handleDelete("documents", id)}
              />
            </section>
          )}

          {activeTab === "timeline" && (
            <section>
              <ListCard
                title="Auto-generated timeline"
                items={autoTimelineItems.map((item) => ({
                  id: item.id,
                  title: item.title,
                  subtitle: `${new Date(item.date).toLocaleDateString()} • ${item.subtitle}`,
                }))}
              />
            </section>
          )}

          {activeTab === "notes" && (
            <section className="grid gap-4 lg:grid-cols-[340px_1fr]">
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
                  <input
                    type="date"
                    required
                    value={noteForm.noteDate}
                    onChange={(event) =>
                      setNoteForm((current) => ({ ...current, noteDate: event.target.value }))
                    }
                    className="w-full rounded-md border px-3 py-2"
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
                  <button type="submit" className="rounded-md bg-slate-900 px-4 py-2 text-white">
                    Save
                  </button>
                </form>
              </FormCard>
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
                  <input
                    type="datetime-local"
                    required
                    value={expenseForm.spentOn}
                    onChange={(event) =>
                      setExpenseForm((current) => ({ ...current, spentOn: event.target.value }))
                    }
                    className="w-full rounded-md border px-3 py-2"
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
                  <select
                    value={expenseForm.category}
                    onChange={(event) =>
                      setExpenseForm((current) => ({
                        ...current,
                        category: event.target.value as ExpenseCategory,
                      }))
                    }
                    className="w-full rounded-md border px-3 py-2"
                  >
                    {expenseCategories.map((category) => (
                      <option key={category} value={category}>
                        {category}
                      </option>
                    ))}
                  </select>
                  <textarea
                    placeholder="Note"
                    value={expenseForm.note}
                    onChange={(event) =>
                      setExpenseForm((current) => ({ ...current, note: event.target.value }))
                    }
                    className="w-full rounded-md border px-3 py-2"
                  />
                  <select
                    value={expenseForm.linkedType}
                    onChange={(event) =>
                      setExpenseForm((current) => ({
                        ...current,
                        linkedType: event.target.value as ExpenseLinkedType,
                        linkedId: "",
                      }))
                    }
                    className="w-full rounded-md border px-3 py-2"
                  >
                    {expenseLinkedTypes.map((option) => (
                      <option key={option} value={option}>
                        {option}
                      </option>
                    ))}
                  </select>
                  {expenseForm.linkedType === "appointment" && (
                    <select
                      required
                      value={expenseForm.linkedId}
                      onChange={(event) =>
                        setExpenseForm((current) => ({ ...current, linkedId: event.target.value }))
                      }
                      className="w-full rounded-md border px-3 py-2"
                    >
                      <option value="">Select appointment</option>
                      {appointments.map((item) => (
                        <option key={item.id} value={item.id}>
                          {item.title} ({new Date(item.starts_at).toLocaleDateString()})
                        </option>
                      ))}
                    </select>
                  )}
                  {expenseForm.linkedType === "test_scan" && (
                    <select
                      required
                      value={expenseForm.linkedId}
                      onChange={(event) =>
                        setExpenseForm((current) => ({ ...current, linkedId: event.target.value }))
                      }
                      className="w-full rounded-md border px-3 py-2"
                    >
                      <option value="">Select test/scan</option>
                      {testsScans.map((item) => (
                        <option key={item.id} value={item.id}>
                          {item.title}
                          {item.due_on ? ` (${item.due_on})` : ""}
                        </option>
                      ))}
                    </select>
                  )}
                  <button type="submit" className="rounded-md bg-slate-900 px-4 py-2 text-white">
                    Save
                  </button>
                </form>
              </FormCard>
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


      </>
    </main>
  );
}

function DashboardCard({ title, value }: { title: string; value: string | number }) {
  return (
    <article className="rounded-lg border bg-white p-4">
      <h3 className="text-sm text-slate-500">{title}</h3>
      <p className="mt-1 text-2xl font-semibold">{value}</p>
    </article>
  );
}

function FormCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <article className="rounded-lg border p-4">
      <h3 className="mb-3 text-lg font-semibold">{title}</h3>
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
    linkUrl?: string;
    linkLabel?: string;
    secondaryLinkUrl?: string;
    secondaryLinkLabel?: string;
  }>;
  onEdit?: (id: string) => void;
  onDelete?: (id: string) => void;
}) {
  return (
    <article className="rounded-lg border p-4">
      <h3 className="mb-3 text-lg font-semibold">{title}</h3>
      <ul className="space-y-2">
        {items.length === 0 && <li className="text-sm text-slate-500">No records yet.</li>}
        {items.map((item) => (
          <li key={item.id} className="flex items-start justify-between gap-3 rounded-md border p-3">
            <div>
              <p className="font-medium">{item.title}</p>
              <p className="text-sm text-slate-600">{item.subtitle}</p>
              {item.linkUrl && (
                <a
                  href={item.linkUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-1 inline-block text-xs text-blue-700 underline"
                >
                  {item.linkLabel ?? "Open"}
                </a>
              )}
              {item.secondaryLinkUrl && (
                <a
                  href={item.secondaryLinkUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-1 ml-3 inline-block text-xs text-blue-700 underline"
                >
                  {item.secondaryLinkLabel ?? "Open"}
                </a>
              )}
            </div>
            {(onEdit || onDelete) && (
              <div className="flex gap-2">
                {onEdit && (
                  <button
                    onClick={() => onEdit(item.id)}
                    className="rounded border px-2 py-1 text-xs"
                  >
                    Edit
                  </button>
                )}
                {onDelete && (
                  <button
                    onClick={() => onDelete(item.id)}
                    className="rounded border px-2 py-1 text-xs text-red-700"
                  >
                    Delete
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
