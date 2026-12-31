// ==========================================================================
// NINTAVUR CHESS UNION — ROLE-BASED ACCESS CONTROL (SINGLE SOURCE)
// 8 Role Presets • 17 System Pages • 23 Fine-Grained Actions
// Fail-Closed when unauthenticated
// ==========================================================================

export const ALL_SYSTEM_PAGES = [
  { id: 'dashboard', label: 'Academy Dashboard & 3D' },
  { id: 'my_coach_view', label: 'My Profile & Quick Attendance (Super Admin)' },
  { id: 'palace_3d', label: '3D Royal Chess Palace' },
  { id: 'public_explore', label: 'Public Global Explorer (Tournaments, Branches & Shop)' },
  { id: 'ncu_history', label: 'NCU History (Public Story)' },
  { id: 'certificates_studio', label: 'Certificates & Awards Studio' },
  { id: 'tickets_studio', label: 'Golden Tickets & Shop Offers Studio' },
  { id: 'notifications', label: 'Set Notification (Announcements)' },
  { id: 'shop_pos', label: 'Fee Billing & Chess POS' },
  { id: 'ncu_coaches', label: 'Academy Coaches Directory' },
  { id: 'ncu_shopping', label: 'NCU Shopping Store' },
  { id: 'feedback_chat', label: 'Feedback, Suggestions & Chat' },
  { id: 'branches_coaches', label: 'Branches, Coaches & Tables' },
  { id: 'coaches_hub', label: 'Coaches & Profile Requests' },
  { id: 'salary_calculator', label: 'Salary Calculator & Payroll' },
  { id: 'ncu_funds', label: 'NCU Funds (Coach Contributions & Vault)' },
  { id: 'tournaments', label: 'Tournaments & Pairings' },
  { id: 'tournament_hosting', label: 'NCU Tournaments (Live Hosting & Ratings)' },
  { id: 'customers', label: 'Students & FIDE CRM' },
  { id: 'quotations', label: 'Quotations & Estimates' },
  { id: 'purchase_history', label: 'Sales & Invoices' },
  { id: 'payments', label: 'Payments History' },
  { id: 'expenses', label: 'Expenses & Net Balance (Super Admin)' },
  { id: 'inventory', label: 'Inventory Catalog' },
  { id: 'add_purchase', label: 'Add Purchase' },
  { id: 'suppliers', label: 'Suppliers' },
  { id: 'analytics', label: 'Business Analytics' },
  { id: 'reports', label: 'Reports & Statements' },
  { id: 'market_planner', label: 'Print Registers & Market Analysis' },
  { id: 'equipment_service_report', label: 'Equipment Service Report' },
  { id: 'invoice_customizer_beta', label: 'Canva Studio (Pro)' },
  { id: 'activity_monitor', label: 'Activity & Adoption Monitor' },
  { id: 'settings', label: 'Settings & Creators Creation' }
];

export const ALL_ACTION_PERMISSIONS = [
  // Sales & Billing
  { id: 'pos.sell', label: 'Create Fee Bills & POS Sales', group: 'Sales & Billing' },
  { id: 'pos.discount', label: 'Apply POS Discounts', group: 'Sales & Billing' },
  { id: 'pos.price_edit', label: 'Override Item / Fee Prices', group: 'Sales & Billing' },
  { id: 'invoice.edit', label: 'Edit Invoices & Quotations', group: 'Sales & Billing' },
  { id: 'invoice.delete', label: 'Delete Invoices (Recycle Bin)', group: 'Sales & Billing' },
  { id: 'invoice.refund', label: 'Issue Refunds / Void Bills', group: 'Sales & Billing' },
  // Stock & Purchasing
  { id: 'inventory.manage', label: 'Add / Edit Inventory & Courses', group: 'Stock & Purchasing' },
  { id: 'inventory.delete', label: 'Delete Inventory Items', group: 'Stock & Purchasing' },
  { id: 'stock.adjust', label: 'Adjust Stock Quantities', group: 'Stock & Purchasing' },
  { id: 'purchase.create', label: 'Record Stock Purchases', group: 'Stock & Purchasing' },
  { id: 'purchase.delete', label: 'Delete Purchase Records', group: 'Stock & Purchasing' },
  { id: 'suppliers.manage', label: 'Manage Suppliers', group: 'Stock & Purchasing' },
  // Academy, Students & Coaches
  { id: 'customers.manage', label: 'Add / Edit Students & Parents', group: 'Academy & People' },
  { id: 'customers.delete', label: 'Delete Student Records', group: 'Academy & People' },
  { id: 'branches.manage', label: 'Manage Branches & Attendance', group: 'Academy & People' },
  { id: 'coaches.manage', label: 'Manage FIDE Coaches & Payroll', group: 'Academy & People' },
  { id: 'tournaments.manage', label: 'Manage Tournaments & Pairings', group: 'Academy & People' },
  // Finance & Reports
  { id: 'finance.view_cost', label: 'View Cost Prices & Margins', group: 'Finance & Reports' },
  { id: 'reports.export', label: 'Export / Print Financial Reports', group: 'Finance & Reports' },
  // System Administration
  { id: 'settings.edit', label: 'Edit Academy Settings & Branding', group: 'System' },
  { id: 'backup.download', label: 'Download & Restore Snapshots', group: 'System' },
  { id: 'recycle.manage', label: 'Manage & Empty Recycle Bin', group: 'System' },
  { id: 'users.manage', label: 'Manage Staff Accounts & Roles (Admin)', group: 'System' }
];

const ALL_PAGE_IDS = ALL_SYSTEM_PAGES.map(p => p.id);
const ALL_ACTION_IDS = ALL_ACTION_PERMISSIONS.map(a => a.id);
const NON_ADMIN_ACTIONS = ALL_ACTION_IDS.filter(a => a !== 'users.manage');

export const ROLE_PRESETS = {
  admin: {
    label: 'Administrator',
    pages: [...ALL_PAGE_IDS],
    actions: [...ALL_ACTION_IDS]
  },
  manager: {
    label: 'Academy Manager',
    pages: ALL_PAGE_IDS.filter(id => id !== 'my_coach_view'),
    actions: [...NON_ADMIN_ACTIONS]
  },
  branch_admin: {
    label: 'Branch Admin (Assigned Branch Only)',
    pages: ['coach_portal', 'ncu_funds', 'palace_3d', 'ncu_history', 'branches_coaches', 'customers', 'tournaments', 'tournament_hosting', 'ncu_coaches', 'ncu_shopping', 'feedback_chat'],
    actions: ['customers.manage', 'branches.manage', 'coaches.manage', 'tournaments.manage']
  },
  coach: {
    label: 'FIDE Coach / Instructor',
    pages: ['coach_portal', 'ncu_coaches', 'ncu_shopping', 'feedback_chat'],
    actions: []
  },
  cashier: {
    label: 'Cashier / Fee Counter',
    pages: ['dashboard', 'shop_pos', 'quotations', 'purchase_history', 'payments', 'customers'],
    actions: ['pos.sell', 'pos.discount', 'customers.manage', 'invoice.edit']
  },
  stock_keeper: {
    label: 'Stock & Gear Keeper',
    pages: ['dashboard', 'inventory', 'add_purchase', 'suppliers', 'equipment_service_report'],
    actions: ['inventory.manage', 'stock.adjust', 'purchase.create', 'suppliers.manage']
  },
  accountant: {
    label: 'Accountant',
    pages: ['dashboard', 'purchase_history', 'payments', 'analytics', 'reports', 'market_planner'],
    actions: ['finance.view_cost', 'reports.export', 'backup.download']
  },
  custom: {
    label: 'Custom Access',
    pages: ['dashboard'],
    actions: []
  },
  viewer: {
    label: 'Viewer (Read-Only)',
    pages: ALL_PAGE_IDS.filter(id => id !== 'invoice_customizer_beta'),
    actions: []
  },
  student: {
    label: 'Student Portal (Profile & Class Times)',
    pages: ['student_portal', 'ncu_coaches', 'ncu_shopping', 'feedback_chat'],
    actions: []
  },
  guest: {
    label: 'Global Public Explorer (Read-Only)',
    pages: ['public_explore', 'ncu_coaches', 'ncu_history', 'ncu_shopping'],
    actions: []
  }
};

export function isAdminRole(user) {
  if (!user) return false;
  const r = String(user.role || '').toLowerCase().trim();
  return r === 'admin' || r === 'super_admin' || r === 'master_owner' || r === 'primary_owner' || r === 'root';
}

export function isStudentRole(user) {
  if (!user) return false;
  return String(user.role || '').toLowerCase().trim() === 'student';
}

export function isCoachRole(user) {
  if (!user) return false;
  return String(user.role || '').toLowerCase().trim() === 'coach';
}

export function isBranchAdminRole(user) {
  if (!user || isAdminRole(user)) return false;
  if (String(user.role || '').toLowerCase().trim() === 'branch_admin') return true;
  return Array.isArray(user.allowedBranchIds) && user.allowedBranchIds.map(id => String(id || '').trim()).filter(Boolean).length > 0;
}

export function isGuestRole(user) {
  if (!user) return false;
  return String(user.role || '').toLowerCase().trim() === 'guest';
}

export function getAllowedBranchIds(user) {
  if (!user || isAdminRole(user)) return [];
  if (Array.isArray(user.allowedBranchIds)) {
    return user.allowedBranchIds.map(id => String(id || '').trim()).filter(Boolean);
  }
  return [];
}

export function getRolePreset(role) {
  const r = String(role || 'viewer').toLowerCase().trim();
  return ROLE_PRESETS[r] || ROLE_PRESETS.viewer;
}

export function getAllowedPages(user) {
  if (!user) return [];
  if (isAdminRole(user)) {
    if (user.explicitPermissions === true && Array.isArray(user.allowedPages)) {
      const legacyAllCount = user.allowedPages.length;
      if (legacyAllCount >= 17 && (!user.allowedPages.includes('feedback_chat') || !user.allowedPages.includes('activity_monitor') || !user.allowedPages.includes('coaches_hub') || !user.allowedPages.includes('ncu_funds'))) {
        return [...new Set([...user.allowedPages, 'ncu_shopping', 'feedback_chat', 'activity_monitor', 'coaches_hub', 'ncu_funds'])];
      }
      return user.allowedPages;
    }
    return [...ALL_PAGE_IDS];
  }
  if (isStudentRole(user)) {
    return ['student_portal', 'ncu_achievements', 'palace_3d', 'ncu_history', 'ncu_coaches', 'ncu_shopping', 'feedback_chat', 'tournament_hosting'];
  }
  if (isCoachRole(user)) {
    return ['coach_portal', 'ncu_funds', 'palace_3d', 'ncu_history', 'tournament_hosting', 'ncu_coaches', 'ncu_shopping', 'feedback_chat'];
  }
  if (isGuestRole(user)) {
    return ['public_explore', 'ncu_coaches', 'ncu_history', 'ncu_shopping'];
  }
  if (isBranchAdminRole(user)) {
    return ['coach_portal', 'ncu_funds', 'palace_3d', 'ncu_history', 'branches_coaches', 'customers', 'tournaments', 'tournament_hosting', 'ncu_coaches', 'ncu_shopping', 'feedback_chat'];
  }
  const r = String(user.role || '').toLowerCase().trim();
  if (Array.isArray(user.allowedPages) && (user.allowedPages.length > 0 || user.explicitPermissions || r === 'custom')) {
    return user.allowedPages;
  }
  return getRolePreset(user.role).pages;
}

export function getAllowedActions(user) {
  if (!user) return [];
  if (isAdminRole(user)) {
    if (user.explicitPermissions === true && Array.isArray(user.allowedActions)) {
      return user.allowedActions;
    }
    return [...ALL_ACTION_IDS];
  }
  if (isStudentRole(user)) return [];
  if (isBranchAdminRole(user)) {
    const base = ROLE_PRESETS.branch_admin.actions;
    const extra = Array.isArray(user.allowedActions) ? user.allowedActions.filter(a => a !== 'users.manage') : [];
    return [...new Set([...base, ...extra])];
  }
  const r = String(user.role || '').toLowerCase().trim();
  if (r === 'viewer') return [];
  if (Array.isArray(user.allowedActions) && (user.allowedActions.length > 0 || user.explicitPermissions || r === 'custom')) {
    return user.allowedActions.filter(a => a !== 'users.manage');
  }
  return getRolePreset(user.role).actions;
}

export function getDefaultPageForUser(user) {
  if (!user) return 'dashboard';
  if (isGuestRole(user)) return 'public_explore';
  if (isStudentRole(user)) return 'student_portal';
  if (isCoachRole(user) || isBranchAdminRole(user)) {
    const allowedCoach = getAllowedPages(user);
    return allowedCoach.includes('coach_portal') ? 'coach_portal' : (allowedCoach[0] || 'coach_portal');
  }
  const allowed = getAllowedPages(user);
  if (allowed.includes('dashboard')) return 'dashboard';
  return allowed[0] || 'dashboard';
}

export function canAccessPage(user, pageId) {
  if (!user) return false; // Fail-closed when unauthenticated
  const clean = String(pageId || '').toLowerCase().trim();
  if (!clean) return true;
  if (clean === 'expenses') return isAdminRole(user);
  if (isAdminRole(user) && !(user.explicitPermissions === true && Array.isArray(user.allowedPages))) return true;
  const allowed = getAllowedPages(user);
  if (clean === 'home') return allowed.includes('dashboard');
  if (clean.startsWith('custom_page_')) return allowed.includes(clean) || allowed.includes('settings');
  return allowed.includes(clean);
}

export function canPerformAction(user, actionId) {
  if (!user) return false; // Fail-closed when unauthenticated
  if (!actionId) return false;
  if (isAdminRole(user) && !(user.explicitPermissions === true && Array.isArray(user.allowedActions))) return true;
  if (isStudentRole(user) || isCoachRole(user) || isGuestRole(user) || String(user.role || '').toLowerCase().trim() === 'viewer') return false;
  return getAllowedActions(user).includes(actionId);
}
