import { BrowserRouter as Router, Routes, Route } from "react-router";
import { AuthProvider } from "./context/UserContext";
import { AuthRoute, ProtectedRoute } from "./components/RouteGaurds";
import NotFound from "./pages/OtherPage/NotFound";
import UserProfiles from "./pages/UserProfiles";

import AppLayout from "./layout/AppLayout";
import { ScrollToTop } from "./components/common/ScrollToTop";
// import Home from "./pages/Dashboard/Home";
import { ToastContainer } from "react-toastify";
import UserListPage from "./pages/userList";

import ComingSoon from "./pages/OtherPage/ComingSoon";
import LeadManagement from "./pages/Leads/LeadManagement";


import SupportPage from "./pages/Support/Supports";
import DailyReport from "./pages/Leads/DailyReport";
import { Toaster } from "sonner";
import SignIn from "./pages/AuthPages/SignIn";
import LeadStatusPage from "./pages/Setting/leadStatus";
import TeamManagement from "./pages/Team";
import LeadAssignmentManagement from "./pages/assignRules";
import LeadDetailPage from "./pages/LeadDetails";
import CallAnalytics from "./pages/Dashboard/CallAnalysis";
import FollowUpBot from "./layout/Followup";
import WhatsappPage from "./pages/Whatsapp/whatsappPage";
import ChatsPage from "./pages/Whatsapp/RecentChat";
import PageContentEditor from "./website/pageContentEditor";
import CategoriesSettings from "./pages/News/Categories";
import NewsList from "./pages/News/newsList";
import BlogCategoryManagement from "./pages/blogs/blogsCategory";
import BlogManagement from "./pages/blogs/blogs";

// Define roles
export const ROLES = {
  ADMIN: 'admin',
  USER: 'user',
  EDITOR: 'editor',
  COUNSEL: 'counselor',
  MANAGER: "manager",
  LEADER: "leader",
};

export default function App() {

  return (
    <Router>
      <AuthProvider>
        <ToastContainer
          style={{ zIndex: 999999 }}
        />
        <Toaster position="top-center" richColors closeButton />
        <ScrollToTop />
        {/* <FollowUpBot /> */}
        <Routes>
          <Route element={<AuthRoute />}>
            <Route path="/signin" element={<SignIn />} />
          </Route>
          <Route element={<ProtectedRoute />}>
            <Route element={<AppLayout />}>
              <Route index path="/" element={<CallAnalytics />} />
              <Route path="/profile" element={<UserProfiles />} />
              <Route path="/teams" element={<TeamManagement />} />
              <Route path="/rules" element={<LeadAssignmentManagement />} />
              <Route path="/support" element={<SupportPage />} />
              <Route path="/setting" element={<LeadStatusPage />} />
              <Route path="/categories" element={<CategoriesSettings />} />
              <Route path="/news" element={<NewsList />} />
              <Route path="/blog/category" element={<BlogCategoryManagement />} />
              <Route path="/blogs" element={<BlogManagement />} />
              
              <Route element={<ProtectedRoute roles={[ROLES.ADMIN]} />}>
                <Route path="/users" element={<UserListPage />} />
               // In your admin routes
                <Route path="/page/create" element={<PageContentEditor />} />
                <Route path="/page/:id" element={<PageContentEditor />} />
              </Route>
              <Route element={<ProtectedRoute roles={[ROLES.COUNSEL, ROLES.ADMIN, ROLES.MANAGER, ROLES.LEADER]} />}>
                <Route path="/leads" element={<LeadManagement />} />
                <Route path="/leads/:id" element={<LeadDetailPage />} />
                <Route path="/lead-report" element={<DailyReport />} />
                {/* <Route path="/whatsapp" element={<WhatsappPage />} /> */}
                <Route path="/chat" element={<ChatsPage />} />
              </Route>
              <Route path="*" element={<ComingSoon />} />
            </Route>
          </Route>
          <Route path="/unauthorized" element={<NotFound />} />
        </Routes>
      </AuthProvider>
    </Router>
  );
}