"use strict";

const STORAGE_KEY = "studentManagementData";
const DEPARTMENTS = [
  "Computer Science",
  "Information Technology",
  "Software Engineering",
  "Accounting",
  "Management",
  "Business Administration",
  "Other"
];
const GENDERS = ["Male", "Female", "Prefer not to say"];
const STATUSES = ["Active", "Inactive"];

let students = [];
let editingStudentId = null;
let pendingDeleteId = null;

const elements = {};

function cacheElements() {
  [
    "student-form", "student-id", "full-name", "email", "phone", "gender",
    "department", "registration-date", "student-status", "student-table-body",
    "total-students", "total-departments", "new-registrations", "active-students",
    "registration-month", "student-search", "department-filter", "status-filter",
    "clear-filters", "table-wrap", "table-footer", "empty-state", "empty-title", "empty-copy",
    "results-count", "submit-student", "cancel-edit", "form-title", "current-date", "footer-year",
    "toast-region", "details-dialog", "details-content", "delete-dialog",
    "delete-copy", "confirm-delete", "settings-record-count", "sidebar"
  ].forEach((id) => {
    elements[id] = document.getElementById(id);
  });
}

function initializeApp() {
  cacheElements();
  elements["current-date"].textContent = new Intl.DateTimeFormat(undefined, {
    weekday: "short", month: "short", day: "numeric", year: "numeric"
  }).format(new Date());
  elements["footer-year"].textContent = String(new Date().getFullYear());
  elements["registration-month"].textContent = `Registered in ${new Intl.DateTimeFormat(undefined, {
    month: "long"
  }).format(new Date())}`;
  elements["registration-date"].value = localDateString(new Date());
  students = loadStudents();
  elements["student-id"].value = generateStudentId();
  bindEvents();
  renderStudents();
  renderDashboardStatistics();
}

function localDateString(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function isStudentRecord(value) {
  return value && typeof value === "object" &&
    typeof value.id === "string" && value.id.trim() !== "" &&
    typeof value.fullName === "string" &&
    typeof value.email === "string" &&
    typeof value.phone === "string" &&
    GENDERS.includes(value.gender) &&
    DEPARTMENTS.includes(value.department) &&
    typeof value.registrationDate === "string" &&
    !Number.isNaN(Date.parse(`${value.registrationDate}T00:00:00`)) &&
    (value.createdDate === undefined ||
      (typeof value.createdDate === "string" &&
        !Number.isNaN(Date.parse(`${value.createdDate}T00:00:00`)))) &&
    STATUSES.includes(value.status);
}

function loadStudents() {
  let stored;
  try {
    stored = localStorage.getItem(STORAGE_KEY);
  } catch (error) {
    showNotification("error", "Storage unavailable", "Your browser did not allow access to LocalStorage.");
    return [];
  }
  if (stored === null) return [];

  try {
    const parsed = JSON.parse(stored);
    if (!Array.isArray(parsed)) throw new TypeError("Stored student data must be an array.");
    const validRecords = parsed.filter(isStudentRecord);
    const uniqueIds = new Set();
    const uniqueEmails = new Set();
    return validRecords.filter((student) => {
      const emailKey = student.email.trim().toLowerCase();
      if (uniqueIds.has(student.id) || uniqueEmails.has(emailKey)) return false;
      uniqueIds.add(student.id);
      uniqueEmails.add(emailKey);
      return true;
    });
  } catch (error) {
    showNotification("error", "Saved data could not be read", "The stored student data is invalid. No records were loaded.");
    return [];
  }
}

function saveStudents(nextStudents) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(nextStudents));
    students = nextStudents;
    return true;
  } catch (error) {
    showNotification("error", "Could not save changes", "Browser storage is unavailable or full. Your previous saved records were preserved.");
    return false;
  }
}

function generateStudentId() {
  const monthPrefix = `STU-${new Date().getFullYear()}${String(new Date().getMonth() + 1).padStart(2, "0")}-`;
  let maxSequence = 0;
  students.forEach((student) => {
    if (student.id.startsWith(monthPrefix)) {
      const sequence = Number(student.id.slice(monthPrefix.length));
      if (Number.isInteger(sequence)) maxSequence = Math.max(maxSequence, sequence);
    }
  });
  let candidate;
  do {
    maxSequence += 1;
    candidate = `${monthPrefix}${String(maxSequence).padStart(4, "0")}`;
  } while (students.some((student) => student.id === candidate));
  return candidate;
}

function bindEvents() {
  elements["student-form"].addEventListener("submit", handleFormSubmit);
  elements["cancel-edit"].addEventListener("click", () => resetForm());
  elements["student-search"].addEventListener("input", renderStudents);
  elements["department-filter"].addEventListener("change", renderStudents);
  elements["status-filter"].addEventListener("change", renderStudents);
  elements["clear-filters"].addEventListener("click", clearFilters);
  elements["student-table-body"].addEventListener("click", handleTableAction);
  elements["confirm-delete"].addEventListener("click", confirmDeleteStudent);

  document.querySelectorAll("[data-scroll-register]").forEach((button) => {
    button.addEventListener("click", () => {
      document.getElementById("register").scrollIntoView({ behavior: "smooth" });
      elements["full-name"].focus({ preventScroll: true });
    });
  });

  document.querySelectorAll("[data-open-dialog]").forEach((button) => {
    button.addEventListener("click", () => {
      const dialog = document.getElementById(button.dataset.openDialog);
      if (dialog.id === "settings-dialog") {
        elements["settings-record-count"].textContent = String(students.length);
      }
      openDialog(dialog);
      closeMobileMenu();
    });
  });

  document.querySelectorAll("[data-close-dialog]").forEach((button) => {
    button.addEventListener("click", () => button.closest("dialog").close());
  });
  document.querySelectorAll("dialog").forEach((dialog) => {
    dialog.addEventListener("click", (event) => {
      if (event.target === dialog) dialog.close();
    });
  });

  const menuToggle = document.querySelector(".menu-toggle");
  menuToggle.addEventListener("click", () => {
    const isOpen = document.body.classList.toggle("menu-open");
    menuToggle.setAttribute("aria-expanded", String(isOpen));
    if (isOpen) elements.sidebar.querySelector(".nav-link").focus();
  });
  document.querySelector("[data-close-menu]").addEventListener("click", closeMobileMenu);

  document.querySelectorAll("[data-nav]").forEach((link) => {
    link.addEventListener("click", () => {
      document.querySelectorAll("[data-nav]").forEach((item) => item.classList.remove("is-active"));
      link.classList.add("is-active");
      closeMobileMenu();
    });
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "/" && !isTypingTarget(event.target)) {
      event.preventDefault();
      elements["student-search"].focus();
    }
    if (event.key === "Escape") closeMobileMenu();
  });
}

function closeMobileMenu() {
  document.body.classList.remove("menu-open");
  const menuToggle = document.querySelector(".menu-toggle");
  menuToggle.setAttribute("aria-expanded", "false");
}

function isTypingTarget(target) {
  return target instanceof HTMLElement &&
    (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName));
}

function openDialog(dialog) {
  if (typeof dialog.showModal === "function") dialog.showModal();
  else dialog.setAttribute("open", "");
}

function handleFormSubmit(event) {
  event.preventDefault();
  if (!validateStudentForm()) return;

  const data = {
    id: editingStudentId || generateStudentId(),
    fullName: elements["full-name"].value.trim().replace(/\s+/g, " "),
    email: elements.email.value.trim(),
    phone: elements.phone.value.trim(),
    gender: elements.gender.value,
    department: elements.department.value,
    registrationDate: elements["registration-date"].value,
    status: elements["student-status"].value
  };
  const existingStudent = editingStudentId
    ? students.find((student) => student.id === editingStudentId)
    : null;
  data.createdDate = existingStudent
    ? existingStudent.createdDate
    : localDateString(new Date());

  const duplicateEmail = students.some((student) =>
    student.email.trim().toLowerCase() === data.email.toLowerCase() &&
    student.id !== editingStudentId
  );
  if (duplicateEmail) {
    setFieldError("email", "A student with this email address is already registered.");
    elements.email.focus();
    return;
  }

  const nextStudents = editingStudentId
    ? students.map((student) => student.id === editingStudentId ? data : student)
    : [...students, data];
  if (!saveStudents(nextStudents)) return;

  showNotification("success", editingStudentId ? "Student updated" : "Student registered",
    `${data.fullName} has been ${editingStudentId ? "updated in" : "added to"} the directory.`);
  resetForm();
  renderStudents();
  renderDashboardStatistics();
}

function validateStudentForm() {
  clearFieldErrors();
  let firstInvalid = null;
  const requiredFields = ["full-name", "email", "phone", "gender", "department", "registration-date", "student-status"];
  requiredFields.forEach((id) => {
    const input = elements[id];
    if (!input.value.trim()) {
      setFieldError(id, "This field is required.");
      firstInvalid = firstInvalid || input;
    }
  });

  const name = elements["full-name"].value.trim().replace(/\s+/g, " ");
  if (name && (name.length < 2 || !/[\p{L}]/u.test(name))) {
    setFieldError("full-name", "Enter a name with at least two characters.");
    firstInvalid = firstInvalid || elements["full-name"];
  }

  const email = elements.email.value.trim();
  if (email && !elements.email.validity.valid) {
    setFieldError("email", "Enter a valid email address.");
    firstInvalid = firstInvalid || elements.email;
  }

  const phone = elements.phone.value.trim();
  const digitCount = phone.replace(/\D/g, "").length;
  if (phone && (!/^[+()\d.\-\s]+$/.test(phone) || digitCount < 7 || digitCount > 20)) {
    setFieldError("phone", "Enter a valid phone number with 7 to 20 digits.");
    firstInvalid = firstInvalid || elements.phone;
  }

  const registrationDate = elements["registration-date"].value;
  if (registrationDate) {
    const parsedDate = new Date(`${registrationDate}T00:00:00`);
    if (Number.isNaN(parsedDate.getTime()) || registrationDate !== localDateString(parsedDate)) {
      setFieldError("registration-date", "Enter a valid registration date.");
      firstInvalid = firstInvalid || elements["registration-date"];
    } else if (registrationDate > localDateString(new Date())) {
      setFieldError("registration-date", "Registration date cannot be in the future.");
      firstInvalid = firstInvalid || elements["registration-date"];
    }
  }

  if (firstInvalid) {
    firstInvalid.focus();
    showNotification("warning", "Check the form", "Please correct the highlighted fields before saving.");
    return false;
  }
  return true;
}

function setFieldError(id, message) {
  const input = elements[id];
  input.setAttribute("aria-invalid", "true");
  const error = document.getElementById(`${id}-error`);
  if (error) error.textContent = message;
}

function clearFieldErrors() {
  document.querySelectorAll(".field-error").forEach((error) => { error.textContent = ""; });
  document.querySelectorAll("[aria-invalid='true']").forEach((input) => input.removeAttribute("aria-invalid"));
}

function resetForm() {
  elements["student-form"].reset();
  editingStudentId = null;
  elements["student-id"].value = generateStudentId();
  elements["registration-date"].value = localDateString(new Date());
  elements["student-status"].value = "Active";
  elements["form-title"].textContent = "Register a student";
  elements["submit-student"].querySelector("span").textContent = "Save student";
  elements["submit-student"].querySelector("svg").innerHTML = "<path d='M12 5v14M5 12h14'></path>";
  elements["cancel-edit"].hidden = true;
  clearFieldErrors();
}

function handleTableAction(event) {
  const button = event.target.closest("button[data-action]");
  if (!button) return;
  const student = students.find((record) => record.id === button.dataset.id);
  if (!student) {
    showNotification("error", "Student not found", "Refresh the directory and try again.");
    return;
  }
  if (button.dataset.action === "view") viewStudentDetails(student);
  if (button.dataset.action === "edit") editStudent(student);
  if (button.dataset.action === "delete") deleteStudent(student);
}

function viewStudentDetails(student) {
  elements["details-content"].replaceChildren();
  [
    ["Full name", student.fullName],
    ["Student ID", student.id],
    ["Email address", student.email],
    ["Phone number", student.phone],
    ["Gender", student.gender],
    ["Department", student.department],
    ["Registration date", formatDate(student.registrationDate)],
    ["Student status", student.status]
  ].forEach(([label, value]) => {
    const item = document.createElement("div");
    const term = document.createElement("dt");
    const detail = document.createElement("dd");
    item.className = "detail-item";
    term.textContent = label;
    detail.textContent = value;
    item.append(term, detail);
    elements["details-content"].append(item);
  });
  openDialog(elements["details-dialog"]);
}

function editStudent(student) {
  editingStudentId = student.id;
  elements["student-id"].value = student.id;
  elements["full-name"].value = student.fullName;
  elements.email.value = student.email;
  elements.phone.value = student.phone;
  elements.gender.value = student.gender;
  elements.department.value = student.department;
  elements["registration-date"].value = student.registrationDate;
  elements["student-status"].value = student.status;
  elements["form-title"].textContent = "Edit student";
  elements["submit-student"].querySelector("span").textContent = "Save changes";
  elements["submit-student"].querySelector("svg").innerHTML = "<path d='m5 12 4 4L19 6'></path>";
  elements["cancel-edit"].hidden = false;
  clearFieldErrors();
  document.getElementById("register").scrollIntoView({ behavior: "smooth" });
  elements["full-name"].focus({ preventScroll: true });
}

function deleteStudent(student) {
  pendingDeleteId = student.id;
  elements["delete-copy"].textContent = `You are about to delete ${student.fullName} (${student.id}).`;
  openDialog(elements["delete-dialog"]);
}

function confirmDeleteStudent() {
  if (!pendingDeleteId) return;
  const student = students.find((record) => record.id === pendingDeleteId);
  const nextStudents = students.filter((record) => record.id !== pendingDeleteId);
  if (!saveStudents(nextStudents)) return;
  elements["delete-dialog"].close();
  pendingDeleteId = null;
  if (editingStudentId === student.id) resetForm();
  else if (!editingStudentId) elements["student-id"].value = generateStudentId();
  showNotification("success", "Student deleted", `${student.fullName} was removed from this browser.`);
  renderStudents();
  renderDashboardStatistics();
}

function renderStudents() {
  refreshDepartmentFilter();
  const filtered = filterStudents();
  const fragment = document.createDocumentFragment();
  filtered.forEach((student) => fragment.append(createStudentRow(student)));
  elements["student-table-body"].replaceChildren(fragment);

  const noRecords = students.length === 0;
  const noMatches = !noRecords && filtered.length === 0;
  elements["table-wrap"].hidden = noRecords || noMatches;
  elements["empty-state"].hidden = !noRecords && !noMatches;
  elements["empty-title"].textContent = noMatches ? "No students found" : "Your directory is ready";
  elements["empty-copy"].textContent = noMatches
    ? "Try changing your search or filters to find a student."
    : "Add your first student to start building your academy directory.";
  elements["empty-state"].querySelector("button").hidden = noMatches;
  elements["table-footer"].hidden = noRecords || noMatches;
  elements["results-count"].textContent = `Showing ${filtered.length} ${filtered.length === 1 ? "student" : "students"}`;
}

function createStudentRow(student) {
  const row = document.createElement("tr");
  const nameCell = document.createElement("td");
  const identity = document.createElement("div");
  const avatar = document.createElement("span");
  const nameWrap = document.createElement("span");
  const name = document.createElement("span");
  identity.className = "student-cell";
  avatar.className = "student-avatar";
  avatar.textContent = initials(student.fullName);
  avatar.setAttribute("aria-hidden", "true");
  nameWrap.className = "student-name-wrap";
  name.className = "student-name";
  name.textContent = student.fullName;
  nameWrap.append(name);
  identity.append(avatar, nameWrap);
  nameCell.append(identity);

  const idCell = document.createElement("td");
  idCell.className = "student-id";
  idCell.textContent = student.id;
  const emailCell = document.createElement("td");
  emailCell.textContent = student.email;
  const phoneCell = document.createElement("td");
  phoneCell.textContent = student.phone;
  const departmentCell = document.createElement("td");
  const department = document.createElement("span");
  department.className = "department-pill";
  department.textContent = student.department;
  departmentCell.append(department);
  const genderCell = document.createElement("td");
  genderCell.textContent = student.gender;
  const dateCell = document.createElement("td");
  dateCell.textContent = formatDate(student.registrationDate);
  const statusCell = document.createElement("td");
  const badge = document.createElement("span");
  badge.className = `status-badge ${student.status.toLowerCase()}`;
  badge.textContent = student.status;
  statusCell.append(badge);
  const actionsCell = document.createElement("td");
  const actions = document.createElement("div");
  actions.className = "row-actions";
  [
    ["view", "View details", "<circle cx='11' cy='11' r='7'/><path d='m20 20-4-4'/>"],
    ["edit", "Edit student", "<path d='m15 5 4 4M4 20l4-.8L19 8a2.1 2.1 0 0 0-3-3L5 16l-1 4Z'/>"],
    ["delete", "Delete student", "<path d='M4 7h16M10 11v6m4-6v6M6 7l1 14h10l1-14M9 7V4h6v3'/>"]
  ].forEach(([action, label, icon]) => {
    const button = document.createElement("button");
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("aria-hidden", "true");
    svg.innerHTML = icon;
    button.type = "button";
    button.className = `row-action${action === "delete" ? " delete" : ""}`;
    button.dataset.action = action;
    button.dataset.id = student.id;
    button.setAttribute("aria-label", `${label}: ${student.fullName}`);
    button.append(svg);
    actions.append(button);
  });
  actionsCell.append(actions);
  row.append(nameCell, idCell, emailCell, phoneCell, departmentCell, genderCell, dateCell, statusCell, actionsCell);
  return row;
}

function initials(fullName) {
  return fullName.trim().split(/\s+/).slice(0, 2).map((part) => part.charAt(0)).join("");
}

function formatDate(value) {
  const date = new Date(`${value}T00:00:00`);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric", year: "numeric" }).format(date);
}

function filterStudents() {
  const query = elements["student-search"].value.trim().toLowerCase();
  const department = elements["department-filter"].value;
  const status = elements["status-filter"].value;
  return students.filter((student) => {
    const matchesSearch = !query ||
      student.fullName.toLowerCase().includes(query) ||
      student.email.toLowerCase().includes(query) ||
      student.id.toLowerCase().includes(query);
    return matchesSearch &&
      (!department || student.department === department) &&
      (!status || student.status === status);
  });
}

function refreshDepartmentFilter() {
  const select = elements["department-filter"];
  const selected = select.value;
  const departments = [...new Set(students.map((student) => student.department))].sort((a, b) => a.localeCompare(b));
  select.replaceChildren(new Option("All departments", ""));
  departments.forEach((department) => select.add(new Option(department, department)));
  if (departments.includes(selected)) select.value = selected;
}

function clearFilters() {
  elements["student-search"].value = "";
  elements["department-filter"].value = "";
  elements["status-filter"].value = "";
  renderStudents();
}

function renderDashboardStatistics() {
  elements["total-students"].textContent = String(students.length);
  elements["total-departments"].textContent = String(new Set(students.map((student) => student.department)).size);
  elements["active-students"].textContent = String(students.filter((student) => student.status === "Active").length);
  const now = new Date();
  const registrationsThisMonth = students.filter((student) => {
    const date = new Date(`${student.createdDate || student.registrationDate}T00:00:00`);
    return date.getFullYear() === now.getFullYear() && date.getMonth() === now.getMonth();
  }).length;
  elements["new-registrations"].textContent = String(registrationsThisMonth);
}

function showNotification(type, title, message) {
  const toast = document.createElement("div");
  const icon = document.createElement("span");
  const copy = document.createElement("span");
  const heading = document.createElement("strong");
  const body = document.createElement("span");
  toast.className = `toast ${type}`;
  icon.className = "toast-icon";
  icon.textContent = type === "success" ? "✓" : type === "warning" ? "!" : "×";
  icon.setAttribute("aria-hidden", "true");
  copy.className = "toast-copy";
  heading.textContent = title;
  body.textContent = message;
  copy.append(heading, body);
  toast.append(icon, copy);
  elements["toast-region"].append(toast);
  window.setTimeout(() => toast.remove(), 5000);
}

document.addEventListener("DOMContentLoaded", initializeApp);
