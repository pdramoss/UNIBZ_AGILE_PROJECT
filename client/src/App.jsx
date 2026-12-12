
import React, { useEffect, useRef, useState } from "react";
import {
  CheckCircle2,
  ChevronDown,
  UserRound,
  ExternalLink,
  LogIn,
  LogOut,
  Menu,
  X
} from "lucide-react";

import { request } from "./api";
import { navigationFor } from "./constants/navigation";

import Home from "./pages/Home";
import University from "./pages/University";
import Guide from "./pages/Guide";
import Housing from "./pages/Housing";
import Profile from "./pages/Profile";
import Admin from "./pages/Admin";
import Announcements from "./pages/Announcements";
import MyInquiries from "./pages/MyInquiries";
import Notifications from "./pages/Notifications";
import AccommodationDetails from "./pages/AccommodationDetails";

import AuthModal from "./components/auth/AuthModal";
import SignInPrompt from "./components/auth/SignInPrompt";

// Official university website
const official = "https://www.unibz.it/en/";

export default function App() {
  const validPages = ["home", "university", "guide", "housing", "favourites", "profile", "announcements", "admin", "inquiries", "notifications"];
  const isValid = key => validPages.includes(key) || /^(housing|inquiries)\/\d+$/.test(key);
  const pageFromHash = () => {
    const key = window.location.hash.replace(/^#\/?/, "") || "home";
    return isValid(key) ? key : "not-found";
  };
  const [page, setPage] = useState(pageFromHash);
  const [user, setUser] = useState(null);
  const [authOpen, setAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState("login");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const accountRef = useRef(null);
  const accountButtonRef = useRef(null);
  const mobileButtonRef = useRef(null);
  const [toast, setToast] = useState("");
  const [profile, setProfile] = useState(null);
  const [university, setUniversity] = useState(null);
  const [housing, setHousing] = useState([]);
  const [notifications,setNotifications]=useState([]);
  const [favourites, setFavourites] = useState([]);
  const [favouritesLoading, setFavouritesLoading] = useState(false);
  const [authReady, setAuthReady] = useState(!localStorage.getItem("oh_token"));
  const [busyIds, setBusyIds] = useState(new Set());
  const pendingIds = useRef(new Set());
  const authReturnPage = useRef(null);
  const session = useRef(0);

  // Keep the visible page in sync with browser navigation and direct links.
  useEffect(() => {
    const onHashChange = () => { setPage(pageFromHash()); setAccountOpen(false); setMobileOpen(false); };
    window.addEventListener("hashchange", onHashChange);
    if (!window.location.hash) window.history.replaceState(null, "", "#/home");
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  // Close the account disclosure on outside click or Escape; return focus on Escape.
  useEffect(() => {
    if (!accountOpen && !mobileOpen) return;
    const outside = event => {
      if (accountOpen && !accountRef.current?.contains(event.target)) setAccountOpen(false);
      if (mobileOpen && !event.target.closest?.(".nav-wrap")) setMobileOpen(false);
    };
    const escape = event => {
      if (event.key !== "Escape") return;
      if (accountOpen) { setAccountOpen(false); accountButtonRef.current?.focus(); }
      if (mobileOpen) { setMobileOpen(false); mobileButtonRef.current?.focus(); }
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => { document.removeEventListener("pointerdown", outside); document.removeEventListener("keydown", escape); };
  }, [accountOpen, mobileOpen]);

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

  useEffect(()=>{setNotifications([])},[user?.id]);
  // One feed for direct messages and inquiry updates. Fetch when the page changes and every 15s.
  useEffect(()=>{
    if(user?.role!=="student"){setNotifications([]);return;}
    let active=true;
    let running=false;
    const load=async()=>{if(running)return;running=true;try{const rows=await request('/notifications');if(active)setNotifications(rows);}catch(e){if(active)console.error(e.message);}finally{running=false;}};
    load();const timer=window.setInterval(load,15000);
    return()=>{active=false;window.clearInterval(timer)};
  },[user?.id,user?.role,page === "notifications"]);
  const markRead=async id=>{
    const current=session.current;
    try{await request(`/notifications/${id}/read`,{method:'PUT'});const rows=await request('/notifications');if(session.current===current)setNotifications(rows);}catch(e){if(session.current===current)notify(e.message);}
  };
  const markAllRead=async()=>{
    const current=session.current;
    try {const ids=notifications.filter(n=>!n.read_at).map(n=>n.id); await Promise.all(ids.map(id=>request(`/notifications/${id}/read`,{method:'PUT'}))); const rows=await request('/notifications');if(session.current===current)setNotifications(rows);}
    catch(e){if(session.current===current){notify(e.message);try{const rows=await request('/notifications');if(session.current===current)setNotifications(rows);}catch{}}}
  };
  const unreadCount=notifications.filter(n=>!n.read_at).length;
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
    setAccountOpen(false);
    window.scrollTo({
      top: 0,
      behavior: "instant"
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

  return (
    <div className="app-shell">
      <a className="skip-link" href="#main-content" onClick={event => {event.preventDefault();document.getElementById("main-content")?.focus();}}>Skip to content</a>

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

          <nav id="main-navigation" aria-label="Main navigation" className={`nav-links ${mobileOpen ? "open" : ""}`}>
            {navigationFor(user?.role).map(([label, key]) => (
              <button
                key={key}
                className={
                  (page === key || page.startsWith(key+"/"))
                    ? "nav-link active"
                    : "nav-link"
                }
                aria-current={(page === key || page.startsWith(key+"/")) ? "page" : undefined}
                onClick={() => navigate(key)}
              >
                {label}{key==="notifications"&&unreadCount>0&&<span className="nav-badge" aria-label={`${unreadCount} unread notifications`}>{unreadCount}</span>}
              </button>
            ))}
          </nav>

          <div className="nav-actions">
            {user ? (
              <div className="account-menu" ref={accountRef}>
                <button ref={accountButtonRef} className="user-chip account-trigger" type="button"
                  onClick={() => { setAccountOpen(v => !v); setMobileOpen(false); }}
                  aria-label="Account options" aria-expanded={accountOpen} aria-controls="account-options">
                  <span className="avatar">{user.name?.[0]?.toUpperCase() || "U"}</span>
                  <span className="account-name">{user.name?.split(" ")[0] || "Account"}</span>
                  <ChevronDown size={15} className={accountOpen ? "account-chevron rotated" : "account-chevron"}/>
                </button>
                {accountOpen && <div className="account-popover" id="account-options">
                  <div className="account-info"><strong>{user.name}</strong><span>{user.role === "admin" ? "Administrator" : "Student"}</span></div>
                  <button type="button" onClick={() => navigate("profile")}><UserRound size={17}/> My Profile</button>
                  <button type="button" className="account-logout" onClick={logout}><LogOut size={17}/> Logout</button>
                </div>}
              </div>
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
            ref={mobileButtonRef}
            onClick={() => { setMobileOpen(v => !v); setAccountOpen(false); }}
            aria-label="Toggle navigation"
            aria-expanded={mobileOpen}
            aria-controls="main-navigation"
          >
            {mobileOpen ? <X /> : <Menu />}
          </button>

        </div>
      </header>

      {/* Main pages */}
      <main id="main-content" tabIndex={-1}>
        {page.startsWith("housing/") && (
          <nav className="breadcrumbs" aria-label="Breadcrumb">
            <button onClick={() => navigate("home")}>Home</button><span aria-hidden="true">/</span>
            <button onClick={() => navigate("housing")}>Accommodation</button><span aria-hidden="true">/</span>
            <strong>Details</strong>
          </nav>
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
            user={user}
            authReady={authReady}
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
        {page.startsWith("housing/") && <AccommodationDetails key={page} user={user} authReady={authReady} openAuth={()=>{authReturnPage.current=page;setAuthMode("login");setAuthOpen(true);}} id={page.split("/")[1]} navigate={navigate} savedIds={savedIds} busyIds={busyIds} favouritesLoading={!authReady || (!!user && favouritesLoading)} onToggle={toggleFavourite} />}
        {(page === "inquiries" || page.startsWith("inquiries/") || page === "notifications") && (
          !authReady ? <section className="section content-section"><p>Loading your account…</p></section> :
          !user ? <section className="section sign-prompt"><h2>Sign in to continue.</h2><button className="btn btn-primary" onClick={()=>{authReturnPage.current=page;setAuthMode("login");setAuthOpen(true);}}>Sign in</button></section> :
          user.role !== "student" ? <section className="section content-section"><h2>Student access required.</h2></section> :
          page === "notifications" ? <Notifications key={user.id} items={notifications} onOpen={markRead} onAllRead={markAllRead} navigate={navigate}/> : <MyInquiries key={user.id} id={page.split("/")[1]} navigate={navigate} housing={housing}/>
        )}
        {page === "admin" && (!authReady ? <section className="section content-section"><p>Loading your account…</p></section> : user?.role === "admin" ? <Admin onChanged={refreshContent}/> : <section className="section content-section"><h2>Administrator access required.</h2></section>)}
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

      {/* Notifications */}
      {toast && (
        <div className="toast">
          <CheckCircle2 size={17} />
          {toast}
        </div>
      )}

    </div>
  );
}
