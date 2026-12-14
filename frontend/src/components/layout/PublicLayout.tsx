import React, { useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { GraduationCap, LogIn, Menu, Phone, Mail, MapPin, X } from 'lucide-react';
import { useAuth } from '../../lib/auth';

export function PublicLayout() {
  const { user } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navLinks = [
    { to: '/', label: 'Home' },
    { to: '/academics', label: 'Academics & Faculty' },
    { to: '/admissions', label: 'Admissions' },
    { to: '/contact', label: 'Contact' },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-white text-slate-900">
      {/* Top Info Strip */}
      <div className="bg-[#091a32] text-sky-100 text-xs py-2 px-4 hidden sm:block">
        <div className="mx-auto max-w-7xl flex items-center justify-between">
          <div className="flex items-center gap-6">
            <span className="flex items-center gap-1.5">
              <Phone className="h-3.5 w-3.5 text-sky-400" /> +91 80 4123 8900
            </span>
            <span className="flex items-center gap-1.5">
              <Mail className="h-3.5 w-3.5 text-sky-400" /> info@demoschool.edu
            </span>
            <span className="flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5 text-sky-400" /> HSR Layout, Bengaluru • CBSE Affiliated
            </span>
          </div>
          <span className="font-medium text-sky-300">Admissions Open for Academic Session 2026–27</span>
        </div>
      </div>

      {/* Main Header */}
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur-md">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0f294a] text-white shadow-xs">
              <GraduationCap className="h-6 w-6" />
            </div>
            <div>
              <span className="block text-lg font-bold tracking-tight text-[#0f294a] leading-none">Demo School</span>
              <span className="block text-[11px] font-medium text-slate-500 mt-0.5">K-12 CBSE • Est. 1998</span>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-1">
            {navLinks.map((n) => (
              <NavLink
                key={n.to}
                to={n.to}
                end={n.to === '/'}
                className={({ isActive }) =>
                  `px-3.5 py-2 rounded-lg text-sm font-medium transition ${
                    isActive ? 'bg-sky-50 text-[#0f294a]' : 'text-slate-600 hover:bg-slate-50 hover:text-[#0f294a]'
                  }`
                }
              >
                {n.label}
              </NavLink>
            ))}
          </nav>

          <div className="hidden md:flex items-center gap-3">
            <Link
              to="/admissions"
              className="rounded-lg border border-[#0f294a]/20 bg-sky-50 px-3.5 py-2 text-sm font-semibold text-[#0f294a] hover:bg-sky-100 transition"
            >
              Enquire Now
            </Link>
            <Link
              to={user ? '/erp/dashboard' : '/login'}
              className="inline-flex items-center gap-2 rounded-lg bg-[#0f294a] px-4 py-2 text-sm font-semibold text-white shadow-xs hover:bg-[#173a67] transition"
            >
              <LogIn className="h-4 w-4" />
              {user ? 'Open ERP Portal' : 'ERP Login'}
            </Link>
          </div>

          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            className="md:hidden rounded-lg p-2 text-slate-600 hover:bg-slate-100"
            aria-label="Toggle Menu"
          >
            {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>

        {mobileOpen && (
          <div className="md:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-1.5 shadow-lg">
            {navLinks.map((n) => (
              <NavLink
                key={n.to}
                to={n.to}
                end={n.to === '/'}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `block rounded-lg px-3.5 py-2.5 text-sm font-medium ${
                    isActive ? 'bg-sky-50 text-[#0f294a] font-semibold' : 'text-slate-700 hover:bg-slate-50'
                  }`
                }
              >
                {n.label}
              </NavLink>
            ))}
            <div className="pt-2 grid grid-cols-2 gap-2">
              <Link
                to="/admissions"
                onClick={() => setMobileOpen(false)}
                className="flex items-center justify-center rounded-lg border border-[#0f294a]/20 bg-sky-50 px-3 py-2.5 text-sm font-semibold text-[#0f294a]"
              >
                Enquire Now
              </Link>
              <Link
                to={user ? '/erp/dashboard' : '/login'}
                onClick={() => setMobileOpen(false)}
                className="flex items-center justify-center gap-1.5 rounded-lg bg-[#0f294a] px-3 py-2.5 text-sm font-semibold text-white"
              >
                <LogIn className="h-4 w-4" />
                {user ? 'ERP Portal' : 'ERP Login'}
              </Link>
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="bg-[#091a32] text-slate-300">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-1 md:grid-cols-4 gap-8">
          <div>
            <div className="flex items-center gap-2.5 text-white mb-3">
              <GraduationCap className="h-6 w-6 text-sky-400" />
              <span className="text-lg font-bold">Demo School</span>
            </div>
            <p className="text-xs leading-relaxed text-slate-400">
              Inspiring Excellence, Shaping Global Citizens since 1998. Affiliated to CBSE (No. CBSE/KA/2026/104289).
            </p>
          </div>
          <div>
            <h4 className="text-sm font-semibold text-white mb-3">Quick Links</h4>
            <ul className="space-y-2 text-xs">
              <li><Link to="/" className="hover:text-sky-400">Home & Notices</Link></li>
              <li><Link to="/academics" className="hover:text-sky-400">Academics & Curriculum</Link></li>
              <li><Link to="/admissions" className="hover:text-sky-400">Online Admission Form</Link></li>
              <li><Link to="/contact" className="hover:text-sky-400">Campus & Contact</Link></li>
            </ul>
          </div>
          <div>
            <h4 className="text-sm font-semibold text-white mb-3">Portals</h4>
            <ul className="space-y-2 text-xs">
              <li><Link to="/login" className="hover:text-sky-400">Student & Parent Portal</Link></li>
              <li><Link to="/login" className="hover:text-sky-400">Teacher Workspace</Link></li>
              <li><Link to="/login" className="hover:text-sky-400">Administration & Accounts</Link></li>
              <li><Link to="/login" className="hover:text-sky-400">Library & Transport ERP</Link></li>
            </ul>
          </div>
          <div>
            <h4 className="text-sm font-semibold text-white mb-3">Campus Address</h4>
            <p className="text-xs text-slate-400 leading-relaxed">
              42 Knowledge Park Avenue, Sector 7, HSR Layout, Bengaluru, Karnataka 560102
            </p>
            <p className="mt-2 text-xs text-sky-300">+91 80 4123 8900 • info@demoschool.edu</p>
          </div>
        </div>
        <div className="border-t border-white/10 py-4 text-center text-xs text-slate-500">
          © {new Date().getFullYear()} Demo School. All rights reserved. Powered by Demo School ERP.
        </div>
      </footer>
    </div>
  );
}
