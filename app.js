/**
 * EMPOWER — Employee Management Hub
 * Vanilla JavaScript App
 * No frameworks, no dependencies.
 */

'use strict';

// =============================================
// CONSTANTS
// =============================================
const DEMO_CREDENTIALS = {
  email: 'admin@empower.com',
  password: 'admin123',
};

const DEPARTMENTS = [
  'Engineering', 'Marketing', 'Sales',
  'Human Resources', 'Finance', 'Design', 'Operations'
];

const LS_AUTH_KEY = 'empower_auth_session';
const LS_EMP_KEY  = 'empower_employees_db';

// =============================================
// APP STATE
// =============================================
const state = {
  // Auth
  isAuthenticated: false,
  userEmail: null,
  loginTime: null,

  // Employees
  employees: [],

  // Filters
  searchTerm: '',
  selectedDepartment: '',
  salaryMin: '',
  salaryMax: '',

  // Sort
  sortField: 'name',
  sortDirection: 'asc',

  // Modal
  isFormOpen: false,
  editingEmployee: null,   // null = create mode, object = edit mode
  deletingId: null,        // ID currently in "confirm delete" state
};

// =============================================
// DOM ELEMENT CACHE
// =============================================
const $ = (id) => document.getElementById(id);
const el = {
  // Pages
  loginPage: $('login-page'),
  dashPage:  $('dashboard-page'),

  // Login form
  loginForm:   $('login-form'),
  emailInput:  $('email-address'),
  passInput:   $('login-password'),
  eyeIcon:     $('eye-icon'),
  eyeOffIcon:  $('eye-off-icon'),
  togglePass:  $('toggle-password'),
  loginError:  $('login-error'),
  loginErrMsg: $('login-error-msg'),
  loginBtnText:    $('login-btn-text'),
  loginBtnSpinner: $('login-btn-spinner'),
  loginSubmitBtn:  $('login-submit-button'),
  fillDemoBtn:     $('fill-demo-credentials'),

  // Navbar
  navAvatar:    $('nav-avatar'),
  navUserEmail: $('nav-user-email'),
  logoutBtn:    $('logout-button'),

  // Metrics
  statHeadcount:  $('stat-headcount'),
  statPayroll:    $('stat-payroll'),
  statAvgSalary:  $('stat-avg-salary'),
  statDepts:      $('stat-departments'),

  // Directory
  directoryCount: $('directory-count'),

  // Search + Filter
  searchInput:       $('search-input'),
  clearSearchBtn:    $('clear-search-button'),
  deptFilter:        $('dept-filter'),
  minSalaryInput:    $('min-salary-input'),
  maxSalaryInput:    $('max-salary-input'),
  activeFiltersRow:  $('active-filters-row'),
  activeFilterTags:  $('active-filter-tags'),
  resetAllFiltersBtn: $('reset-all-filters-button'),

  // Table & Cards
  desktopTable:      $('desktop-employee-table'),
  employeeTbody:     $('employee-tbody'),
  mobileCards:       $('mobile-employee-cards'),
  noEmployeesView:   $('no-employees-view'),

  // Sort headers
  sortIcons: {
    name:       $('sort-icon-name'),
    email:      $('sort-icon-email'),
    jobTitle:   $('sort-icon-jobTitle'),
    department: $('sort-icon-department'),
    salary:     $('sort-icon-salary'),
  },

  // Register / Form modal
  registerBtn:       $('register-employee-button'),
  formOverlay:       $('employee-form-overlay'),
  formBackdrop:      $('form-backdrop'),
  formModalTitle:    $('form-modal-title'),
  employeeForm:      $('employee-form'),
  closeFormBtn:      $('close-form-btn'),
  cancelFormBtn:     $('cancel-form-btn'),
  submitFormBtn:     $('submit-form-btn'),
  submitFormLabel:   $('submit-form-label'),

  // Form fields
  fName:    $('form-employee-name'),
  fEmail:   $('form-employee-email'),
  fDept:    $('form-employee-dept'),
  fTitle:   $('form-employee-title'),
  fSalary:  $('form-employee-salary'),

  // Form errors
  errName:       $('error-name'),
  errNameText:   $('error-name-text'),
  errEmail:      $('error-email'),
  errEmailText:  $('error-email-text'),
  errDept:       $('error-dept'),
  errDeptText:   $('error-dept-text'),
  errTitle:      $('error-title'),
  errTitleText:  $('error-title-text'),
  errSalary:     $('error-salary'),
  errSalaryText: $('error-salary-text'),
};

// =============================================
// UTILITIES
// =============================================
function show(element) { element.classList.remove('hidden'); }
function hide(element) { element.classList.add('hidden'); }
function toggle(element, condition) {
  if (condition) show(element); else hide(element);
}

function formatCurrency(num) {
  return '$' + Math.round(num).toLocaleString('en-US');
}

function getInitials(name) {
  return name.trim().split(/\s+/)
    .map(n => n[0] || '')
    .join('')
    .substring(0, 2)
    .toUpperCase();
}

function getDeptClass(dept) {
  return 'dept-' + dept.replace(/\s+/g, '-');
}

function generateId() {
  return 'emp-' + Date.now() + '-' + Math.floor(Math.random() * 10000);
}

// =============================================
// LOCALSTORAGE HELPERS
// =============================================
function loadAuth() {
  try {
    const raw = localStorage.getItem(LS_AUTH_KEY);
    if (!raw) return null;
    const session = JSON.parse(raw);
    if (session.isAuthenticated && session.userEmail) return session;
    return null;
  } catch {
    localStorage.removeItem(LS_AUTH_KEY);
    return null;
  }
}

function saveAuth(session) {
  localStorage.setItem(LS_AUTH_KEY, JSON.stringify(session));
}

function clearAuth() {
  localStorage.removeItem(LS_AUTH_KEY);
}

function loadEmployees() {
  try {
    const raw = localStorage.getItem(LS_EMP_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    // Remove any legacy seed data
    const LEGACY_IDS = ['emp-1','emp-2','emp-3','emp-4','emp-5','emp-6'];
    const hasLegacy = parsed.some(e => LEGACY_IDS.includes(e.id));
    if (hasLegacy) {
      localStorage.setItem(LS_EMP_KEY, JSON.stringify([]));
      return [];
    }
    return parsed;
  } catch {
    return [];
  }
}

function saveEmployees(employees) {
  state.employees = employees;
  localStorage.setItem(LS_EMP_KEY, JSON.stringify(employees));
}

// =============================================
// AUTH — LOGIN / LOGOUT
// =============================================
function handleLogin(email) {
  const session = {
    isAuthenticated: true,
    userEmail: email,
    loginTime: new Date().toISOString(),
  };
  saveAuth(session);
  state.isAuthenticated = true;
  state.userEmail = email;
  state.loginTime = session.loginTime;
  showDashboard();
}

function handleLogout() {
  clearAuth();
  state.isAuthenticated = false;
  state.userEmail = null;
  state.loginTime = null;
  showLoginPage();
}

// =============================================
// VIEWS — SHOW / HIDE
// =============================================
function showLoginPage() {
  hide(el.dashPage);
  show(el.loginPage);
  el.emailInput.value = '';
  el.passInput.value = '';
  hide(el.loginError);
}

function showDashboard() {
  hide(el.loginPage);
  show(el.dashPage);

  // Set user info in navbar
  const email = state.userEmail || '';
  el.navUserEmail.textContent = email;
  el.navAvatar.textContent = (email[0] || 'A').toUpperCase();

  // Load employee data
  state.employees = loadEmployees();

  // Reset filters on login
  state.searchTerm = '';
  state.selectedDepartment = '';
  state.salaryMin = '';
  state.salaryMax = '';
  el.searchInput.value = '';
  el.deptFilter.value = '';
  el.minSalaryInput.value = '';
  el.maxSalaryInput.value = '';

  render();
}

// =============================================
// LOGIN FORM — EVENT HANDLERS
// =============================================
el.loginForm.addEventListener('submit', (e) => {
  e.preventDefault();

  const email = el.emailInput.value.trim();
  const password = el.passInput.value.trim();

  hide(el.loginError);

  if (!email || !password) {
    showLoginError('Please fill in all fields.');
    return;
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    showLoginError('Please enter a valid email address.');
    return;
  }

  // Show loading state
  el.loginBtnText.textContent = 'Verifying Credentials...';
  show(el.loginBtnSpinner);
  el.loginSubmitBtn.disabled = true;

  // Simulate async auth
  setTimeout(() => {
    if (
      email.toLowerCase() === DEMO_CREDENTIALS.email.toLowerCase() &&
      el.passInput.value === DEMO_CREDENTIALS.password
    ) {
      handleLogin(email.toLowerCase());
    } else {
      showLoginError('Invalid email or password. Please try again.');
    }
    // Reset loading state
    el.loginBtnText.textContent = 'Sign In';
    hide(el.loginBtnSpinner);
    el.loginSubmitBtn.disabled = false;
  }, 600);
});

function showLoginError(msg) {
  el.loginErrMsg.textContent = msg;
  show(el.loginError);
}

// Password toggle
el.togglePass.addEventListener('click', () => {
  const isPassword = el.passInput.type === 'password';
  el.passInput.type = isPassword ? 'text' : 'password';
  toggle(el.eyeIcon, !isPassword);
  toggle(el.eyeOffIcon, isPassword);
});

// Demo credentials fill
el.fillDemoBtn.addEventListener('click', () => {
  el.emailInput.value = DEMO_CREDENTIALS.email;
  el.passInput.value = DEMO_CREDENTIALS.password;
  hide(el.loginError);
});

// Logout
el.logoutBtn.addEventListener('click', handleLogout);

// =============================================
// SEARCH + FILTER — EVENT HANDLERS
// =============================================
el.searchInput.addEventListener('input', (e) => {
  state.searchTerm = e.target.value;
  toggle(el.clearSearchBtn, state.searchTerm.length > 0);
  render();
});

el.clearSearchBtn.addEventListener('click', () => {
  state.searchTerm = '';
  el.searchInput.value = '';
  hide(el.clearSearchBtn);
  render();
});

el.deptFilter.addEventListener('change', (e) => {
  state.selectedDepartment = e.target.value;
  render();
});

el.minSalaryInput.addEventListener('input', (e) => {
  state.salaryMin = e.target.value;
  render();
});

el.maxSalaryInput.addEventListener('input', (e) => {
  state.salaryMax = e.target.value;
  render();
});

el.resetAllFiltersBtn.addEventListener('click', clearAllFilters);

function clearAllFilters() {
  state.searchTerm = '';
  state.selectedDepartment = '';
  state.salaryMin = '';
  state.salaryMax = '';
  el.searchInput.value = '';
  el.deptFilter.value = '';
  el.minSalaryInput.value = '';
  el.maxSalaryInput.value = '';
  hide(el.clearSearchBtn);
  render();
}

// =============================================
// SORTING
// =============================================
// Attach sort click handlers on all th[data-field] headers
document.querySelectorAll('.th-sortable[data-field]').forEach(th => {
  th.addEventListener('click', () => {
    const field = th.dataset.field;
    if (state.sortField === field) {
      state.sortDirection = state.sortDirection === 'asc' ? 'desc' : 'asc';
    } else {
      state.sortField = field;
      state.sortDirection = 'asc';
    }
    render();
  });
});

function updateSortIcons() {
  const fields = ['name', 'email', 'jobTitle', 'department', 'salary'];
  fields.forEach(field => {
    const iconEl = el.sortIcons[field];
    const th = document.querySelector(`.th-sortable[data-field="${field}"]`);
    if (!iconEl || !th) return;

    // Reset
    iconEl.classList.remove('asc', 'desc');
    th.classList.remove('sort-active');

    if (state.sortField === field) {
      iconEl.classList.add(state.sortDirection);
      th.classList.add('sort-active');
    }
  });
}

// =============================================
// FILTER + SORT LOGIC
// =============================================
function getFilteredEmployees() {
  const keyword = state.searchTerm.toLowerCase().trim();
  const minSal = state.salaryMin !== '' ? parseFloat(state.salaryMin) : 0;
  const maxSal = state.salaryMax !== '' ? parseFloat(state.salaryMax) : Infinity;

  return state.employees
    .filter(emp => {
      const matchKeyword =
        !keyword ||
        emp.name.toLowerCase().includes(keyword) ||
        emp.email.toLowerCase().includes(keyword) ||
        emp.jobTitle.toLowerCase().includes(keyword);

      const matchDept = !state.selectedDepartment || emp.department === state.selectedDepartment;
      const matchSalary = emp.salary >= minSal && emp.salary <= maxSal;

      return matchKeyword && matchDept && matchSalary;
    })
    .sort((a, b) => {
      let cmp = 0;
      if (state.sortField === 'salary') {
        cmp = a.salary - b.salary;
      } else if (state.sortField === 'email') {
        cmp = a.email.localeCompare(b.email);
      } else if (state.sortField === 'department') {
        cmp = a.department.localeCompare(b.department);
      } else if (state.sortField === 'jobTitle') {
        cmp = a.jobTitle.localeCompare(b.jobTitle);
      } else {
        cmp = a.name.localeCompare(b.name);
      }
      return state.sortDirection === 'asc' ? cmp : -cmp;
    });
}

// =============================================
// RENDER — METRICS
// =============================================
function renderMetrics() {
  const total = state.employees.length;
  const payroll = state.employees.reduce((sum, e) => sum + e.salary, 0);
  const avg = total > 0 ? payroll / total : 0;
  const depts = new Set(state.employees.map(e => e.department)).size;

  el.statHeadcount.textContent = total;
  el.statPayroll.textContent = formatCurrency(payroll);
  el.statAvgSalary.textContent = formatCurrency(avg);
  el.statDepts.textContent = depts;
}

// =============================================
// RENDER — ACTIVE FILTER TAGS
// =============================================
function renderFilterTags() {
  const hasFilters = state.searchTerm || state.selectedDepartment || state.salaryMin || state.salaryMax;
  toggle(el.activeFiltersRow, hasFilters);

  if (!hasFilters) {
    el.activeFilterTags.innerHTML = '';
    return;
  }

  let html = '';

  if (state.searchTerm) {
    html += filterTag(`Keyword: "${state.searchTerm}"`, 'search');
  }
  if (state.selectedDepartment) {
    html += filterTag(`Dept: ${state.selectedDepartment}`, 'dept');
  }
  if (state.salaryMin || state.salaryMax) {
    const minLabel = state.salaryMin ? formatCurrency(parseInt(state.salaryMin)) : '$0';
    const maxLabel = state.salaryMax ? formatCurrency(parseInt(state.salaryMax)) : '∞';
    html += filterTag(`Salary: ${minLabel} — ${maxLabel}`, 'salary');
  }

  el.activeFilterTags.innerHTML = html;

  // Attach remove buttons
  el.activeFilterTags.querySelectorAll('.filter-tag-remove').forEach(btn => {
    btn.addEventListener('click', () => {
      const type = btn.dataset.type;
      if (type === 'search') {
        state.searchTerm = '';
        el.searchInput.value = '';
        hide(el.clearSearchBtn);
      } else if (type === 'dept') {
        state.selectedDepartment = '';
        el.deptFilter.value = '';
      } else if (type === 'salary') {
        state.salaryMin = '';
        state.salaryMax = '';
        el.minSalaryInput.value = '';
        el.maxSalaryInput.value = '';
      }
      render();
    });
  });
}

function filterTag(text, type) {
  return `
    <span class="filter-tag">
      ${text}
      <button type="button" class="filter-tag-remove" data-type="${type}" title="Remove filter">
        <svg xmlns="http://www.w3.org/2000/svg" width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
      </button>
    </span>`;
}

// =============================================
// RENDER — EMPLOYEE TABLE (Desktop)
// =============================================
function renderTable(employees) {
  el.employeeTbody.innerHTML = employees.map(emp => {
    const initials = getInitials(emp.name);
    const deptClass = getDeptClass(emp.department);
    const isDeleting = state.deletingId === emp.id;

    const actionsCell = isDeleting
      ? `<div class="delete-confirm">
           <span class="delete-confirm-text">Confirm delete?</span>
           <button class="btn-confirm-yes" data-action="confirm-delete" data-id="${emp.id}">Yes</button>
           <button class="btn-confirm-no" data-action="cancel-delete">No</button>
         </div>`
      : `<div class="action-btns">
           <button class="btn-edit" data-action="edit" data-id="${emp.id}" title="Edit Employee">
             <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
           </button>
           <button class="btn-delete" data-action="delete" data-id="${emp.id}" title="Delete Employee">
             <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>
           </button>
         </div>`;

    return `<tr>
      <td>
        <div class="emp-name-cell">
          <div class="emp-avatar">${initials}</div>
          <div>
            <span class="emp-name">${escapeHtml(emp.name)}</span>
            <span class="emp-id">ID: ${emp.id}</span>
          </div>
        </div>
      </td>
      <td><span class="emp-email">${escapeHtml(emp.email)}</span></td>
      <td><span>${escapeHtml(emp.jobTitle)}</span></td>
      <td><span class="dept-badge ${deptClass}">${escapeHtml(emp.department)}</span></td>
      <td><span class="emp-salary">${formatCurrency(emp.salary)}</span></td>
      <td class="action-cell">${actionsCell}</td>
    </tr>`;
  }).join('');

  // Attach table action events
  el.employeeTbody.querySelectorAll('[data-action]').forEach(btn => {
    btn.addEventListener('click', handleTableAction);
  });
}

// =============================================
// RENDER — MOBILE CARDS
// =============================================
function renderMobileCards(employees) {
  el.mobileCards.innerHTML = employees.map(emp => {
    const initials = getInitials(emp.name);
    const deptClass = getDeptClass(emp.department);
    const isDeleting = state.deletingId === emp.id;

    const actions = isDeleting
      ? `<div class="mobile-delete-confirm">
           <span class="delete-confirm-text" style="font-size:0.8rem">Confirm delete?</span>
           <div style="display:flex;gap:0.5rem">
             <button class="btn-confirm-yes" data-action="confirm-delete" data-id="${emp.id}">Delete</button>
             <button class="btn-confirm-no" data-action="cancel-delete">Cancel</button>
           </div>
         </div>`
      : `<div class="mobile-card-actions">
           <button class="btn-mobile-edit" data-action="edit" data-id="${emp.id}">
             <svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
             Edit
           </button>
           <button class="btn-mobile-delete" data-action="delete" data-id="${emp.id}">
             <svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>
             Delete
           </button>
         </div>`;

    return `<div class="mobile-emp-card">
      <div class="mobile-card-header">
        <div class="emp-avatar">${initials}</div>
        <div class="mobile-card-info">
          <div class="mobile-card-name">${escapeHtml(emp.name)}</div>
          <div class="mobile-card-id">ID: ${emp.id}</div>
        </div>
        <span class="dept-badge ${deptClass}">${escapeHtml(emp.department)}</span>
      </div>
      <div class="mobile-card-details">
        <div class="mobile-card-detail">
          <svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect width="20" height="14" x="2" y="7" rx="2" ry="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/></svg>
          <span>${escapeHtml(emp.jobTitle)}</span>
        </div>
        <div class="mobile-card-detail">
          <svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/></svg>
          <span class="email">${escapeHtml(emp.email)}</span>
        </div>
        <div class="mobile-card-detail">
          <svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="12" x2="12" y1="2" y2="22"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>
          <span class="salary">${formatCurrency(emp.salary)} / year</span>
        </div>
      </div>
      ${actions}
    </div>`;
  }).join('');

  // Attach mobile card action events
  el.mobileCards.querySelectorAll('[data-action]').forEach(btn => {
    btn.addEventListener('click', handleTableAction);
  });
}

// =============================================
// TABLE / CARD ACTIONS HANDLER
// =============================================
function handleTableAction(e) {
  const btn = e.currentTarget;
  const action = btn.dataset.action;
  const id = btn.dataset.id;

  if (action === 'edit') {
    const emp = state.employees.find(e => e.id === id);
    if (emp) openFormModal(emp);
  } else if (action === 'delete') {
    state.deletingId = id;
    render();
  } else if (action === 'confirm-delete') {
    deleteEmployee(id);
  } else if (action === 'cancel-delete') {
    state.deletingId = null;
    render();
  }
}

// =============================================
// CRUD OPERATIONS
// =============================================
function deleteEmployee(id) {
  const updated = state.employees.filter(e => e.id !== id);
  saveEmployees(updated);
  state.deletingId = null;
  render();
}

function createEmployee(data) {
  const newEmp = {
    id: generateId(),
    ...data,
    createdAt: new Date().toISOString(),
  };
  saveEmployees([newEmp, ...state.employees]);
}

function updateEmployee(id, data) {
  const updated = state.employees.map(emp =>
    emp.id === id ? { ...emp, ...data } : emp
  );
  saveEmployees(updated);
}

// =============================================
// EMPLOYEE FORM MODAL
// =============================================
function openFormModal(employee = null) {
  state.editingEmployee = employee;
  state.isFormOpen = true;

  el.formModalTitle.textContent = employee ? 'Edit Employee Details' : 'Register New Employee';
  el.submitFormLabel.textContent = employee ? 'Save Changes' : 'Register Employee';

  // Populate fields
  el.fName.value   = employee ? employee.name : '';
  el.fEmail.value  = employee ? employee.email : '';
  el.fDept.value   = employee ? employee.department : '';
  el.fTitle.value  = employee ? employee.jobTitle : '';
  el.fSalary.value = employee ? employee.salary : '';

  // Reset errors
  clearFormErrors();

  show(el.formOverlay);
  el.fName.focus();
}

function closeFormModal() {
  state.isFormOpen = false;
  state.editingEmployee = null;
  hide(el.formOverlay);
  clearFormErrors();
}

function clearFormErrors() {
  [el.errName, el.errEmail, el.errDept, el.errTitle, el.errSalary].forEach(hide);
  [el.fName, el.fEmail, el.fDept, el.fTitle, el.fSalary].forEach(f => f.classList.remove('error'));
}

function setFieldError(fieldEl, errorEl, errorTextEl, msg) {
  errorTextEl.textContent = msg;
  show(errorEl);
  fieldEl.classList.add('error');
}

function validateForm() {
  let valid = true;
  clearFormErrors();

  const name = el.fName.value.trim();
  const email = el.fEmail.value.trim();
  const dept = el.fDept.value;
  const title = el.fTitle.value.trim();
  const salary = el.fSalary.value.trim();

  if (!name) {
    setFieldError(el.fName, el.errName, el.errNameText, 'Employee name is required.'); valid = false;
  } else if (name.length < 2) {
    setFieldError(el.fName, el.errName, el.errNameText, 'Name must be at least 2 characters.'); valid = false;
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!email) {
    setFieldError(el.fEmail, el.errEmail, el.errEmailText, 'Email address is required.'); valid = false;
  } else if (!emailRegex.test(email)) {
    setFieldError(el.fEmail, el.errEmail, el.errEmailText, 'Please enter a valid email address.'); valid = false;
  }

  if (!dept) {
    setFieldError(el.fDept, el.errDept, el.errDeptText, 'Please select a department.'); valid = false;
  }

  if (!title) {
    setFieldError(el.fTitle, el.errTitle, el.errTitleText, 'Job title is required.'); valid = false;
  } else if (title.length < 2) {
    setFieldError(el.fTitle, el.errTitle, el.errTitleText, 'Job title must be at least 2 characters.'); valid = false;
  }

  const salaryNum = parseFloat(salary);
  if (!salary) {
    setFieldError(el.fSalary, el.errSalary, el.errSalaryText, 'Salary is required.'); valid = false;
  } else if (isNaN(salaryNum) || salaryNum <= 0) {
    setFieldError(el.fSalary, el.errSalary, el.errSalaryText, 'Salary must be a positive number.'); valid = false;
  }

  return valid;
}

// Form submit
el.employeeForm.addEventListener('submit', (e) => {
  e.preventDefault();

  if (!validateForm()) return;

  const data = {
    name:       el.fName.value.trim(),
    email:      el.fEmail.value.trim().toLowerCase(),
    department: el.fDept.value,
    jobTitle:   el.fTitle.value.trim(),
    salary:     Math.round(parseFloat(el.fSalary.value) * 100) / 100,
  };

  if (state.editingEmployee) {
    updateEmployee(state.editingEmployee.id, data);
  } else {
    createEmployee(data);
  }

  closeFormModal();
  render();
});

// Form open/close triggers
el.registerBtn.addEventListener('click', () => openFormModal());
el.closeFormBtn.addEventListener('click', closeFormModal);
el.cancelFormBtn.addEventListener('click', closeFormModal);
el.formBackdrop.addEventListener('click', closeFormModal);

// ESC key closes modal
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && state.isFormOpen) {
    closeFormModal();
  }
});

// Real-time validation feedback when user types (after first submit attempt)
[el.fName, el.fEmail, el.fDept, el.fTitle, el.fSalary].forEach(field => {
  field.addEventListener('input', () => {
    field.classList.remove('error');
  });
});

// =============================================
// MASTER RENDER FUNCTION
// =============================================
function render() {
  const filtered = getFilteredEmployees();
  const total = state.employees.length;

  // Metrics
  renderMetrics();

  // Directory count
  el.directoryCount.textContent = `Showing ${filtered.length} of ${total} employees`;

  // Active filter tags
  renderFilterTags();

  // Sort icons
  updateSortIcons();

  // Show/hide empty state
  const isEmpty = filtered.length === 0;
  toggle(el.noEmployeesView, isEmpty);

  // Table & mobile cards
  if (!isEmpty) {
    renderTable(filtered);
    renderMobileCards(filtered);
  } else {
    el.employeeTbody.innerHTML = '';
    el.mobileCards.innerHTML = '';
  }
}

// =============================================
// XSS PROTECTION
// =============================================
function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

// =============================================
// INIT
// =============================================
function init() {
  const session = loadAuth();
  if (session) {
    state.isAuthenticated = true;
    state.userEmail = session.userEmail;
    state.loginTime = session.loginTime;
    showDashboard();
  } else {
    showLoginPage();
  }
}

// Bootstrap the app
init();
