# 💼 Payroll Management System

<div align="center">
  
![Payroll Management System](https://img.shields.io/badge/Payroll-Management%20System-blue?style=for-the-badge)
![Spring Boot](https://img.shields.io/badge/Spring%20Boot-3.1.0-brightgreen?style=for-the-badge&logo=springboot)
![React](https://img.shields.io/badge/React-19.1.1-61dafb?style=for-the-badge&logo=react)
![MySQL](https://img.shields.io/badge/MySQL-8.0-orange?style=for-the-badge&logo=mysql)

*A comprehensive, full-stack payroll management solution built with modern technologies*


</div>

---

## Run this Windows project locally

1. Start the MySQL80 service. Copy `.env.example` to `.env`, enter your local MySQL username/password, and set a fresh random Base64 `JWT_SECRET`. Keep `.env` private; it is ignored by Git. The launcher loads these settings for the backend.
2. Open `Payroll_Project_File` in VS Code (the folder containing `package.json`), open a terminal there, and run:

```powershell
npm run dev
```

This launcher starts the Spring Boot API, Python face-recognition service, and Vite website, then opens the sign-in page. Keep the terminal open while using the app; press `Ctrl+C` there to stop the services. The Python virtual environment at `python_service/.venv` and Node dependencies must already be installed.

### Database backup and payroll export

- In the Payroll page, use **Export CSV** to download the payroll records currently shown, including applied month/year filters.
- Open any payroll record and choose **Download PDF** to save a payslip file. **Print / Save as PDF** is also available.
- In Employee Management, search by employee details and filter by department, job title, and active status; column headers sort the results.
- To back up the whole local database, open PowerShell in the project folder and run `./scripts/backup-database.ps1`. MySQL will prompt for the database password. The timestamped SQL backup goes into `backups/`, which Git ignores because it may contain personal payroll data. `mysqldump` must be installed and available on `PATH`.
- To restore a backup safely, run `./scripts/restore-database.ps1 -BackupFile "backups\YOUR_BACKUP.sql"`. It imports into a new timestamped database and leaves your current database untouched. MySQL prompts for your password.

### Run with Docker

Docker Compose starts MySQL, the Spring Boot API, Python face recognition, and the website. Docker Desktop must be running. In this folder, copy `.env.docker.example` to `.env.docker`, replace the password placeholders, and generate a fresh JWT key with `openssl rand -base64 32`. Never use the example JWT placeholder for public hosting.

```powershell
Copy-Item .env.docker.example .env.docker
docker compose --env-file .env.docker up --build
```

Open `http://localhost:3000`. Keep the terminal open; stop the containers with `Ctrl+C`, or run `docker compose --env-file .env.docker down`. MySQL data stays in a Docker volume. Do not add `.env.docker` or payroll backups to Git.

The backend image does not include local `application.properties`; Docker receives DB and JWT settings from `.env.docker`. Its image build skips Maven tests, so run the checks below first. To deploy publicly, set `APP_CORS_ALLOWED_ORIGINS` to the exact website origin and `VITE_API_BASE_URL` to the API's public URL ending in `/api/v1`, then rebuild. These files prepare the project; they do not publish it to a hosting account.

### Automated checks

Run from this project folder:

```powershell
npm run lint
npm run build
cd PayrollManagementSystem
.\mvnw.cmd -Dtest=PayrollCalculationTest,PayrollServiceTest test
```

---

## 📋 Table of Contents

- [✨ Features](#-features)
- [🏗️ Architecture](#️-architecture)
- [🛠️ Tech Stack](#️-tech-stack)
- [📱 Screenshots](#-screenshots)
- [⚡ Quick Start](#-quick-start)
- [🔧 Installation](#-installation)
- [🔐 Authentication](#-authentication)
- [📊 API Documentation](#-api-documentation)
- [🧪 Testing](#-testing)
- [🤝 Contributing](#-contributing)
- [📄 License](#-license)

---

## ✨ Features

### 👤 **User Management**
- 🔐 **JWT Authentication** - Secure login/logout with role-based access
- 👥 **Role-Based Authorization** - Admin and Employee roles with different permissions
- 📝 **User Registration** - Self-registration for employees with admin approval

### 👨‍💼 **Employee Management**
- ➕ **CRUD Operations** - Complete employee lifecycle management
- 📋 **Profile Management** - Detailed employee profiles with personal information
- 🏢 **Department Assignment** - Organize employees by departments
- 💼 **Job Role Assignment** - Define roles with salary structures

### 🏢 **Department & Job Role Management**
- 🏗️ **Department Creation** - Manage organizational departments
- 💰 **Salary Structure** - Define base salaries for different job roles
- 📊 **Organizational Hierarchy** - Clear department and role relationships

### 📅 **Leave Management**
- 📝 **Leave Applications** - Easy leave request submission
- ⏰ **Leave Types** - Support for Sick, Casual, Paid, and Unpaid leaves
- ✅ **Approval Workflow** - Admin approval/rejection with comments
- 📈 **Leave Balance Tracking** - Real-time leave balance management

### 💰 **Payroll Management**
- 🧮 **Salary Calculation** - Automated payroll generation with allowances/deductions
- 📄 **Payslip Generation** - Professional payslip design with print functionality
- 📊 **Monthly Reports** - Comprehensive payroll reports and analytics
- 💳 **Payment Processing** - Track payment status and history

### 📱 **Modern UI/UX**
- 🎨 **Responsive Design** - Works perfectly on desktop, tablet, and mobile
- 🌟 **Modern Interface** - Clean, intuitive design with Bootstrap 5
- ⚡ **Fast Performance** - Optimized loading and smooth interactions
- 🔄 **Real-time Updates** - Live data synchronization

---

## 🏗️ Architecture

```mermaid
graph TB
    A[React Frontend] --> B[Spring Boot API]
    B --> C[MySQL Database]
    B --> D[JWT Authentication]
    B --> E[Spring Security]
    
    subgraph "Frontend Layer"
        F[React Components]
        G[React Router]
        H[Axios HTTP Client]
        I[Bootstrap UI]
    end
    
    subgraph "Backend Layer"
        J[REST Controllers]
        K[Business Services]
        L[JPA Repositories]
        M[Entity Models]
    end
    
    subgraph "Database Layer"
        N[Users Table]
        O[Employees Table]
        P[Departments Table]
        Q[Leave Requests Table]
        R[Payroll Table]
    end
```

---

## 🛠️ Tech Stack

### **Frontend**
- ⚛️ **React 19** - Modern UI library with hooks
- 🛣️ **React Router DOM** - Client-side routing
- 🎨 **Bootstrap 5** - Responsive CSS framework
- 🎯 **Axios** - HTTP client for API calls
- ⚡ **Vite** - Fast build tool and development server

### **Backend**
- ☕ **Java 17** - Latest LTS version
- 🍃 **Spring Boot 3.3** - Enterprise application framework
- 🔒 **Spring Security** - Authentication and authorization
- 🛡️ **JWT** - Stateless authentication tokens
- 🗄️ **Spring Data JPA** - Database abstraction layer
- ✅ **Bean Validation** - Input validation

### **Database**
- 🐬 **MySQL 8.0** - Robust relational database
- 📊 **JPA/Hibernate** - ORM for database operations

### **Development Tools**
- 🔧 **Maven** - Dependency management
- 📝 **VS Code** - Primary development IDE
- 🧪 **Postman** - API testing
- 🐳 **Docker** (Optional) - Containerization

---

## 📱 Screenshot

### 🏠 Dashboard
<div align="center">
  <img src="./Screenshot.png" alt="Admin Dashboard" width="45%">
</div>

---



## 🔧 Installation

### **Prerequisites**
- ☕ Java 17 or higher
- 📦 Node.js 22.17.0 or higher
- 📊 MySQL 8.0 or higher
- 🔧 Maven 3.9 or higher

### **Backend Setup**

1. **Configure Database**
```properties
# application.properties
spring.datasource.url=jdbc:mysql://localhost:3306/payroll_management_system
spring.datasource.username=root
spring.datasource.password=your_local_mysql_password
```

2. **Run Backend**
```powershell
cd PayrollManagementSystem
.\mvnw.cmd spring-boot:run
```

### **Frontend Setup**

1. **Install Dependencies**
```powershell
npm install
```

2. **Configure API URL**
The local API defaults to `http://localhost:8081/api/v1`. To change it, set `VITE_API_BASE_URL` in a local `.env` file before building.

3. **Start Development Server**
```bash
npm run dev
```

---

## 🔐 Authentication

Use the employee or administrator account already created in your local database. This project does not provide a shared default password. New sign-ups are employee accounts; administrator registration requires an already signed-in administrator.

### **JWT Token Flow**
1. User login with credentials
2. Server validates and returns JWT token
3. Token stored in localStorage
4. Token sent in Authorization header for subsequent requests
5. Automatic token refresh on expiration

---

## 📊 API Documentation

### **Authentication Endpoints**
```http
POST /api/v1/auth/login
GET  /api/v1/auth/me
POST /api/v1/auth/register
POST /api/v1/auth/refresh
POST /api/v1/auth/register/admin
GET  /api/v1/auth/welcome-message
```

### **Employee Management**
```http
GET    /api/v1/employees
POST   /api/v1/employees
GET    /api/v1/employees/{id}
PUT    /api/v1/employees/{id}
DELETE /api/v1/employees/{id}
GET    /api/v1/employees/user/{userId}
```

### **Leave Management**
```http
GET   /api/v1/leaves
POST  /api/v1/leaves
GET   /api/v1/leaves/{id}
DELETE /api/v1/leaves/{id}
GET   /api/v1/leaves/{id}/ai-message
PATCH /api/v1/leaves/{id}/status
GET   /api/v1/leaves/employee/{employeeId}
GET   /api/v1/leaves/pending
```

### **Payroll Management**
```http
GET   /api/v1/payroll
POST  /api/v1/payroll
GET   /api/v1/payroll/employee/{id}
PATCH /api/v1/payroll/{id}/process
GET   /api/v1/payroll/{id}
DELETE /api/v1/payroll/{id}
GET   /api/v1/payroll/period
```

> 📖 **Full API Documentation**: Available locally at `http://localhost:8081/swagger-ui.html` when the backend is running.

---

## 🧪 Testing

See the **Automated checks** section above for frontend lint/build and focused backend unit-test commands. The full Spring context test needs a configured MySQL database.

---

## 📈 Performance Metrics

The UI is responsive. Page load times and Lighthouse scores depend on the machine and hosting setup and are not claimed here.


---

## 🤝 Contributing

We welcome contributions! Please follow these steps:

1. 🍴 Fork the repository
2. 🌟 Create a feature branch (`git checkout -b feature/amazing-feature`)
3. 💾 Commit your changes (`git commit -m 'Add amazing feature'`)
4. 📤 Push to the branch (`git push origin feature/amazing-feature`)
5. 🔄 Open a Pull Request

### **Development Guidelines**
- 📝 Follow coding standards
- ✅ Write tests for new features
- 📚 Update documentation
- 🔍 Ensure all tests pass

---

## 🐛 Known Issues

- [ ] Email notifications for leave approvals (Coming soon)
- [ ] Advanced reporting dashboard (In development)
- [ ] Mobile app version (Planned)
- [ ] Deployed using Docker or AWS (Soon)
- [ ] RazorPay Gateway (Planned)

---


## 👏 Acknowledgments

- 🙏 **Spring Boot Team** - For the amazing framework
- ⚛️ **React Team** - For the powerful UI library
- 🎨 **Bootstrap Team** - For the responsive CSS framework
- 💡 **Open Source Community** - For continuous inspiration

---

<div align="center">

### 🌟 If you found this project helpful, please give it a star!

[![GitHub stars](https://img.shields.io/github/stars/yourusername/payroll-management-system?style=social)](https://github.com/yourusername/payroll-management-system/stargazers)
[![GitHub forks](https://img.shields.io/github/forks/yourusername/payroll-management-system?style=social)](https://github.com/yourusername/payroll-management-system/network/members)
[![GitHub issues](https://img.shields.io/github/issues/yourusername/payroll-management-system)](https://github.com/yourusername/payroll-management-system/issues)

**Payroll Management System**

*Happy Coding! 🚀*

</div>

---
