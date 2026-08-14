'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';

// Rich taxonomy options for cascading dropdowns
const TAXONOMY = {
  faculties: [
    {
      name: 'Faculty of Agriculture & Plantation Management',
      departments: [
        'Department of Agribusiness Management',
        'Department of Biosystem Engineering',
        'Department of Biotechnology',
        'Department of Horticulture & Landscape Gardening',
        'Department of Plantation Management'
      ]
    },
    {
      name: 'Faculty of Applied Sciences',
      departments: [
        'Department of Computing & Information Systems',
        'Department of Electronics',
        'Department of Industrial Management',
        'Department of Mathematical Sciences'
      ]
    },
    {
      name: 'Faculty of Business Studies & Finance',
      departments: [
        'Department of Accountancy',
        'Department of Banking & Finance',
        'Department of Business Management',
        'Department of Insurance & Valuation',
        'Department of English Language Teaching'
      ]
    },
    {
      name: 'Faculty of Livestock, Fisheries and Nutrition',
      departments: [
        'Department of Applied Nutrition',
        'Department of Aquaculture & Fisheries',
        'Department of Food Science & Technology',
        'Department of Livestock & Avian Sciences'
      ]
    },
    {
      name: 'Faculty of Medicine',
      departments: [
        'Department of Anatomy',
        'Department of Biochemistry',
        'Department of Physiology',
        'Department of Community Medicine and Family Medicine',
        'Department of Forensic Medicine',
        'Department of Microbiology',
        'Department of Parasitology',
        'Department of Pathology',
        'Department of Pharmacology',
        'Department of Medicine',
        'Department of Obstetrics and Gynecology',
        'Department of Pediatrics',
        'Department of Psychiatry',
        'Department of Surgery',
        'Department of Medical Education'
      ]
    },
    {
      name: 'Faculty of Technology',
      departments: [
        'Department of Construction Technology',
        'Department of Electrotechnology',
        'Department of Mechanical and Manufacturing Technology',
        'Department of Nano Science Technology'
      ]
    },
    {
      name: 'Other',
      departments: ['Other']
    }
  ],
  years: (() => {
    const list = [];
    for (let y = 2000; y <= 2099; y++) {
      list.push(`${y}/${y + 1}`);
    }
    return list;
  })(),
  semesters: ['Semester 1', 'Semester 2']
};

interface Paper {
  id: number;
  title: string;
  faculty: string;
  department: string;
  academic_year: string;
  semester: string;
  is_locked: boolean;
  uploaded_at: string;
}

export default function StudentPage() {
  const [user, setUser] = useState<any>(null);
  const [papers, setPapers] = useState<Paper[]>([]);
  const [loading, setLoading] = useState(true);
  const [papersLoading, setPapersLoading] = useState(false);

  // Filter states
  const [selectedFaculty, setSelectedFaculty] = useState('');
  const [selectedDepartment, setSelectedDepartment] = useState('');
  const [selectedYear, setSelectedYear] = useState('');
  const [selectedSemester, setSelectedSemester] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [showYearDropdown, setShowYearDropdown] = useState(false);

  useEffect(() => {
    if (showYearDropdown) {
      const idx = TAXONOMY.years.indexOf(selectedYear);
      if (idx !== -1) {
        setTimeout(() => {
          const container = document.getElementById('year-dropdown-list');
          if (container) container.scrollTop = (idx + 1) * 36;
        }, 50);
      }
    }
  }, [showYearDropdown, selectedYear]);

  const router = useRouter();

  // Load user session
  useEffect(() => {
    fetch('/api/auth/me')
      .then((res) => {
        if (!res.ok) throw new Error('Unauthorized');
        return res.json();
      })
      .then((data) => {
        setUser(data.user);
        setLoading(false);
      })
      .catch(() => {
        router.push('/login');
      });
  }, [router]);

  // Fetch papers when filters change
  useEffect(() => {
    if (!user) return;

    setPapersLoading(true);
    const params = new URLSearchParams();
    if (selectedFaculty) params.append('faculty', selectedFaculty);
    if (selectedDepartment) params.append('department', selectedDepartment);
    if (selectedYear) params.append('academicYear', selectedYear);
    if (selectedSemester) params.append('semester', selectedSemester);
    if (searchQuery) params.append('search', searchQuery);

    fetch(`/api/papers?${params.toString()}`)
      .then((res) => res.json())
      .then((data) => {
        setPapers(data.papers || []);
      })
      .catch((err) => console.error(err))
      .finally(() => setPapersLoading(false));
  }, [user, selectedFaculty, selectedDepartment, selectedYear, selectedSemester, searchQuery]);

  // Cascading dropdown logic: when Faculty changes, check departments
  const handleFacultyChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const facultyName = e.target.value;
    setSelectedFaculty(facultyName);
    setSelectedDepartment(''); // Reset department
  };

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/login');
    router.refresh();
  };

  const downloadPaper = async (paperId: number, paperTitle: string) => {
    try {
      const response = await fetch(`/api/papers/${paperId}/download`);
      if (!response.ok) {
        const errData = await response.json();
        alert(errData.error || 'Failed to download paper.');
        return;
      }

      // Read filename from headers if exists, or fallback to default
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `${paperTitle.replace(/[^a-zA-Z0-9.-]/g, '_')}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.error(err);
      alert('Error initiating download.');
    }
  };

  // Find departments for the currently selected faculty
  const currentFacultyObj = TAXONOMY.faculties.find((f) => f.name === selectedFaculty);
  const departmentsList = currentFacultyObj ? currentFacultyObj.departments : [];

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-slate-950 text-slate-400">
        <div className="flex flex-col items-center gap-3">
          <svg className="animate-spin h-10 w-10 text-indigo-500" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
          </svg>
          <span className="font-semibold text-sm">Verifying session...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 pb-16">
      {/* Premium Navigation Header */}
      <nav className="border-b border-slate-900 bg-slate-950/80 sticky top-0 z-30 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-indigo-500/10 border border-indigo-500/30 flex items-center justify-center text-indigo-400">
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 6.042A8.967 8.967 0 0 0 6 3.75c-1.052 0-2.062.18-3 .512v14.25A8.987 8.987 0 0 1 6 18c2.305 0 4.408.867 6 2.292m0-14.25a8.966 8.966 0 0 1 6-2.292c1.052 0 2.062.18 3 .512v14.25A8.987 8.987 0 0 0 18 18a8.967 8.967 0 0 0-6 2.292m0-14.25v14.25" />
                </svg>
              </div>
              <span className="font-extrabold text-lg tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-white to-slate-400">
                Library Past Papers
              </span>
            </div>

            <div className="flex items-center gap-6">
              <div className="hidden md:flex flex-col items-end">
                <span className="text-sm font-semibold text-slate-200">{user?.name}</span>
                <span className="text-xs text-slate-400 font-mono">{user?.email} ({user?.role})</span>
              </div>
              <button
                onClick={handleLogout}
                className="py-2 px-4 rounded-xl border border-slate-800 hover:border-rose-500/30 hover:bg-rose-500/10 text-slate-400 hover:text-rose-400 text-sm font-medium transition-all"
              >
                Log Out
              </button>
            </div>
          </div>
        </div>
      </nav>

      {/* Main Container */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-10">
        {/* Welcome Section */}
        <div className="mb-8">
          <h1 className="text-3xl font-extrabold text-white">Find Past Exam Papers</h1>
          <p className="text-slate-400 text-sm mt-1">Browse, search, and download exam materials to assist your studies.</p>
        </div>

        {/* Filters Panel */}
        <div className="bg-slate-900/40 border border-slate-900 rounded-2xl p-6 backdrop-blur-sm mb-10">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
            {/* Faculty Dropdown */}
            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Faculty</label>
              <select
                value={selectedFaculty}
                onChange={handleFacultyChange}
                className="w-full bg-slate-950 border border-slate-850 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
              >
                <option value="">All Faculties</option>
                {TAXONOMY.faculties.map((f) => (
                  <option key={f.name} value={f.name}>{f.name}</option>
                ))}
              </select>
            </div>

            {/* Department Dropdown (Cascading) */}
            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Department</label>
              <select
                value={selectedDepartment}
                onChange={(e) => setSelectedDepartment(e.target.value)}
                disabled={!selectedFaculty}
                className="w-full bg-slate-950 border border-slate-850 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/50 disabled:opacity-55 disabled:cursor-not-allowed"
              >
                <option value="">All Departments</option>
                {departmentsList.map((d) => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
            </div>

            {/* Academic Year Dropdown (Custom 3-Item Scroller) */}
            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Academic Year</label>
              <div className="relative w-full">
                <button
                  type="button"
                  onClick={() => setShowYearDropdown(!showYearDropdown)}
                  className="w-full bg-slate-950 border border-slate-850 rounded-xl px-4 py-3 text-sm text-left text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 flex items-center justify-between transition-all hover:border-slate-700 font-mono"
                >
                  <span>{selectedYear || 'All Years'}</span>
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className={`w-4 h-4 text-slate-400 transition-transform ${showYearDropdown ? 'rotate-180' : ''}`}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="m19.5 8.25-7.5 7.5-7.5-7.5" />
                  </svg>
                </button>

                {showYearDropdown && (
                  <>
                    {/* Overlay to close the dropdown on click outside */}
                    <div className="fixed inset-0 z-30" onClick={() => setShowYearDropdown(false)}></div>
                    
                    {/* Dropdown list container limited to exactly 3 items at once (108px max-height) */}
                    <div className="absolute left-0 right-0 z-40 mt-2 bg-slate-900 border border-slate-800 rounded-xl shadow-2xl overflow-hidden animate-fadeIn border-t-indigo-500/30">
                      <div
                        id="year-dropdown-list"
                        className="max-h-[108px] overflow-y-auto font-mono text-xs no-scrollbar"
                      >
                        <div
                          onClick={() => {
                            setSelectedYear('');
                            setShowYearDropdown(false);
                          }}
                          className="h-9 px-4 flex items-center cursor-pointer hover:bg-indigo-600 hover:text-white text-indigo-400 font-bold transition-colors border-b border-slate-850/50"
                        >
                          All Years
                        </div>
                        {TAXONOMY.years.map((y) => (
                          <div
                            key={y}
                            onClick={() => {
                              setSelectedYear(y);
                              setShowYearDropdown(false);
                            }}
                            className={`h-9 px-4 flex items-center cursor-pointer transition-colors hover:bg-indigo-600 hover:text-white ${
                              selectedYear === y ? 'bg-indigo-500/10 text-indigo-400 font-semibold' : 'text-slate-350'
                            }`}
                          >
                             {y}
                          </div>
                        ))}
                      </div>
                    </div>
                  </>
                )}
              </div>
            </div>

            {/* Semester Dropdown */}
            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Semester</label>
              <select
                value={selectedSemester}
                onChange={(e) => setSelectedSemester(e.target.value)}
                className="w-full bg-slate-950 border border-slate-850 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
              >
                <option value="">All Semesters</option>
                {TAXONOMY.semesters.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Keyword Search Input */}
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-500">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
                <path strokeLinecap="round" strokeLinejoin="round" d="m21-21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z" />
              </svg>
            </div>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search papers by exam course title or code..."
              className="block w-full pl-12 pr-4 py-3.5 bg-slate-950 border border-slate-850 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/50 text-sm placeholder-slate-650"
            />
          </div>
        </div>

        {/* Papers Listing Grid */}
        <div>
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-bold text-slate-200">Matching Exam Papers</h2>
            <span className="text-xs text-slate-400 bg-slate-900 border border-slate-850 rounded-full px-3 py-1 font-mono">
              {papersLoading ? 'Updating list...' : `${papers.length} materials found`}
            </span>
          </div>

          {papersLoading && papers.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 bg-slate-900/10 border border-slate-900/60 rounded-2xl">
              <svg className="animate-spin h-8 w-8 text-indigo-500 mb-4" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
              </svg>
              <p className="text-slate-400 text-sm">Searching the past paper archives...</p>
            </div>
          ) : papers.length === 0 ? (
            <div className="text-center py-20 bg-slate-900/10 border border-slate-900/60 rounded-2xl">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-12 h-12 text-slate-600 mx-auto mb-4">
                <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 13.5h3.86a2.25 2.25 0 0 1 2.008 1.24l.885 1.77a2.25 2.25 0 0 0 2.007 1.24h1.98a2.25 2.25 0 0 0 2.007-1.24l.885-1.77a2.25 2.25 0 0 1 2.007-1.24h3.86m-18 0h18" />
              </svg>
              <h3 className="text-lg font-semibold text-slate-400">No past papers found</h3>
              <p className="text-slate-500 text-sm mt-1">Try relaxing your search terms or filters.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {papers.map((paper) => (
                <div
                  key={paper.id}
                  className="bg-slate-900/30 border border-slate-900 hover:border-slate-800 rounded-2xl p-6 flex flex-col justify-between hover:shadow-xl transition-all group"
                >
                  <div>
                    {/* Locked Badge */}
                    <div className="flex items-center justify-between mb-4">
                      <span className="text-[10px] uppercase font-bold tracking-wider px-2.5 py-1 rounded-full bg-slate-950 border border-slate-900 text-slate-400 font-mono">
                        {paper.academic_year}
                      </span>
                      {paper.is_locked ? (
                        <span className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-rose-400 bg-rose-950/20 border border-rose-500/20 px-2.5 py-1 rounded-full font-mono">
                          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-3.5 h-3.5">
                            <path fillRule="evenodd" d="M10 1a4.5 4.5 0 0 0-4.5 4.5V9H5a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6a2 2 0 0 0-2-2h-.5V5.5A4.5 4.5 0 0 0 10 1Zm3 8V5.5a3 3 0 1 0-6 0V9h6Z" clipRule="evenodd" />
                          </svg>
                          Locked
                        </span>
                      ) : (
                        <span className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-emerald-400 bg-emerald-950/20 border border-emerald-500/20 px-2.5 py-1 rounded-full font-mono">
                          Available
                        </span>
                      )}
                    </div>

                    <h3 className="text-lg font-bold text-white mb-2 group-hover:text-indigo-400 transition-colors line-clamp-2">
                      {paper.title}
                    </h3>

                    {/* Metadata tags */}
                    <div className="space-y-2 mt-4">
                      <div className="flex items-center text-xs text-slate-400 gap-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-slate-700"></span>
                        <span className="font-semibold text-slate-300">Faculty:</span>
                        <span className="line-clamp-1">{paper.faculty}</span>
                      </div>
                      <div className="flex items-center text-xs text-slate-400 gap-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-slate-700"></span>
                        <span className="font-semibold text-slate-300">Dept:</span>
                        <span>{paper.department}</span>
                      </div>
                      <div className="flex items-center text-xs text-slate-400 gap-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-slate-700"></span>
                        <span className="font-semibold text-slate-300">Semester:</span>
                        <span>{paper.semester}</span>
                      </div>
                    </div>
                  </div>

                  <div className="mt-6 pt-4 border-t border-slate-900 flex items-center justify-between">
                    <span className="text-[10px] text-slate-500">
                      Uploaded {new Date(paper.uploaded_at).toLocaleDateString()}
                    </span>

                    {paper.is_locked ? (
                      <button
                        disabled
                        className="py-2.5 px-4 rounded-xl bg-slate-950 border border-slate-900 text-slate-500 text-xs font-semibold flex items-center gap-1.5 cursor-not-allowed"
                      >
                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4">
                          <path fillRule="evenodd" d="M10 1a4.5 4.5 0 0 0-4.5 4.5V9H5a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6a2 2 0 0 0-2-2h-.5V5.5A4.5 4.5 0 0 0 10 1Zm3 8V5.5a3 3 0 1 0-6 0V9h6Z" clipRule="evenodd" />
                        </svg>
                        Download Disabled
                      </button>
                    ) : (
                      <button
                        onClick={() => downloadPaper(paper.id, paper.title)}
                        className="py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors shadow-lg shadow-indigo-600/10 hover:shadow-indigo-500/20 active:scale-95"
                      >
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V16.5M16.5 12 12 16.5m0 0L7.5 12m4.5 4.5V3" />
                        </svg>
                        Download PDF
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
