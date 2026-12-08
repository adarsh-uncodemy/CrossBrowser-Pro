
import { useEffect, useRef, useState } from 'react';
import {
  Navigate,
  NavLink,
  Outlet,
  Route,
  Routes,
  useLocation,
  useNavigate
} from 'react-router-dom';

import {
  ArrowUpRight,
  Bug,
  Check,
  ChevronDown,
  CircleHelp,
  Command,
  FlaskConical,
  FolderKanban,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  ShieldCheck,
  Sparkles,
  UserRound,
  X
} from 'lucide-react';

import { useAuth } from './context/AuthContext.jsx';
import Toast from './components/Toast.jsx';
import LoginPage from './pages/LoginPage.jsx';
import DashboardPage from './pages/DashboardPage.jsx';
import ProjectsPage from './pages/ProjectsPage.jsx';
import RunsPage from './pages/RunsPage.jsx';
import RunDetailPage from './pages/RunDetailPage.jsx';
import IssuesPage from './pages/IssuesPage.jsx';
import SettingsPage from './pages/SettingsPage.jsx';


function Protected({ children }) {
  const { user, checking } = useAuth();

  if (checking) {
    return (
      <div className="app-loading">
        <div className="brand-mark">
          <Command size={24} />
        </div>
        <span>Preparing your workspace…</span>
      </div>
    );
  }

  return user ? children : <Navigate to="/login" replace />;
}


function Shell({ notify }) {
  const { user, logout } = useAuth();

  const location = useLocation();
  const navigate = useNavigate();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [workspaceOpen, setWorkspaceOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const workspaceRef = useRef(null);
  const profileRef = useRef(null);

  const page =
    location.pathname.startsWith('/runs/') &&
    location.pathname !== '/runs'
      ? 'Run details'
      : ({
          '/': 'Overview',
          '/projects': 'Projects',
          '/runs': 'Test runs',
          '/issues': 'Issues',
          '/settings': 'Settings'
        }[location.pathname] || 'Workspace');

  const displayName = user?.name || 'Demo Tester';
  const email = user?.email || 'No email available';

  const initial =
    displayName.trim().charAt(0).toUpperCase() || 'D';

  const navItems = [
    {
      to: '/',
      label: 'Overview',
      icon: LayoutDashboard,
      end: true
    },
    {
      to: '/projects',
      label: 'Projects',
      icon: FolderKanban
    },
    {
      to: '/runs',
      label: 'Test runs',
      icon: FlaskConical
    },
    {
      to: '/issues',
      label: 'Issues',
      icon: Bug
    }
  ];


  // Close dropdowns when clicking outside.

  useEffect(() => {
    function handlePointerDown(event) {

      if (
        workspaceRef.current &&
        !workspaceRef.current.contains(event.target)
      ) {
        setWorkspaceOpen(false);
      }

      if (
        profileRef.current &&
        !profileRef.current.contains(event.target)
      ) {
        setProfileOpen(false);
      }
    }

    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        setWorkspaceOpen(false);
        setProfileOpen(false);
      }
    }

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };

  }, []);


  // Close menus after navigation.

  useEffect(() => {
    setWorkspaceOpen(false);
    setProfileOpen(false);
    setMobileOpen(false);
  }, [location.pathname]);


  function goTo(path) {
    setWorkspaceOpen(false);
    setProfileOpen(false);
    setMobileOpen(false);

    navigate(path);
  }


  // Logout functionality.

  function handleLogout() {
    setWorkspaceOpen(false);
    setProfileOpen(false);
    setMobileOpen(false);

    logout();

    notify('You have been signed out.', 'info');

    navigate('/login', { replace: true });
  }


  return (
    <div className="app-shell">

      {/* Mobile background overlay */}

      {mobileOpen && (
        <button
          className="mobile-scrim"
          aria-label="Close navigation"
          onClick={() => setMobileOpen(false)}
        />
      )}


      {/* SIDEBAR */}

      <aside
        className={`sidebar ${mobileOpen ? 'sidebar-open' : ''}`}
      >

        {/* BRAND */}

        <div className="sidebar-brand">

          <div className="brand-mark">
            <Command size={23} />
          </div>

          <div className="brand-wordmark">
            crossbrowser<span>pro</span>
            <small>QUALITY ENGINEERING</small>
          </div>

          <button
            className="icon-button sidebar-close"
            onClick={() => setMobileOpen(false)}
            aria-label="Close menu"
            type="button"
          >
            <X size={18} />
          </button>

        </div>


        {/* WORKSPACE DROPDOWN */}

        <div className="workspace-picker" ref={workspaceRef}>

          <button
            className="workspace-switch"
            type="button"
            aria-haspopup="menu"
            aria-expanded={workspaceOpen}
            aria-controls="workspace-dropdown"
            onClick={() => {
              setWorkspaceOpen(open => !open);
              setProfileOpen(false);
            }}
          >

            <span className="workspace-avatar">
              {initial}
            </span>

            <span className="workspace-switch-copy">

              <b>{displayName}</b>

              <small>Personal workspace</small>

            </span>

            <ChevronDown
              className={`workspace-chevron ${
                workspaceOpen ? 'is-open' : ''
              }`}
              size={15}
            />

          </button>


          {workspaceOpen && (

            <div
              className="workspace-menu"
              id="workspace-dropdown"
              role="menu"
            >

              <div className="dropdown-label">
                CURRENT WORKSPACE
              </div>


              <div className="workspace-current">

                <span className="workspace-avatar workspace-avatar-small">
                  {initial}
                </span>

                <span className="workspace-current-copy">
                  <b>Personal workspace</b>
                  <small>{displayName}</small>
                </span>

                <Check
                  size={15}
                  className="workspace-current-check"
                />

              </div>


              <div className="dropdown-separator" />


              <button
                className="dropdown-action"
                type="button"
                role="menuitem"
                onClick={() => goTo('/projects')}
              >
                <FolderKanban size={16} />

                <span>View projects</span>

                <ArrowUpRight
                  size={13}
                  className="dropdown-trailing-icon"
                />
              </button>


              <button
                className="dropdown-action"
                type="button"
                role="menuitem"
                onClick={() => goTo('/settings')}
              >
                <Settings size={16} />

                <span>Workspace settings</span>

                <ArrowUpRight
                  size={13}
                  className="dropdown-trailing-icon"
                />
              </button>

            </div>

          )}

        </div>


        {/* MAIN NAVIGATION */}

        <div className="nav-caption">
          WORKSPACE
        </div>

        <nav
          className="side-nav"
          aria-label="Workspace navigation"
        >

          {navItems.map(item => (

            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                `nav-link ${isActive ? 'active' : ''}`
              }
            >

              <item.icon size={18} />

              <span>{item.label}</span>

              {item.to === '/issues' && (
                <span className="nav-pill">!</span>
              )}

            </NavLink>

          ))}

        </nav>


        {/* PREFERENCES */}

        <div className="nav-caption nav-caption-spaced">
          PREFERENCES
        </div>

        <nav
          className="side-nav"
          aria-label="Preferences"
        >

          <NavLink
            to="/settings"
            onClick={() => setMobileOpen(false)}
            className={({ isActive }) =>
              `nav-link ${isActive ? 'active' : ''}`
            }
          >

            <Settings size={18} />

            <span>Settings</span>

          </NavLink>


          <a
            className="nav-link"
            href="https://playwright.dev/docs/intro"
            target="_blank"
            rel="noreferrer"
            onClick={() => setMobileOpen(false)}
          >

            <CircleHelp size={18} />

            <span>Documentation</span>

            <ArrowUpRight
              size={13}
              className="external-icon"
            />

          </a>

        </nav>


        {/* FLEXIBLE SIDEBAR SPACE */}

        <div className="sidebar-spacer" />


        {/* PROMO CARD */}

        <section
          className="sidebar-promo"
          aria-label="CrossBrowser Pro information"
        >

          <div className="promo-orbit">
            <Sparkles size={17} />
          </div>

          <b>Ship with confidence.</b>

          <p>
            Catch browser-specific issues before your users do.
          </p>

          <span>Built for modern QA teams</span>

        </section>


        {/* SIDEBAR USER */}

        <div className="sidebar-user">

          <div className="user-avatar">
            {initial}
          </div>

          <div className="user-meta">
            <b>{displayName}</b>
            <small>{email}</small>
          </div>

          <button
            className="icon-button logout-button"
            onClick={handleLogout}
            aria-label="Sign out"
            title="Sign out"
            type="button"
          >
            <LogOut size={17} />
          </button>

        </div>

      </aside>



      {/* MAIN CONTENT */}

      <main className="main-area">

        {/* TOPBAR */}

        <header className="topbar">

          <div className="topbar-left">

            <button
              className="icon-button mobile-menu-button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
              type="button"
            >
              <Menu size={20} />
            </button>

            <div className="breadcrumbs">

              <span>Workspace</span>

              <span className="crumb-slash">/</span>

              <b>{page}</b>

            </div>

          </div>


          <div className="topbar-right">

            <div className="system-status">
              <span className="online-dot" />
              Workspace active
            </div>

            <div className="topbar-divider" />


            {/* PROFILE DROPDOWN */}

            <div
              className="profile-menu-wrap"
              ref={profileRef}
            >

              <button
                className="topbar-avatar topbar-avatar-button"
                type="button"
                aria-label="Open profile menu"
                aria-haspopup="menu"
                aria-expanded={profileOpen}
                aria-controls="profile-dropdown"
                onClick={() => {
                  setProfileOpen(open => !open);
                  setWorkspaceOpen(false);
                }}
              >
                {initial}
              </button>


              {profileOpen && (

                <div
                  className="profile-menu"
                  id="profile-dropdown"
                  role="menu"
                >

                  <div className="profile-menu-header">

                    <span className="profile-menu-avatar">
                      {initial}
                    </span>

                    <span className="profile-menu-identity">

                      <b>{displayName}</b>

                      <small>{email}</small>

                    </span>

                  </div>


                  <div className="dropdown-separator" />


                  <button
                    className="dropdown-action"
                    type="button"
                    role="menuitem"
                    onClick={() => goTo('/settings')}
                  >

                    <UserRound size={16} />

                    <span>Account & settings</span>

                    <ArrowUpRight
                      size={13}
                      className="dropdown-trailing-icon"
                    />

                  </button>


                  <button
                    className="dropdown-action dropdown-action-danger"
                    type="button"
                    role="menuitem"
                    onClick={handleLogout}
                  >

                    <LogOut size={16} />

                    <span>Sign out</span>

                  </button>

                </div>

              )}

            </div>

          </div>

        </header>


        {/* PAGE CONTENT */}

        <div className="page-content">
          <Outlet context={{ notify }} />
        </div>


        {/* FOOTER */}

        <footer className="app-footer">

          <span>
            © {new Date().getFullYear()} CrossBrowser Pro
          </span>

          <span>
            <ShieldCheck size={13} />
            Built for dependable releases
          </span>

          <span>v1.0.0</span>

        </footer>

      </main>

    </div>
  );
}



export default function App() {

  const [toast, setToast] = useState(null);

  const notify = (message, type = 'success') =>
    setToast({
      message,
      type,
      key: Date.now()
    });

  const dismiss = () => setToast(null);


  return (

    <>

      <Toast
        toast={toast}
        onClose={dismiss}
      />

      <Routes>

        <Route
          path="/login"
          element={
            <LoginPage
              mode="login"
              notify={notify}
            />
          }
        />

        <Route
          path="/register"
          element={
            <LoginPage
              mode="register"
              notify={notify}
            />
          }
        />


        <Route
          element={
            <Protected>
              <Shell notify={notify} />
            </Protected>
          }
        >

          <Route
            index
            element={<DashboardPage />}
          />

          <Route
            path="projects"
            element={<ProjectsPage />}
          />

          <Route
            path="runs"
            element={<RunsPage />}
          />

          <Route
            path="runs/:id"
            element={<RunDetailPage />}
          />

          <Route
            path="issues"
            element={<IssuesPage />}
          />

          <Route
            path="settings"
            element={<SettingsPage />}
          />

        </Route>


        <Route
          path="*"
          element={<Navigate to="/" replace />}
        />

      </Routes>

    </>

  );

}
