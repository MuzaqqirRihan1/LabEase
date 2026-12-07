// ================= ADMIN PAGES =================

import AdminDashboard from "./pages/admin/AdminDashboard";
import ManageLabs from "./pages/admin/ManageLabs";
import ManageEquipment from "./pages/admin/ManageEquipment";
import ManageBookings from "./pages/admin/ManageBookings";
import MaintenanceManagement from "./pages/admin/MaintenanceManagement";
import AdminBookingHistory from "./pages/admin/BookingHistory";
import AdminQrCheckIn from "./pages/admin/AdminQrCheckIn";
import AdminAnalytics from "./pages/admin/AdminAnalytics";
import AdminUsers from "./pages/admin/AdminUsers";
import AdminBookingRules from "./pages/admin/AdminBookingRules";

// ================= STUDENT PAGES =================

import StudentDashboard from "./pages/StudentDashboard";
import BrowseLabs from "./pages/BrowseLabs";
import Equipment from "./pages/Equipment";
import NewBooking from "./pages/NewBooking";
import MyBookings from "./pages/MyBookings";
import BookingHistory from "./pages/BookingHistory";

// ================= TEACHER PAGES =================
import TeacherDashboard from "./pages/teacher/TeacherDashboard";
import TeacherLayout from "./layouts/TeacherLayout";
import TeacherNewBooking from "./pages/teacher/TeacherNewBooking";
import TeacherMyBookings from "./pages/teacher/TeacherMyBookings";
import TeacherBookingHistory from "./pages/teacher/TeacherBookingHistory";
import TeacherEquipment from "./pages/teacher/TeacherEquipment";
import TeacherEditBooking from "./pages/teacher/TeacherEditBooking";
import CalendarPage from "./pages/CalendarPage";
import NotificationsPage from "./pages/NotificationsPage";

// ================= PUBLIC PAGES =================

import LandingPage from "./pages/LandingPage";
import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";

// ================= ROUTING =================

import { BrowserRouter, Routes, Route, Link } from "react-router";

import ProtectedRoute from "./routes/ProtectedRoute";
import LabEaseAIChat from "./components/LabEaseAIChat";

function PlaceholderPage({ title, message }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#f1f6f4]">
      <h1 className="text-4xl font-bold text-[#0b766e]">{title}</h1>

      <p className="mt-4 text-[#647876]">{message}</p>

      <Link
        to="/"
        className="mt-6 rounded-lg bg-[#0b766e] px-6 py-3 text-white"
      >
        Back to Home
      </Link>
    </div>
  );
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Public Routes */}

        <Route path="/" element={<LandingPage />} />

        <Route path="/login" element={<LoginPage />} />

        <Route path="/register" element={<RegisterPage />} />

        {/* Student Dashboard */}

        <Route
          path="/student/dashboard"
          element={
            <ProtectedRoute allowedRoles={["student"]}>
              <StudentDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/student/labs"
          element={
            <ProtectedRoute allowedRoles={["student"]}>
              <BrowseLabs />
            </ProtectedRoute>
          }
        />
        <Route
          path="/student/equipment"
          element={
            <ProtectedRoute allowedRoles={["student"]}>
              <Equipment />
            </ProtectedRoute>
          }
        />
        <Route
          path="/student/bookings"
          element={
            <ProtectedRoute allowedRoles={["student"]}>
              <MyBookings />
            </ProtectedRoute>
          }
        />
        <Route
          path="/student/bookings/new"
          element={
            <ProtectedRoute allowedRoles={["student"]}>
              <NewBooking />
            </ProtectedRoute>
          }
        />
        <Route
          path="/student/history"
          element={
            <ProtectedRoute allowedRoles={["student"]}>
              <BookingHistory />
            </ProtectedRoute>
          }
        />

        {/* Teacher Dashboard */}

        <Route
          path="/teacher/dashboard"
          element={
            <ProtectedRoute allowedRoles={["teacher"]}>
              <TeacherDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/teacher/labs"
          element={
            <ProtectedRoute allowedRoles={["teacher"]}>
              <BrowseLabs
                Layout={TeacherLayout}
                bookingPath="/teacher/bookings/new"
              />
            </ProtectedRoute>
          }
        />
        <Route
          path="/teacher/bookings/new"
          element={
            <ProtectedRoute allowedRoles={["teacher"]}>
              <TeacherNewBooking />
            </ProtectedRoute>
          }
        />
        <Route path="/teacher/bookings/:id/edit" element={<ProtectedRoute allowedRoles={["teacher"]}><TeacherEditBooking /></ProtectedRoute>} />
        <Route
          path="/teacher/bookings"
          element={
            <ProtectedRoute allowedRoles={["teacher"]}>
              <TeacherMyBookings />
            </ProtectedRoute>
          }
        />
        <Route
          path="/teacher/history"
          element={
            <ProtectedRoute allowedRoles={["teacher"]}>
              <TeacherBookingHistory />
            </ProtectedRoute>
          }
        />
        <Route
          path="/teacher/equipment"
          element={
            <ProtectedRoute allowedRoles={["teacher"]}>
              <TeacherEquipment />
            </ProtectedRoute>
          }
        />

        {/* Administrator Dashboard */}
        {/* ================= ADMIN ROUTES ================= */}
        <Route
          path="/admin/dashboard"
          element={
            <ProtectedRoute allowedRoles={["admin"]}>
              <AdminDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/bookings"
          element={
            <ProtectedRoute allowedRoles={["admin"]}>
              <ManageBookings />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/labs"
          element={
            <ProtectedRoute allowedRoles={["admin"]}>
              <ManageLabs />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/equipment"
          element={
            <ProtectedRoute allowedRoles={["admin"]}>
              <ManageEquipment />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/maintenance"
          element={
            <ProtectedRoute allowedRoles={["admin"]}>
              <MaintenanceManagement />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/history"
          element={
            <ProtectedRoute allowedRoles={["admin"]}>
              <AdminBookingHistory />
            </ProtectedRoute>
          }
        />

        <Route path="/student/calendar" element={<ProtectedRoute allowedRoles={["student"]}><CalendarPage /></ProtectedRoute>} />
        <Route path="/teacher/calendar" element={<ProtectedRoute allowedRoles={["teacher"]}><CalendarPage /></ProtectedRoute>} />
        <Route path="/admin/calendar" element={<ProtectedRoute allowedRoles={["admin"]}><CalendarPage /></ProtectedRoute>} />
        <Route path="/admin/qr-check-in" element={<ProtectedRoute allowedRoles={["admin"]}><AdminQrCheckIn /></ProtectedRoute>} />
        <Route path="/admin/analytics" element={<ProtectedRoute allowedRoles={["admin"]}><AdminAnalytics /></ProtectedRoute>} />
        <Route path="/admin/users" element={<ProtectedRoute allowedRoles={["admin"]}><AdminUsers /></ProtectedRoute>} />
        <Route path="/admin/rules" element={<ProtectedRoute allowedRoles={["admin"]}><AdminBookingRules /></ProtectedRoute>} />
        <Route path="/notifications" element={<ProtectedRoute allowedRoles={["student", "teacher", "admin"]}><NotificationsPage /></ProtectedRoute>} />




        {/* Unauthorized Access */}

        <Route
          path="/unauthorized"
          element={
            <PlaceholderPage
              title="403 — Access Denied"
              message="You do not have permission to access this page."
            />
          }
        />

        {/* Page Not Found */}

        <Route
          path="*"
          element={
            <PlaceholderPage
              title="404 — Page Not Found"
              message="The requested page could not be found."
            />
          }
        />
      </Routes>
      <LabEaseAIChat />
    </BrowserRouter>
  );
}

export default App;
