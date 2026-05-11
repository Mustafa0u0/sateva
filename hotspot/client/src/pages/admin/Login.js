import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { authAPI } from '../../utils/api';
import toast from 'react-hot-toast';
import { Shield, Eye, EyeOff } from 'lucide-react';

const AdminLogin = () => {
  const [formData, setFormData] = useState({
    username: '',
    password: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const { login } = useAuth();
  const navigate = useNavigate();

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.username || !formData.password) {
      toast.error('Please fill in all fields');
      return;
    }

    setLoading(true);

    try {
      const response = await authAPI.adminLogin(formData);
      login(response.data.user, response.data.token);
      toast.success('Welcome back!');
      navigate('/admin');
    } catch (error) {
      const message = error.response?.data?.error || 'Login failed';
      toast.error(message);
      console.error('Login error:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="admin-login-shell flex items-center justify-center">
      <div className="w-full max-w-md rounded-[2rem] border border-[#2F78C8]/15 bg-white p-6 shadow-[0_24px_64px_rgba(23,58,94,0.12)] sm:p-8">
        <div className="mb-8 text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-[1.5rem] border border-[#2F78C8]/18 bg-white shadow-[0_16px_36px_rgba(23,58,94,0.08)]">
            <img src="/logo.png" alt="Sateva Hotspot" className="h-10 w-10 object-contain" />
          </div>
          <p className="mt-5 text-2xl font-semibold tracking-[-0.03em] text-[#173A5E]">Sateva Hotspot</p>
          <p className="mt-2 text-sm text-[#5E7791]">Admin Portal</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="admin-field-label">Username</label>
            <input
              type="text"
              name="username"
              value={formData.username}
              onChange={handleChange}
              className="admin-input"
              placeholder="Enter your username"
              required
            />
          </div>

          <div>
            <label className="admin-field-label">Password</label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                name="password"
                value={formData.password}
                onChange={handleChange}
                className="admin-input pr-12"
                placeholder="Enter your password"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute inset-y-0 right-3 inline-flex items-center justify-center text-[#5E7791] transition-colors hover:text-[#2F78C8]"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
              </button>
            </div>
          </div>

          <button type="submit" disabled={loading} className="admin-button-primary w-full">
            {loading ? (
              <>
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                <span>Signing in...</span>
              </>
            ) : (
              <>
                <Shield className="h-4 w-4" />
                <span>Sign in</span>
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
};

export default AdminLogin;
