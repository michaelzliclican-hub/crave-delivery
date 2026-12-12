import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { UtensilsCrossed, ChefHat, Bike, User as UserIcon, ArrowRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import type { UserRole } from '../types';

const DEMO_ACCOUNTS = [
  {
    role: 'customer' as UserRole,
    title: 'Customer Demo',
    name: 'Maya Santos',
    email: 'maya@crave.ph',
    desc: 'Browse Metro Manila restaurants, customize dishes, checkout & track live',
    icon: UserIcon,
    badge: 'bg-rose-50 text-[#E23744]',
    dest: '/',
  },
  {
    role: 'restaurant' as UserRole,
    title: 'Restaurant Partner',
    name: 'Manam Comfort Filipino',
    email: 'partner@manam.ph',
    desc: 'Accept incoming orders, update kitchen prep status & manage menu items',
    icon: ChefHat,
    badge: 'bg-amber-50 text-amber-700',
    dest: '/partner',
  },
  {
    role: 'rider' as UserRole,
    title: 'Delivery Rider',
    name: 'Kuya Jun Dela Cruz',
    email: 'kuya.jun@crave.ph',
    desc: 'Go online, claim ready deliveries, broadcast live GPS & earn tips',
    icon: Bike,
    badge: 'bg-sky-50 text-sky-700',
    dest: '/rider',
  },
];

export function AuthPage() {
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirect = searchParams.get('redirect');

  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('+63 917 555 0188');
  const [role, setRole] = useState<UserRole>('customer');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const navigateAfterAuth = (userRole: UserRole) => {
    if (redirect && userRole === 'customer') {
      navigate(redirect);
      return;
    }
    if (userRole === 'restaurant') navigate('/partner');
    else if (userRole === 'rider') navigate('/rider');
    else navigate('/');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const u =
        mode === 'login'
          ? await login(email, password)
          : await register({ name, email, password, role, phone });
      navigateAfterAuth(u.role);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed');
    } finally {
      setBusy(false);
    }
  };

  const handleDemoLogin = async (demoEmail: string, dest: string) => {
    setError('');
    setBusy(true);
    try {
      const u = await login(demoEmail, 'demo1234');
      if (redirect && u.role === 'customer') {
        navigate(redirect);
      } else {
        navigate(dest);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Demo login failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 py-10 sm:py-14">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: 1-Click Demo Portals */}
        <div className="lg:col-span-6 space-y-5">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#E23744] bg-[#E23744]/10 px-3 py-1 rounded-full">
              <UtensilsCrossed className="w-3.5 h-3.5" />
              Three-Sided Marketplace Demo
            </span>
            <h1 className="font-display font-extrabold text-3xl sm:text-4xl text-[#1C1C1C] mt-3 leading-tight">
              Experience Crave from every side of the order.
            </h1>
            <p className="text-sm text-gray-600 mt-2">
              Use the 1-click demo accounts below to test real-time ordering, restaurant kitchen
              dispatch, and live rider GPS tracking.
            </p>
          </div>

          <div className="space-y-3">
            {DEMO_ACCOUNTS.map((acc) => {
              const Icon = acc.icon;
              return (
                <button
                  key={acc.email}
                  type="button"
                  disabled={busy}
                  onClick={() => handleDemoLogin(acc.email, acc.dest)}
                  className="w-full text-left p-4 rounded-2xl bg-white border border-gray-200 hover:border-[#E23744] hover:shadow-md transition-all flex items-center gap-4 group cursor-pointer"
                >
                  <div
                    className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${acc.badge}`}
                  >
                    <Icon className="w-6 h-6" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-display font-bold text-base text-[#1C1C1C]">
                        {acc.title}
                      </span>
                      <span className="text-xs text-gray-400">· {acc.name}</span>
                    </div>
                    <p className="text-xs text-gray-500 mt-0.5 leading-relaxed">{acc.desc}</p>
                    <p className="text-[11px] font-mono text-gray-400 mt-1">{acc.email}</p>
                  </div>
                  <ArrowRight className="w-5 h-5 text-gray-300 group-hover:text-[#E23744] group-hover:translate-x-0.5 transition-all shrink-0" />
                </button>
              );
            })}
          </div>
        </div>

        {/* Right: Standard Email / Password Auth */}
        <div className="lg:col-span-6 bg-white rounded-2xl border border-gray-200 p-6 sm:p-8 shadow-sm">
          <div className="flex rounded-xl bg-gray-100 p-1 mb-6">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError('');
              }}
              className={`flex-1 py-2 text-sm font-semibold rounded-lg transition-colors cursor-pointer ${
                mode === 'login' ? 'bg-white text-[#1C1C1C] shadow-xs' : 'text-gray-500'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError('');
              }}
              className={`flex-1 py-2 text-sm font-semibold rounded-lg transition-colors cursor-pointer ${
                mode === 'register' ? 'bg-white text-[#1C1C1C] shadow-xs' : 'text-gray-500'
              }`}
            >
              Create Account
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Full Name</label>
                  <input
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Juan Dela Cruz"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-sm focus:outline-none focus:border-[#E23744]"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">Role</label>
                    <select
                      value={role}
                      onChange={(e) => setRole(e.target.value as UserRole)}
                      className="w-full px-3 py-2.5 rounded-xl border border-gray-300 text-sm bg-white focus:outline-none focus:border-[#E23744]"
                    >
                      <option value="customer">Customer</option>
                      <option value="rider">Delivery Rider</option>
                      <option value="restaurant">Restaurant Partner</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">Phone</label>
                    <input
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-sm focus:outline-none focus:border-[#E23744]"
                    />
                  </div>
                </div>
              </>
            )}

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="maya@crave.ph"
                className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-sm focus:outline-none focus:border-[#E23744]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Password</label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-sm focus:outline-none focus:border-[#E23744]"
              />
            </div>

            {error && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-medium text-red-700">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={busy}
              className="w-full py-3 rounded-xl bg-[#E23744] hover:bg-[#CB202D] text-white font-semibold text-sm transition-colors disabled:opacity-60 cursor-pointer"
            >
              {busy ? 'Please wait...' : mode === 'login' ? 'Sign In' : 'Create Account'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
