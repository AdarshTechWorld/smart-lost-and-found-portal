import axios from 'axios';
import {
  API_BASE_URL,
  MATCH_THRESHOLD,
  STORAGE_KEYS,
  USE_MOCK_API,
  calculateMatchScore,
  createSeedDatabase,
} from '../utils/constants';

/* -------------------------------------------------------------------------- */
/* Axios instance configured for Django REST Framework + SimpleJWT            */
/* Set VITE_USE_MOCK_API=false in .env when connecting to the live backend.   */
/* -------------------------------------------------------------------------- */
export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

apiClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem(STORAGE_KEYS.ACCESS_TOKEN);
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    if (
      !USE_MOCK_API &&
      error.response?.status === 401 &&
      !originalRequest._retry
    ) {
      originalRequest._retry = true;
      const refresh = localStorage.getItem(STORAGE_KEYS.REFRESH_TOKEN);
      if (refresh) {
        try {
          const { data } = await axios.post(
            `${API_BASE_URL}/auth/token/refresh/`,
            { refresh }
          );
          if (data?.access) {
            localStorage.setItem(STORAGE_KEYS.ACCESS_TOKEN, data.access);
            originalRequest.headers.Authorization = `Bearer ${data.access}`;
            return apiClient(originalRequest);
          }
        } catch {
          localStorage.removeItem(STORAGE_KEYS.ACCESS_TOKEN);
          localStorage.removeItem(STORAGE_KEYS.REFRESH_TOKEN);
          localStorage.removeItem(STORAGE_KEYS.CURRENT_USER);
        }
      }
    }
    return Promise.reject(error);
  }
);

/* -------------------------------------------------------------------------- */
/* LocalStorage-backed mock database (active when USE_MOCK_API is true)       */
/* -------------------------------------------------------------------------- */
const delay = (ms = 180) => new Promise((resolve) => setTimeout(resolve, ms));

function loadDb() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.DB);
    if (raw) {
      return JSON.parse(raw);
    }
  } catch {
    // Fall back to fresh seed
  }
  const seed = createSeedDatabase();
  localStorage.setItem(STORAGE_KEYS.DB, JSON.stringify(seed));
  return seed;
}

function saveDb(db) {
  localStorage.setItem(STORAGE_KEYS.DB, JSON.stringify(db));
}

function sanitizeUser(user) {
  if (!user) return null;
  const safe = { ...user };
  delete safe.password;
  return {
    ...safe,
    full_name:
      safe.full_name ||
      `${safe.first_name || ''} ${safe.last_name || ''}`.trim() ||
      safe.username,
  };
}

function getCurrentMockUser(db) {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.CURRENT_USER);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return db.users.find((u) => u.id === parsed.id) || parsed;
  } catch {
    return null;
  }
}

function nextId(list) {
  if (!list.length) return 1;
  return Math.max(...list.map((x) => Number(x.id) || 0)) + 1;
}

function pushNotification(db, userId, message) {
  if (!userId || !message) return;
  db.notifications.unshift({
    id: nextId(db.notifications),
    user: Number(userId),
    message,
    is_read: false,
    created_at: new Date().toISOString(),
  });
}

function hydrateItem(db, item) {
  const category = db.categories.find((c) => Number(c.id) === Number(item.category));
  const reporter = db.users.find((u) => Number(u.id) === Number(item.user));
  const claimsCount = db.claims.filter(
    (cl) => Number(cl.item_report) === Number(item.id)
  ).length;
  return {
    ...item,
    category_name: category?.category_name || 'Uncategorized',
    // Privacy rule: only expose reporter display name internally; UI hides contact on public cards
    reporter_name: reporter
      ? reporter.full_name || `${reporter.first_name} ${reporter.last_name}`.trim()
      : 'Student',
    reporter_email: reporter?.email || '',
    reporter_department: reporter?.department || '',
    claims_count: claimsCount,
  };
}

function hydrateClaim(db, claim) {
  const item = db.items.find((i) => Number(i.id) === Number(claim.item_report));
  const claimant = db.users.find((u) => Number(u.id) === Number(claim.claimant));
  const category = item
    ? db.categories.find((c) => Number(c.id) === Number(item.category))
    : null;
  return {
    ...claim,
    item_name: item?.item_name || 'Deleted Item',
    report_type: item?.report_type || '',
    item_status: item?.status || '',
    item_location: item?.location || '',
    item_date: item?.report_date || '',
    item_category_name: category?.category_name || 'Uncategorized',
    claimant_name: claimant
      ? claimant.full_name || `${claimant.first_name} ${claimant.last_name}`.trim()
      : 'Student',
    claimant_email: claimant?.email || '',
    claimant_department: claimant?.department || '',
    claimant_roll_number: claimant?.roll_number || '',
  };
}

function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.readAsDataURL(file);
  });
}

function makeError(message, fieldErrors = null) {
  const err = new Error(message);
  if (fieldErrors) err.fieldErrors = fieldErrors;
  return err;
}

/* -------------------------------------------------------------------------- */
/* Auth API                                                                   */
/* -------------------------------------------------------------------------- */
function extractDrfError(error, fallback = 'Request failed. Please try again.') {
  const data = error?.response?.data;
  if (!data) return error?.message || fallback;
  if (typeof data === 'string') return data;
  if (data.message) return data.message;
  if (data.detail) return data.detail;
  const fieldErrors = {};
  let firstMsg = '';
  Object.entries(data).forEach(([key, val]) => {
    const msg = Array.isArray(val) ? val[0] : String(val);
    fieldErrors[key] = msg;
    if (!firstMsg) firstMsg = msg;
  });
  const err = new Error(firstMsg || fallback);
  if (Object.keys(fieldErrors).length) err.fieldErrors = fieldErrors;
  return err;
}

export async function loginApi({ username, password }) {
  if (!USE_MOCK_API) {
    try {
      const { data } = await apiClient.post('/auth/login/', { username, password });
      return data;
    } catch (error) {
      throw extractDrfError(error, 'Invalid username/email or password.');
    }
  }

  await delay(250);
  const db = loadDb();
  const normalized = String(username || '').trim().toLowerCase();
  const user = db.users.find(
    (u) =>
      u.username.toLowerCase() === normalized ||
      u.email.toLowerCase() === normalized
  );

  if (!user || user.password !== password) {
    throw makeError('Invalid username/email or password.');
  }
  if (user.is_active === false) {
    throw makeError('Your account has been deactivated. Contact the administrator.');
  }

  return {
    message: 'Login successful.',
    access: `mock-access-token-${user.id}-${Date.now()}`,
    refresh: `mock-refresh-token-${user.id}-${Date.now()}`,
    user: sanitizeUser(user),
  };
}

export async function registerApi(payload) {
  if (!USE_MOCK_API) {
    try {
      const { data } = await apiClient.post('/auth/register/', payload);
      return data;
    } catch (error) {
      throw extractDrfError(error, 'Registration failed. Please check your details.');
    }
  }

  await delay(250);
  const db = loadDb();
  const username = String(payload.username || '').trim();
  const email = String(payload.email || '').trim().toLowerCase();

  if (db.users.some((u) => u.username.toLowerCase() === username.toLowerCase())) {
    throw makeError('Username is already taken.', {
      username: 'Username is already taken.',
    });
  }
  if (db.users.some((u) => u.email.toLowerCase() === email)) {
    throw makeError('Email already registered.', {
      email: 'Email already registered.',
    });
  }

  const newUser = {
    id: nextId(db.users),
    username,
    first_name: String(payload.first_name || '').trim(),
    last_name: String(payload.last_name || '').trim(),
    full_name: `${payload.first_name || ''} ${payload.last_name || ''}`.trim(),
    email,
    password: payload.password,
    department: payload.department || 'MCA',
    roll_number: payload.roll_number || '',
    phone: payload.phone || '',
    is_staff: false,
    is_superuser: false,
    is_active: true,
    created_at: new Date().toISOString(),
  };

  db.users.push(newUser);
  pushNotification(
    db,
    newUser.id,
    'Welcome to the Smart Lost & Found Portal! You can now report lost/found items and submit ownership claims.'
  );
  saveDb(db);

  return {
    message: 'Student registered successfully.',
    user: sanitizeUser(newUser),
  };
}

export async function getProfileApi() {
  if (!USE_MOCK_API) {
    const { data } = await apiClient.get('/auth/profile/');
    return data;
  }
  await delay(120);
  const db = loadDb();
  const user = getCurrentMockUser(db);
  if (!user) throw makeError('Not authenticated.');
  return { message: 'Profile fetched successfully.', user: sanitizeUser(user) };
}

export async function updateProfileApi(updates) {
  if (!USE_MOCK_API) {
    const { data } = await apiClient.patch('/auth/profile/', updates);
    return data;
  }
  await delay(200);
  const db = loadDb();
  const current = getCurrentMockUser(db);
  if (!current) throw makeError('Not authenticated.');
  const idx = db.users.findIndex((u) => u.id === current.id);
  if (idx === -1) throw makeError('User not found.');

  const first_name = updates.first_name ?? db.users[idx].first_name;
  const last_name = updates.last_name ?? db.users[idx].last_name;
  db.users[idx] = {
    ...db.users[idx],
    first_name,
    last_name,
    full_name: `${first_name} ${last_name}`.trim(),
    department: updates.department ?? db.users[idx].department,
    roll_number: updates.roll_number ?? db.users[idx].roll_number,
    phone: updates.phone ?? db.users[idx].phone,
  };
  saveDb(db);
  return {
    message: 'Profile updated successfully.',
    user: sanitizeUser(db.users[idx]),
  };
}

export async function changePasswordApi({
  current_password,
  new_password,
  confirm_password,
}) {
  if (!USE_MOCK_API) {
    try {
      const { data } = await apiClient.post('/auth/change-password/', {
        current_password,
        new_password,
        confirm_password,
      });
      return data;
    } catch (error) {
      throw extractDrfError(error, 'Unable to update password.');
    }
  }

  await delay(220);
  const db = loadDb();
  const current = getCurrentMockUser(db);
  if (!current) throw makeError('Not authenticated.');
  const idx = db.users.findIndex((u) => u.id === current.id);
  if (idx === -1) throw makeError('User not found.');

  if (db.users[idx].password !== current_password) {
    throw makeError('Current password is incorrect.', {
      current_password: 'Current password is incorrect.',
    });
  }
  if (!new_password || new_password.length < 8) {
    throw makeError('New password must be at least 8 characters.', {
      new_password: 'New password must be at least 8 characters.',
    });
  }
  if (new_password !== confirm_password) {
    throw makeError('New passwords do not match.', {
      confirm_password: 'New passwords do not match.',
    });
  }
  if (new_password === current_password) {
    throw makeError(
      'New password must be different from your current password.',
      {
        new_password:
          'New password must be different from your current password.',
      }
    );
  }

  db.users[idx] = { ...db.users[idx], password: new_password };
  saveDb(db);
  return { message: 'Password updated successfully.' };
}

const MOCK_RESET_CODES_KEY = 'slf_mock_reset_codes_v1';

function loadMockResetCodes() {
  try {
    return JSON.parse(localStorage.getItem(MOCK_RESET_CODES_KEY) || '{}');
  } catch {
    return {};
  }
}

function saveMockResetCodes(map) {
  localStorage.setItem(MOCK_RESET_CODES_KEY, JSON.stringify(map));
}

export async function forgotPasswordApi(email) {
  if (!USE_MOCK_API) {
    try {
      const { data } = await apiClient.post('/auth/forgot-password/', { email });
      return data;
    } catch (error) {
      throw extractDrfError(error, 'Unable to send verification code.');
    }
  }
  await delay(250);
  const db = loadDb();
  const normalized = String(email || '').trim().toLowerCase();
  const user = db.users.find((u) => u.email.toLowerCase() === normalized);
  if (!user) {
    throw makeError('No account found with this email address.');
  }
  if (user.is_active === false) {
    throw makeError('Your account has been deactivated. Contact the administrator.');
  }
  const code = String(Math.floor(100000 + Math.random() * 900000));
  const codes = loadMockResetCodes();
  codes[normalized] = {
    code,
    token: '',
    verified: false,
    expiresAt: Date.now() + 10 * 60 * 1000,
  };
  saveMockResetCodes(codes);
  console.info(`[Mock OTP] Password reset code for ${normalized}: ${code}`);
  return {
    message:
      'A 6-digit verification code has been sent to your registered email address and the admin email. (Demo mode: check browser console for the code.)',
    email: user.email,
    expires_in_minutes: 10,
  };
}

export async function verifyResetCodeApi({ email, code }) {
  if (!USE_MOCK_API) {
    try {
      const { data } = await apiClient.post('/auth/forgot-password/verify/', {
        email,
        code,
      });
      return data;
    } catch (error) {
      throw extractDrfError(error, 'Invalid or expired verification code.');
    }
  }
  await delay(200);
  const normalized = String(email || '').trim().toLowerCase();
  const codes = loadMockResetCodes();
  const entry = codes[normalized];
  if (!entry || Date.now() > entry.expiresAt) {
    throw makeError('Verification code has expired or is invalid. Please request a new code.');
  }
  if (entry.code !== String(code || '').trim()) {
    throw makeError('Invalid verification code.');
  }
  const token = `mock-reset-token-${Date.now()}`;
  entry.verified = true;
  entry.token = token;
  saveMockResetCodes(codes);
  return {
    message: 'Code verified successfully. Please enter your new password.',
    reset_token: token,
  };
}

export async function resetPasswordApi({
  email,
  reset_token,
  new_password,
  confirm_password,
}) {
  if (!USE_MOCK_API) {
    try {
      const { data } = await apiClient.post('/auth/forgot-password/reset/', {
        email,
        reset_token,
        new_password,
        confirm_password,
      });
      return data;
    } catch (error) {
      throw extractDrfError(error, 'Unable to reset password.');
    }
  }
  await delay(220);
  const db = loadDb();
  const normalized = String(email || '').trim().toLowerCase();
  const codes = loadMockResetCodes();
  const entry = codes[normalized];
  if (!entry || !entry.verified || entry.token !== reset_token || Date.now() > entry.expiresAt) {
    throw makeError('Your verification session has expired. Please request a new code.');
  }
  if (!new_password || new_password.length < 8) {
    throw makeError('New password must be at least 8 characters.', {
      new_password: 'New password must be at least 8 characters.',
    });
  }
  if (new_password !== confirm_password) {
    throw makeError('Passwords do not match.', {
      confirm_password: 'Passwords do not match.',
    });
  }
  const idx = db.users.findIndex((u) => u.email.toLowerCase() === normalized);
  if (idx === -1) throw makeError('No account found with this email address.');
  db.users[idx] = { ...db.users[idx], password: new_password };
  saveDb(db);
  delete codes[normalized];
  saveMockResetCodes(codes);
  return {
    message: 'Password reset successfully. You can now sign in with your new password.',
  };
}

/* -------------------------------------------------------------------------- */
/* Categories API                                                             */
/* -------------------------------------------------------------------------- */
export async function getCategoriesApi({ activeOnly = false } = {}) {
  if (!USE_MOCK_API) {
    const { data } = await apiClient.get('/categories/', {
      params: activeOnly ? { active: true } : {},
    });
    return data;
  }
  await delay(100);
  const db = loadDb();
  const list = activeOnly
    ? db.categories.filter((c) => c.is_active)
    : db.categories;
  return list.map((cat) => ({
    ...cat,
    items_count: db.items.filter((i) => Number(i.category) === Number(cat.id)).length,
  }));
}

export async function createCategoryApi(payload) {
  if (!USE_MOCK_API) {
    try {
      const { data } = await apiClient.post('/categories/', payload);
      return data;
    } catch (error) {
      throw extractDrfError(error, 'Unable to create category.');
    }
  }
  await delay(180);
  const db = loadDb();
  const name = String(payload.category_name || '').trim();
  if (!name) throw makeError('Category name is required.');
  if (
    db.categories.some(
      (c) => c.category_name.toLowerCase() === name.toLowerCase()
    )
  ) {
    throw makeError('A category with this name already exists.');
  }
  const newCat = {
    id: nextId(db.categories),
    category_name: name,
    description: String(payload.description || '').trim(),
    is_active: payload.is_active ?? true,
    created_at: new Date().toISOString(),
  };
  db.categories.push(newCat);
  saveDb(db);
  return { ...newCat, items_count: 0 };
}

export async function updateCategoryApi(id, payload) {
  if (!USE_MOCK_API) {
    const { data } = await apiClient.patch(`/categories/${id}/`, payload);
    return data;
  }
  await delay(180);
  const db = loadDb();
  const idx = db.categories.findIndex((c) => Number(c.id) === Number(id));
  if (idx === -1) throw makeError('Category not found.');
  db.categories[idx] = {
    ...db.categories[idx],
    ...payload,
  };
  saveDb(db);
  return db.categories[idx];
}

export async function deleteCategoryApi(id) {
  if (!USE_MOCK_API) {
    try {
      const { data } = await apiClient.delete(`/categories/${id}/`);
      return data;
    } catch (error) {
      throw extractDrfError(error, 'Cannot delete category.');
    }
  }
  await delay(180);
  const db = loadDb();
  const usedCount = db.items.filter((i) => Number(i.category) === Number(id)).length;
  if (usedCount > 0) {
    throw makeError(
      `Cannot delete category linked to ${usedCount} report(s). Deactivate it instead.`
    );
  }
  db.categories = db.categories.filter((c) => Number(c.id) !== Number(id));
  saveDb(db);
  return { message: 'Category deleted.' };
}

/* -------------------------------------------------------------------------- */
/* Items / Reports API                                                        */
/* -------------------------------------------------------------------------- */
export async function getItemsApi(filters = {}) {
  if (!USE_MOCK_API) {
    const { data } = await apiClient.get('/items/', { params: filters });
    return data;
  }
  await delay(150);
  const db = loadDb();
  let list = [...db.items];

  if (filters.status && filters.status !== 'ALL') {
    list = list.filter((i) => i.status === filters.status);
  } else if (filters.approvedOnly) {
    list = list.filter((i) => i.status === 'APPROVED');
  }

  if (filters.report_type && filters.report_type !== 'ALL') {
    list = list.filter((i) => i.report_type === filters.report_type);
  }

  if (filters.category && filters.category !== 'ALL') {
    list = list.filter((i) => Number(i.category) === Number(filters.category));
  }

  if (filters.location) {
    const loc = filters.location.toLowerCase().trim();
    list = list.filter((i) => i.location.toLowerCase().includes(loc));
  }

  if (filters.date_from) {
    list = list.filter((i) => i.report_date >= filters.date_from);
  }

  if (filters.date_to) {
    list = list.filter((i) => i.report_date <= filters.date_to);
  }

  if (filters.search) {
    const q = filters.search.toLowerCase().trim();
    list = list.filter((i) => {
      const catName =
        db.categories.find((c) => Number(c.id) === Number(i.category))
          ?.category_name || '';
      return (
        i.item_name.toLowerCase().includes(q) ||
        i.description.toLowerCase().includes(q) ||
        i.location.toLowerCase().includes(q) ||
        catName.toLowerCase().includes(q)
      );
    });
  }

  list.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
  return list.map((i) => hydrateItem(db, i));
}

export async function getMyItemsApi() {
  if (!USE_MOCK_API) {
    const { data } = await apiClient.get('/items/', { params: { mine: true } });
    return data;
  }
  await delay(140);
  const db = loadDb();
  const user = getCurrentMockUser(db);
  if (!user) return [];
  return db.items
    .filter((i) => Number(i.user) === Number(user.id))
    .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
    .map((i) => hydrateItem(db, i));
}

export async function getItemByIdApi(id) {
  if (!USE_MOCK_API) {
    const { data } = await apiClient.get(`/items/${id}/`);
    return data;
  }
  await delay(120);
  const db = loadDb();
  const item = db.items.find((i) => Number(i.id) === Number(id));
  if (!item) throw makeError('Item report not found.');
  return hydrateItem(db, item);
}

export async function createItemApi(payload) {
  if (!USE_MOCK_API) {
    const formData = new FormData();
    Object.entries(payload).forEach(([k, v]) => {
      if (v !== null && v !== undefined && v !== '') {
        formData.append(k, v);
      }
    });
    try {
      const { data } = await apiClient.post('/items/', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      return data;
    } catch (error) {
      throw extractDrfError(error, 'Failed to submit item report.');
    }
  }

  await delay(250);
  const db = loadDb();
  const user = getCurrentMockUser(db);
  if (!user) throw makeError('You must be logged in to submit a report.');

  let imageData = null;
  if (payload.item_image instanceof File) {
    imageData = await fileToDataUrl(payload.item_image);
  } else if (typeof payload.item_image === 'string') {
    imageData = payload.item_image;
  }

  const now = new Date().toISOString();
  const newItem = {
    id: nextId(db.items),
    user: user.id,
    category: Number(payload.category),
    item_name: String(payload.item_name || '').trim(),
    description: String(payload.description || '').trim(),
    report_type: payload.report_type,
    location: String(payload.location || '').trim(),
    item_image: imageData,
    report_date: payload.report_date,
    status: 'PENDING',
    admin_note: '',
    created_at: now,
    updated_at: now,
  };

  db.items.unshift(newItem);
  pushNotification(
    db,
    user.id,
    `Your ${newItem.report_type.toLowerCase()} report "${newItem.item_name}" was submitted and is pending administrator review.`
  );
  // Notify admins
  db.users
    .filter((u) => u.is_staff || u.is_superuser)
    .forEach((admin) => {
      pushNotification(
        db,
        admin.id,
        `New ${newItem.report_type.toLowerCase()} report "${newItem.item_name}" submitted by ${user.full_name || user.username}.`
      );
    });
  saveDb(db);

  return hydrateItem(db, newItem);
}

export async function updateItemApi(id, payload) {
  if (!USE_MOCK_API) {
    const { data } = await apiClient.patch(`/items/${id}/`, payload);
    return data;
  }
  await delay(180);
  const db = loadDb();
  const idx = db.items.findIndex((i) => Number(i.id) === Number(id));
  if (idx === -1) throw makeError('Item not found.');
  db.items[idx] = {
    ...db.items[idx],
    ...payload,
    updated_at: new Date().toISOString(),
  };
  saveDb(db);
  return hydrateItem(db, db.items[idx]);
}

export async function deleteItemApi(id) {
  if (!USE_MOCK_API) {
    const { data } = await apiClient.delete(`/items/${id}/`);
    return data;
  }
  await delay(160);
  const db = loadDb();
  db.items = db.items.filter((i) => Number(i.id) !== Number(id));
  db.claims = db.claims.filter((c) => Number(c.item_report) !== Number(id));
  saveDb(db);
  return { message: 'Report deleted.' };
}

export async function getItemMatchesApi(itemId) {
  if (!USE_MOCK_API) {
    const { data } = await apiClient.get('/items/matches/', {
      params: { item_id: itemId },
    });
    return data;
  }
  await delay(140);
  const db = loadDb();
  const source = db.items.find((i) => Number(i.id) === Number(itemId));
  if (!source) return [];

  return db.items
    .filter(
      (candidate) =>
        candidate.id !== source.id &&
        candidate.report_type !== source.report_type &&
        candidate.status === 'APPROVED'
    )
    .map((candidate) => {
      const score = calculateMatchScore(source, candidate);
      if (!score || score.total < MATCH_THRESHOLD) return null;
      return {
        ...hydrateItem(db, candidate),
        match_score: score.total,
        match_breakdown: score.breakdown,
      };
    })
    .filter(Boolean)
    .sort((a, b) => b.match_score - a.match_score);
}

export async function adminReviewItemApi(id, { status, admin_note = '' }) {
  if (!USE_MOCK_API) {
    const { data } = await apiClient.patch(`/admin/items/${id}/`, {
      status,
      admin_note,
    });
    return data;
  }
  await delay(200);
  const db = loadDb();
  const idx = db.items.findIndex((i) => Number(i.id) === Number(id));
  if (idx === -1) throw makeError('Item not found.');

  db.items[idx] = {
    ...db.items[idx],
    status,
    admin_note,
    updated_at: new Date().toISOString(),
  };

  const item = db.items[idx];
  const message =
    status === 'APPROVED'
      ? `Your report "${item.item_name}" has been approved and is now visible in search.`
      : status === 'REJECTED'
        ? `Your report "${item.item_name}" was rejected.${admin_note ? ` Note: ${admin_note}` : ''}`
        : `Your report "${item.item_name}" status was updated to ${status}.`;
  pushNotification(db, item.user, message);

  // If approved, check for high-scoring matches and notify owners
  if (status === 'APPROVED') {
    db.items.forEach((other) => {
      if (other.id !== item.id && other.status === 'APPROVED') {
        const res = calculateMatchScore(item, other);
        if (res && res.total >= MATCH_THRESHOLD) {
          pushNotification(
            db,
            other.user,
            `Possible match (${res.total}%): "${item.item_name}" may match your report "${other.item_name}".`
          );
        }
      }
    });
  }

  saveDb(db);
  return hydrateItem(db, db.items[idx]);
}

export async function markItemReturnedApi(
  id,
  { handover_to, handover_date, handover_notes = '' }
) {
  if (!USE_MOCK_API) {
    const { data } = await apiClient.patch(`/admin/items/${id}/`, {
      status: 'RETURNED',
      handover_to,
      handover_date,
      handover_notes,
    });
    return data;
  }
  await delay(200);
  const db = loadDb();
  const idx = db.items.findIndex((i) => Number(i.id) === Number(id));
  if (idx === -1) throw makeError('Item not found.');

  db.items[idx] = {
    ...db.items[idx],
    status: 'RETURNED',
    handover_to,
    handover_date: handover_date || new Date().toISOString().slice(0, 10),
    handover_notes,
    updated_at: new Date().toISOString(),
  };

  pushNotification(
    db,
    db.items[idx].user,
    `Handover complete: "${db.items[idx].item_name}" has been marked as RETURNED.`
  );
  saveDb(db);
  return hydrateItem(db, db.items[idx]);
}

/* -------------------------------------------------------------------------- */
/* Claims API                                                                 */
/* -------------------------------------------------------------------------- */
export async function getClaimsApi({ status = 'ALL' } = {}) {
  if (!USE_MOCK_API) {
    const { data } = await apiClient.get('/claims/', {
      params: status !== 'ALL' ? { status } : {},
    });
    return data;
  }
  await delay(140);
  const db = loadDb();
  let list = [...db.claims];
  if (status && status !== 'ALL') {
    list = list.filter((c) => c.status === status);
  }
  return list
    .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
    .map((c) => hydrateClaim(db, c));
}

export async function getMyClaimsApi() {
  if (!USE_MOCK_API) {
    const { data } = await apiClient.get('/claims/', { params: { mine: true } });
    return data;
  }
  await delay(140);
  const db = loadDb();
  const user = getCurrentMockUser(db);
  if (!user) return [];
  return db.claims
    .filter((c) => Number(c.claimant) === Number(user.id))
    .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
    .map((c) => hydrateClaim(db, c));
}

export async function createClaimApi({ item_report, claim_description }) {
  if (!USE_MOCK_API) {
    try {
      const { data } = await apiClient.post('/claims/', {
        item_report,
        claim_description,
      });
      return data;
    } catch (error) {
      throw extractDrfError(error, 'Unable to submit claim.');
    }
  }
  await delay(220);
  const db = loadDb();
  const user = getCurrentMockUser(db);
  if (!user) throw makeError('Please sign in to submit a claim.');

  const item = db.items.find((i) => Number(i.id) === Number(item_report));
  if (!item) throw makeError('Item report not found.');
  if (item.status !== 'APPROVED') {
    throw makeError('Claims can only be submitted on approved reports.');
  }
  if (Number(item.user) === Number(user.id)) {
    throw makeError('You cannot submit a claim on your own report.');
  }
  const duplicate = db.claims.find(
    (c) =>
      Number(c.item_report) === Number(item_report) &&
      Number(c.claimant) === Number(user.id) &&
      c.status === 'PENDING'
  );
  if (duplicate) {
    throw makeError('You already have a pending claim for this item.');
  }

  const now = new Date().toISOString();
  const newClaim = {
    id: nextId(db.claims),
    item_report: Number(item_report),
    claimant: user.id,
    claim_description: String(claim_description || '').trim(),
    status: 'PENDING',
    admin_note: '',
    created_at: now,
    updated_at: now,
  };
  db.claims.unshift(newClaim);

  pushNotification(
    db,
    user.id,
    `Your claim for "${item.item_name}" has been submitted and is awaiting administrator verification.`
  );
  db.users
    .filter((u) => u.is_staff || u.is_superuser)
    .forEach((admin) => {
      pushNotification(
        db,
        admin.id,
        `New ownership claim submitted by ${user.full_name || user.username} for "${item.item_name}".`
      );
    });
  saveDb(db);

  return hydrateClaim(db, newClaim);
}

export async function adminReviewClaimApi(id, { status, admin_note = '' }) {
  if (!USE_MOCK_API) {
    const { data } = await apiClient.patch(`/admin/claims/${id}/`, {
      status,
      admin_note,
    });
    return data;
  }
  await delay(200);
  const db = loadDb();
  const idx = db.claims.findIndex((c) => Number(c.id) === Number(id));
  if (idx === -1) throw makeError('Claim not found.');

  db.claims[idx] = {
    ...db.claims[idx],
    status,
    admin_note,
    updated_at: new Date().toISOString(),
  };

  const claim = db.claims[idx];
  const item = db.items.find((i) => Number(i.id) === Number(claim.item_report));
  const itemName = item?.item_name || 'the item';

  pushNotification(
    db,
    claim.claimant,
    status === 'APPROVED'
      ? `Your claim for "${itemName}" was APPROVED! Please visit the Student Welfare Cell for physical handover verification.`
      : `Your claim for "${itemName}" was REJECTED.${admin_note ? ` Reason: ${admin_note}` : ''}`
  );

  saveDb(db);
  return hydrateClaim(db, db.claims[idx]);
}

/* -------------------------------------------------------------------------- */
/* Notifications API                                                          */
/* -------------------------------------------------------------------------- */
export async function getNotificationsApi() {
  if (!USE_MOCK_API) {
    const { data } = await apiClient.get('/notifications/');
    return data;
  }
  await delay(100);
  const db = loadDb();
  const user = getCurrentMockUser(db);
  if (!user) return [];
  return db.notifications
    .filter((n) => Number(n.user) === Number(user.id))
    .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
}

export async function markNotificationReadApi(id) {
  if (!USE_MOCK_API) {
    const { data } = await apiClient.patch(`/notifications/${id}/`, {
      is_read: true,
    });
    return data;
  }
  await delay(80);
  const db = loadDb();
  const idx = db.notifications.findIndex((n) => Number(n.id) === Number(id));
  if (idx !== -1) {
    db.notifications[idx].is_read = true;
    saveDb(db);
  }
  return { success: true };
}

export async function markAllNotificationsReadApi() {
  if (!USE_MOCK_API) {
    const { data } = await apiClient.post('/notifications/mark-all-read/');
    return data;
  }
  await delay(100);
  const db = loadDb();
  const user = getCurrentMockUser(db);
  if (user) {
    db.notifications.forEach((n) => {
      if (Number(n.user) === Number(user.id)) n.is_read = true;
    });
    saveDb(db);
  }
  return { success: true };
}

/* -------------------------------------------------------------------------- */
/* Students Management API (Admin)                                            */
/* -------------------------------------------------------------------------- */
export async function getStudentsApi() {
  if (!USE_MOCK_API) {
    const { data } = await apiClient.get('/admin/students/');
    return data;
  }
  await delay(140);
  const db = loadDb();
  return db.users
    .filter((u) => !u.is_staff && !u.is_superuser)
    .map((u) => ({
      ...sanitizeUser(u),
      reports_count: db.items.filter((i) => Number(i.user) === Number(u.id)).length,
      claims_count: db.claims.filter((c) => Number(c.claimant) === Number(u.id))
        .length,
    }));
}

export async function toggleStudentActiveApi(id) {
  if (!USE_MOCK_API) {
    const { data } = await apiClient.patch(`/admin/students/${id}/toggle-status/`);
    return data;
  }
  await delay(150);
  const db = loadDb();
  const idx = db.users.findIndex((u) => Number(u.id) === Number(id));
  if (idx === -1) throw makeError('Student not found.');
  db.users[idx].is_active = db.users[idx].is_active === false ? true : false;
  saveDb(db);
  return sanitizeUser(db.users[idx]);
}

/* -------------------------------------------------------------------------- */
/* Dashboard Summary APIs                                                     */
/* -------------------------------------------------------------------------- */
export async function getStudentDashboardApi() {
  if (!USE_MOCK_API) {
    const { data } = await apiClient.get('/dashboard/student/');
    return data;
  }
  await delay(140);
  const db = loadDb();
  const user = getCurrentMockUser(db);
  if (!user) return null;

  const myItems = db.items.filter((i) => Number(i.user) === Number(user.id));
  const myClaims = db.claims.filter((c) => Number(c.claimant) === Number(user.id));
  const approvedItems = db.items.filter((i) => i.status === 'APPROVED');

  let possibleMatchesCount = 0;
  myItems
    .filter((i) => i.status === 'APPROVED')
    .forEach((src) => {
      approvedItems.forEach((cand) => {
        const res = calculateMatchScore(src, cand);
        if (res && res.total >= MATCH_THRESHOLD) possibleMatchesCount += 1;
      });
    });

  return {
    counts: {
      my_reports: myItems.length,
      lost_reports: myItems.filter((i) => i.report_type === 'LOST').length,
      found_reports: myItems.filter((i) => i.report_type === 'FOUND').length,
      pending_reports: myItems.filter((i) => i.status === 'PENDING').length,
      my_claims: myClaims.length,
      approved_claims: myClaims.filter((c) => c.status === 'APPROVED').length,
      possible_matches: possibleMatchesCount,
      unread_notifications: db.notifications.filter(
        (n) => Number(n.user) === Number(user.id) && !n.is_read
      ).length,
    },
    recent_reports: myItems
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
      .slice(0, 5)
      .map((i) => hydrateItem(db, i)),
    recent_claims: myClaims
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
      .slice(0, 4)
      .map((c) => hydrateClaim(db, c)),
  };
}

export async function getAdminDashboardApi() {
  if (!USE_MOCK_API) {
    const { data } = await apiClient.get('/admin/dashboard/');
    return data;
  }
  await delay(140);
  const db = loadDb();

  return {
    counts: {
      total_reports: db.items.length,
      pending_reports: db.items.filter((i) => i.status === 'PENDING').length,
      approved_reports: db.items.filter((i) => i.status === 'APPROVED').length,
      returned_items: db.items.filter((i) => i.status === 'RETURNED').length,
      pending_claims: db.claims.filter((c) => c.status === 'PENDING').length,
      total_claims: db.claims.length,
      total_students: db.users.filter((u) => !u.is_staff && !u.is_superuser).length,
      total_categories: db.categories.length,
    },
    pending_reports: db.items
      .filter((i) => i.status === 'PENDING')
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
      .slice(0, 5)
      .map((i) => hydrateItem(db, i)),
    pending_claims: db.claims
      .filter((c) => c.status === 'PENDING')
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
      .slice(0, 5)
      .map((c) => hydrateClaim(db, c)),
  };
}
