
import React, { useEffect, useRef, useState } from "react";
import {
  CheckCircle2,
  ExternalLink,
  LogIn,
  LogOut,
  Menu,
  X
} from "lucide-react";

import { request } from "./api";
import { sections } from "./constants/navigation";

import Home from "./pages/Home";
import University from "./pages/University";
import Guide from "./pages/Guide";
import Housing from "./pages/Housing";
import Profile from "./pages/Profile";
import Admin from "./pages/Admin";
import Announcements from "./pages/Announcements";
import Notifications from "./pages/Notifications";
import AccommodationDetails from "./pages/AccommodationDetails";

import AuthModal from "./components/auth/AuthModal";
import SignInPrompt from "./components/auth/SignInPrompt";

// Official university website
const official = "https://www.unibz.it/en/";

export default function App() {
  const validPages = ["home", "university", "guide", "housing", "favourites", "notifications", "profile", "announcements", "admin"];
  const isValid = key => validPages.includes(key) || /^housing\/\d+$/.test(key);
  const pageFromHash = () => {
    const key = window.location.hash.replace(/^#\/?/, "") || "home";
    return isValid(key) ? key : "not-found";
  };
  const [page, setPage] = useState(pageFromHash);
  const [user, setUser] = useState(null);
  const [authOpen, setAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState("login");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [toast, setToast] = useState("");
  const [profile, setProfile] = useState(null);
  const [university, setUniversity] = useState(null);
  const [housing, setHousing] = useState([]);
  const [favourites, setFavourites] = useState([]);
  const [favouritesLoading, setFavouritesLoading] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [authReady, setAuthReady] = useState(!localStorage.getItem("oh_token"));
  const [busyIds, setBusyIds] = useState(new Set());
  const pendingIds = useRef(new Set());
  const authReturnPage = useRef(null);
  const session = useRef(0);

  // Keep the visible page in sync with browser navigation and direct links.
  useEffect(() => {
    const onHashChange = () => setPage(pageFromHash());
    window.addEventListener("hashchange", onHashChange);
    if (!window.location.hash) window.history.replaceState(null, "", "#/home");
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  // Load application data and authenticate existing user
  useEffect(() => {
    request("/universities")
      .then(setUniversity)
      .catch((error) => console.error("University loading error:", error));

    request("/accommodation")
      .then(setHousing)
      .catch((error) => console.error("Housing loading error:", error));

    const token = localStorage.getItem("oh_token");

    if (token) {
      request("/auth/me")
        .then((data) => setUser(data.user))
        .catch(() => {
          localStorage.removeItem("oh_token");
        })
        .finally(() => setAuthReady(true));
    }
  }, []);

  useEffect(() => {
    if (!user) {
      setFavourites([]);
      setFavouritesLoading(false);
      return;
    }
    let active = true;
    setFavouritesLoading(true);
    request("/favourites")
      .then(items => { if (active) setFavourites(items); })
      .catch(error => { if (active) notify(error.message); })
      .finally(() => { if (active) setFavouritesLoading(false); });
    return () => { active = false; };
  }, [user?.id]);

  // Notifications feed the unread badge in the navigation, so the list lives
  // here rather than in the page. Re-runs on arrival at the page too, so a
  // message sent while the tab is open shows up without a reload.
  useEffect(() => {
    if (!user) {
      setNotifications([]);
      return;
    }
    let active = true;
    request("/notifications")
      .then(items => { if (active) setNotifications(items); })
      .catch(error => { if (active) notify(error.message); });
    return () => { active = false; };
  }, [user?.id, page === "notifications"]);

  const refreshContent = async () => {
    const [u,h] = await Promise.all([request("/universities"),request("/accommodation")]);
    setUniversity(u); setHousing(h);
  };

  // Display notification
  const notify = (message) => {
    setToast(message);
    window.setTimeout(() => setToast(""), 3500);
  };

  // Navigate between pages
  const navigate = (next) => {
    if (!isValid(next)) next = "not-found";
    setPage(next);
    if (window.location.hash !== `#/${next}`) window.location.hash = `/${next}`;
    setMobileOpen(false);
    window.scrollTo({
      top: 0,
      behavior: "smooth"
    });
  };

  // Sign out
  const logout = () => {
    session.current++;
    localStorage.removeItem("oh_token");
    setUser(null);
    setProfile(null);
    pendingIds.current.clear();
    setBusyIds(new Set());
    navigate("home");
    notify("You have been signed out.");
  };

  const toggleFavourite = async (item) => {
    if (!authReady) return;
    if (!user) {
      authReturnPage.current = page;
      setAuthMode("login");
      setAuthOpen(true);
      return;
    }
    if (favouritesLoading || pendingIds.current.has(item.id)) return;
    const saved = favourites.some(x => x.id === item.id);
    const currentSession = session.current;
    pendingIds.current.add(item.id);
    setBusyIds(new Set(pendingIds.current));
    try {
      await request(`/favourites/${item.id}`, {method: saved ? "DELETE" : "PUT"});
      if (session.current !== currentSession) return;
      setFavourites(previous => saved ? previous.filter(x => x.id !== item.id) : [item, ...previous.filter(x => x.id !== item.id)]);
      notify(saved ? "Removed from favourites." : "Saved to favourites.");
    } catch (error) {
      if (session.current === currentSession) notify(error.message);
    } finally {
      if (session.current === currentSession) {
        pendingIds.current.delete(item.id);
        setBusyIds(new Set(pendingIds.current));
      }
    }
  };
  const savedIds = new Set(favourites.map(item => item.id));

  const unreadCount = notifications.filter(item => !item.read_at).length;

  const markRead = async (id) => {
    const previous = notifications;
    if (previous.find(item => item.id === id)?.read_at) return;
    const currentSession = session.current;
    setNotifications(previous.map(item => item.id === id ? {...item, read_at: new Date().toISOString()} : item));
    try {
      await request(`/notifications/${id}/read`, {method: "PUT"});
    } catch (error) {
      if (session.current !== currentSession) return;
      setNotifications(previous);
      notify(error.message);
    }
  };

  return (
    <div className="app-shell">

      {/* Navigation */}
      <header className="topbar">
        <div className="nav-wrap">

          <button
            className="brand"
            onClick={() => navigate("home")}
            aria-label="OuterHeaven home"
          >
            <img
              src="/assets/outerheaven-logo.jpeg"
              alt="OuterHeaven Consulting Services"
            />
          </button>

          <nav className={`nav-links ${mobileOpen ? "open" : ""}`}>
            {[...sections, ...(user?.role === "admin" ? [["Admin", "admin"]] : [])].map(([label, key]) => (
              <button
                key={key}
                className={
                  page === key
                    ? "nav-link active"
                    : "nav-link"
                }
                onClick={() => navigate(key)}
              >
                {label}
                {key === "notifications" && unreadCount > 0 && (
                  <span
                    className="nav-badge"
                    aria-label={`${unreadCount} unread notifications`}
                  >
                    {unreadCount}
                  </span>
                )}
              </button>
            ))}
          </nav>

          <div className="nav-actions">
            {user ? (
              <>
                <button
                  className="user-chip"
                  onClick={() => navigate("profile")}
                  aria-label="Open your profile"
                >
                  <span className="avatar">
                    {user.name?.[0]?.toUpperCase()}
                  </span>
                  <span>{user.name.split(" ")[0]}</span>
                </button>

                <button
                  className="btn btn-outline btn-small"
                  onClick={logout}
                  aria-label="Sign out of your account"
                >
                  <LogOut size={15} />
                  Logout
                </button>
              </>
            ) : (
              <button
                className="btn btn-primary btn-small"
                onClick={() => {
                  setAuthMode("login");
                  setAuthOpen(true);
                }}
              >
                <LogIn size={15} />
                Sign in
              </button>
            )}
          </div>

          <button
            className="mobile-toggle"
            onClick={() => setMobileOpen(!mobileOpen)}
            aria-label="Toggle menu"
          >
            {mobileOpen ? <X /> : <Menu />}
          </button>

        </div>
      </header>

      {/* Main pages */}
      <main>
        {page !== "home" && page !== "not-found" && (
          <div className="breadcrumbs" aria-label="Breadcrumb">
            <button onClick={() => navigate("home")}>Home</button>
            <span aria-hidden="true">/</span>
            <strong>{({university:"The University",guide:"Student Guide",housing:"Accommodation",favourites:"Favourites",notifications:"Notifications",profile:"My Profile",admin:"Administration",announcements:"Announcements"})[page] || "Accommodation details"}</strong>
          </div>
        )}
        {page === "not-found" && (
          <section className="not-found">
            <span className="section-kicker">ERROR 404</span>
            <h1>Page not found.</h1>
            <p>The page you are looking for may have moved or the address may be incorrect.</p>
            <button className="btn btn-primary" onClick={() => navigate("home")}>Return to overview</button>
          </section>
        )}
        {page === "home" && (
          <Home
            navigate={navigate}
            openAuth={() => {
              setAuthMode("register");
              setAuthOpen(true);
            }}
          />
        )}

        {page === "university" && (
          <University data={university} />
        )}

        {page === "guide" && <Guide />}

        {page === "housing" && (
          <Housing key="housing" items={housing} navigate={navigate} savedIds={savedIds} busyIds={busyIds} favouritesLoading={!authReady || (!!user && favouritesLoading)} onToggle={toggleFavourite} />
        )}

        {page === "favourites" && (
          !authReady ? <section className="section content-section"><p>Loading your account…</p></section> :
          !user ? <section className="section sign-prompt"><h2>Sign in to see your favourites.</h2><p>Save accommodation and return to your shortlist whenever you sign in.</p><button className="btn btn-primary" onClick={() => {authReturnPage.current = "favourites"; setAuthMode("login"); setAuthOpen(true);}}>Sign in or register</button></section> :
          favouritesLoading ? <section className="section content-section"><p>Loading your favourites…</p></section> :
          <Housing key="favourites" items={favourites} navigate={navigate} favourites savedIds={savedIds} busyIds={busyIds} onToggle={toggleFavourite} />
        )}

        {page === "announcements" && <Announcements />}

        {page === "notifications" && (
          !authReady ? <section className="section content-section"><p>Loading your account…</p></section> :
          !user ? <section className="section sign-prompt"><h2>Sign in to see your notifications.</h2><p>Messages sent to you by an administrator appear here whenever you sign in.</p><button className="btn btn-primary" onClick={() => {authReturnPage.current = "notifications"; setAuthMode("login"); setAuthOpen(true);}}>Sign in or register</button></section> :
          <Notifications items={notifications} onOpen={markRead} />
        )}
        {page.startsWith("housing/") && <AccommodationDetails id={page.split("/")[1]} navigate={navigate} savedIds={savedIds} busyIds={busyIds} favouritesLoading={!authReady || (!!user && favouritesLoading)} onToggle={toggleFavourite} />}
        {page === "admin" && (user?.role === "admin" ? <Admin onChanged={refreshContent}/> : <section className="section content-section"><h2>Administrator access required.</h2></section>)}
        {page === "profile" && (
          user ? (
            <Profile
              user={user}
              onSaved={(updatedUser) => {
                setUser(updatedUser);
                notify("Profile saved successfully.");
              }}
            />
          ) : (
            <SignInPrompt
              open={() => {
                setAuthMode("login");
                setAuthOpen(true);
              }}
            />
          )
        )}
      </main>

      {/* Footer */}
      <footer className="footer">
        <div className="footer-inner">

          <div className="footer-brand">
            <img
              src="/assets/outerheaven-logo.jpeg"
              alt="OuterHeaven logo"
            />
            <p>
              A clearer first step towards student life in South Tyrol.
            </p>
          </div>

          <div className="footer-links">
            <span>Explore</span>

            <button onClick={() => navigate("university")}>
              The University
            </button>

            <button onClick={() => navigate("guide")}>
              Student Guide
            </button>

            <button onClick={() => navigate("housing")}>
              Accommodation
            </button>
            <button onClick={() => navigate("favourites")}>
              Favourites
            </button>
          </div>

          <div className="footer-links">
            <span>Official source</span>

            <a
              href={official}
              target="_blank"
              rel="noreferrer"
            >
              unibz website <ExternalLink size={13} />
            </a>

            <a
              href="https://www.unibz.it/en/applicants/international/"
              target="_blank"
              rel="noreferrer"
            >
              International applicants <ExternalLink size={13} />
            </a>
          </div>

        </div>

        <div className="footer-bottom">
          <span>
            © {new Date().getFullYear()} OuterHeaven Consulting Services
          </span>

          <span>
            Independent student-support project · Not an official unibz website
          </span>
        </div>
      </footer>

      {/* Authentication modal */}
      {authOpen && (
        <AuthModal
          mode={authMode}
          close={() => setAuthOpen(false)}
          onAuth={(authenticatedUser) => {
            session.current++;
            setUser(authenticatedUser);
            setAuthOpen(false);
            navigate(authReturnPage.current || (authenticatedUser.role === "admin" ? "admin" : "profile"));
            authReturnPage.current = null;

            notify(
              `Welcome, ${authenticatedUser.name.split(" ")[0]}!`
            );
          }}
          switchMode={setAuthMode}
        />
      )}

      {/* Toast */}
      {toast && (
        <div className="toast">
          <CheckCircle2 size={17} />
          {toast}
        </div>
      )}

    </div>
  );
}
