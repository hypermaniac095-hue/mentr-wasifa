import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js";
import {
  getAuth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  sendEmailVerification,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  onAuthStateChanged,
  updateProfile
} from "https://www.gstatic.com/firebasejs/11.6.1/firebase-auth.js";
import {
  getFirestore,
  doc,
  setDoc,
  increment,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js";

const WHATSAPP_NUMBER = "923204071978";
const DASHBOARD_REDIRECT = "./dashboard.html";

// Replace with your exact Firebase Web app config from Project Settings -> General
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyC5B6ocVq4jP0WeQxzsZNtw6pCRrLxtcgU",
  authDomain: "mentr-wasifa.firebaseapp.com",
  projectId: "mentr-wasifa",
  storageBucket: "mentr-wasifa.firebasestorage.app",
  messagingSenderId: "1031004075160",
  appId: "1:1031004075160:web:3552bda2fe8c9320a08ced",
  measurementId: "G-8ZHCZ7Q41J"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const googleProvider = new GoogleAuthProvider();

const PARTNER_LINKS = [
  { title: "TFW session", url: "https://mentr.pk/mentr-parallel?ref=V0FTSUZBNTY" },
  { title: "Mission 180", url: "https://mentr.pk/mission180?ref=V0FTSUZBNTY" },
  { title: "TMW session", url: "https://mentr.pk/tmw?ref=V0FTSUZBNTY" },
  { title: "Masterbook", url: "https://mentr.pk/master_books?ref=V0FTSUZBNTY" },
  { title: "Mdcat kit", url: "https://mentr.pk/mdcat-kit?ref=V0FTSUZBNTY" }
];

const ENROLL_COURSES = [
  "Clarity & Roadmap Session",
  "1-on-1 Mentorship Core",
  "University Applications"
];

let selectedBookingTrack = "1-on-1 Mentorship Core";
let isRegistering = false;

function setAuthMessage(text, isError = false) {
  const el = document.getElementById("auth-message");
  if (!el) return;
  el.textContent = text;
  el.className = isError
    ? "mt-3 text-xs text-red-400 font-medium"
    : "mt-3 text-xs text-cyan-bright font-medium";
}

function renderPartnerLinks() {
  const container = document.getElementById("partner-links-list");
  if (!container || container.children.length) return;
  container.innerHTML = PARTNER_LINKS.map((item) => `
    <a href="${item.url}" target="_blank" rel="noopener noreferrer"
       class="flex items-center justify-between p-3.5 rounded-2xl bg-navy-deep/70 border border-cyan-logo/25 hover:border-cyan-bright transition">
      <div>
        <div class="text-sm font-bold text-white">${item.title}</div>
        <div class="text-xs text-cyan-logo">Use WASIFA56</div>
      </div>
      <span class="text-cyan-bright text-sm font-bold">↗</span>
    </a>
  `).join("");
}

function renderEnrollCheckboxes() {
  const container = document.getElementById("enroll-checkboxes");
  if (!container || container.children.length) return;
  container.innerHTML = ENROLL_COURSES.map((course, idx) => `
    <label class="flex items-center gap-2.5 p-3 rounded-xl bg-void-black/80 border border-navy-electric cursor-pointer">
      <input type="checkbox" name="enrollCourse" value="${course}" data-course-index="${idx}" class="accent-teal-400 w-4 h-4" />
      <span>${course}</span>
    </label>
  `).join("");
}

function toggleMobileMenu() {
  document.getElementById("mobile-menu")?.classList.toggle("hidden");
}

function copyPromoCode(code, btn) {
  navigator.clipboard?.writeText(code).catch(() => {});
  if (!btn) return;
  const prev = btn.textContent;
  btn.textContent = "Copied!";
  setTimeout(() => { btn.textContent = prev; }, 1800);
}

function openModal(id) {
  const el = document.getElementById(id);
  if (!el) return;
  el.classList.remove("hidden");
  el.classList.add("flex");
}

function closeModal(id) {
  const el = document.getElementById(id);
  if (!el) return;
  el.classList.add("hidden");
  el.classList.remove("flex");
}

function openBookingModal(track = "1-on-1 Mentorship Core") {
  selectedBookingTrack = track;
  const goalEl = document.getElementById("booking-goal");
  if (goalEl) goalEl.value = track ? `Interested in: ${track}` : "";
  if (auth.currentUser) {
  openModal("booking-modal");
  return;
}
  openAuthModal("login");
}

async function syncUserProfile(user, extraName = "") {
  const displayName = (extraName || user.displayName || "").trim();
  console.warn("SYNC START", user.uid, displayName);
  try {
    if (extraName && user.displayName !== extraName) {
      await updateProfile(user, { displayName: extraName });
    }
    await setDoc(
      doc(db, "users", user.uid),
      {
        uid: user.uid,
        email: user.email || "",
        name: displayName,
        provider: user.providerData?.[0]?.providerId || "password",
        emailVerified: Boolean(user.emailVerified),
        updatedAt: serverTimestamp()
      },
      { merge: true }
    );
    console.warn("SYNC DONE", user.uid);
    await syncLeaderboardProfile(user, extraName);
  } catch (err) {
    console.error("FIRESTORE SAVE ERROR:", err);
    setAuthMessage("Save error: " + (err?.code || err?.message || err), true);
    throw err;
  }
}

async function syncLeaderboardProfile(user, extraName = "") {
  const rawName = extraName || user.displayName || "";
  const safeName = rawName.trim() || "Student";

  await setDoc(
    doc(db, "leaderboard", user.uid),
    {
      name: safeName,
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );
}

async function handleBookingSubmit(e) {
  e.preventDefault();
  const user = auth.currentUser;
  if (!user) {
    closeModal("booking-modal");
    openAuthModal("login");
    setAuthMessage("Please sign in first to confirm your booking request.", true);
    return;
  }

  const name = document.getElementById("booking-name")?.value.trim() || "";
  const email = document.getElementById("booking-email")?.value.trim() || "";
  const goal = document.getElementById("booking-goal")?.value.trim() || "";

  try {
    await setDoc(
      doc(db, "users", user.uid),
      {
        latestBooking: { track: selectedBookingTrack, name, email, goal },
        updatedAt: serverTimestamp()
      },
      { merge: true }
    );
    const confirmEl = document.getElementById("booking-confirm");
    if (confirmEl) {
      confirmEl.textContent = `Thanks, ${name}. Your booking request is saved to your profile.`;
      confirmEl.classList.remove("hidden");
    }
    e.target.reset();
  } catch (err) {
    const confirmEl = document.getElementById("booking-confirm");
    if (confirmEl) {
      confirmEl.textContent = err?.message || "Could not save booking.";
      confirmEl.classList.remove("hidden");
    }
  }
}

function scrollToEnrollWithTrack(trackName) {
  const boxes = document.querySelectorAll('input[name="enrollCourse"]');
  boxes.forEach((box) => {
    if (box.value === trackName) box.checked = true;
  });
  document.getElementById("enroll-free")?.scrollIntoView({ behavior: "smooth" });
}

function handleWhatsAppEnroll(e) {
  e.preventDefault();
  const selected = [...document.querySelectorAll('input[name="enrollCourse"]:checked')].map((b) => b.value);
  const cls = document.getElementById("enroll-class")?.value || "";
  const type = document.getElementById("enroll-type")?.value || "";
  const name = document.getElementById("enroll-name")?.value.trim() || "";
  const reason = document.getElementById("enroll-reason")?.value.trim() || "";

  const coursesText = selected.length ? selected.join(", ") : "General guidance";
  const text = [
    "Assalamualaikum Wasifa, I want to enroll for free.",
    `Name: ${name}`,
    `Class/Track: ${cls} (${type})`,
    `Courses: ${coursesText}`,
    `Why I want to join: ${reason}`
  ].join("\n");

  window.open(
    `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`,
    "_blank",
    "noopener,noreferrer"
  );
}

function switchAuthTab(tab) {
  const isLogin = tab === "login";
  document.getElementById("login-form")?.classList.toggle("hidden", !isLogin);
  document.getElementById("register-form")?.classList.toggle("hidden", isLogin);
  const tabLogin = document.getElementById("tab-login");
  const tabRegister = document.getElementById("tab-register");
  if (tabLogin) {
    tabLogin.className = isLogin
      ? "px-4 py-1.5 rounded-full text-xs font-bold bg-cyan-logo text-void-black cursor-pointer"
      : "px-4 py-1.5 rounded-full text-xs font-bold bg-navy-deep text-white/75 border border-navy-electric cursor-pointer";
  }
  if (tabRegister) {
    tabRegister.className = !isLogin
      ? "px-4 py-1.5 rounded-full text-xs font-bold bg-cyan-logo text-void-black cursor-pointer"
      : "px-4 py-1.5 rounded-full text-xs font-bold bg-navy-deep text-white/75 border border-navy-electric cursor-pointer";
  }
}

function openAuthModal(tab = "login") {
  switchAuthTab(tab);
  setAuthMessage("");
  openModal("auth-modal");
}

async function handleRegister(event) {
  event.preventDefault();
  const name = document.getElementById("register-name")?.value.trim() || "";
  const email = document.getElementById("register-email")?.value.trim().toLowerCase() || "";
  const password = document.getElementById("register-password")?.value || "";

  isRegistering = true;
  setAuthMessage("Creating account...");

  try {
    const cred = await createUserWithEmailAndPassword(auth, email, password);
    await syncUserProfile(cred.user, name);
    const actionCodeSettings = {
      url: `${window.location.origin}/mentr-wasifa/verify.html`,
      handleCodeInApp: false
    };
    await sendEmailVerification(cred.user, actionCodeSettings);
    await signOut(auth);
    setAuthMessage("Account created. Check your inbox(or SPAM folder) and verify your email before logging in.");
  } catch (err) {
    setAuthMessage(err?.message || "Registration failed.", true);
  } finally {
    isRegistering = false;
  }
}

async function handleLogin(event) {
  event.preventDefault();
  const email = document.getElementById("login-email")?.value.trim().toLowerCase() || "";
  const password = document.getElementById("login-password")?.value || "";

  setAuthMessage("Signing in...");

  try {
    const cred = await signInWithEmailAndPassword(auth, email, password);
    if (!cred.user.emailVerified) {
      const actionCodeSettings = {
      url: `${window.location.origin}/mentr-wasifa/verify.html`,
      handleCodeInApp: false
    };
      await sendEmailVerification(cred.user, actionCodeSettings);
      await signOut(auth);
      setAuthMessage("Email not verified yet. A fresh verification link was sent(Check the SPAM folder).", true);
      return;
    }
    await syncUserProfile(cred.user);
    window.location.href = DASHBOARD_REDIRECT;
  } catch (err) {
    setAuthMessage(err?.message || "Login failed.", true);
  }
}

async function handleGoogleSignIn() {
  setAuthMessage("Opening Google sign-in...");
  try {
    const cred = await signInWithPopup(auth, googleProvider);
    await syncUserProfile(cred.user);
    window.location.href = DASHBOARD_REDIRECT;
  } catch (err) {
    setAuthMessage(err?.message || "Google sign-in failed.", true);
  }
}

Object.assign(window, {
  handleLogin,
  handleRegister,
  handleGoogleSignIn,
  openAuthModal,
  closeModal,
  switchAuthTab,
  openBookingModal,
  handleBookingSubmit,
  copyPromoCode,
  toggleMobileMenu,
  scrollToEnrollWithTrack,
  handleWhatsAppEnroll
});

renderPartnerLinks();
renderEnrollCheckboxes();

onAuthStateChanged(auth, async (user) => {
  const path = window.location.pathname;
  const onIndex = path.endsWith("/") || path.endsWith("index.html");
  const onDashboard = path.endsWith("dashboard.html");

  if (user && user.emailVerified && !isRegistering && onIndex) {
    await syncUserProfile(user);
    window.location.href = DASHBOARD_REDIRECT;
  } else if (!user && onDashboard) {
    window.location.href = "./index.html?auth=login";
  }
});


const shouldOpenLogin = new URLSearchParams(window.location.search).get("auth") === "login";
const currentPath = window.location.pathname;
const isIndexPage = currentPath.endsWith("/") || currentPath.endsWith("index.html");

if (shouldOpenLogin && isIndexPage && !auth.currentUser) {
  openAuthModal("login");
}
