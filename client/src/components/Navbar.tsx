import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  MapPin,
  ShoppingBag,
  LogOut,
  ChefHat,
  Bike,
  ClipboardList,
  User as UserIcon,
  UtensilsCrossed,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { formatPHP } from '../lib/api';

export function Navbar() {
  const { user, logout } = useAuth();
  const { itemCount, subtotal, setDrawerOpen } = useCart();
  const location = useLocation();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/auth');
  };

  const navLinkClass = (path: string) =>
    `px-3 py-2 rounded-lg text-sm font-medium transition-colors flex items-center gap-1.5 ${
      location.pathname === path
        ? 'bg-[#E23744]/10 text-[#E23744]'
        : 'text-[#4B5563] hover:bg-gray-100 hover:text-[#1C1C1C]'
    }`;

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-gray-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        {/* Left: Brand + Location */}
        <div className="flex items-center gap-4">
          <Link to="/" className="flex items-center gap-2 group">
            <div className="w-9 h-9 rounded-xl bg-[#E23744] text-white flex items-center justify-center shadow-sm group-hover:bg-[#CB202D] transition-colors">
              <UtensilsCrossed className="w-5 h-5" />
            </div>
            <span className="font-display font-extrabold text-2xl tracking-tight text-[#1C1C1C]">
              crave<span className="text-[#E23744]">.</span>
            </span>
          </Link>

          <div className="hidden md:flex items-center gap-1.5 text-sm text-gray-600 bg-gray-100 px-3 py-1.5 rounded-full">
            <MapPin className="w-4 h-4 text-[#E23744]" />
            <span className="font-medium text-[#1C1C1C]">Metro Manila</span>
            <span className="text-gray-400">·</span>
            <span className="text-xs text-gray-500">BGC · Makati · QC</span>
          </div>
        </div>

        {/* Center: Role Navigation */}
        <nav className="hidden sm:flex items-center gap-1">
          <Link to="/" className={navLinkClass('/')}>
            Explore
          </Link>
          {user?.role === 'customer' && (
            <Link to="/orders" className={navLinkClass('/orders')}>
              <ClipboardList className="w-4 h-4" />
              My Orders
            </Link>
          )}
          {user?.role === 'restaurant' && (
            <Link to="/partner" className={navLinkClass('/partner')}>
              <ChefHat className="w-4 h-4" />
              Partner Dashboard
            </Link>
          )}
          {user?.role === 'rider' && (
            <Link to="/rider" className={navLinkClass('/rider')}>
              <Bike className="w-4 h-4" />
              Rider Portal
            </Link>
          )}
        </nav>

        {/* Right: Cart + Account */}
        <div className="flex items-center gap-2.5">
          {(!user || user.role === 'customer') && (
            <button
              onClick={() => setDrawerOpen(true)}
              className="relative flex items-center gap-2 bg-[#E23744] hover:bg-[#CB202D] text-white px-3.5 py-2 rounded-xl text-sm font-semibold shadow-sm transition-colors cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4" />
              <span>{itemCount > 0 ? formatPHP(subtotal) : 'Cart'}</span>
              {itemCount > 0 && (
                <span className="ml-0.5 bg-white text-[#E23744] text-xs font-bold px-1.5 py-0.5 rounded-full tabular-nums">
                  {itemCount}
                </span>
              )}
            </button>
          )}

          {user ? (
            <div className="flex items-center gap-2 pl-2 border-l border-gray-200">
              <div className="hidden lg:block text-right leading-tight">
                <div className="text-sm font-semibold text-[#1C1C1C]">{user.name}</div>
                <div className="text-[11px] uppercase tracking-wider font-semibold text-[#E23744]">
                  {user.role}
                </div>
              </div>
              <Link
                to="/auth"
                title="Switch Role / Account"
                className="p-2 rounded-lg text-gray-600 hover:bg-gray-100 hover:text-[#1C1C1C] transition-colors"
              >
                <UserIcon className="w-4 h-4" />
              </Link>
              <button
                onClick={handleLogout}
                title="Sign out"
                className="p-2 rounded-lg text-gray-500 hover:bg-red-50 hover:text-[#E23744] transition-colors cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <Link
              to="/auth"
              className="px-4 py-2 rounded-xl border border-gray-300 text-sm font-semibold text-[#1C1C1C] hover:border-[#E23744] hover:text-[#E23744] transition-colors"
            >
              Sign in
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
