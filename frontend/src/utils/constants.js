export const APP_NAME = 'Smart Lost & Found Portal';
export const INSTITUTION_NAME = 'Institute of Management & Research, Ghaziabad';
export const INSTITUTION_SHORT = 'IMR Ghaziabad';

export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000/api';

// Toggle to `false` once all Django REST endpoints are live and connected
export const USE_MOCK_API =
  import.meta.env.VITE_USE_MOCK_API !== 'false';

export const STORAGE_KEYS = {
  ACCESS_TOKEN: 'slf_access_token',
  REFRESH_TOKEN: 'slf_refresh_token',
  CURRENT_USER: 'slf_current_user',
  DB: 'slf_mock_db_v1',
};

export const ROLES = {
  STUDENT: 'STUDENT',
  ADMIN: 'ADMIN',
};

export const REPORT_TYPES = {
  LOST: 'LOST',
  FOUND: 'FOUND',
};

export const ITEM_STATUSES = {
  PENDING: 'PENDING',
  APPROVED: 'APPROVED',
  REJECTED: 'REJECTED',
  RETURNED: 'RETURNED',
  CLOSED: 'CLOSED',
};

export const CLAIM_STATUSES = {
  PENDING: 'PENDING',
  APPROVED: 'APPROVED',
  REJECTED: 'REJECTED',
};

export const STATUS_META = {
  PENDING: { label: 'Pending', className: 'status-pending' },
  APPROVED: { label: 'Approved', className: 'status-approved' },
  REJECTED: { label: 'Rejected', className: 'status-rejected' },
  RETURNED: { label: 'Returned', className: 'status-returned' },
  CLOSED: { label: 'Closed', className: 'status-closed' },
  LOST: { label: 'Lost', className: 'type-lost' },
  FOUND: { label: 'Found', className: 'type-found' },
};

export const ALLOWED_IMAGE_TYPES = [
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
];

export const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

export const CAMPUS_LOCATIONS = [
  'Main Block Lobby',
  'Central Library',
  'Computer Lab 1',
  'Computer Lab 2',
  'Seminar Hall',
  'MCA Classroom Block',
  'Cafeteria / Canteen',
  'Auditorium',
  'Sports Ground',
  'Parking Area',
  'Admin Office Corridor',
  'Hostel Gate',
];

// Transparent weighted rule-based matching logic (out of 100) from project spec
export const MATCH_WEIGHTS = {
  CATEGORY: 30,
  ITEM_NAME: 30,
  DESCRIPTION: 20,
  LOCATION: 10,
  DATE: 10,
};

export const MATCH_THRESHOLD = 60;

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'with', 'near', 'from', 'was', 'has', 'have',
  'that', 'this', 'into', 'your', 'mine', 'lost', 'found', 'item', 'very',
  'color', 'colour', 'some', 'inside', 'around', 'left', 'about', 'there',
]);

function tokenize(text = '') {
  return new Set(
    String(text)
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter((w) => w.length >= 2 && !STOP_WORDS.has(w))
  );
}

function jaccardSimilarity(setA, setB) {
  if (!setA.size || !setB.size) return 0;
  let common = 0;
  setA.forEach((word) => {
    if (setB.has(word)) common += 1;
  });
  const union = new Set([...setA, ...setB]).size;
  return union ? common / union : 0;
}

/**
 * Calculates a transparent rule-based match score (0-100) between two reports
 * of opposite types (LOST vs FOUND).
 */
export function calculateMatchScore(source, candidate) {
  if (!source || !candidate || source.id === candidate.id) {
    return null;
  }
  if (source.report_type === candidate.report_type) {
    return null;
  }

  let categoryScore = 0;
  if (Number(source.category) === Number(candidate.category)) {
    categoryScore = MATCH_WEIGHTS.CATEGORY;
  }

  const nameTokensA = tokenize(source.item_name);
  const nameTokensB = tokenize(candidate.item_name);
  const nameRatio = jaccardSimilarity(nameTokensA, nameTokensB);
  const nameSubstringBonus =
    source.item_name &&
    candidate.item_name &&
    (source.item_name.toLowerCase().includes(candidate.item_name.toLowerCase()) ||
      candidate.item_name.toLowerCase().includes(source.item_name.toLowerCase()))
      ? 0.65
      : 0;
  const itemNameScore = Math.round(
    MATCH_WEIGHTS.ITEM_NAME * Math.min(1, Math.max(nameRatio, nameSubstringBonus))
  );

  const descTokensA = tokenize(`${source.item_name} ${source.description}`);
  const descTokensB = tokenize(`${candidate.item_name} ${candidate.description}`);
  let commonKeywords = 0;
  descTokensA.forEach((w) => {
    if (descTokensB.has(w)) commonKeywords += 1;
  });
  const descScore = Math.min(
    MATCH_WEIGHTS.DESCRIPTION,
    Math.round(
      MATCH_WEIGHTS.DESCRIPTION *
        Math.min(1, commonKeywords / Math.max(1, Math.min(descTokensA.size, 4)))
    )
  );

  let locationScore = 0;
  const locA = (source.location || '').toLowerCase().trim();
  const locB = (candidate.location || '').toLowerCase().trim();
  if (locA && locB) {
    if (locA === locB) {
      locationScore = MATCH_WEIGHTS.LOCATION;
    } else if (locA.includes(locB) || locB.includes(locA)) {
      locationScore = Math.round(MATCH_WEIGHTS.LOCATION * 0.7);
    } else if (jaccardSimilarity(tokenize(locA), tokenize(locB)) > 0) {
      locationScore = Math.round(MATCH_WEIGHTS.LOCATION * 0.5);
    }
  }

  let dateScore = 0;
  if (source.report_date && candidate.report_date) {
    const diffMs = Math.abs(
      new Date(source.report_date).getTime() -
        new Date(candidate.report_date).getTime()
    );
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
    if (diffDays <= 1) dateScore = MATCH_WEIGHTS.DATE;
    else if (diffDays <= 3) dateScore = 8;
    else if (diffDays <= 7) dateScore = 6;
    else if (diffDays <= 14) dateScore = 3;
  }

  const total = categoryScore + itemNameScore + descScore + locationScore + dateScore;

  return {
    total,
    breakdown: {
      category: categoryScore,
      item_name: itemNameScore,
      description: descScore,
      location: locationScore,
      date: dateScore,
    },
  };
}

export function formatDate(dateString) {
  if (!dateString) return '—';
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return dateString;
  return date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function formatDateTime(dateString) {
  if (!dateString) return '—';
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return dateString;
  return date.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function validateImageFile(file) {
  if (!file) return null;
  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
    return 'Please upload a valid image file (JPG, PNG, or WEBP).';
  }
  if (file.size > MAX_IMAGE_SIZE_BYTES) {
    return 'Image size must be 5 MB or less.';
  }
  return null;
}

export function getUserRole(user) {
  if (!user) return null;
  if (user.is_staff || user.is_superuser || user.role === ROLES.ADMIN) {
    return ROLES.ADMIN;
  }
  return ROLES.STUDENT;
}

export function getInitials(user) {
  if (!user) return 'U';
  const full =
    user.full_name?.trim() ||
    `${user.first_name || ''} ${user.last_name || ''}`.trim() ||
    user.username ||
    'U';
  const parts = full.split(/\s+/).filter(Boolean);
  return parts
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');
}

// Placeholder SVG data URI for items without an uploaded image
export function getCategoryAccentColor(categoryName = '') {
  const map = {
    'Identity Cards': '#142a40',
    Electronics: '#1d4ed8',
    'Books & Notes': '#0f766e',
    'Keys & Wallets': '#9a3412',
    'Water Bottles': '#0369a1',
    'Bags & Accessories': '#6d28d9',
    Other: '#475569',
  };
  return map[categoryName] || '#142a40';
}

export const DEMO_CREDENTIALS = {
  student: {
    username: 'adarsh',
    password: 'password123',
    label: 'Student Demo',
  },
  admin: {
    username: 'admin',
    password: 'password123',
    label: 'Admin Demo',
  },
};

export function createSeedDatabase() {
  const now = new Date().toISOString();
  return {
    users: [
      {
        id: 1,
        username: 'admin',
        first_name: 'Campus',
        last_name: 'Administrator',
        full_name: 'Campus Administrator',
        email: 'admin@imr.edu.in',
        password: 'password123',
        department: 'Student Welfare Cell',
        roll_number: 'STAFF-001',
        phone: '+91 98100 00001',
        is_staff: true,
        is_superuser: true,
        is_active: true,
        created_at: '2026-11-01T09:00:00.000Z',
      },
      {
        id: 2,
        username: 'adarsh',
        first_name: 'Adarsh',
        last_name: 'Sharma',
        full_name: 'Adarsh Sharma',
        email: 'adarsh@imr.edu.in',
        password: 'password123',
        department: 'MCA — Semester III',
        roll_number: 'IMR-MCA-2025-014',
        phone: '+91 98100 12345',
        is_staff: false,
        is_superuser: false,
        is_active: true,
        created_at: '2026-11-05T10:15:00.000Z',
      },
      {
        id: 3,
        username: 'priya',
        first_name: 'Priya',
        last_name: 'Verma',
        full_name: 'Priya Verma',
        email: 'priya@imr.edu.in',
        password: 'password123',
        department: 'MCA — Semester I',
        roll_number: 'IMR-MCA-2026-008',
        phone: '+91 98100 22334',
        is_staff: false,
        is_superuser: false,
        is_active: true,
        created_at: '2026-11-08T11:30:00.000Z',
      },
      {
        id: 4,
        username: 'rohit',
        first_name: 'Rohit',
        last_name: 'Gupta',
        full_name: 'Rohit Gupta',
        email: 'rohit@imr.edu.in',
        password: 'password123',
        department: 'MBA — Semester II',
        roll_number: 'IMR-MBA-2025-042',
        phone: '+91 98100 55443',
        is_staff: false,
        is_superuser: false,
        is_active: true,
        created_at: '2026-11-12T14:20:00.000Z',
      },
    ],
    categories: [
      {
        id: 1,
        category_name: 'Identity Cards',
        description: 'College ID cards, library cards, and bus passes.',
        is_active: true,
        created_at: '2026-11-01T09:00:00.000Z',
      },
      {
        id: 2,
        category_name: 'Electronics',
        description: 'Chargers, earphones, calculators, USB drives, and phones.',
        is_active: true,
        created_at: '2026-11-01T09:00:00.000Z',
      },
      {
        id: 3,
        category_name: 'Books & Notes',
        description: 'Textbooks, lab manuals, spirals, and handwritten notebooks.',
        is_active: true,
        created_at: '2026-11-01T09:00:00.000Z',
      },
      {
        id: 4,
        category_name: 'Keys & Wallets',
        description: 'Hostel/bike keys, keychains, wallets, and purses.',
        is_active: true,
        created_at: '2026-11-01T09:00:00.000Z',
      },
      {
        id: 5,
        category_name: 'Water Bottles',
        description: 'Steel flasks, sippers, and insulated bottles.',
        is_active: true,
        created_at: '2026-11-01T09:00:00.000Z',
      },
      {
        id: 6,
        category_name: 'Bags & Accessories',
        description: 'Backpacks, laptop sleeves, glasses, and watches.',
        is_active: true,
        created_at: '2026-11-01T09:00:00.000Z',
      },
      {
        id: 7,
        category_name: 'Other',
        description: 'Miscellaneous personal campus belongings.',
        is_active: true,
        created_at: '2026-11-01T09:00:00.000Z',
      },
    ],
    items: [
      {
        id: 101,
        user: 2,
        category: 2,
        item_name: 'Black HP Laptop Charger 65W',
        description:
          'Black HP 65W barrel-pin laptop charger with a velcro cable tie and small white tape near the adapter block.',
        report_type: 'LOST',
        location: 'Computer Lab 2',
        item_image: null,
        report_date: '2026-12-15',
        status: 'APPROVED',
        created_at: '2026-12-15T15:10:00.000Z',
        updated_at: '2026-12-15T16:00:00.000Z',
      },
      {
        id: 102,
        user: 3,
        category: 2,
        item_name: 'HP Laptop Charger (Black)',
        description:
          'Found a black HP 65W laptop charger plugged near row 3 seat 5 with a neat velcro strap and white label mark.',
        report_type: 'FOUND',
        location: 'Computer Lab 2',
        item_image: null,
        report_date: '2026-12-15',
        status: 'APPROVED',
        created_at: '2026-12-15T17:20:00.000Z',
        updated_at: '2026-12-15T18:00:00.000Z',
      },
      {
        id: 103,
        user: 4,
        category: 1,
        item_name: 'MCA Student ID Card with Blue Lanyard',
        description:
          'College identity card inside a transparent sleeve with a navy blue IMR lanyard left near the reading desk.',
        report_type: 'FOUND',
        location: 'Central Library',
        item_image: null,
        report_date: '2026-12-16',
        status: 'APPROVED',
        created_at: '2026-12-16T11:30:00.000Z',
        updated_at: '2026-12-16T12:15:00.000Z',
      },
      {
        id: 104,
        user: 2,
        category: 5,
        item_name: 'Silver Milton Thermosteel Bottle',
        description:
          '750ml silver stainless steel water bottle with a matte black cap and slight dent near the bottom rim.',
        report_type: 'LOST',
        location: 'Seminar Hall',
        item_image: null,
        report_date: '2026-12-14',
        status: 'APPROVED',
        created_at: '2026-12-14T14:40:00.000Z',
        updated_at: '2026-12-14T16:10:00.000Z',
      },
      {
        id: 105,
        user: 3,
        category: 3,
        item_name: 'DBMS Spiral Notebook & Blue Pen',
        description:
          'Green cover spiral notebook containing MCA Semester III DBMS notes and ER diagrams with a blue Pilot pen.',
        report_type: 'LOST',
        location: 'MCA Classroom Block',
        item_image: null,
        report_date: '2026-12-17',
        status: 'PENDING',
        created_at: '2026-12-17T10:05:00.000Z',
        updated_at: '2026-12-17T10:05:00.000Z',
      },
      {
        id: 106,
        user: 4,
        category: 4,
        item_name: 'Brown Leather Wallet',
        description:
          'Folded dark brown leather wallet found on a bench outside the canteen. Handed over safely to the admin office.',
        report_type: 'FOUND',
        location: 'Cafeteria / Canteen',
        item_image: null,
        report_date: '2026-12-16',
        status: 'PENDING',
        created_at: '2026-12-16T16:50:00.000Z',
        updated_at: '2026-12-16T16:50:00.000Z',
      },
      {
        id: 107,
        user: 3,
        category: 4,
        item_name: 'Honda Bike Key with Red Tag',
        description:
          'Single black Honda motorcycle key attached to a braided red keychain near the gate.',
        report_type: 'FOUND',
        location: 'Parking Area',
        item_image: null,
        report_date: '2026-12-10',
        status: 'RETURNED',
        handover_to: 'Rohit Gupta',
        handover_date: '2026-12-12',
        handover_notes: 'Verified RC photo and duplicate key at Student Welfare Cell.',
        created_at: '2026-12-10T12:15:00.000Z',
        updated_at: '2026-12-12T15:00:00.000Z',
      },
      {
        id: 108,
        user: 2,
        category: 6,
        item_name: 'Black Casio Digital Wrist Watch',
        description:
          'Classic black strap Casio digital watch misplaced near the washbasin corridor.',
        report_type: 'LOST',
        location: 'Main Block Lobby',
        item_image: null,
        report_date: '2026-12-08',
        status: 'REJECTED',
        admin_note: 'Duplicate of an earlier closed report submitted on the same day.',
        created_at: '2026-12-08T13:10:00.000Z',
        updated_at: '2026-12-09T09:40:00.000Z',
      },
    ],
    claims: [
      {
        id: 201,
        item_report: 102,
        claimant: 2,
        claim_description:
          'This matches the charger I lost in Computer Lab 2 during the Django practical. The adapter brick has a small piece of white masking tape with my initials A.S. on the underside.',
        status: 'PENDING',
        admin_note: '',
        created_at: '2026-12-16T09:15:00.000Z',
        updated_at: '2026-12-16T09:15:00.000Z',
      },
      {
        id: 202,
        item_report: 107,
        claimant: 4,
        claim_description:
          'Honda Splendor key with a red braided cloth tag purchased from Ghaziabad market. I can show the vehicle RC and helmet lock match.',
        status: 'APPROVED',
        admin_note: 'Ownership verified in person at the admin counter.',
        created_at: '2026-12-11T10:30:00.000Z',
        updated_at: '2026-12-12T14:30:00.000Z',
      },
    ],
    notifications: [
      {
        id: 301,
        user: 2,
        message:
          'Your report "Black HP Laptop Charger 65W" has been approved and is now searchable.',
        is_read: false,
        created_at: '2026-12-15T16:00:00.000Z',
      },
      {
        id: 302,
        user: 2,
        message:
          'Possible match found! "HP Laptop Charger (Black)" scored high against your lost report.',
        is_read: false,
        created_at: '2026-12-15T18:05:00.000Z',
      },
      {
        id: 303,
        user: 2,
        message:
          'Your ownership claim for "HP Laptop Charger (Black)" is pending administrator review.',
        is_read: true,
        created_at: '2026-12-16T09:16:00.000Z',
      },
      {
        id: 304,
        user: 1,
        message:
          'New claim submitted for "HP Laptop Charger (Black)" awaiting review.',
        is_read: false,
        created_at: '2026-12-16T09:16:00.000Z',
      },
      {
        id: 305,
        user: 1,
        message:
          '2 item reports are pending administrator approval.',
        is_read: false,
        created_at: now,
      },
    ],
  };
}

