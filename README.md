# Employee Payroll Management System

## 1. Project Overview

The Employee Payroll Management System is a web application for managing employee records and payroll-related workflows. It provides administrator and employee views. The React frontend communicates with a Spring Boot REST API, which stores application data in MySQL. A separate Flask service generates and verifies face descriptors used by the attendance workflow.

## 2. Project Objectives

- Keep employee, department, and job role information in one application.
- Support leave requests, attendance tracking, and payroll record management.
- Provide role-based access for administrators and employees.
- Make payroll records easier to review, export, and print.

## 3. Key Features

- JWT-based sign-in with administrator and employee roles.
- Employee profile, department, and job role management.
- Leave request submission, approval or rejection, and leave balance tracking.
- Payroll generation for an individual employee or eligible active employees, using salary, allowances, deductions, attendance, and approved leave data.
- Payroll status processing, pay-period filters, CSV export, and downloadable or printable payslips.
- Face enrollment and verification for employee attendance, attendance history, and an administrator daily attendance view.
- Administrator and employee dashboards.

## 4. Technologies Used

| Area | Technologies |
| --- | --- |
| Frontend | React, Vite, JavaScript |
| Backend API | Java, Spring Boot |
| Face service | Python, Flask, OpenCV, NumPy |
| Database | MySQL, Spring Data JPA, Hibernate |
| Local orchestration | npm scripts, Maven Wrapper |
| Container setup | Docker, Docker Compose, Nginx |

## 5. Frontend Technologies

- React 19 and React Router for the interface and client-side routes.
- Vite for development and production builds.
- Bootstrap 5 and Bootstrap Icons for layout and interface components.
- Axios for REST API requests.
- `react-big-calendar` for calendar views and `jsPDF` for payslip downloads.

## 6. Backend Technologies

- Java 17 and Spring Boot 3.3.2.
- Spring Web, Spring Security, Spring Data JPA, and Bean Validation.
- JJWT for JSON Web Tokens.
- Springdoc OpenAPI for the Swagger UI.
- A Python 3.11 Flask service using OpenCV and NumPy for face processing. The YuNet and SFace ONNX model files are included in `python_service/models`.
- Maven Wrapper using Maven 3.9.11.

## 7. Database

The application uses MySQL. The local Spring Boot configuration connects to the `payroll_management_system` database on `127.0.0.1:3306`; credentials are read from environment variables. Hibernate updates the schema from the JPA entities when the backend starts.

The entities cover users, employees, departments, job roles, leave requests, payroll, attendance, and recent activity. Docker Compose uses MySQL 8.4. Backend tests use an isolated in-memory H2 database and do not require a local MySQL server.

## 8. Project Folder Structure

```text
Payroll_Project_File/
├── .github/workflows/       # GitHub Actions checks
├── src/
│   ├── components/          # Auth, dashboards, employees, leave, payroll, attendance
│   ├── context/             # Authentication context
│   ├── hooks/               # Shared React hooks
│   ├── services/            # Frontend API services
│   └── utils/               # Helpers, constants, and CSV export
├── public/                  # Static frontend assets
├── python_service/
│   ├── app.py               # Flask face descriptor and verification API
│   ├── models/              # YuNet and SFace model files
│   └── requirements.txt
├── PayrollManagementSystem/
│   ├── src/main/java/       # Spring controllers, services, entities, repositories
│   ├── src/main/resources/  # Spring configuration
│   ├── src/test/            # Backend unit and context tests
│   ├── pom.xml
│   └── mvnw.cmd             # Maven Wrapper for Windows
├── scripts/                 # Local service launcher and database scripts
├── deploy/                  # Nginx configuration
├── docker-compose.yml
├── package.json
└── README.md
```

## 9. Installation and Setup

### Prerequisites

- Windows with PowerShell for the `npm run dev` launcher.
- Node.js 22 and npm.
- JDK 17.
- Python 3.11.
- MySQL 8 or later for local development.
- Docker Desktop only if using Docker Compose.

### Local setup

Run the following commands from the `Payroll_Project_File` directory:

1. Create the local database. The MySQL CLI will prompt for the MySQL account password:

   ```powershell
   mysql -u root -p -e "CREATE DATABASE IF NOT EXISTS payroll_management_system;"
   ```

2. Copy the local environment template and edit it as described in [Environment Configuration](#10-environment-configuration):

   ```powershell
   Copy-Item .env.example .env
   notepad .env
   ```

3. Install frontend dependencies:

   ```powershell
   npm ci
   ```

4. Create the Python environment and install its dependencies:

   ```powershell
   py -3.11 -m venv .\python_service\.venv
   .\python_service\.venv\Scripts\python.exe -m pip install -r .\python_service\requirements.txt
   ```

The face-recognition model files are already included in `python_service/models`. The Maven Wrapper is included, so a separate Maven installation is not required.

## 10. Environment Configuration

### Local development

The local `.env.example` template contains:

| Variable | Purpose |
| --- | --- |
| `VITE_API_BASE_URL` | Frontend API base URL; defaults to `http://localhost:8081/api/v1`. |
| `SPRING_DATASOURCE_USERNAME` | MySQL username. |
| `SPRING_DATASOURCE_PASSWORD` | MySQL password. |
| `JWT_SECRET` | Private Base64 key used to sign JWTs. |

The local database URL is configured in the Spring application properties. Generate a private JWT key in PowerShell and put its output in `.env`:

```powershell
$bytes = New-Object byte[] 32
[System.Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($bytes)
[Convert]::ToBase64String($bytes)
```

Do not commit `.env` or use example credentials outside local development.

### Docker

Copy `.env.docker.example` to `.env.docker` and replace the placeholders. Docker Compose reads `MYSQL_ROOT_PASSWORD`, `MYSQL_DATABASE`, `MYSQL_USER`, `MYSQL_PASSWORD`, `JWT_SECRET`, `APP_CORS_ALLOWED_ORIGINS`, and `VITE_API_BASE_URL`. Keep `.env.docker` private; never use the example secrets for a public deployment.

## 11. How to Run the Project

Make sure the local MySQL service is running and the environment and Python setup steps are complete. From the project directory, run:

```powershell
npm run dev
```

The launcher starts the Spring Boot API on port `8081`, the Python face service on port `5001`, and the Vite website on port `3000`. It opens the sign-in page in a browser. Keep the terminal open while using the app; press `Ctrl+C` to stop the services.

Use an account already present in your database. The project does not define a shared default password.

The database backup and restore scripts are also available from the project directory:

```powershell
.\scripts\backup-database.ps1
.\scripts\restore-database.ps1 -BackupFile "backups\YOUR_BACKUP.sql"
```

The backup script uses `mysqldump` and prompts for the database password. Restore imports into a new database and leaves the existing database unchanged. Do not commit database backups; they may contain personal payroll data.

## 12. Docker Setup

Docker Desktop must be running. Copy and edit the Docker environment file as described above, then run:

```powershell
Copy-Item .env.docker.example .env.docker
notepad .env.docker
docker compose --env-file .env.docker up --build
```

Open [http://localhost:3000](http://localhost:3000). Stop the containers with `Ctrl+C` or run:

```powershell
docker compose --env-file .env.docker down
```

MySQL data is stored in a Docker volume.

## 13. API Documentation

When the backend is running, open the interactive Swagger UI at [http://localhost:8081/swagger-ui.html](http://localhost:8081/swagger-ui.html). The OpenAPI JSON document is available at [http://localhost:8081/api-docs](http://localhost:8081/api-docs).

## 14. Screenshots

### Dashboard

![Payroll Management System dashboard](./Screenshot%202026-04-17%20144929.png)

## 15. Testing Instructions

Run frontend checks from the project directory:

```powershell
npm run lint
npm run build
```

Run all backend tests from the project directory:

```powershell
Set-Location .\PayrollManagementSystem
.\mvnw.cmd -B clean test
```

The backend test profile uses an in-memory H2 database and generates a temporary JWT key at test startup. It does not need local database credentials.

## 16. GitHub Actions / CI Workflow

The workflow in `.github/workflows/ci.yml` runs for pushes and pull requests. It has two jobs:

- **Frontend:** sets up Node.js 22, installs from `package-lock.json` with `npm ci`, then runs ESLint and the Vite production build.
- **Backend:** sets up Temurin JDK 17 and Maven caching, then runs the full Maven test suite through the checked-in Maven Wrapper.

## 17. Future Enhancements

The following items are not implemented in the current project and may be considered for future work:

- Email notifications for leave request decisions.
- Expanded reporting and analytics.
- A mobile application.
- Payment gateway integration.

## 18. Author

Shanmukha Sri Sai
