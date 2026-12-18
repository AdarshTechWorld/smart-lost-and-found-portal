import { useEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import {
  FiAlertCircle,
  FiBell,
  FiCheckSquare,
  FiCompass,
  FiFileText,
  FiHome,
  FiPlusCircle,
  FiUser,
} from 'react-icons/fi';
import Navbar from '../components/Navbar';
import Sidebar from '../components/Sidebar';
import Footer from '../components/Footer';
import { getNotificationsApi } from '../services/api';

const PAGE_TITLES = {
  '/student/dashboard': {
    title: 'Student Dashboard',
    subtitle: 'Overview of your reports, claims, and possible matches',
  },
  '/student/browse': {
    title: 'Browse Campus Items',
    subtitle: 'Search approved lost and found reports across campus',
  },
  '/student/report-lost': {
    title: 'Report Lost Item',
    subtitle: 'Publish details to help the campus locate your item',
  },
  '/student/report-found': {
    title: 'Report Found Item',
    subtitle: 'Help return a found item to its rightful owner',
  },
  '/student/my-reports': {
    title: 'My Reports',
    subtitle: 'Track approval status and possible matches for your submissions',
  },
  '/student/my-claims': {
    title: 'My Claims',
    subtitle: 'Monitor the verification status of your ownership claims',
  },
  '/student/notifications': {
    title: 'Notifications',
    subtitle: 'Updates on report approvals, matches, and claims',
  },
  '/student/profile': {
    title: 'My Profile',
    subtitle: 'Manage your student account information',
  },
};

export default function StudentLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const { pathname } = useLocation();

  useEffect(() => {
    let active = true;
    getNotificationsApi()
      .then((list) => {
        if (active && Array.isArray(list)) {
          setUnreadCount(list.filter((n) => !n.is_read).length);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [pathname]);

  const meta =
    PAGE_TITLES[pathname] ||
    (pathname.startsWith('/student/items/')
      ? {
          title: 'Item Details',
          subtitle: 'Inspect report information and rule-based match suggestions',
        }
      : pathname.startsWith('/student/claim/')
        ? {
            title: 'Submit Ownership Claim',
            subtitle: 'Provide proof of ownership for administrator verification',
          }
        : {
            title: 'Student Portal',
            subtitle: 'Smart Lost & Found Portal',
          });

  const sections = [
    {
      label: 'Overview',
      items: [
        { to: '/student/dashboard', label: 'Dashboard', icon: <FiHome /> },
        { to: '/student/browse', label: 'Browse Items', icon: <FiCompass /> },
      ],
    },
    {
      label: 'Reports & Claims',
      items: [
        {
          to: '/student/report-lost',
          label: 'Report Lost',
          icon: <FiAlertCircle />,
        },
        {
          to: '/student/report-found',
          label: 'Report Found',
          icon: <FiPlusCircle />,
        },
        {
          to: '/student/my-reports',
          label: 'My Reports',
          icon: <FiFileText />,
        },
        {
          to: '/student/my-claims',
          label: 'My Claims',
          icon: <FiCheckSquare />,
        },
      ],
    },
    {
      label: 'Account',
      items: [
        {
          to: '/student/notifications',
          label: 'Notifications',
          icon: <FiBell />,
          badge: unreadCount,
        },
        { to: '/student/profile', label: 'Profile', icon: <FiUser /> },
      ],
    },
  ];

  return (
    <div className="app-shell">
      <Sidebar
        sections={sections}
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />

      <div className="app-main">
        <Navbar
          title={meta.title}
          subtitle={meta.subtitle}
          unreadCount={unreadCount}
          onToggleSidebar={() => setSidebarOpen((prev) => !prev)}
          notificationsPath="/student/notifications"
          profilePath="/student/profile"
        />

        <main className="app-content">
          <Outlet context={{ refreshUnread: () => {
            getNotificationsApi()
              .then((list) =>
                setUnreadCount(
                  Array.isArray(list) ? list.filter((n) => !n.is_read).length : 0
                )
              )
              .catch(() => {});
          } }} />
        </main>

        <Footer />
      </div>
    </div>
  );
}

