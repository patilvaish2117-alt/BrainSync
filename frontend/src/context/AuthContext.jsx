import React, { createContext, useContext, useState, useEffect } from 'react';
import api from '../services/api';
import toast from 'react-hot-toast';
import { formatErrorMessage } from '../utils/errorHelper';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('brainsync_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [token, setToken] = useState(() => localStorage.getItem('brainsync_token') || null);
  const [loading, setLoading] = useState(true);

  // Validate session on boot
  useEffect(() => {
    const checkAuth = async () => {
      const savedToken = localStorage.getItem('brainsync_token');
      if (!savedToken) {
        setUser(null);
        setLoading(false);
        return;
      }

      try {
        const { data } = await api.get('/auth/me');
        if (data && data.success && data.user) {
          setUser(data.user);
          localStorage.setItem('brainsync_user', JSON.stringify(data.user));
        } else {
          // If response does not confirm user session, clear
          localStorage.removeItem('brainsync_token');
          localStorage.removeItem('brainsync_user');
          setUser(null);
          setToken(null);
        }
      } catch (err) {
        localStorage.removeItem('brainsync_token');
        localStorage.removeItem('brainsync_user');
        setUser(null);
        setToken(null);
      } finally {
        setLoading(false);
      }
    };

    checkAuth();
  }, []);

  const login = async (email, password) => {
    try {
      const { data } = await api.post('/auth/login', { email, password });
      if (data && data.success && data.user) {
        setToken(data.token);
        setUser(data.user);
        localStorage.setItem('brainsync_token', data.token);
        localStorage.setItem('brainsync_user', JSON.stringify(data.user));
        toast.success(`Welcome back, ${data.user.full_name || 'Scholar'}!`);
        return { success: true, user: data.user };
      }
      const msg = formatErrorMessage(data?.error || data, 'Login failed. Please verify credentials.');
      toast.error(msg);
      return { success: false, error: msg };
    } catch (err) {
      const msg = formatErrorMessage(err, 'Invalid credentials. Please verify your email and password.');
      toast.error(msg);
      return { success: false, error: msg };
    }
  };

  const register = async (userData) => {
    try {
      const { data } = await api.post('/auth/register', userData);
      if (data && data.success && data.user) {
        setToken(data.token);
        setUser(data.user);
        localStorage.setItem('brainsync_token', data.token);
        localStorage.setItem('brainsync_user', JSON.stringify(data.user));
        toast.success('Registration successful! Welcome to BrainSync.');
        return { success: true, user: data.user };
      }
      const msg = formatErrorMessage(data?.error || data, 'Registration failed.');
      toast.error(msg);
      return { success: false, error: msg };
    } catch (err) {
      const msg = formatErrorMessage(err, 'Registration failed. Please check your details.');
      toast.error(msg);
      return { success: false, error: msg };
    }
  };

  const logout = () => {
    setToken(null);
    setUser(null);
    localStorage.removeItem('brainsync_token');
    localStorage.removeItem('brainsync_user');
    toast.success('Logged out successfully.');
  };

  const updateProfile = async (updates) => {
    try {
      const { data } = await api.put('/auth/profile', updates);
      if (data && data.success && data.user) {
        setUser(data.user);
        localStorage.setItem('brainsync_user', JSON.stringify(data.user));
        toast.success('Profile updated successfully!');
        return { success: true, user: data.user };
      }
      const msg = formatErrorMessage(data?.error || data, 'Profile update failed.');
      toast.error(msg);
      return { success: false, error: msg };
    } catch (err) {
      const msg = formatErrorMessage(err, 'Profile update failed.');
      toast.error(msg);
      return { success: false, error: msg };
    }
  };

  const refreshUser = async () => {
    try {
      const { data } = await api.get('/auth/me');
      if (data && data.success && data.user) {
        setUser(data.user);
        localStorage.setItem('brainsync_user', JSON.stringify(data.user));
      }
    } catch (err) {
      console.error('Refresh user error:', formatErrorMessage(err));
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        isAuthenticated: !!user,
        isAdmin: user?.role === 'admin',
        login,
        register,
        logout,
        updateProfile,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
export default AuthContext;
