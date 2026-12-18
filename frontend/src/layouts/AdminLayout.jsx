import { useEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import {
  FiCheckCircle,
  FiClipboard,
  FiFolder,
  FiGrid,
  FiLayers,
  FiUser,
  FiUsers,
} from 'react-icons/fi';
import Navbar from '../components/Navbar';
import Sidebar from '../components/Sidebar';
import Footer from '../components/Footer';
import { getAdminDashboardApi } from '../services/api';

const PAGE_TITLES = {
  '/admin/dashboard': {
    title: 'Admin Dashboard',
    subtitle: 'Monitor pending reviews, claims, and campus returns',
  },
  '/admin/items': {
    title: 'Manage Item Reports',
    subtitle: 'Approve, reject, or inspect lost and found submissions',
  },
  '/admin/claims': {
    title: 'Manage Claims',
    subtitle: 'Verify ownership details and record item handovers',
  },
  '/admin/categories': {
    title: 'Manage Categories',
    subtitle: 'Maintain standardized item categories across the portal',
  },
  '/admin/students': {
    title: 'Manage Students',
    subtitle: 'View registered student accounts and activity counts',
  },
  '/admin/returned': {
    title: 'Returned Items Log',
    subtitle: 'Archive of verified handovers and closed cases',
  },
  '/admin/profile': {
    title: 'Admin Profile',
    subtitle: 'Administrator account details and portal info',
  },
};

export default function AdminLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [badges, setBadges] = useState({ pendingReports: 0, pendingClaims: 0 });
  const { pathname } = useLocation();

  const refreshCounts = () => {
    getAdminDashboardApi()
      .then((data) => {
        if (data?.counts) {
          setBadges({
            pendingReports: data.counts.pending_reports || 0,
            pendingClaims: data.counts.pending_claims || 0,
          });
        }
      })
      .catch(() => {});
  };

  useEffect(() => {
    refreshCounts();
  }, [pathname]);

  const meta = PAGE_TITLES[pathname] || {
    title: 'Admin Console',
    subtitle: 'Smart Lost & Found Portal',
  };

  const sections = [
    {
      label: 'Administration',
      items: [
        { to: '/admin/dashboard', label: 'Dashboard', icon: <FiGrid /> },
        {
          to: '/admin/items',
          label: 'Manage Items',
          icon: <FiClipboard />,
          badge: badges.pendingReports,
        },
        {
          to: '/admin/claims',
          label: 'Manage Claims',
          icon: <FiCheckCircle />,
          badge: badges.pendingClaims,
        },
        {
          to: '/admin/returned',
          label: 'Returned Items',
          icon: <FiLayers />,
        },
      ],
    },
    {
      label: 'Directory',
      items: [
        {
          to: '/admin/categories',
          label: 'Categories',
          icon: <FiFolder />,
        },
        {
          to: '/admin/students',
          label: 'Students',
          icon: <FiUsers />,
        },
      ],
    },
    {
      label: 'Account',
      items: [{ to: '/admin/profile', label: 'Profile', icon: <FiUser /> }],
    },
  ];

  return (
    <div className="app-shell">
      <Sidebar
        sections={sections}
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        isAdminMode
      />

      <div className="app-main">
        <Navbar
          title={meta.title}
          subtitle={meta.subtitle}
          onToggleSidebar={() => setSidebarOpen((prev) => !prev)}
          profilePath="/admin/profile"
        />

        <main className="app-content">
          <Outlet context={{ refreshCounts }} />
        </main>

        <Footer />
      </div>
    </div>
  );
}

