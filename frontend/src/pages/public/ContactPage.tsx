import React, { useState } from 'react';
import { Clock, Mail, MapPin, Phone, Send } from 'lucide-react';
import { api } from '../../lib/api';
import { btnPrimary, inputCls } from '../../components/ui';

export function ContactPage() {
  const [form, setForm] = useState({ name: '', email: '', phone: '', subject: '', message: '' });
  const [sent, setSent] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await api.post('/public/contact', form);
    setSent(res.message);
    setForm({ name: '', email: '', phone: '', subject: '', message: '' });
  };

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 grid lg:grid-cols-12 gap-10">
      <div className="lg:col-span-5 space-y-6">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-sky-600">Get In Touch</span>
          <h1 className="text-3xl font-bold text-[#0f294a] mt-1">Contact & Campus Location</h1>
          <p className="mt-2 text-sm text-slate-600">
            Have questions about admissions, campus tours, or student services? Reach out to our administrative desk.
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4 text-sm">
          <div className="flex items-start gap-3">
            <MapPin className="h-5 w-5 text-sky-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-[#0f294a]">Demo School Campus</p>
              <p className="text-slate-600 text-xs mt-0.5">42 Knowledge Park Avenue, Sector 7, HSR Layout, Bengaluru, Karnataka 560102</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Phone className="h-5 w-5 text-sky-600 shrink-0" />
            <span className="text-slate-700">+91 80 4123 8900 / +91 98450 10002</span>
          </div>
          <div className="flex items-center gap-3">
            <Mail className="h-5 w-5 text-sky-600 shrink-0" />
            <span className="text-slate-700">info@demoschool.edu • admissions@demoschool.edu</span>
          </div>
          <div className="flex items-center gap-3">
            <Clock className="h-5 w-5 text-sky-600 shrink-0" />
            <span className="text-slate-700">Mon – Sat: 8:00 AM to 4:00 PM</span>
          </div>
        </div>
      </div>

      <div className="lg:col-span-7">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-xs">
          <h2 className="text-xl font-bold text-[#0f294a] mb-4">Send a Message</h2>
          {sent && <div className="mb-4 rounded-lg bg-emerald-50 border border-emerald-200 p-3 text-xs text-emerald-800">{sent}</div>}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Your Name *</label>
                <input required className={inputCls} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Email Address *</label>
                <input type="email" required className={inputCls} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Phone</label>
                <input className={inputCls} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Subject *</label>
                <input required className={inputCls} value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Message *</label>
              <textarea rows={4} required className={inputCls} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} />
            </div>
            <button type="submit" className={btnPrimary}>
              <Send className="h-4 w-4" /> Send Message
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
