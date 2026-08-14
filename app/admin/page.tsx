'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';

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

export default function AdminPage() {
  const [sessionUser, setSessionUser] = useState<any>(null);
  const [activeTab, setActiveTab] = useState<'users' | 'papers' | 'reports'>('users');
  const [loading, setLoading] = useState(true);

  // --- Users State ---
  const [users, setUsers] = useState<User[]>([]);
  const [userForm, setUserForm] = useState({ id: 0, name: '', email: '', registrationNumber: '', password: '', role: 'student' as any, status: 'active' });
  const [userEditMode, setUserEditMode] = useState(false);
  const [userError, setUserError] = useState('');
  const [userSuccess, setUserSuccess] = useState('');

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

  // Load session & initial records
  useEffect(() => {
    fetch('/api/auth/me')
      .then((res) => {
        if (!res.ok) throw new Error('Unauthorized');
        return res.json();
      })
      .then((data) => {
        if (data.user.role !== 'admin') {
          router.push(data.user.role === 'operator' ? '/operator' : '/student');
          return;
        }
        setSessionUser(data.user);
        setLoading(false);
        fetchUsers();
        fetchPapers();
      })
      .catch(() => {
        router.push('/login');
      });
  }, [router]);

  // --- Users CRUD Actions ---
  const fetchUsers = async () => {
    try {
      const res = await fetch('/api/users');
      const data = await res.json();
      setUsers(data.users || []);
    } catch (err) {
      console.error(err);
    }
  };

  const handleUserSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setUserError('');
    setUserSuccess('');

    try {
      const method = userEditMode ? 'PUT' : 'POST';
      const body = userEditMode
        ? { id: userForm.id, name: userForm.name, email: userForm.email, registrationNumber: userForm.registrationNumber, role: userForm.role, status: userForm.status, password: userForm.password }
        : { name: userForm.name, email: userForm.email, registrationNumber: userForm.registrationNumber, password: userForm.password, role: userForm.role };

      const res = await fetch('/api/users', {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Operation failed');

      setUserSuccess(userEditMode ? 'User profile updated!' : 'New user created successfully!');
      setUserForm({ id: 0, name: '', email: '', registrationNumber: '', password: '', role: 'student', status: 'active' });
      setUserEditMode(false);
      fetchUsers();
    } catch (err: any) {
      setUserError(err.message);
    }
  };

  const handleToggleUserStatus = async (target: User) => {
    if (target.id === sessionUser.id) {
      alert("You cannot deactivate your own admin account.");
      return;
    }
    try {
      const newStatus = target.status === 'active' ? 'restricted' : 'active';
      const res = await fetch('/api/users', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: target.id,
          name: target.name,
          email: target.email,
          role: target.role,
          status: newStatus
        }),
      });

      if (!res.ok) throw new Error('Failed to change user status');
      fetchUsers();
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleDeleteUser = async (userId: number) => {
    if (userId === sessionUser.id) {
      alert("You cannot delete your own admin account.");
      return;
    }
    if (!confirm('Are you sure you want to delete this user account permanently?')) return;
    try {
      const res = await fetch(`/api/users?id=${userId}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Failed to delete user');
      fetchUsers();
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
        if (!res.ok) throw new Error(data.error || 'Failed to update paper metadata');

        setPaperSuccess('Paper metadata modified successfully.');
      } else {
        if (!selectedFile) throw new Error('PDF file is required.');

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

        setPaperSuccess('Paper registered and uploaded.');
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

      if (!res.ok) throw new Error('Failed to update lock status');
      fetchPapers();
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleDeletePaper = async (paperId: number) => {
    if (!confirm('Permanently delete past paper?')) return;
    try {
      const res = await fetch(`/api/papers/${paperId}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Deletion failed');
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
      alert('Error querying activity log records.');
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
          <span className="font-semibold text-sm">Loading administrator panel...</span>
        </div>
      </div>
    );
  }

  const activeUploadFaculty = TAXONOMY.faculties.find((f) => f.name === paperForm.faculty);
  const departmentsForUpload = activeUploadFaculty ? activeUploadFaculty.departments : [];

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 pb-16">
      {/* Navbar */}
      <nav className="border-b border-slate-900 bg-slate-950/80 sticky top-0 z-30 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-indigo-500/10 border border-indigo-500/30 flex items-center justify-center text-indigo-400">
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 6h9.75M10.5 6a1.5 1.5 0 1 1-3 0m3 0a1.5 1.5 0 1 0-3 0M3.75 6H7.5m3 12h9.75m-9.75 0a1.5 1.5 0 0 1-3 0m3 0a1.5 1.5 0 0 0-3 0m-3.75 0H7.5m9-6h3.75m-3.75 0a1.5 1.5 0 0 1-3 0m3 0a1.5 1.5 0 0 0-3 0m-9.75 0h9.75" />
                </svg>
              </div>
              <span className="font-extrabold text-lg tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-white to-slate-400">
                Admin Console
              </span>
              <span className="text-xs bg-indigo-950/20 text-indigo-400 border border-indigo-550/20 rounded px-2 py-0.5 ml-2 font-mono">
                SYSTEM ADMINISTRATOR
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
            onClick={() => setActiveTab('users')}
            className={`py-3 px-6 text-sm font-semibold border-b-2 transition-all ${
              activeTab === 'users'
                ? 'border-indigo-500 text-white bg-indigo-500/5'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            } rounded-t-xl`}
          >
            Manage Accounts (CRUD)
          </button>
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
            onClick={() => setActiveTab('reports')}
            className={`py-3 px-6 text-sm font-semibold border-b-2 transition-all ${
              activeTab === 'reports'
                ? 'border-indigo-500 text-white bg-indigo-500/5'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            } rounded-t-xl`}
          >
            Access & Logs Reports
          </button>
        </div>

        {/* --- USERS TAB --- */}
        {activeTab === 'users' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Create/Edit User Form */}
            <div className="lg:col-span-1">
              <div className="bg-slate-900/40 border border-slate-900 rounded-2xl p-6 backdrop-blur-sm sticky top-24">
                <h2 className="text-xl font-bold text-white mb-6">
                  {userEditMode ? 'Modify User Profile' : 'Register System Account'}
                </h2>

                {userError && (
                  <div className="mb-4 p-3 rounded-lg bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs">
                    {userError}
                  </div>
                )}
                {userSuccess && (
                  <div className="mb-4 p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 text-xs">
                    {userSuccess}
                  </div>
                )}

                <form onSubmit={handleUserSubmit} className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Full Name</label>
                    <input
                      type="text"
                      required
                      value={userForm.name}
                      onChange={(e) => setUserForm({ ...userForm, name: e.target.value })}
                      placeholder="e.g. Alice Smith"
                      className="w-full bg-slate-950 border border-slate-850 rounded-xl px-4 py-2.5 text-sm text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Email Address</label>
                    <input
                      type="email"
                      required
                      value={userForm.email}
                      onChange={(e) => setUserForm({ ...userForm, email: e.target.value })}
                      placeholder="alice@library.com"
                      className="w-full bg-slate-950 border border-slate-850 rounded-xl px-4 py-2.5 text-sm text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                      {userEditMode ? 'New Password (Leave blank to keep current)' : 'Security Password'}
                    </label>
                    <input
                      type="password"
                      required={!userEditMode}
                      value={userForm.password}
                      onChange={(e) => setUserForm({ ...userForm, password: e.target.value })}
                      placeholder={userEditMode ? "•••••••• (optional)" : "••••••••"}
                      className="w-full bg-slate-950 border border-slate-850 rounded-xl px-4 py-2.5 text-sm text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">System Authorization Role</label>
                    <select
                      value={userForm.role}
                      onChange={(e) => setUserForm({ ...userForm, role: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-850 rounded-xl px-4 py-2.5 text-sm text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                    >
                      <option value="student">Student (Reader)</option>
                      <option value="operator">Operator (Staff)</option>
                      <option value="admin">Administrator (Full Control)</option>
                    </select>
                  </div>

                  {userForm.role === 'student' && (
                    <div>
                      <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Student Registration Number</label>
                      <input
                        type="text"
                        required
                        value={userForm.registrationNumber}
                        onChange={(e) => setUserForm({ ...userForm, registrationNumber: e.target.value })}
                        placeholder="e.g. 234001"
                        className="w-full bg-slate-950 border border-slate-850 rounded-xl px-4 py-2.5 text-sm text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                      />
                    </div>
                  )}

                  <div className="flex gap-2 pt-2">
                    <button
                      type="submit"
                      className="flex-1 py-2.5 bg-indigo-600 hover:bg-indigo-550 rounded-xl text-xs font-semibold transition-all shadow-md shadow-indigo-600/10 hover:shadow-indigo-500/20"
                    >
                      {userEditMode ? 'Update Account' : 'Register Account'}
                    </button>
                    {userEditMode && (
                      <button
                        type="button"
                        onClick={() => {
                          setUserEditMode(false);
                          setUserForm({ id: 0, name: '', email: '', registrationNumber: '', password: '', role: 'student', status: 'active' });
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

            {/* Users List */}
            <div className="lg:col-span-2 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-bold text-slate-200">Registered System Accounts</h2>
                <span className="text-xs text-slate-400 bg-slate-900 border border-slate-800 px-3 py-1 rounded-full font-mono">
                  {users.length} Accounts Active
                </span>
              </div>

              <div className="bg-slate-900/10 border border-slate-900 rounded-2xl overflow-hidden shadow-xl">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm border-collapse">
                    <thead>
                      <tr className="bg-slate-950/80 border-b border-slate-900 text-slate-400 text-xs font-bold uppercase tracking-wider">
                        <th className="py-4 px-6">User / Credentials</th>
                        <th className="py-4 px-6">Role</th>
                        <th className="py-4 px-6">Account Status</th>
                        <th className="py-4 px-6 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-900/60">
                      {users.map((targetUser) => (
                        <tr key={targetUser.id} className="hover:bg-slate-900/20 transition-all">
                          <td className="py-4 px-6">
                            <p className="font-semibold text-white">{targetUser.name}</p>
                            {targetUser.registration_number && (
                              <span className="text-xs text-indigo-400 font-mono block">Reg: {targetUser.registration_number}</span>
                            )}
                            <span className="text-xs text-slate-450 font-mono">{targetUser.email}</span>
                          </td>
                          <td className="py-4 px-6">
                            <span className={`px-2.5 py-0.5 rounded text-[10px] uppercase font-bold tracking-wider font-mono ${
                              targetUser.role === 'admin'
                                ? 'text-indigo-400 bg-indigo-950/30 border border-indigo-500/20'
                                : targetUser.role === 'operator'
                                ? 'text-purple-400 bg-purple-950/30 border border-purple-500/20'
                                : 'text-slate-400 bg-slate-950/30 border border-slate-900'
                            }`}>
                              {targetUser.role}
                            </span>
                          </td>
                          <td className="py-4 px-6">
                            <button
                              onClick={() => handleToggleUserStatus(targetUser)}
                              disabled={targetUser.id === sessionUser.id}
                              className={`inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider border px-2.5 py-0.5 rounded-full font-mono transition-all disabled:opacity-40 disabled:cursor-not-allowed ${
                                targetUser.status === 'active'
                                  ? 'text-emerald-400 bg-emerald-950/20 border-emerald-500/20 hover:bg-emerald-500/20 hover:text-emerald-300'
                                  : 'text-rose-400 bg-rose-950/20 border-rose-500/20 hover:bg-rose-500/20 hover:text-rose-300'
                              }`}
                            >
                              {targetUser.status}
                            </button>
                          </td>
                          <td className="py-4 px-6 text-right">
                            <div className="inline-flex items-center gap-2">
                              <button
                                onClick={() => {
                                  setUserEditMode(true);
                                  setUserForm({
                                    id: targetUser.id,
                                    name: targetUser.name,
                                    email: targetUser.email,
                                    registrationNumber: targetUser.registration_number || '',
                                    password: '',
                                    role: targetUser.role,
                                    status: targetUser.status
                                  });
                                }}
                                className="p-1.5 rounded-lg border border-slate-800 hover:border-indigo-500/30 text-slate-400 hover:text-indigo-400 hover:bg-slate-900 transition-all text-xs"
                              >
                                Edit
                              </button>
                              <button
                                onClick={() => handleDeleteUser(targetUser.id)}
                                disabled={targetUser.id === sessionUser.id}
                                className="p-1.5 rounded-lg border border-slate-800 hover:border-rose-500/30 text-slate-400 hover:text-rose-450 hover:bg-slate-900 transition-all text-xs disabled:opacity-40 disabled:cursor-not-allowed"
                              >
                                Delete
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* --- PAPERS TAB --- */}
        {activeTab === 'papers' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Form */}
            <div className="lg:col-span-1">
              <div className="bg-slate-900/40 border border-slate-900 rounded-2xl p-6 backdrop-blur-sm sticky top-24">
                <h2 className="text-xl font-bold text-white mb-6">
                  {paperEditMode ? 'Modify Paper metadata' : 'Catalogue New Paper'}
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
                      placeholder="e.g. CS101 Exam Paper"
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
                            <div className="absolute left-0 right-0 z-40 mt-2 bg-slate-900 border border-slate-800 rounded-xl shadow-2xl overflow-hidden animate-fadeIn border-t-indigo-500/30 font-mono">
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
                        className="w-full text-xs text-slate-400 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-slate-900 file:text-slate-350 hover:file:bg-slate-800"
                      />
                    </div>
                  )}

                  <div className="flex items-center gap-2 py-2">
                    <input
                      type="checkbox"
                      id="adminIsLocked"
                      checked={paperForm.isLocked}
                      onChange={(e) => setPaperForm({ ...paperForm, isLocked: e.target.checked })}
                      className="w-4 h-4 text-indigo-600 border-slate-850 rounded bg-slate-950"
                    />
                    <label htmlFor="adminIsLocked" className="text-xs font-semibold text-slate-350 cursor-pointer">
                      Lock File (Block downloads)
                    </label>
                  </div>

                  <div className="flex gap-2 pt-2">
                    <button
                      type="submit"
                      className="flex-1 py-2.5 bg-indigo-600 hover:bg-indigo-550 rounded-xl text-xs font-semibold transition-all shadow-md shadow-indigo-600/10 hover:shadow-indigo-500/20"
                    >
                      {paperEditMode ? 'Modify Paper' : 'Upload & Registry'}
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

            {/* List */}
            <div className="lg:col-span-2 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-bold text-slate-200">Catalogued papers</h2>
                <span className="text-xs text-slate-400 bg-slate-900 border border-slate-800 px-3 py-1 rounded-full font-mono">
                  {papers.length} Papers Available
                </span>
              </div>

              <div className="bg-slate-900/10 border border-slate-900 rounded-2xl overflow-hidden shadow-xl">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm border-collapse">
                    <thead>
                      <tr className="bg-slate-950/80 border-b border-slate-900 text-slate-400 text-xs font-bold uppercase tracking-wider">
                        <th className="py-4 px-6">Title / details</th>
                        <th className="py-4 px-6">Academic Period</th>
                        <th className="py-4 px-6">Lock Status</th>
                        <th className="py-4 px-6 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-900/60">
                      {papers.map((paper) => (
                        <tr key={paper.id} className="hover:bg-slate-900/20 transition-all">
                          <td className="py-4 px-6">
                            <p className="font-semibold text-white line-clamp-1">{paper.title}</p>
                            <span className="text-[10px] text-slate-400 block mt-0.5">
                              {paper.faculty} | {paper.department}
                            </span>
                          </td>
                          <td className="py-4 px-6 font-mono text-xs text-slate-350">
                            <p>{paper.academic_year}</p>
                            <span className="text-[10px] text-slate-450 block">{paper.semester}</span>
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
                                    ? 'border-emerald-500/25 bg-emerald-950/15 hover:bg-emerald-500/20 text-emerald-450'
                                    : 'border-rose-500/25 bg-rose-950/15 hover:bg-rose-500/20 text-rose-400'
                                }`}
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
                              >
                                Edit
                              </button>
                              <button
                                onClick={() => handleDeletePaper(paper.id)}
                                className="p-1.5 rounded-lg border border-slate-800 hover:border-rose-500/30 text-slate-400 hover:text-rose-450 hover:bg-slate-900 transition-all text-xs"
                              >
                                Delete
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* --- REPORTS TAB --- */}
        {activeTab === 'reports' && (
          <div className="space-y-8">
            <div className="bg-slate-900/40 border border-slate-900 rounded-2xl p-6 backdrop-blur-sm">
              <h2 className="text-xl font-bold text-white mb-6">Past Paper access reports & audit logs</h2>
              
              <form onSubmit={handleGenerateReport} className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Start Date</label>
                  <input
                    type="date"
                    required
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-850 rounded-xl px-4 py-2.5 text-sm text-slate-205 focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">End Date</label>
                  <input
                    type="date"
                    required
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-850 rounded-xl px-4 py-2.5 text-sm text-slate-205 focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Action Type</label>
                  <select
                    value={actionType}
                    onChange={(e) => setActionType(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-850 rounded-xl px-4 py-2.5 text-sm text-slate-205 focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                  >
                    <option value="all">All Logs</option>
                    <option value="login">Logins</option>
                    <option value="download">Downloads</option>
                    <option value="upload">Uploads</option>
                    <option value="edit_paper">Paper Edits</option>
                    <option value="delete_paper">Paper Deletes</option>
                    <option value="restrict_student">Deactivations</option>
                    <option value="unrestrict_student">Re-activations</option>
                    <option value="create_user">Account Creations</option>
                  </select>
                </div>

                <button
                  type="submit"
                  disabled={reportsLoading}
                  className="w-full py-3 px-4 bg-indigo-600 hover:bg-indigo-550 disabled:bg-indigo-700 text-white rounded-xl font-semibold text-xs transition-colors shadow-lg hover:shadow-indigo-500/10 flex items-center justify-center gap-2"
                >
                  {reportsLoading ? 'Analyzing...' : 'Generate Report'}
                </button>
              </form>
            </div>

            {/* Stats aggregation and visual progress bar representation */}
            {stats && (
              <div className="space-y-6">
                <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                  <div className="bg-slate-900/20 border border-slate-900 rounded-xl p-4">
                    <p className="text-slate-400 text-xs font-semibold uppercase tracking-wider">Total Records</p>
                    <p className="text-2xl font-extrabold text-white mt-2 font-mono">{stats.totalLogs}</p>
                  </div>
                  <div className="bg-slate-900/20 border border-slate-900 rounded-xl p-4">
                    <p className="text-slate-400 text-xs font-semibold uppercase tracking-wider">Logins</p>
                    <p className="text-2xl font-extrabold text-indigo-400 mt-2 font-mono">{stats.logins}</p>
                  </div>
                  <div className="bg-slate-900/20 border border-slate-900 rounded-xl p-4">
                    <p className="text-slate-400 text-xs font-semibold uppercase tracking-wider">Downloads</p>
                    <p className="text-2xl font-extrabold text-emerald-400 mt-2 font-mono">{stats.downloads}</p>
                  </div>
                  <div className="bg-slate-900/20 border border-slate-900 rounded-xl p-4">
                    <p className="text-slate-400 text-xs font-semibold uppercase tracking-wider">Uploads</p>
                    <p className="text-2xl font-extrabold text-purple-400 mt-2 font-mono">{stats.uploads}</p>
                  </div>
                  <div className="bg-slate-900/20 border border-slate-900 rounded-xl p-4">
                    <p className="text-slate-400 text-xs font-semibold uppercase tracking-wider">Restrictions</p>
                    <p className="text-2xl font-extrabold text-rose-400 mt-2 font-mono">{stats.restrictions}</p>
                  </div>
                </div>

                {/* Visual indicator blocks using pure CSS/SVG */}
                <div className="bg-slate-900/30 border border-slate-900 rounded-2xl p-6">
                  <h3 className="text-sm font-semibold text-slate-350 mb-4 uppercase tracking-wider">Activity Distribution</h3>
                  <div className="space-y-4">
                    <div>
                      <div className="flex justify-between text-xs mb-1 font-semibold">
                        <span className="text-indigo-400">Logins</span>
                        <span>{stats.logins} ({stats.totalLogs > 0 ? Math.round((stats.logins / stats.totalLogs) * 100) : 0}%)</span>
                      </div>
                      <div className="w-full bg-slate-950 h-2 rounded-full overflow-hidden">
                        <div className="bg-indigo-500 h-full" style={{ width: `${stats.totalLogs > 0 ? (stats.logins / stats.totalLogs) * 100 : 0}%` }}></div>
                      </div>
                    </div>
                    <div>
                      <div className="flex justify-between text-xs mb-1 font-semibold">
                        <span className="text-emerald-400">Downloads</span>
                        <span>{stats.downloads} ({stats.totalLogs > 0 ? Math.round((stats.downloads / stats.totalLogs) * 100) : 0}%)</span>
                      </div>
                      <div className="w-full bg-slate-950 h-2 rounded-full overflow-hidden">
                        <div className="bg-emerald-500 h-full" style={{ width: `${stats.totalLogs > 0 ? (stats.downloads / stats.totalLogs) * 100 : 0}%` }}></div>
                      </div>
                    </div>
                    <div>
                      <div className="flex justify-between text-xs mb-1 font-semibold">
                        <span className="text-purple-400">Uploads</span>
                        <span>{stats.uploads} ({stats.totalLogs > 0 ? Math.round((stats.uploads / stats.totalLogs) * 100) : 0}%)</span>
                      </div>
                      <div className="w-full bg-slate-950 h-2 rounded-full overflow-hidden">
                        <div className="bg-purple-500 h-full" style={{ width: `${stats.totalLogs > 0 ? (stats.uploads / stats.totalLogs) * 100 : 0}%` }}></div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* List */}
            <div className="bg-slate-900/10 border border-slate-900 rounded-2xl overflow-hidden shadow-xl">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm border-collapse">
                  <thead>
                    <tr className="bg-slate-950/80 border-b border-slate-900 text-slate-400 text-xs font-bold uppercase tracking-wider">
                      <th className="py-4 px-6">Timestamp</th>
                      <th className="py-4 px-6">User / Actor</th>
                      <th className="py-4 px-6">Action type</th>
                      <th className="py-4 px-6">Target Object</th>
                      <th className="py-4 px-6 font-mono text-xs">IP Address</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-900/60 font-mono text-xs text-slate-350">
                    {logs.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="py-12 text-center text-slate-500 font-sans text-sm">
                          Specify date ranges and press Generate Report to view.
                        </td>
                      </tr>
                    ) : (
                      logs.map((log) => (
                        <tr key={log.id} className="hover:bg-slate-900/20 transition-all">
                          <td className="py-4 px-6 text-slate-400">
                            {new Date(log.timestamp).toLocaleString()}
                          </td>
                          <td className="py-4 px-6 font-sans">
                            <p className="font-semibold text-slate-200">{log.user_name}</p>
                            <span className="text-xs text-slate-450 font-mono">{log.user_email}</span>
                          </td>
                          <td className="py-4 px-6">
                            <span className={`inline-block px-2.5 py-0.5 rounded font-bold text-[10px] uppercase tracking-wider ${
                              log.action_type === 'download'
                                ? 'bg-emerald-950/20 text-emerald-400 border border-emerald-500/10'
                                : log.action_type === 'login'
                                ? 'bg-indigo-950/20 text-indigo-400 border border-indigo-500/10'
                                : log.action_type === 'upload'
                                ? 'bg-purple-950/20 text-purple-400 border border-purple-500/10'
                                : 'bg-rose-950/20 text-rose-400 border border-rose-500/10'
                            }`}>
                              {(log.action_type || '').replace('_', ' ')}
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
