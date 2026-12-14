import React, { useEffect, useState } from 'react';
import { BookOpen, GraduationCap, Users } from 'lucide-react';
import { api } from '../../lib/api';
import { LoadingSpinner } from '../../components/ui';

export function AcademicsPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/public/home')
      .then(setData)
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner />;

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 space-y-12">
      <div className="max-w-3xl">
        <span className="text-xs font-bold uppercase tracking-wider text-sky-600">CBSE Curriculum Framework</span>
        <h1 className="text-3xl font-bold text-[#0f294a] mt-1">Academics, Classes & Faculty</h1>
        <p className="mt-2 text-sm text-slate-600">
          From foundational literacy in Nursery & Kindergarten to Senior Secondary Science and Commerce streams in Classes 11–12.
        </p>
      </div>

      <div>
        <h2 className="text-xl font-bold text-[#0f294a] mb-4 flex items-center gap-2">
          <BookOpen className="h-5 w-5 text-sky-600" /> Classes & Subject Matrix
        </h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {(data?.classes || []).map((c: any) => (
            <div key={c.id} className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-[#0f294a]">{c.name}</h3>
                <span className="rounded-full bg-sky-50 px-2.5 py-0.5 text-xs font-semibold text-sky-700">
                  {c._count?.students || 0} Students
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-1">{c.description}</p>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {(c.subjects || []).map((cs: any) => (
                  <span key={cs.id} className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700">
                    {cs.subject?.name}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div>
        <h2 className="text-xl font-bold text-[#0f294a] mb-4 flex items-center gap-2">
          <Users className="h-5 w-5 text-sky-600" /> Experienced Faculty Directory
        </h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {(data?.teachers || []).map((t: any) => (
            <div key={t.id} className="rounded-xl border border-slate-200 bg-white p-5">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#0f294a] text-white text-sm font-bold">
                  <GraduationCap className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-[#0f294a]">
                    {t.firstName} {t.lastName}
                  </h3>
                  <p className="text-xs font-medium text-sky-600">{t.department}</p>
                </div>
              </div>
              <div className="mt-3 text-xs text-slate-600 space-y-1">
                <p>Designation: {t.designation}</p>
                <p>Qualification: {t.qualification}</p>
                <p>Experience: {t.experienceYears} Years</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
