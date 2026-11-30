# StudyTask — Student Task Management System

## 1. Project Overview

StudyTask is a responsive web-based task management system designed to help students organise, manage and monitor their academic activities. The application provides secure authentication, real-time task management and personalised dashboards.

This project was developed for SSE3308 Web Application Development at Universiti Putra Malaysia (UPM).

## 2. Live Website

https://final-lab-sandy.vercel.app

## 3. System Features

- Student registration, login and logout.
- Personalised student dashboard.
- Create, edit and delete tasks.
- Mark tasks as completed or pending.
- Task priority levels and due dates.
- Task descriptions.
- Search and filter functionality.
- Real-time task synchronisation.
- Task completion statistics and progress tracking.
- Responsive desktop, tablet and mobile interfaces.
- Secure task ownership validation.

## 4. Technologies Used

| Technology | Purpose |
|---|---|
| React | Frontend development |
| Vite | Development and build tool |
| JavaScript | Application logic |
| CSS | Interface styling and responsive design |
| Lucide React | Interface icons |
| Supabase Authentication | User registration and authentication |
| Supabase PostgreSQL | Database management |
| Supabase Realtime | Real-time data synchronisation |
| Supabase Edge Functions | Server-side task operations |
| Row Level Security (RLS) | Database access control |
| GitHub | Source code management |
| Vercel | Website deployment |

## 5. System Architecture

The application uses a client-server architecture. The React frontend communicates with Supabase for authentication and real-time database reads.

All task creation, modification, completion and deletion operations are processed through the task-manager Edge Function. The function verifies the authenticated user's identity, validates input and checks task ownership before modifying the database.

Row Level Security ensures that students can only retrieve their own tasks.

## 6. Database Structure

Table name: tasks

| Column | Data Type | Description |
|---|---|---|
| id | UUID | Unique task identifier |
| user_id | UUID | Authenticated student identifier |
| title | TEXT | Task title |
| description | TEXT | Additional task information |
| priority | TEXT | Low, medium or high priority |
| completed | BOOLEAN | Task completion status |
| due_date | DATE | Task deadline |
| created_at | TIMESTAMPTZ | Task creation timestamp |

## 7. Backend Functions

The task-manager Edge Function supports four operations:

| Action | Description |
|---|---|
| create | Creates a task for the authenticated student |
| update | Updates an existing task owned by the student |
| toggle | Changes the task completion status |
| delete | Deletes a task owned by the student |

All operations require valid authentication and appropriate input validation.

## 8. Security Implementation

The application implements the following security mechanisms:

- JWT-based authentication.
- Server-side user identity verification.
- Row Level Security for personalised task access.
- Server-side task ownership validation.
- Input validation for task information.
- Restricted direct database write permissions.
- Server-side storage of privileged credentials.

Invalid authentication requests are rejected. Unauthorized task deletion requests return a 404 response with the message "Task not found or access denied."

## 9. Local Installation and Setup

### Prerequisites

- Node.js and npm
- Git
- Supabase account
- Visual Studio Code

### Installation

1. Clone the GitHub repository:

   git clone https://github.com/yaosoomin00/Final-Lab.git

2. Navigate to the application directory:

   cd Final-Lab/student-task-system

3. Install dependencies:

   npm install

4. Create a Supabase project and configure the tasks table, RLS policies, database permissions and Realtime publication.

5. Deploy the task-manager Edge Function using the source code provided in the supabase/functions/task-manager directory.

6. Create a .env.local file in the application root directory with the following variables:

   VITE_SUPABASE_URL=your_supabase_project_url

   VITE_SUPABASE_ANON_KEY=your_supabase_publishable_key

7. Start the development server:

   npm run dev

8. Open the localhost URL displayed in the terminal.

## 10. Deployment

The application is deployed using Vercel and connected to the GitHub Final-Lab repository.

Deployment configuration:

- Framework: Vite
- Root directory: student-task-system
- Build command: npm run build
- Output directory: dist

The Supabase URL and publishable key are configured through Vercel environment variables.

## 11. Testing

The application was tested for authentication, task management functionality, data persistence and student account separation.

Security testing includes invalid JWT rejection, unauthorized task deletion requests and database permission verification.

## 12. Conclusion

StudyTask provides a secure and user-friendly platform for students to manage their academic responsibilities. The integration of React, Supabase and Vercel demonstrates modern web application development through responsive interface design, real-time database communication, server-side processing and secure access control.