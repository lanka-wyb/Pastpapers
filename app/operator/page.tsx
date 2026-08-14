'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';

// Taxonomy for uploading past papers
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

interface User {
  id: number;
  name: string;
  email: string;
  registration_number?: string | null;
  role: 'admin' | 'operator' | 'student';
  status: 'active' | 'restricted';
  created_at: string;
}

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

interface ActivityLog {
  id: number;
  user_name: string;
  user_email: string;
  action_type: string;
  target_name: string | null;
  ip_address: string;
  timestamp: string;
}

export default function OperatorPage() {
  const [sessionUser, setSessionUser] = useState<any>(null);
  const [activeTab, setActiveTab] = useState<'students' | 'papers' | 'reports'>('papers');
  const [loading, setLoading] = useState(true);

  // --- Students State ---
  const [students, setStudents] = useState<User[]>([]);
  const [studentForm, setStudentForm] = useState({ id: 0, name: '', email: '', registrationNumber: '', password: '' });
  const [studentEditMode, setStudentEditMode] = useState(false);
  const [studentError, setStudentError] = useState('');
  const [studentSuccess, setStudentSuccess] = useState('');

  // --- Papers State ---
  const [papers, setPapers] = useState<Paper[]>([]);
  const [paperForm, setPaperForm] = useState({
    id: 0,
    title: '',
    faculty: '',
    department: '',
    academicYear: '',
    semester: '',
    isLocked: false
  });
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [paperEditMode, setPaperEditMode] = useState(false);
  const [paperError, setPaperError] = useState('');
  const [paperSuccess, setPaperSuccess] = useState('');
  const [showYearDropdown, setShowYearDropdown] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const filteredPapers = papers.filter((paper) => {
    const query = searchQuery.toLowerCase().trim();
    if (!query) return true;
    return (
      paper.title.toLowerCase().includes(query) ||
      paper.faculty.toLowerCase().includes(query) ||
      paper.department.toLowerCase().includes(query) ||
      paper.academic_year.toLowerCase().includes(query) ||
      paper.semester.toLowerCase().includes(query)
    );
  });

  useEffect(() => {
    if (showYearDropdown) {
      const idx = TAXONOMY.years.indexOf(paperForm.academicYear);
      if (idx !== -1) {
        setTimeout(() => {
          const container = document.getElementById('year-dropdown-list');
          if (container) container.scrollTop = idx * 36;
        }, 50);
      }
    }
  }, [showYearDropdown, paperForm.academicYear]);

  // --- Reports State ---
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [actionType, setActionType] = useState('all');
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [stats, setStats] = useState<any>(null);
  const [reportsLoading, setReportsLoading] = useState(false);

  const router = useRouter();

  // Load session & initial lists
  useEffect(() => {
    fetch('/api/auth/me')
      .then((res) => {
        if (!res.ok) throw new Error('Unauthorized');
        return res.json();
      })
      .then((data) => {
        if (data.user.role !== 'operator' && data.user.role !== 'admin') {
          router.push('/student');
          return;
        }
        setSessionUser(data.user);
        setLoading(false);
        fetchStudents();
        fetchPapers();
      })
      .catch(() => {
        router.push('/login');
      });
  }, [router]);

  // --- Students CRUD Actions ---
  const fetchStudents = async () => {
    try {
      const res = await fetch('/api/users');
      const data = await res.json();
      setStudents(data.users || []);
    } catch (err) {
      console.error(err);
    }
  };

  const handleStudentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStudentError('');
    setStudentSuccess('');

    try {
      const method = studentEditMode ? 'PUT' : 'POST';
      const body = studentEditMode
        ? { id: studentForm.id, name: studentForm.name, email: studentForm.email, registrationNumber: studentForm.registrationNumber, role: 'student', status: 'active', password: studentForm.password }
        : { name: studentForm.name, email: studentForm.email, registrationNumber: studentForm.registrationNumber, password: studentForm.password, role: 'student' };

      const res = await fetch('/api/users', {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Operation failed');

      setStudentSuccess(studentEditMode ? 'Student updated successfully!' : 'Student created successfully!');
      setStudentForm({ id: 0, name: '', email: '', registrationNumber: '', password: '' });
      setStudentEditMode(false);
      fetchStudents();
    } catch (err: any) {
      setStudentError(err.message);
    }
  };

  const handleToggleStudentStatus = async (student: User) => {
    try {
      const newStatus = student.status === 'active' ? 'restricted' : 'active';
      const res = await fetch('/api/users', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: student.id,
          name: student.name,
          email: student.email,
          role: student.role,
          status: newStatus
        }),
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || 'Failed to toggle status');
      }

      fetchStudents();
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleDeleteStudent = async (studentId: number) => {
    if (!confirm('Are you sure you want to delete this student account?')) return;
    try {
      const res = await fetch(`/api/users?id=${studentId}`, { method: 'DELETE' });
      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || 'Failed to delete student');
      }
      fetchStudents();
    } catch (err: any) {
      alert(err.message);
    }
  };

  // --- Papers CRUD Actions ---
  const fetchPapers = async () => {
    try {
      const res = await fetch('/api/papers');
      const data = await res.json();
      setPapers(data.papers || []);
    } catch (err) {
      console.error(err);
    }
  };

  const handlePaperSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPaperError('');
    setPaperSuccess('');

    try {
      if (paperEditMode) {
        // PUT request for metadata only
        const res = await fetch(`/api/papers/${paperForm.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            title: paperForm.title,
            faculty: paperForm.faculty,
            department: paperForm.department,
            academicYear: paperForm.academicYear,
            semester: paperForm.semester,
            isLocked: paperForm.isLocked
          }),
        });

        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Failed to update metadata');

        setPaperSuccess('Paper updated successfully!');
      } else {
        // POST request for upload (with file)
        if (!selectedFile) {
          throw new Error('Please select a PDF file to upload.');
        }

        const formData = new FormData();
        formData.append('title', paperForm.title);
        formData.append('faculty', paperForm.faculty);
        formData.append('department', paperForm.department);
        formData.append('academicYear', paperForm.academicYear);
        formData.append('semester', paperForm.semester);
        formData.append('isLocked', paperForm.isLocked.toString());
        formData.append('file', selectedFile);

        const res = await fetch('/api/papers', {
          method: 'POST',
          body: formData,
        });

        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Upload failed');

        setPaperSuccess('Paper uploaded successfully!');
      }

      setPaperForm({
        id: 0,
        title: '',
        faculty: '',
        department: '',
        academicYear: '',
        semester: '',
        isLocked: false
      });
      setSelectedFile(null);
      setPaperEditMode(false);
      fetchPapers();
    } catch (err: any) {
      setPaperError(err.message);
    }
  };

  const handleTogglePaperLock = async (paper: Paper) => {
    try {
      const res = await fetch(`/api/papers/${paper.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: paper.title,
          faculty: paper.faculty,
          department: paper.department,
          academicYear: paper.academic_year,
          semester: paper.semester,
          isLocked: !paper.is_locked
        }),
      });

      if (!res.ok) throw new Error('Failed to toggle paper lock');
      fetchPapers();
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleDeletePaper = async (paperId: number) => {
    if (!confirm('Are you sure you want to delete this past paper?')) return;
    try {
      const res = await fetch(`/api/papers/${paperId}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Failed to delete paper');
      fetchPapers();
    } catch (err: any) {
      alert(err.message);
    }
  };

  // --- Reports Actions ---
  const handleGenerateReport = async (e: React.FormEvent) => {
    e.preventDefault();
    setReportsLoading(true);
    try {
      const params = new URLSearchParams();
      if (startDate) params.append('startDate', startDate);
      if (endDate) params.append('endDate', endDate);
      if (actionType) params.append('actionType', actionType);

      const res = await fetch(`/api/reports?${params.toString()}`);
      const data = await res.json();
      setLogs(data.logs || []);
      setStats(data.stats || null);
    } catch (err) {
      console.error(err);
      alert('Error fetching report logs');
    } finally {
      setReportsLoading(false);
    }
  };

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/login');
    router.refresh();
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-slate-950 text-slate-400">
        <div className="flex flex-col items-center gap-3">
          <svg className="animate-spin h-10 w-10 text-indigo-500" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
          </svg>
          <span className="font-semibold text-sm">Verifying permissions...</span>
        </div>
      </div>
    );
  }

  // Get departments for selected upload faculty
  const activeUploadFaculty = TAXONOMY.faculties.find((f) => f.name === paperForm.faculty);
  const departmentsForUpload = activeUploadFaculty ? activeUploadFaculty.departments : [];

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 pb-16">
      {/* Navigation */}
      <nav className="border-b border-slate-900 bg-slate-950/80 sticky top-0 z-30 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-indigo-500/10 border border-indigo-500/30 flex items-center justify-center text-indigo-400">
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 17.25v1.007a3 3 0 0 1-.879 2.122L7.5 21h9l-.621-.621A3 3 0 0 1 15 18.257V17.25m6-12V15a2.25 2.25 0 0 1-2.25 2.25H5.25A2.25 2.25 0 0 1 3 15V5.25m18 0A2.25 2.25 0 0 0 18.75 3H5.25A2.25 2.25 0 0 0 3 5.25m18 0V12a2.25 2.25 0 0 1-2.25 2.25H5.25A2.25 2.25 0 0 1 3 12V5.25" />
                </svg>
              </div>
              <span className="font-extrabold text-lg tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-white to-slate-400">
                Staff Control Center
              </span>
              <span className="text-xs bg-slate-900 text-slate-400 border border-slate-800 rounded px-2 py-0.5 ml-2 font-mono">
                {sessionUser?.role.toUpperCase()}
              </span>
            </div>

            <div className="flex items-center gap-6">
              <div className="hidden md:flex flex-col items-end">
                <span className="text-sm font-semibold text-slate-200">{sessionUser?.name}</span>
                <span className="text-xs text-slate-400 font-mono">{sessionUser?.email}</span>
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

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-10">
        {/* Navigation Tabs */}
        <div className="flex border-b border-slate-900 mb-8 gap-2">
          <button
            onClick={() => setActiveTab('papers')}
            className={`py-3 px-6 text-sm font-semibold border-b-2 transition-all ${
              activeTab === 'papers'
                ? 'border-indigo-500 text-white bg-indigo-500/5'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            } rounded-t-xl`}
          >
            Manage Past Papers
          </button>
          <button
            onClick={() => setActiveTab('students')}
            className={`py-3 px-6 text-sm font-semibold border-b-2 transition-all ${
              activeTab === 'students'
                ? 'border-indigo-500 text-white bg-indigo-500/5'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            } rounded-t-xl`}
          >
            Manage Students
          </button>
          <button
            onClick={() => setActiveTab('reports')}
            className={`py-3 px-6 text-sm font-semibold border-b-2 transition-all ${
              activeTab === 'reports'
                ? 'border-indigo-500 text-white bg-indigo-500/5'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            } rounded-t-xl`}
          >
            Date Range Reports
          </button>
        </div>

        {/* --- PAPERS TAB --- */}
        {activeTab === 'papers' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Upload/Edit Form */}
            <div className="lg:col-span-1">
              <div className="bg-slate-900/40 border border-slate-900 rounded-2xl p-6 backdrop-blur-sm sticky top-24">
                <h2 className="text-xl font-bold text-white mb-6">
                  {paperEditMode ? 'Edit Paper Metadata' : 'Upload Past Paper'}
                </h2>

                {paperError && (
                  <div className="mb-4 p-3 rounded-lg bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs">
                    {paperError}
                  </div>
                )}
                {paperSuccess && (
                  <div className="mb-4 p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 text-xs">
                    {paperSuccess}
                  </div>
                )}

                <form onSubmit={handlePaperSubmit} className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Paper Title</label>
                    <input
                      type="text"
                      required
                      value={paperForm.title}
                      onChange={(e) => setPaperForm({ ...paperForm, title: e.target.value })}
                      placeholder="e.g. CS101 Introduction to Computing"
                      className="w-full bg-slate-950 border border-slate-850 rounded-xl px-4 py-2.5 text-sm text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Faculty</label>
                    <select
                      required
                      value={paperForm.faculty}
                      onChange={(e) => setPaperForm({ ...paperForm, faculty: e.target.value, department: '' })}
                      className="w-full bg-slate-950 border border-slate-850 rounded-xl px-4 py-2.5 text-sm text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                    >
                      <option value="">Select Faculty</option>
                      {TAXONOMY.faculties.map((f) => (
                        <option key={f.name} value={f.name}>{f.name}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Department</label>
                    <select
                      required
                      value={paperForm.department}
                      onChange={(e) => setPaperForm({ ...paperForm, department: e.target.value })}
                      disabled={!paperForm.faculty}
                      className="w-full bg-slate-950 border border-slate-850 rounded-xl px-4 py-2.5 text-sm text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 disabled:opacity-50"
                    >
                      <option value="">Select Department</option>
                      {departmentsForUpload.map((d) => (
                        <option key={d} value={d}>{d}</option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Academic Year</label>
                      <div className="relative w-full font-mono">
                        <button
                          type="button"
                          onClick={() => setShowYearDropdown(!showYearDropdown)}
                          className="w-full bg-slate-950 border border-slate-850 rounded-xl px-4 py-2.5 text-sm text-left text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 flex items-center justify-between transition-all hover:border-slate-700 font-mono"
                        >
                          <span>{paperForm.academicYear || 'Select Year'}</span>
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
                                {TAXONOMY.years.map((y) => (
                                  <div
                                    key={y}
                                    onClick={() => {
                                      setPaperForm({ ...paperForm, academicYear: y });
                                      setShowYearDropdown(false);
                                    }}
                                    className={`h-9 px-4 flex items-center cursor-pointer transition-colors hover:bg-indigo-600 hover:text-white ${
                                      paperForm.academicYear === y ? 'bg-indigo-500/10 text-indigo-400 font-semibold' : 'text-slate-350'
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
                    <div>
                      <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Semester</label>
                      <select
                        required
                        value={paperForm.semester}
                        onChange={(e) => setPaperForm({ ...paperForm, semester: e.target.value })}
                        className="w-full bg-slate-950 border border-slate-850 rounded-xl px-4 py-2.5 text-sm text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                      >
                        <option value="">Semester</option>
                        {TAXONOMY.semesters.map((s) => (
                          <option key={s} value={s}>{s}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {!paperEditMode && (
                    <div>
                      <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">PDF Document File</label>
                      <input
                        type="file"
                        required
                        accept=".pdf,application/pdf"
                        onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                        className="w-full text-xs text-slate-400 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-slate-900 file:text-slate-300 hover:file:bg-slate-800"
                      />
                    </div>
                  )}

                  <div className="flex items-center gap-2 py-2">
                    <input
                      type="checkbox"
                      id="isLocked"
                      checked={paperForm.isLocked}
                      onChange={(e) => setPaperForm({ ...paperForm, isLocked: e.target.checked })}
                      className="w-4 h-4 text-indigo-600 border-slate-850 rounded bg-slate-950"
                    />
                    <label htmlFor="isLocked" className="text-xs font-semibold text-slate-350 cursor-pointer">
                      Lock File (Prevents Student Downloads)
                    </label>
                  </div>

                  <div className="flex gap-2 pt-2">
                    <button
                      type="submit"
                      className="flex-1 py-2.5 bg-indigo-600 hover:bg-indigo-550 rounded-xl text-xs font-semibold transition-all shadow-md shadow-indigo-600/10 hover:shadow-indigo-500/20"
                    >
                      {paperEditMode ? 'Save Changes' : 'Upload Paper'}
                    </button>
                    {paperEditMode && (
                      <button
                        type="button"
                        onClick={() => {
                          setPaperEditMode(false);
                          setPaperForm({
                            id: 0,
                            title: '',
                            faculty: '',
                            department: '',
                            academicYear: '',
                            semester: '',
                            isLocked: false
                          });
                        }}
                        className="py-2.5 px-4 bg-slate-900 hover:bg-slate-800 rounded-xl text-xs font-semibold transition-all border border-slate-850"
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                </form>
              </div>
            </div>

            {/* Papers List */}
            <div className="lg:col-span-2 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-bold text-slate-200">Catalogued Papers</h2>
                <span className="text-xs text-slate-400 bg-slate-900 border border-slate-800 px-3 py-1 rounded-full font-mono">
                  {searchQuery ? `${filteredPapers.length} of ${papers.length}` : papers.length} Papers Listed
                </span>
              </div>

              {/* Search Facility */}
              <div className="relative w-full">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-500">
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-4 h-4">
                    <path strokeLinecap="round" strokeLinejoin="round" d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.637 10.637Z" />
                  </svg>
                </div>
                <input
                  type="text"
                  placeholder="Search papers by title, faculty, department, year or semester..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-slate-950/80 border border-slate-850 rounded-xl pl-10 pr-4 py-2.5 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-slate-700 transition-all shadow-inner"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-500 hover:text-slate-350 font-bold"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-4 h-4">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
                    </svg>
                  </button>
                )}
              </div>

              <div className="bg-slate-900/10 border border-slate-900 rounded-2xl overflow-hidden shadow-xl">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm border-collapse">
                    <thead>
                      <tr className="bg-slate-950/80 border-b border-slate-900 text-slate-400 text-xs font-bold uppercase tracking-wider">
                        <th className="py-4 px-6">Title / Details</th>
                        <th className="py-4 px-6">Academic Period</th>
                        <th className="py-4 px-6">Status</th>
                        <th className="py-4 px-6 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-900/60">
                      {filteredPapers.length === 0 ? (
                        <tr>
                          <td colSpan={4} className="py-12 text-center text-slate-500">
                            {papers.length === 0 
                              ? "No past papers catalogued yet. Use the form to upload." 
                              : "No papers match your search query."}
                          </td>
                        </tr>
                      ) : (
                        filteredPapers.map((paper) => (
                          <tr key={paper.id} className="hover:bg-slate-900/20 transition-all">
                            <td className="py-4 px-6">
                              <p className="font-semibold text-white line-clamp-1">{paper.title}</p>
                              <span className="text-[10px] text-slate-400 block mt-0.5">
                                {paper.faculty} | {paper.department}
                              </span>
                            </td>
                            <td className="py-4 px-6 font-mono text-xs">
                              <p className="text-slate-300">{paper.academic_year}</p>
                              <span className="text-[10px] text-slate-400 block">{paper.semester}</span>
                            </td>
                            <td className="py-4 px-6">
                              {paper.is_locked ? (
                                <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-rose-400 bg-rose-950/20 border border-rose-500/20 px-2.5 py-0.5 rounded-full font-mono">
                                  Locked
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-emerald-400 bg-emerald-950/20 border border-emerald-500/20 px-2.5 py-0.5 rounded-full font-mono">
                                  Unlocked
                                </span>
                              )}
                            </td>
                            <td className="py-4 px-6 text-right">
                              <div className="inline-flex items-center gap-2">
                                <button
                                  onClick={() => handleTogglePaperLock(paper)}
                                  className={`p-1.5 rounded-lg border transition-all text-xs font-semibold ${
                                    paper.is_locked
                                      ? 'border-emerald-500/20 bg-emerald-950/15 hover:bg-emerald-500/20 text-emerald-400'
                                      : 'border-rose-500/20 bg-rose-950/15 hover:bg-rose-500/20 text-rose-400'
                                  }`}
                                  title={paper.is_locked ? 'Unlock for downloads' : 'Lock downloads'}
                                >
                                  {paper.is_locked ? 'Unlock' : 'Lock'}
                                </button>
                                <button
                                  onClick={() => {
                                    setPaperEditMode(true);
                                    setPaperForm({
                                      id: paper.id,
                                      title: paper.title,
                                      faculty: paper.faculty,
                                      department: paper.department,
                                      academicYear: paper.academic_year,
                                      semester: paper.semester,
                                      isLocked: paper.is_locked
                                    });
                                  }}
                                  className="p-1.5 rounded-lg border border-slate-800 hover:border-indigo-500/30 text-slate-400 hover:text-indigo-400 hover:bg-slate-900 transition-all text-xs"
                                  title="Edit details"
                                >
                                  Edit
                                </button>
                                <button
                                  onClick={() => handleDeletePaper(paper.id)}
                                  className="p-1.5 rounded-lg border border-slate-800 hover:border-rose-500/30 text-slate-400 hover:text-rose-450 hover:bg-slate-900 transition-all text-xs"
                                  title="Delete"
                                >
                                  Delete
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* --- STUDENTS TAB --- */}
        {activeTab === 'students' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Student Create/Edit Form */}
            <div className="lg:col-span-1">
              <div className="bg-slate-900/40 border border-slate-900 rounded-2xl p-6 backdrop-blur-sm sticky top-24">
                <h2 className="text-xl font-bold text-white mb-6">
                  {studentEditMode ? 'Edit Student Profile' : 'Register New Student'}
                </h2>

                {studentError && (
                  <div className="mb-4 p-3 rounded-lg bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs">
                    {studentError}
                  </div>
                )}
                {studentSuccess && (
                  <div className="mb-4 p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 text-xs">
                    {studentSuccess}
                  </div>
                )}

                <form onSubmit={handleStudentSubmit} className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Student Name</label>
                    <input
                      type="text"
                      required
                      value={studentForm.name}
                      onChange={(e) => setStudentForm({ ...studentForm, name: e.target.value })}
                      placeholder="e.g. John Doe"
                      className="w-full bg-slate-950 border border-slate-850 rounded-xl px-4 py-2.5 text-sm text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Email Address</label>
                    <input
                      type="email"
                      required
                      value={studentForm.email}
                      onChange={(e) => setStudentForm({ ...studentForm, email: e.target.value })}
                      placeholder="johndoe@library.com"
                      className="w-full bg-slate-950 border border-slate-850 rounded-xl px-4 py-2.5 text-sm text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Student Registration Number</label>
                    <input
                      type="text"
                      required
                      value={studentForm.registrationNumber}
                      onChange={(e) => setStudentForm({ ...studentForm, registrationNumber: e.target.value })}
                      placeholder="e.g. 234001"
                      className="w-full bg-slate-950 border border-slate-850 rounded-xl px-4 py-2.5 text-sm text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                      {studentEditMode ? 'New Password (Leave blank to keep current)' : 'Temporary Password'}
                    </label>
                    <input
                      type="password"
                      required={!studentEditMode}
                      value={studentForm.password}
                      onChange={(e) => setStudentForm({ ...studentForm, password: e.target.value })}
                      placeholder={studentEditMode ? "•••••••• (optional)" : "••••••••"}
                      className="w-full bg-slate-950 border border-slate-850 rounded-xl px-4 py-2.5 text-sm text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                    />
                  </div>

                  <div className="flex gap-2 pt-2">
                    <button
                      type="submit"
                      className="flex-1 py-2.5 bg-indigo-600 hover:bg-indigo-550 rounded-xl text-xs font-semibold transition-all shadow-md shadow-indigo-600/10 hover:shadow-indigo-500/20"
                    >
                      {studentEditMode ? 'Update Student' : 'Register'}
                    </button>
                    {studentEditMode && (
                      <button
                        type="button"
                        onClick={() => {
                          setStudentEditMode(false);
                          setStudentForm({ id: 0, name: '', email: '', registrationNumber: '', password: '' });
                        }}
                        className="py-2.5 px-4 bg-slate-900 hover:bg-slate-800 rounded-xl text-xs font-semibold transition-all border border-slate-850"
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                </form>
              </div>
            </div>

            {/* Students List */}
            <div className="lg:col-span-2 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-bold text-slate-200">Registered Students</h2>
                <span className="text-xs text-slate-400 bg-slate-900 border border-slate-800 px-3 py-1 rounded-full font-mono">
                  {students.length} Students Total
                </span>
              </div>

              <div className="bg-slate-900/10 border border-slate-900 rounded-2xl overflow-hidden shadow-xl">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm border-collapse">
                    <thead>
                      <tr className="bg-slate-950/80 border-b border-slate-900 text-slate-400 text-xs font-bold uppercase tracking-wider">
                        <th className="py-4 px-6">Name / Email</th>
                        <th className="py-4 px-6">Status</th>
                        <th className="py-4 px-6">Registration Date</th>
                        <th className="py-4 px-6 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-900/60">
                      {students.length === 0 ? (
                        <tr>
                          <td colSpan={4} className="py-12 text-center text-slate-500">
                            No student accounts registered yet.
                          </td>
                        </tr>
                      ) : (
                        students.map((student) => (
                          <tr key={student.id} className="hover:bg-slate-900/20 transition-all">
                            <td className="py-4 px-6">
                              <p className="font-semibold text-white">{student.name}</p>
                              <span className="text-xs text-indigo-400 font-mono block">Reg: {student.registration_number || 'N/A'}</span>
                              <span className="text-xs text-slate-400 font-mono">{student.email}</span>
                            </td>
                            <td className="py-4 px-6">
                              <button
                                onClick={() => handleToggleStudentStatus(student)}
                                className={`inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider border px-2.5 py-0.5 rounded-full font-mono transition-all hover:scale-105 active:scale-95 ${
                                  student.status === 'active'
                                    ? 'text-emerald-400 bg-emerald-950/20 border-emerald-500/20 hover:bg-emerald-500/20 hover:text-emerald-300'
                                    : 'text-rose-400 bg-rose-950/20 border-rose-500/20 hover:bg-rose-500/20 hover:text-rose-300'
                                }`}
                                title="Click to toggle account restriction status"
                              >
                                {student.status}
                              </button>
                            </td>
                            <td className="py-4 px-6 text-xs text-slate-400 font-mono">
                              {new Date(student.created_at).toLocaleDateString()}
                            </td>
                            <td className="py-4 px-6 text-right">
                              <div className="inline-flex items-center gap-2">
                                <button
                                  onClick={() => {
                                    setStudentEditMode(true);
                                    setStudentForm({
                                      id: student.id,
                                      name: student.name,
                                      email: student.email,
                                      registrationNumber: student.registration_number || '',
                                      password: ''
                                    });
                                  }}
                                  className="p-1.5 rounded-lg border border-slate-800 hover:border-indigo-500/30 text-slate-400 hover:text-indigo-400 hover:bg-slate-900 transition-all text-xs"
                                  title="Edit details"
                                >
                                  Edit
                                </button>
                                <button
                                  onClick={() => handleDeleteStudent(student.id)}
                                  className="p-1.5 rounded-lg border border-slate-800 hover:border-rose-500/30 text-slate-400 hover:text-rose-450 hover:bg-slate-900 transition-all text-xs"
                                  title="Delete Account"
                                >
                                  Delete
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* --- REPORTS TAB --- */}
        {activeTab === 'reports' && (
          <div className="space-y-8 animate-fadeIn">
            {/* Filter Options */}
            <div className="bg-slate-900/40 border border-slate-900 rounded-2xl p-6 backdrop-blur-sm">
              <h2 className="text-xl font-bold text-white mb-6">Generate Past Paper Access Report</h2>
              
              <form onSubmit={handleGenerateReport} className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Start Date</label>
                  <input
                    type="date"
                    required
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-850 rounded-xl px-4 py-2.5 text-sm text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">End Date</label>
                  <input
                    type="date"
                    required
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-850 rounded-xl px-4 py-2.5 text-sm text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Activity Type</label>
                  <select
                    value={actionType}
                    onChange={(e) => setActionType(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-850 rounded-xl px-4 py-2.5 text-sm text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                  >
                    <option value="all">All Actions</option>
                    <option value="login">Logins</option>
                    <option value="download">Downloads</option>
                    <option value="upload">Uploads</option>
                    <option value="restrict_student">Student Restrictions</option>
                  </select>
                </div>

                <button
                  type="submit"
                  disabled={reportsLoading}
                  className="w-full py-3 px-4 bg-indigo-600 hover:bg-indigo-550 disabled:bg-indigo-700 text-white rounded-xl font-semibold text-xs transition-colors shadow-lg hover:shadow-indigo-500/10 flex items-center justify-center gap-2"
                >
                  {reportsLoading ? 'Querying...' : 'Generate Report'}
                </button>
              </form>
            </div>

            {/* Statistics Summary Cards */}
            {stats && (
              <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                <div className="bg-slate-900/20 border border-slate-900 rounded-xl p-4">
                  <p className="text-slate-400 text-xs font-semibold uppercase tracking-wider">Total Records</p>
                  <p className="text-2xl font-extrabold text-white mt-2 font-mono">{stats.totalLogs}</p>
                </div>
                <div className="bg-slate-900/20 border border-slate-900 rounded-xl p-4">
                  <p className="text-slate-400 text-xs font-semibold uppercase tracking-wider">Student Logins</p>
                  <p className="text-2xl font-extrabold text-indigo-400 mt-2 font-mono">{stats.logins}</p>
                </div>
                <div className="bg-slate-900/20 border border-slate-900 rounded-xl p-4">
                  <p className="text-slate-400 text-xs font-semibold uppercase tracking-wider">PDF Downloads</p>
                  <p className="text-2xl font-extrabold text-emerald-400 mt-2 font-mono">{stats.downloads}</p>
                </div>
                <div className="bg-slate-900/20 border border-slate-900 rounded-xl p-4">
                  <p className="text-slate-400 text-xs font-semibold uppercase tracking-wider">PDF Uploads</p>
                  <p className="text-2xl font-extrabold text-purple-400 mt-2 font-mono">{stats.uploads}</p>
                </div>
                <div className="bg-slate-900/20 border border-slate-900 rounded-xl p-4">
                  <p className="text-slate-400 text-xs font-semibold uppercase tracking-wider">Account Blocks</p>
                  <p className="text-2xl font-extrabold text-rose-450 mt-2 font-mono">{stats.restrictions}</p>
                </div>
              </div>
            )}

            {/* Activity Table */}
            <div className="bg-slate-900/10 border border-slate-900 rounded-2xl overflow-hidden shadow-xl">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm border-collapse">
                  <thead>
                    <tr className="bg-slate-950/80 border-b border-slate-900 text-slate-400 text-xs font-bold uppercase tracking-wider">
                      <th className="py-4 px-6">Timestamp</th>
                      <th className="py-4 px-6">Actor Name / Email</th>
                      <th className="py-4 px-6">Action</th>
                      <th className="py-4 px-6">Target Object</th>
                      <th className="py-4 px-6 font-mono text-xs">IP Address</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-900/60 font-mono text-xs">
                    {logs.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="py-12 text-center text-slate-500 font-sans text-sm">
                          {reportsLoading ? 'Querying records...' : 'Specify a date range and click generate.'}
                        </td>
                      </tr>
                    ) : (
                      logs.map((log) => (
                        <tr key={log.id} className="hover:bg-slate-900/20 transition-all text-slate-350">
                          <td className="py-4 px-6 text-slate-400">
                            {new Date(log.timestamp).toLocaleString()}
                          </td>
                          <td className="py-4 px-6 font-sans">
                            <p className="font-semibold text-slate-200">{log.user_name}</p>
                            <span className="text-xs text-slate-400 font-mono">{log.user_email}</span>
                          </td>
                          <td className="py-4 px-6">
                            <span className={`inline-block px-2.5 py-0.5 rounded font-bold text-[10px] uppercase tracking-wider ${
                              log.action_type === 'download'
                                ? 'bg-emerald-950/20 text-emerald-450 border border-emerald-500/10'
                                : log.action_type === 'login'
                                ? 'bg-indigo-950/20 text-indigo-400 border border-indigo-500/10'
                                : log.action_type === 'upload'
                                ? 'bg-purple-950/20 text-purple-400 border border-purple-500/10'
                                : 'bg-rose-950/20 text-rose-400 border border-rose-500/10'
                            }`}>
                              {log.action_type.replace('_', ' ')}
                            </span>
                          </td>
                          <td className="py-4 px-6 font-sans text-slate-200 line-clamp-1 max-w-xs mt-3.5">
                            {log.target_name || '-'}
                          </td>
                          <td className="py-4 px-6 text-slate-450">
                            {log.ip_address}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
