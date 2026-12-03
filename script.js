
/* =========================
   SHARED STUDENTHUB SETTINGS
========================= */

const ACCOUNT_KEY = "studenthub_accounts";
const SESSION_KEY = "studenthub_session";
const THEME_KEY = "studenthub_theme";
const STORAGE_KEY = "studenthub_tasks";

const getAccounts = () => {
  try {
    return JSON.parse(localStorage.getItem(ACCOUNT_KEY)) || [];
  } catch {
    return [];
  }
};

const getCurrentStudent = () => {
  const email = localStorage.getItem(SESSION_KEY);
  return getAccounts().find(student => student.email === email);
};


/* =========================
   LIGHT AND DARK MODE
========================= */

const themeToggle = document.querySelector("#themeToggle");

const systemPrefersDark = window.matchMedia(
  "(prefers-color-scheme: dark)"
).matches;

let currentTheme =
  localStorage.getItem(THEME_KEY) ||
  (systemPrefersDark ? "dark" : "light");

function applyTheme(theme) {
  currentTheme = theme;

  document.documentElement.dataset.theme = theme;

  if (themeToggle) {
    themeToggle.textContent = theme === "dark" ? "☀" : "☾";

    themeToggle.setAttribute(
      "aria-label",
      theme === "dark"
        ? "Switch to light mode"
        : "Switch to dark mode"
    );
  }

  localStorage.setItem(THEME_KEY, theme);
}

if (themeToggle) {
  themeToggle.addEventListener("click", () => {
    applyTheme(currentTheme === "dark" ? "light" : "dark");
  });
}

applyTheme(currentTheme);


/* =========================
   MOBILE SIDEBAR
========================= */

const menuButton = document.querySelector("#menuButton");
const sidebar = document.querySelector("#sidebar");

if (menuButton && sidebar) {
  menuButton.addEventListener("click", () => {
    const isOpen = sidebar.classList.toggle("open");

    menuButton.setAttribute("aria-expanded", String(isOpen));
  });

  sidebar.querySelectorAll(".nav-link").forEach(link => {
    link.addEventListener("click", () => {
      sidebar.classList.remove("open");
      menuButton.setAttribute("aria-expanded", "false");
    });
  });
}


/* =========================
   SIDEBAR ACTIVE LINK
========================= */

const currentPage =
  window.location.pathname.split("/").pop() || "index.html";

document.querySelectorAll(".nav-link").forEach(link => {
  const destination = link.getAttribute("href");

  if (destination === currentPage) {
    link.classList.add("active");
  } else {
    link.classList.remove("active");
  }
});


/* =========================
   INTERNAL SECTION NAVIGATION
========================= */

document.addEventListener("click", event => {
  const link = event.target.closest('a[href^="#"]');

  if (!link) return;

  const targetId = link.getAttribute("href").slice(1);
  const target = document.getElementById(targetId);

  if (!targetId || !target) return;

  event.preventDefault();

  target.scrollIntoView({
    behavior: "smooth",
    block: "start"
  });
});


/* =========================
   TASK MANAGEMENT
========================= */

const taskList = document.querySelector("#taskList");
const pendingCount = document.querySelector("#pendingCount");
const completedCount = document.querySelector("#completedCount");
const taskDialog = document.querySelector("#taskDialog");
const taskForm = document.querySelector("#taskForm");

let editingTask = null;

if (taskList) {

  // Save tasks.
  function saveTasks() {
    const tasks = [...taskList.querySelectorAll(".task-row")].map(row => ({
      title: row.querySelector("strong").textContent,
      details: row.querySelector("small").textContent,
      completed: row.querySelector("input").checked,
      due: row.dataset.due || ""
    }));

    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
  }

  // Update task counters.
  function updateTaskCounts() {
    const tasks = [...taskList.querySelectorAll(".task-row")];

    const completed = tasks.filter(
      task => task.querySelector("input").checked
    ).length;

    if (pendingCount) {
      pendingCount.textContent = String(tasks.length - completed).padStart(2, "0");
    }

    if (completedCount) {
      completedCount.textContent = String(completed).padStart(2, "0");
    }
  }

  // Create a task.
  function createTask({ title, details, completed = false, due = "" }) {
    const row = document.createElement("label");

    row.className = "task-row";
    row.dataset.due = due;

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.checked = completed;

    const check = document.createElement("span");
    check.className = "task-check";

    const copy = document.createElement("span");
    copy.className = "task-copy";

    const taskTitle = document.createElement("strong");
    taskTitle.textContent = title;

    const taskDetails = document.createElement("small");
    taskDetails.textContent = details;

    const priority = document.createElement("span");
    priority.className = completed ? "priority done" : "priority low";
    priority.textContent = completed ? "Done" : "New";

    copy.append(taskTitle, taskDetails);

    const editButton = document.createElement("button");
    editButton.type = "button";
    editButton.className = "task-edit";
    editButton.textContent = "Edit";
    editButton.title = "Edit task";

    editButton.addEventListener("click", event => {
      event.preventDefault();
      event.stopPropagation();

      if (!taskDialog || !taskForm) return;

      editingTask = row;

      document.querySelector("#taskTitle").value = title;

      const parts = taskDetails.textContent.split(" · ");

      document.querySelector("#taskCourse").value =
        parts[0] === "Personal task" ? "" : parts[0];

      document.querySelector("#taskDue").value = row.dataset.due || "";

      taskDialog.querySelector("h2").textContent = "Edit task";
      taskForm.querySelector(".submit-button").textContent = "Save changes";

      taskDialog.showModal();
    });

    const deleteButton = document.createElement("button");
    deleteButton.type = "button";
    deleteButton.className = "task-delete";
    deleteButton.textContent = "×";
    deleteButton.setAttribute("aria-label", `Delete ${title}`);
    deleteButton.title = "Delete task";

    row.append(
      checkbox,
      check,
      copy,
      priority,
      editButton,
      deleteButton
    );

    deleteButton.addEventListener("click", event => {
      event.preventDefault();
      event.stopPropagation();

      row.remove();
      updateTaskCounts();
      saveTasks();
    });

    if (completed) {
      row.classList.add("completed");
    }

    taskList.prepend(row);
    updateTaskCounts();
  }

  // Load saved tasks.
  function loadTasks() {
    const existingTasks = [...taskList.querySelectorAll(".task-row")].map(row => ({
      title: row.querySelector("strong").textContent,
      details: row.querySelector("small").textContent,
      completed: row.querySelector("input").checked,
      due: row.dataset.due || ""
    }));

    let savedTasks = null;

    try {
      const stored = localStorage.getItem(STORAGE_KEY);

      if (stored !== null) {
        const parsed = JSON.parse(stored);

        if (Array.isArray(parsed)) {
          savedTasks = parsed.filter(task =>
            task &&
            typeof task.title === "string" &&
            typeof task.details === "string" &&
            typeof task.completed === "boolean"
          );
        }
      }
    } catch (error) {
      console.error("Could not load saved tasks:", error);
    }

    const tasksToLoad = savedTasks ?? existingTasks;

    taskList.innerHTML = "";

    [...tasksToLoad].reverse().forEach(task => {
      createTask({
        ...task,
        due: typeof task.due === "string" ? task.due : ""
      });
    });

    saveTasks();
  }

  loadTasks();

  // Open task dialog.
  const addTaskButton = document.querySelector("#addTaskButton");

  if (addTaskButton && taskDialog && taskForm) {
    addTaskButton.addEventListener("click", () => {
      editingTask = null;
      taskForm.reset();

      taskDialog.querySelector("h2").textContent = "Add a task";
      taskForm.querySelector(".submit-button").textContent = "Save task";

      taskDialog.showModal();
      document.querySelector("#taskTitle").focus();
    });
  }

  // Add or update a task.
  if (taskForm && taskDialog) {
    taskForm.addEventListener("submit", event => {
      event.preventDefault();

      const formData = new FormData(taskForm);

      const title = String(formData.get("title") || "").trim();

      if (!title) return;

      const course = String(formData.get("course") || "").trim();
      const due = String(formData.get("due") || "");

      const dueLabel = due
        ? new Date(`${due}T00:00:00`).toLocaleDateString(undefined, {
            month: "short",
            day: "numeric"
          })
        : "No due date";

      const details = [
        course || "Personal task",
        `Due ${dueLabel}`
      ].join(" · ");

      if (editingTask) {
        editingTask.querySelector("strong").textContent = title;
        editingTask.querySelector("small").textContent = details;
        editingTask.dataset.due = due;

        editingTask = null;
      } else {
        createTask({ title, details, due });
      }

      updateTaskCounts();
      saveTasks();

      taskDialog.close();
      taskForm.reset();
    });
  }

  // Save task completion changes.
  taskList.addEventListener("change", event => {
    if (!event.target.matches('input[type="checkbox"]')) return;

    const row = event.target.closest(".task-row");

    if (!row) return;

    row.classList.toggle("completed", event.target.checked);

    const priority = row.querySelector(".priority");

    if (priority) {
      priority.className = event.target.checked
        ? "priority done"
        : "priority low";

      priority.textContent = event.target.checked ? "Done" : "New";
    }

    updateTaskCounts();
    saveTasks();
  });
}


/* =========================
   DATE DISPLAY
========================= */

const todayLabel = document.querySelector("#todayLabel");

if (todayLabel) {
  todayLabel.textContent = new Date()
    .toLocaleDateString(undefined, {
      weekday: "long",
      month: "long",
      day: "numeric"
    })
    .toUpperCase();
}


/* =========================
   AUTHENTICATION
========================= */

const authScreen = document.querySelector("#authScreen");
const appShell = document.querySelector("#appShell");

const registerForm = document.querySelector("#registerForm");
const loginForm = document.querySelector("#loginForm");

const authTitle = document.querySelector("#authTitle");
const authDescription = document.querySelector("#authDescription");
const authSwitch = document.querySelector("#authSwitch");
const authMessage = document.querySelector("#authMessage");

const showLoginButton = document.querySelector("#showLogin");

function showDashboard(student) {
  if (authScreen) authScreen.hidden = true;
  if (appShell) appShell.hidden = false;

  const welcomeHeading = document.querySelector("#welcomeHeading");

  if (welcomeHeading) {
    const firstName = student.name.trim().split(" ")[0];
    welcomeHeading.textContent = `Welcome, ${firstName}.`;
  }

  const academicInfo = document.querySelector(".welcome .muted");

  if (academicInfo) {
    academicInfo.textContent = [
      student.course || "Course not added",
      student.university || "Institution not added"
    ].join(" · ");
  }

  const profileName = document.querySelector(".profile strong");
  const profileDetails = document.querySelector(".profile small");

  if (profileName) profileName.textContent = student.name;

  if (profileDetails) {
    profileDetails.textContent = `${student.level || ""} · ${student.semester || ""}`;
  }

  renderStudentAvatars(student);

  const semesterInfo = document.querySelector(".semester-card small");

  if (semesterInfo) {
    semesterInfo.textContent = `${student.semester || ""} · ${student.level || ""}`;
  }
}

// Switch to registration.
function showRegister() {
  if (!loginForm || !registerForm) return;

  loginForm.hidden = true;
  registerForm.hidden = false;

  if (authTitle) authTitle.textContent = "Create your account";

  if (authDescription) {
    authDescription.textContent = "Set up your student profile to get started.";
  }

  if (authSwitch) {
    authSwitch.innerHTML =
      'Already have an account? <button type="button" id="showLogin">Log in</button>';

    document.querySelector("#showLogin").addEventListener("click", showLoginPage);
  }

  if (authMessage) authMessage.textContent = "";
}

// Switch to login.
function showLoginPage() {
  if (!loginForm || !registerForm) return;

  registerForm.hidden = true;
  loginForm.hidden = false;

  if (authTitle) authTitle.textContent = "Welcome back";

  if (authDescription) {
    authDescription.textContent = "Log in to access your academic space.";
  }

  if (authSwitch) {
    authSwitch.innerHTML =
      'New to StudentHub? <button type="button" id="showRegister">Create account</button>';

    document.querySelector("#showRegister").addEventListener("click", showRegister);
  }

  if (authMessage) authMessage.textContent = "";
}

if (showLoginButton) {
  showLoginButton.addEventListener("click", showLoginPage);
}

// Register a student.
if (registerForm) {
  registerForm.addEventListener("submit", event => {
    event.preventDefault();

    const name = document.querySelector("#registerName").value.trim();
    const email = document.querySelector("#registerEmail").value.trim().toLowerCase();
    const password = document.querySelector("#registerPassword").value;

    const university = document.querySelector("#registerUniversity").value.trim();
    const course = document.querySelector("#registerCourse").value.trim();
    const level = document.querySelector("#registerLevel").value;
    const semester = document.querySelector("#registerSemester").value;

    const start = document.querySelector("#semesterStart").value;
    const end = document.querySelector("#semesterEnd").value;

    if (new Date(end) <= new Date(start)) {
      authMessage.textContent =
        "Semester end date must be after the start date.";
      return;
    }

    const accounts = getAccounts();

    if (accounts.some(account => account.email === email)) {
      authMessage.textContent =
        "An account with this email already exists. Please log in.";
      return;
    }

    const student = {
      name,
      email,
      password,
      university,
      course,
      level,
      semester,
      start,
      end
    };

    accounts.push(student);

    localStorage.setItem(ACCOUNT_KEY, JSON.stringify(accounts));
    localStorage.setItem(SESSION_KEY, email);

    registerForm.reset();
    showDashboard(student);
  });
}

// Log in a student.
if (loginForm) {
  loginForm.addEventListener("submit", event => {
    event.preventDefault();

    const email = document.querySelector("#loginEmail").value.trim().toLowerCase();
    const password = document.querySelector("#loginPassword").value;

    const student = getAccounts().find(account =>
      account.email === email &&
      account.password === password
    );

    if (!student) {
      authMessage.textContent =
        "Incorrect email or password. Please try again.";
      return;
    }

    localStorage.setItem(SESSION_KEY, email);

    loginForm.reset();
    showDashboard(student);
  });
}

// Restore login session on the dashboard.
if (authScreen && appShell) {
  const savedEmail = localStorage.getItem(SESSION_KEY);

  const student = getAccounts().find(
    account => account.email === savedEmail
  );

  if (student) {
    showDashboard(student);
  } else {
    authScreen.hidden = false;
    appShell.hidden = true;
  }
}

// Protect other pages from visitors who are not logged in.
if (!authScreen && !localStorage.getItem(SESSION_KEY)) {
  window.location.href = "index.html";
}


/* =========================
   LOGOUT
========================= */

const logoutButton = document.querySelector("#logoutButton");

if (logoutButton) {
  logoutButton.addEventListener("click", () => {
    localStorage.removeItem(SESSION_KEY);
    window.location.href = "index.html";
  });
}


/* =========================
   STUDENTHUB SETTINGS PAGE
========================= */

const settingsStudent = getCurrentStudent();

// Protect the Settings page.
if (!authScreen && !settingsStudent) {
  localStorage.removeItem(SESSION_KEY);
  window.location.href = "index.html";
}

// Settings page elements.
const accountSettingsForm = document.querySelector("#accountSettingsForm");
const academicSettingsForm = document.querySelector("#academicSettingsForm");
const passwordSettingsForm = document.querySelector("#passwordSettingsForm");

const settingsMessage = document.querySelector("#settingsMessage");
const settingsTheme = document.querySelector("#settingsTheme");


// Display messages.
function showSettingsMessage(message, isError = false) {
  if (!settingsMessage) return;

  settingsMessage.textContent = message;
  settingsMessage.style.color = isError ? "#dc3545" : "#198754";
}


// Update the current student in localStorage.
function updateStudent(updatedStudent) {
  const accounts = getAccounts();

  const studentIndex = accounts.findIndex(
    student => student.email === settingsStudent.email
  );

  if (studentIndex === -1) {
    showSettingsMessage("Your account could not be found.", true);
    return false;
  }

  accounts[studentIndex] = updatedStudent;

  try {
    localStorage.setItem(ACCOUNT_KEY, JSON.stringify(accounts));
    return true;
  } catch (error) {
    console.error("Could not save student account:", error);

    showSettingsMessage(
      "Browser storage is full. Try a smaller picture.",
      true
    );

    return false;
  }
}


// Populate Settings page with existing student information.
if (settingsStudent) {

  const settingsName = document.querySelector("#settingsName");
  const settingsEmail = document.querySelector("#settingsEmail");

  const settingsUniversity = document.querySelector("#settingsUniversity");
  const settingsCourse = document.querySelector("#settingsCourse");
  const settingsLevel = document.querySelector("#settingsLevel");
  const settingsSemester = document.querySelector("#settingsSemester");

  const settingsStart = document.querySelector("#settingsStart");
  const settingsEnd = document.querySelector("#settingsEnd");

  if (settingsName) settingsName.value = settingsStudent.name || "";
  if (settingsEmail) settingsEmail.value = settingsStudent.email || "";

  if (settingsUniversity) {
    settingsUniversity.value = settingsStudent.university || "";
  }

  if (settingsCourse) {
    settingsCourse.value = settingsStudent.course || "";
  }

  if (settingsLevel) {
    settingsLevel.value = settingsStudent.level || "100 Level";
  }

  if (settingsSemester) {
    settingsSemester.value = settingsStudent.semester || "First Semester";
  }

  if (settingsStart) settingsStart.value = settingsStudent.start || "";
  if (settingsEnd) settingsEnd.value = settingsStudent.end || "";


  // Update sidebar profile.
  const sidebarName = document.querySelector("#sidebarName");
  const sidebarEmail = document.querySelector("#sidebarEmail");
  const sidebarSemester = document.querySelector("#sidebarSemester");

  if (sidebarName) {
    sidebarName.textContent = settingsStudent.name;
  }

  if (sidebarEmail) {
    sidebarEmail.textContent = settingsStudent.email;
  }

  if (sidebarSemester) {
    sidebarSemester.textContent =
      `${settingsStudent.semester || ""} · ${settingsStudent.level || ""}`;
  }


  // Load saved theme into the Settings selector.
  if (settingsTheme) {
    settingsTheme.value = currentTheme;

    settingsTheme.addEventListener("change", () => {
      applyTheme(settingsTheme.value);
      showSettingsMessage("Appearance preference saved.");
    });
  }


  // Save account information.
  if (accountSettingsForm) {
    accountSettingsForm.addEventListener("submit", event => {
      event.preventDefault();

      const name = settingsName.value.trim();
      const email = settingsEmail.value.trim().toLowerCase();

      if (!name || !email) {
        showSettingsMessage("Please complete all account fields.", true);
        return;
      }

      const accounts = getAccounts();

      const emailExists = accounts.some(student =>
        student.email === email &&
        student.email !== settingsStudent.email
      );

      if (emailExists) {
        showSettingsMessage(
          "This email address is already being used by another account.",
          true
        );
        return;
      }

      const updatedStudent = {
        ...settingsStudent,
        name,
        email
      };

      if (updateStudent(updatedStudent)) {
        localStorage.setItem(SESSION_KEY, email);

        Object.assign(settingsStudent, updatedStudent);

        if (sidebarName) sidebarName.textContent = name;
        if (sidebarEmail) sidebarEmail.textContent = email;

        renderStudentAvatars(settingsStudent);

        showSettingsMessage("Account information saved successfully.");
      }
    });
  }


  // Save academic information.
  if (academicSettingsForm) {
    academicSettingsForm.addEventListener("submit", event => {
      event.preventDefault();

      const university = settingsUniversity.value.trim();
      const course = settingsCourse.value.trim();
      const level = settingsLevel.value;
      const semester = settingsSemester.value;

      const start = settingsStart.value;
      const end = settingsEnd.value;

      if (!university || !course || !level || !semester || !start || !end) {
        showSettingsMessage("Please complete all academic fields.", true);
        return;
      }

      if (new Date(end) <= new Date(start)) {
        showSettingsMessage(
          "Semester end date must be after the start date.",
          true
        );
        return;
      }

      const updatedStudent = {
        ...settingsStudent,
        university,
        course,
        level,
        semester,
        start,
        end
      };

      if (updateStudent(updatedStudent)) {
        Object.assign(settingsStudent, updatedStudent);

        const sidebarSemester = document.querySelector("#sidebarSemester");

        if (sidebarSemester) {
          sidebarSemester.textContent = `${semester} · ${level}`;
        }

        showSettingsMessage("Academic information saved successfully.");
      }
    });
  }


  // Update password.
  if (passwordSettingsForm) {
    passwordSettingsForm.addEventListener("submit", event => {
      event.preventDefault();

      const currentPassword =
        document.querySelector("#currentPassword").value;

      const newPassword =
        document.querySelector("#newPassword").value;

      if (currentPassword !== settingsStudent.password) {
        showSettingsMessage("Your current password is incorrect.", true);
        return;
      }

      if (newPassword.length < 6) {
        showSettingsMessage(
          "Your new password must contain at least 6 characters.",
          true
        );
        return;
      }

      if (currentPassword === newPassword) {
        showSettingsMessage(
          "Your new password must be different from your current password.",
          true
        );
        return;
      }

      const updatedStudent = {
        ...settingsStudent,
        password: newPassword
      };

      if (updateStudent(updatedStudent)) {
        settingsStudent.password = newPassword;

        passwordSettingsForm.reset();

        showSettingsMessage("Your password has been updated successfully.");
      }
    });
  }

}


/* =========================
   STUDENT PROFILE PICTURE
========================= */

// Display the student's saved picture or initials.
function renderStudentAvatars(student) {
  if (!student) return;

  const initials = student.name
    .trim()
    .split(/\s+/)
    .map(part => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  document.querySelectorAll(".avatar").forEach(avatar => {
    if (student.profilePicture) {
      const image = document.createElement("img");

      image.src = student.profilePicture;
      image.alt = `${student.name}'s profile picture`;
      image.className = "avatar-image";

      avatar.replaceChildren(image);
    } else {
      avatar.textContent = initials;
    }
  });
}


// Resize and compress uploaded images.
function compressProfilePicture(file) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    const imageURL = URL.createObjectURL(file);

    image.onload = () => {
      URL.revokeObjectURL(imageURL);

      const maxDimension = 512;

      const scale = Math.min(
        maxDimension / image.width,
        maxDimension / image.height,
        1
      );

      const width = Math.round(image.width * scale);
      const height = Math.round(image.height * scale);

      const canvas = document.createElement("canvas");

      canvas.width = width;
      canvas.height = height;

      const context = canvas.getContext("2d");

      if (!context) {
        reject(new Error("Image processing is unavailable."));
        return;
      }

      context.drawImage(image, 0, 0, width, height);

      try {
        let compressedImage = canvas.toDataURL("image/webp", 0.82);

        // Fall back to JPEG if WebP is unavailable.
        if (!compressedImage.startsWith("data:image/webp")) {
          compressedImage = canvas.toDataURL("image/jpeg", 0.82);
        }

        resolve(compressedImage);

      } catch (error) {
        reject(error);
      }
    };

    image.onerror = () => {
      URL.revokeObjectURL(imageURL);
      reject(new Error("This image could not be processed."));
    };

    image.src = imageURL;
  });
}


// Load the saved profile picture on the Settings page.
if (settingsStudent) {
  const profilePictureInput =
    document.querySelector("#profilePictureInput");

  const profilePicturePreview =
    document.querySelector("#profilePicturePreview");

  const removeProfilePicture =
    document.querySelector("#removeProfilePicture");

  renderStudentAvatars(settingsStudent);

  // Display the saved picture.
  if (profilePicturePreview && settingsStudent.profilePicture) {
    profilePicturePreview.src = settingsStudent.profilePicture;
    profilePicturePreview.hidden = false;
  }

  // Upload and save a new picture.
  if (profilePictureInput) {
    profilePictureInput.addEventListener("change", async event => {
      const file = event.target.files[0];

      if (!file) return;

      if (!file.type.startsWith("image/")) {
        showSettingsMessage(
          "Please select a valid image.",
          true
        );

        profilePictureInput.value = "";
        return;
      }

      // Maximum upload size: 5 MB.
      if (file.size > 5 * 1024 * 1024) {
        showSettingsMessage(
          "Your image must be smaller than 5 MB.",
          true
        );

        profilePictureInput.value = "";
        return;
      }

      showSettingsMessage("Processing your picture...");

      try {
        const compressedImage =
          await compressProfilePicture(file);

        const updatedStudent = {
          ...settingsStudent,
          profilePicture: compressedImage
        };

        if (updateStudent(updatedStudent)) {
          Object.assign(settingsStudent, updatedStudent);

          renderStudentAvatars(settingsStudent);

          if (profilePicturePreview) {
            profilePicturePreview.src = compressedImage;
            profilePicturePreview.hidden = false;
          }

          showSettingsMessage(
            "Profile picture saved successfully."
          );
        }

      } catch (error) {
        console.error("Profile picture error:", error);

        showSettingsMessage(
          "Could not process this picture. Try another image.",
          true
        );
      }

      profilePictureInput.value = "";
    });
  }

  // Remove the saved picture.
  if (removeProfilePicture) {
    removeProfilePicture.addEventListener("click", () => {
      const updatedStudent = {
        ...settingsStudent,
        profilePicture: ""
      };

      if (updateStudent(updatedStudent)) {
        Object.assign(settingsStudent, updatedStudent);

        renderStudentAvatars(settingsStudent);

        if (profilePicturePreview) {
          profilePicturePreview.removeAttribute("src");
          profilePicturePreview.hidden = true;
        }

        if (profilePictureInput) {
          profilePictureInput.value = "";
        }

        showSettingsMessage(
          "Profile picture removed."
        );
      }
    });
  }
}
