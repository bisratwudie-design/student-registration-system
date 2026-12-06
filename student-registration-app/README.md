# Student Registration & Management

A responsive, browser-based student registration dashboard created as a practical introduction to HTML, CSS, and vanilla JavaScript. Register and manage student records, search and filter the directory, and monitor registration statistics without a backend.

## Technologies

- HTML5 for semantic page structure and accessible form controls
- CSS3 for the responsive dashboard and component styling
- Vanilla JavaScript (ES6+) for validation, rendering, and interactions
- Browser LocalStorage for this demo's persistence

No frontend frameworks or package dependencies are required.

## Features

- Dashboard statistics for total students, represented departments, current-month registrations, and active students
- Student registration with generated IDs and required-field, email, phone, and date validation
- Case-insensitive duplicate email prevention
- Student directory with combined name/email/ID search and department/status filters
- View details, edit, and confirmed delete actions
- Responsive navigation, keyboard-friendly dialogs, visible focus states, and status badges
- Safe text rendering for user-provided student information
- LocalStorage persistence across browser refreshes

## Project structure

```text
student-registration-app/
├── index.html
├── README.md
├── .gitignore
└── assets/
    ├── css/
    │   └── style.css
    └── js/
        └── app.js
```

## Setup and run

1. Download or clone this project and open the `student-registration-app` folder in Visual Studio Code.
2. Install the **Live Server** extension in VS Code if it is not already installed.
3. Right-click `index.html` and choose **Open with Live Server**. The browser will open the local site.
4. You can also open `index.html` directly in a modern browser; Live Server is convenient for development and automatic refresh.

The page uses Google Fonts when an internet connection is available and falls back to system fonts otherwise. All app functionality is local.

## How LocalStorage works

Student records are serialized as JSON and saved in the browser under `studentManagementData`. The app reads that key at startup and updates it when records are added, edited, or deleted. Data stays in the current browser profile on the current device; it is not synchronized or sent to a server.

The current-month registration statistic uses the record's creation date, not the editable registration date. Older saved records without a creation date use their registration date as a compatibility fallback.

LocalStorage is **not** a secure production database. It can be inspected or changed by the browser user, may be cleared, and is not appropriate for sensitive student records. A real deployment should use a secure backend, authentication, authorization, backups, and a database designed to protect personal information.

If existing saved JSON is malformed, the app reports the problem and starts with an empty in-memory directory. It does not silently replace the saved value. Records that do not match the expected data shape, or duplicate IDs/emails, are excluded from the loaded view.

## How to test

With the page open, try the following:

1. Submit the blank form and review the field validation.
2. Register a student with valid details and confirm the table and dashboard update.
3. Search using a name, email, and student ID; combine the search with department and status filters.
4. Open a student's details, edit the record, and delete it after reviewing the confirmation.
5. Try an email address already in the directory with different capitalization.
6. Refresh the browser and confirm the remaining student records are still present.
7. Resize the browser to desktop and mobile widths and check navigation, form layout, and the horizontally scrollable directory.
8. Use the keyboard to tab through controls, press `/` to focus search, and use Escape to close an open dialog or mobile menu.

## Limitations

- Records are stored only in this browser profile; there is no server, shared account, backup, or cross-device synchronization.
- The project is an educational example, not a production-ready student information system.
- All registrations and changes are local and can be altered or removed by anyone with access to the browser.
- The interface is English-only and uses a fixed department list.

## Git and GitHub

Git is not required to run the app. To create your own repository and publish it:

1. Install Git and create an empty repository on GitHub (do not add a README there if you already have this one).
2. Open a terminal in the `student-registration-app` folder.
3. Initialize and commit the project:

   ```bash
   git init
   git add .
   git commit -m "Create student registration dashboard"
   ```

4. Connect your GitHub repository and push the branch (replace the URL with your repository's URL):

   ```bash
   git branch -M main
   git remote add origin https://github.com/YOUR-USERNAME/YOUR-REPOSITORY.git
   git push -u origin main
   ```

Review the staged files before pushing. The included `.gitignore` excludes environment files and common generated or operating-system files.
