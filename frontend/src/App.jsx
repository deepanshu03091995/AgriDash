import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import Layout from './components/Layout.jsx';
import Login from './pages/Login.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Fields from './pages/Fields.jsx';
import Crops from './pages/Crops.jsx';
import Labor from './pages/Labor.jsx';
import Equipment from './pages/Equipment.jsx';
import Expenses from './pages/Expenses.jsx';
import Tasks from './pages/Tasks.jsx';
import Reports from './pages/Reports.jsx';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route
            element={
              <ProtectedRoute>
                <Layout />
              </ProtectedRoute>
            }
          >
            <Route path="/" element={<Dashboard />} />
            <Route path="/fields" element={<Fields />} />
            <Route path="/crops" element={<Crops />} />
            <Route path="/labor" element={<Labor />} />
            <Route path="/equipment" element={<Equipment />} />
            <Route path="/expenses" element={<Expenses />} />
            <Route path="/tasks" element={<Tasks />} />
            <Route path="/reports" element={<Reports />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
