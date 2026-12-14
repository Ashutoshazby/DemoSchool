import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  Bell,
  BookOpen,
  Building2,
  Calendar,
  CheckCircle2,
  Compass,
  Shield,
  Trophy,
} from 'lucide-react';
import { api } from '../../lib/api';
import { formatDate } from '../../lib/utils';
import { LoadingSpinner } from '../../components/ui';

export function HomePage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/public/home')
      .then(setData)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner label="Loading Demo School website..." />;
  if (!data) return <div className="p-12 text-center text-slate-500">Unable to load school information.</div>;

  const { school, content, notices, classes, teachers } = data;
  const hero = content.HERO || {};
  const about = content.ABOUT || {};
  const principal = content.PRINCIPAL_MESSAGE || {};
  const vm = content.VISION_MISSION || {};
  const facilities = Array.isArray(content.FACILITIES?.body) ? content.FACILITIES.body : [];
  const sports = Array.isArray(content.SPORTS?.body) ? content.SPORTS.body : [];
  const gallery = Array.isArray(content.GALLERY?.body) ? content.GALLERY.body : [];
  const events = Array.isArray(content.EVENTS?.body) ? content.EVENTS.body : [];

  const galleryPhotos = [
    '/images/stem-lab.jpg',
    '/images/sports-ground.jpg',
    '/images/library-campus.jpg',
    '/images/campus-hero.jpg',
  ];

  return (
    <div className="bg-white">
      {/* Editorial Hero with Real Campus Photography */}
      <section className="relative bg-[#0B1F3A] text-white overflow-hidden">
        {/* Centered Inset Looping Announcement Ticker (~4in margin on both ends) */}
        <div className="pt-4 sm:pt-5 px-4 sm:px-6">
          <div className="mx-auto max-w-xl rounded-full border border-sky-400/25 bg-white/[0.06] py-1.5 px-3 overflow-hidden marquee-fade">
            <div className="animate-marquee text-[11px] sm:text-xs font-medium text-sky-200">
              {[0, 1, 2, 3].map((i) => (
                <span key={i} className="inline-flex items-center gap-2 pr-10 whitespace-nowrap">
                  <span className="h-1.5 w-1.5 rounded-full bg-sky-400 shrink-0" />
                  <span>{hero.body?.badge || 'Admissions Open for Academic Session 2026–27'}</span>
                </span>
              ))}
            </div>
          </div>
        </div>

        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-8 pb-12 sm:pt-10 sm:pb-14 lg:pt-12 lg:pb-20 grid lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          <div className="lg:col-span-6 space-y-5 sm:space-y-6">
            <h1 className="text-2xl sm:text-4xl lg:text-5xl font-bold tracking-tight leading-[1.15] text-white">
              {hero.title || 'Nurturing Curious Minds & Future Leaders'}
            </h1>
            <p className="text-sm sm:text-base text-slate-300 max-w-xl leading-relaxed">
              {hero.subtitle || school?.tagline} — An established K-12 institution combining CBSE academic depth with modern STEM laboratories, athletics, and individualized faculty mentorship.
            </p>
            <div className="flex flex-col sm:flex-row flex-wrap gap-3 pt-1">
              <Link
                to="/admissions"
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-sky-500 px-5 py-2.5 text-sm font-semibold text-white hover:bg-sky-400 transition"
              >
                {hero.body?.ctaPrimary || 'Apply for Admission'} <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/login"
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-white/25 bg-white/5 px-5 py-2.5 text-sm font-semibold text-white hover:bg-white/15 transition"
              >
                ERP Portal Login
              </Link>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-5 border-t border-white/15">
              {(hero.body?.highlights || []).map((h: any) => (
                <div key={h.label}>
                  <p className="text-xl sm:text-2xl font-bold text-white tabular-nums">{h.value}</p>
                  <p className="text-[11px] text-slate-400 mt-0.5">{h.label}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="relative rounded-2xl overflow-hidden border border-white/15 shadow-2xl aspect-[16/10] sm:aspect-[4/3]">
              <img
                src="/images/campus-hero.jpg"
                alt="Demo School Campus Architecture"
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#08172c]/90 via-[#08172c]/40 to-transparent p-5">
                <p className="text-xs font-semibold text-sky-300">HSR Layout Campus • Bengaluru</p>
                <p className="text-sm font-medium text-white mt-0.5">6-acre green campus with smart classrooms & STEM wing</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Notice Board Strip */}
      <section className="border-b border-slate-200 bg-[#F6F8FB] py-8">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2 text-[#0B1F3A]">
              <Bell className="h-4 w-4 text-sky-600" />
              <h2 className="text-sm font-bold uppercase tracking-wider">Official Notices & Circulars</h2>
            </div>
            <Link to="/admissions" className="text-xs font-semibold text-sky-700 hover:underline">
              Admissions Desk →
            </Link>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {notices.slice(0, 3).map((n: any) => (
              <div key={n.id} className="rounded-xl border border-slate-200/90 bg-white p-4">
                <div className="flex items-center justify-between text-[11px] mb-2">
                  <span className="rounded bg-sky-50 px-2 py-0.5 font-semibold text-sky-700">{n.category}</span>
                  <span className="text-slate-400 tabular-nums">{formatDate(n.publishDate)}</span>
                </div>
                <h3 className="text-sm font-semibold text-[#0B1F3A] line-clamp-1">{n.title}</h3>
                <p className="mt-1 text-xs text-slate-600 line-clamp-2 leading-relaxed">{n.content}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* About & Principal's Message */}
      <section className="py-16 bg-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 grid lg:grid-cols-12 gap-12 items-start">
          <div className="lg:col-span-7 space-y-4">
            <span className="text-xs font-bold uppercase tracking-widest text-sky-600">About Demo School</span>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#0B1F3A]">{about.title}</h2>
            <p className="text-sm font-medium text-slate-500">{about.subtitle}</p>
            {(about.body?.paragraphs || []).map((p: string, idx: number) => (
              <p key={idx} className="text-sm text-slate-600 leading-relaxed">
                {p}
              </p>
            ))}
            {about.body?.accreditation && (
              <div className="mt-4 inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-4 py-2 text-xs font-medium text-[#0B1F3A]">
                <Shield className="h-4 w-4 text-sky-600" />
                {about.body.accreditation}
              </div>
            )}
          </div>

          <div className="lg:col-span-5 rounded-2xl border border-slate-200/90 bg-[#F6F8FB] p-7">
            <div className="flex items-center gap-3.5 mb-5">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#0B1F3A] text-white text-sm font-bold">
                AS
              </div>
              <div>
                <h3 className="text-base font-bold text-[#0B1F3A]">{principal.title || "Principal's Message"}</h3>
                <p className="text-xs text-slate-500">{principal.subtitle}</p>
              </div>
            </div>
            <blockquote className="text-sm italic font-medium text-[#0B1F3A] border-l-2 border-sky-600 pl-3.5 mb-3">
              "{principal.body?.quote}"
            </blockquote>
            <p className="text-sm text-slate-600 leading-relaxed">{principal.body?.message}</p>
            <p className="mt-5 text-xs font-semibold text-[#0B1F3A]">— {school?.principalName}</p>
          </div>
        </div>
      </section>

      {/* Vision & Mission */}
      <section className="py-12 bg-[#F6F8FB] border-y border-slate-200">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 grid md:grid-cols-2 gap-6">
          <div className="rounded-xl bg-white border border-slate-200/90 p-6">
            <div className="flex items-center gap-2 text-[#0B1F3A] mb-2.5">
              <Compass className="h-4.5 w-4.5 text-sky-600" />
              <h3 className="text-base font-bold">Our Vision</h3>
            </div>
            <p className="text-sm text-slate-600 leading-relaxed">{vm.body?.vision}</p>
          </div>
          <div className="rounded-xl bg-white border border-slate-200/90 p-6">
            <div className="flex items-center gap-2 text-[#0B1F3A] mb-2.5">
              <Award className="h-4.5 w-4.5 text-sky-600" />
              <h3 className="text-base font-bold">Our Mission</h3>
            </div>
            <ul className="space-y-2">
              {(vm.body?.mission || []).map((m: string, idx: number) => (
                <li key={idx} className="flex items-start gap-2 text-sm text-slate-600">
                  <CheckCircle2 className="h-4 w-4 text-sky-600 shrink-0 mt-0.5" />
                  <span>{m}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Academics & Faculty */}
      <section className="py-16 bg-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
            <div>
              <span className="text-xs font-bold uppercase tracking-widest text-sky-600">Curriculum & Mentors</span>
              <h2 className="text-2xl font-bold text-[#0B1F3A] mt-1">Classes & Senior Faculty</h2>
            </div>
            <Link to="/academics" className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-700 hover:underline">
              View All Classes & Faculty <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5 mb-10">
            {classes.slice(0, 14).map((c: any) => (
              <div key={c.id} className="rounded-lg border border-slate-200/90 bg-[#F6F8FB] p-3 text-center">
                <BookOpen className="h-4 w-4 text-[#0B1F3A] mx-auto mb-1" />
                <p className="text-xs font-bold text-[#0B1F3A]">{c.name}</p>
                <p className="text-[11px] text-slate-500 mt-0.5 tabular-nums">{c._count?.sections || 2} Sections</p>
              </div>
            ))}
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {teachers.slice(0, 4).map((t: any) => (
              <div key={t.id} className="rounded-xl border border-slate-200/90 bg-white p-5">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#0B1F3A] text-xs font-bold text-white">
                    {t.firstName[0]}{t.lastName[0]}
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-[#0B1F3A]">
                      {t.firstName} {t.lastName}
                    </p>
                    <p className="text-xs text-sky-700 font-medium">{t.department}</p>
                  </div>
                </div>
                <p className="mt-3 text-xs text-slate-500">
                  {t.designation} • {t.qualification} • {t.experienceYears} yrs
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Facilities & Sports with Real Photography */}
      <section className="py-16 bg-[#F6F8FB] border-t border-slate-200">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-14">
          <div className="grid lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-5 space-y-4">
              <div className="flex items-center gap-2">
                <Building2 className="h-4 w-4 text-sky-600" />
                <span className="text-xs font-bold uppercase tracking-widest text-sky-600">Infrastructure</span>
              </div>
              <h2 className="text-2xl font-bold text-[#0B1F3A]">Facilities Built for Discovery</h2>
              <p className="text-sm text-slate-600 leading-relaxed">
                Purpose-built STEM laboratories, a 12,000-volume knowledge center, smart classrooms, and GPS-monitored student transport.
              </p>
              <div className="grid grid-cols-2 gap-3 pt-2">
                <img src="/images/stem-lab.jpg" alt="STEM Robotics Lab" className="rounded-xl border border-slate-200 object-cover aspect-[4/3]" />
                <img src="/images/library-campus.jpg" alt="Central Knowledge Library" className="rounded-xl border border-slate-200 object-cover aspect-[4/3]" />
              </div>
            </div>
            <div className="lg:col-span-7 grid sm:grid-cols-2 gap-4">
              {facilities.map((f: any) => (
                <div key={f.name} className="rounded-xl border border-slate-200/90 bg-white p-4.5">
                  <h3 className="text-sm font-bold text-[#0B1F3A]">{f.name}</h3>
                  <p className="mt-1 text-xs text-slate-600 leading-relaxed">{f.desc}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="grid lg:grid-cols-12 gap-8 items-center pt-4 border-t border-slate-200">
            <div className="lg:col-span-7 grid sm:grid-cols-2 gap-4 order-2 lg:order-1">
              {sports.map((s: any) => (
                <div key={s.name} className="rounded-xl border border-slate-200/90 bg-white p-4.5">
                  <div className="flex items-center gap-2 mb-1">
                    <Trophy className="h-3.5 w-3.5 text-sky-600" />
                    <h3 className="text-sm font-bold text-[#0B1F3A]">{s.name}</h3>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">{s.desc}</p>
                </div>
              ))}
            </div>
            <div className="lg:col-span-5 order-1 lg:order-2">
              <div className="rounded-2xl overflow-hidden border border-slate-200 shadow-xs aspect-[16/10]">
                <img src="/images/sports-ground.jpg" alt="Demo School Athletic Complex" className="h-full w-full object-cover" />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Photo Gallery & Upcoming Events */}
      <section className="py-16 bg-white border-t border-slate-200">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 grid lg:grid-cols-12 gap-10">
          <div className="lg:col-span-7">
            <h2 className="text-xl font-bold text-[#0B1F3A] mb-5">Campus Life Gallery</h2>
            <div className="grid sm:grid-cols-2 gap-4">
              {gallery.slice(0, 4).map((g: any, idx: number) => (
                <div key={idx} className="group relative rounded-xl overflow-hidden border border-slate-200 aspect-[16/10]">
                  <img
                    src={galleryPhotos[idx % galleryPhotos.length]}
                    alt={g.title}
                    className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#08172c]/90 via-[#08172c]/25 to-transparent p-4 flex flex-col justify-end text-white">
                    <span className="inline-block w-fit rounded bg-sky-500/80 px-2 py-0.5 text-[10px] font-semibold mb-1">
                      {g.category}
                    </span>
                    <h3 className="text-sm font-bold">{g.title}</h3>
                    <p className="text-[11px] text-slate-200 line-clamp-1">{g.caption}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5">
            <h2 className="text-xl font-bold text-[#0B1F3A] mb-5">Upcoming Events & News</h2>
            <div className="space-y-3">
              {events.map((ev: any, idx: number) => (
                <div key={idx} className="rounded-xl border border-slate-200/90 bg-[#F6F8FB] p-4 flex gap-3.5 items-start">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#0B1F3A] text-white">
                    <Calendar className="h-4 w-4 text-sky-300" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2 text-[11px] font-semibold text-sky-700">
                      <span className="tabular-nums">{ev.date}</span>
                      <span>•</span>
                      <span>{ev.tag}</span>
                    </div>
                    <h3 className="text-sm font-bold text-[#0B1F3A] mt-0.5">{ev.title}</h3>
                    <p className="text-xs text-slate-600 mt-1 leading-relaxed">{ev.summary}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
