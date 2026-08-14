import fs from 'fs';
import path from 'path';

// Define DB structures
interface User {
  id: number;
  name: string;
  email: string;
  password_hash: string;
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
  file_path: string;
  is_locked: boolean;
  uploaded_by: number;
  uploaded_at: string;
}

interface ActivityLog {
  id: number;
  user_id: number | null;
  action_type: string;
  target_id: number | null;
  ip_address: string | null;
  timestamp: string;
}

const STORAGE_DIR = path.join(process.cwd(), 'storage');
const DB_FILE = path.join(STORAGE_DIR, 'db_mock.json');

// Ensure storage directory exists
if (!fs.existsSync(STORAGE_DIR)) {
  fs.mkdirSync(STORAGE_DIR, { recursive: true });
}

// Initial mock data
const INITIAL_DATA = {
  users: [
    {
      id: 1,
      name: 'Library Admin',
      email: 'admin@library.com',
      // password is "admin123"
      password_hash: 'f0c055ee1e7c52d0a0b1717804473852:61a9ce97c41e5512ab4f6a74bd1884c8e407965094964fe2045fccb818ea7850756277822094726c2c3f1681baa43f2614361343a00dc2b6855508957bfacece',
      role: 'admin',
      status: 'active',
      created_at: new Date().toISOString()
    },
    {
      id: 2,
      name: 'Staff Operator',
      email: 'operator@library.com',
      // password is "operator123"
      password_hash: 'f0c055ee1e7c52d0a0b1717804473852:a046e5bd0b77fd6a5a072d580fbd7e1bcbd6ba618e934fed67f2d38b432c793723b902267ac1cd5c8b7f4c6d670bf90160c980415a775a7cf935d73146134605',
      role: 'operator',
      status: 'active',
      created_at: new Date().toISOString()
    },
    {
      id: 3,
      name: 'John Student',
      email: 'student@library.com',
      // password is "student123"
      password_hash: 'f0c055ee1e7c52d0a0b1717804473852:4e7cbda3639f5d6d83f527e3965a943a6ec039a14c2021d9325042bccb7dd53d1caa2b45b8a7b3a88f89a5762971e59ab339e1c09215329bde2c1f57a84b178a',
      role: 'student',
      status: 'active',
      created_at: new Date().toISOString()
    }
  ] as User[],
  papers: [
    {
      id: 1,
      title: 'CS101 Introduction to Programming - Final Exam',
      faculty: 'Faculty of Science & Technology',
      department: 'Computer Science',
      academic_year: '2024/2025',
      semester: 'Semester 1',
      file_path: '/storage/papers/cs101_final_2024.pdf',
      is_locked: false,
      uploaded_by: 2,
      uploaded_at: new Date().toISOString()
    },
    {
      id: 2,
      title: 'MATH203 Calculus II - Midterm',
      faculty: 'Faculty of Science & Technology',
      department: 'Mathematics',
      academic_year: '2024/2025',
      semester: 'Semester 1',
      file_path: '/storage/papers/math203_midterm_2024.pdf',
      is_locked: true,
      uploaded_by: 2,
      uploaded_at: new Date().toISOString()
    }
  ] as Paper[],
  activity_logs: [] as ActivityLog[]
};

function readDb() {
  if (!fs.existsSync(DB_FILE)) {
    fs.writeFileSync(DB_FILE, JSON.stringify(INITIAL_DATA, null, 2), 'utf-8');
    return INITIAL_DATA;
  }
  try {
    const data = fs.readFileSync(DB_FILE, 'utf-8');
    return JSON.parse(data);
  } catch (e) {
    return INITIAL_DATA;
  }
}

function writeDb(data: any) {
  fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), 'utf-8');
}

export function mockQuery(sql: string, params: any[] = []): any {
  const db = readDb();
  const normalizedSql = sql.replace(/\s+/g, ' ').trim();

  // --- 1. USERS TABLE READ QUERIES ---
  if (normalizedSql.includes('FROM users') && normalizedSql.startsWith('SELECT')) {
    // A. Filter by email and ID conflict: WHERE email = ? AND id != ?
    if (normalizedSql.match(/where email = \? AND id != \?/i)) {
      const [email, id] = params;
      const user = db.users.find((u: any) => u.email.toLowerCase() === email.toLowerCase() && u.id !== parseInt(id));
      return user ? [user] : [];
    }

    // B. Filter by email: WHERE email = ?
    if (normalizedSql.match(/where email = \?/i)) {
      const email = params[0];
      const user = db.users.find((u: any) => u.email.toLowerCase() === email.toLowerCase());
      return user ? [user] : [];
    }

    // C. Filter by id: WHERE id = ?
    if (normalizedSql.match(/where id = \?/i)) {
      const id = parseInt(params[0]);
      const user = db.users.find((u: any) => u.id === id);
      return user ? [user] : [];
    }

    // D. Filter by role: WHERE role = 'student'
    if (normalizedSql.includes("role = 'student'") || normalizedSql.includes("role = ?")) {
      // If role parameter is passed or hardcoded
      const roleVal = normalizedSql.includes("role = ?") ? params[0] : 'student';
      return db.users.filter((u: any) => u.role === roleVal);
    }

    // E. Default: Return all users
    return db.users;
  }

  // --- 2. PAPERS TABLE READ QUERIES ---
  if (normalizedSql.includes('FROM papers') && normalizedSql.startsWith('SELECT')) {
    let results = [...db.papers];

    // A. Filter by id: WHERE id = ?
    if (normalizedSql.match(/where id = \?/i)) {
      const id = parseInt(params[0]);
      const paper = db.papers.find((p: any) => p.id === id);
      return paper ? [paper] : [];
    }

    // B. Dynamic filter matching (ignoring specific SELECT columns)
    if (params.length > 0) {
      let paramIdx = 0;
      if (normalizedSql.includes('faculty = ?')) {
        const val = params[paramIdx++];
        if (val) results = results.filter((p: any) => p.faculty === val);
      }
      if (normalizedSql.includes('department = ?')) {
        const val = params[paramIdx++];
        if (val) results = results.filter((p: any) => p.department === val);
      }
      if (normalizedSql.includes('academic_year = ?')) {
        const val = params[paramIdx++];
        if (val) results = results.filter((p: any) => p.academic_year === val);
      }
      if (normalizedSql.includes('semester = ?')) {
        const val = params[paramIdx++];
        if (val) results = results.filter((p: any) => p.semester === val);
      }
      if (normalizedSql.includes('title LIKE ?')) {
        const val = params[paramIdx++];
        if (val) {
          const search = val.replace(/%/g, '').toLowerCase();
          results = results.filter((p: any) => p.title.toLowerCase().includes(search));
        }
      }
    }
    return results;
  }

  // 4. INSERT INTO users
  if (normalizedSql.match(/INSERT INTO users/i)) {
    // (name, email, password_hash, role, status)
    const [name, email, passwordHash, role, status] = params;
    const newId = db.users.length > 0 ? Math.max(...db.users.map((u: any) => u.id)) + 1 : 1;
    const newUser: User = {
      id: newId,
      name,
      email,
      password_hash: passwordHash,
      role,
      status: status || 'active',
      created_at: new Date().toISOString()
    };
    db.users.push(newUser);
    writeDb(db);
    return { insertId: newId, affectedRows: 1 };
  }

  // 5. UPDATE users
  if (normalizedSql.match(/UPDATE users SET/i)) {
    if (normalizedSql.includes('status = ?') && normalizedSql.includes('id = ?')) {
      const [status, id] = params;
      const user = db.users.find((u: any) => u.id === parseInt(id));
      if (user) {
        user.status = status;
        writeDb(db);
        return { affectedRows: 1 };
      }
    }
    if (normalizedSql.includes('name = ?') && normalizedSql.includes('email = ?')) {
      // update whole user: name=?, email=?, role=?, status=? where id=?
      const [name, email, role, status, id] = params;
      const user = db.users.find((u: any) => u.id === parseInt(id));
      if (user) {
        user.name = name;
        user.email = email;
        user.role = role;
        user.status = status;
        writeDb(db);
        return { affectedRows: 1 };
      }
    }
  }

  // 6. DELETE FROM users WHERE id = ?
  if (normalizedSql.match(/DELETE FROM users WHERE id = \?/i)) {
    const id = parseInt(params[0]);
    const index = db.users.findIndex((u: any) => u.id === id);
    if (index !== -1) {
      db.users.splice(index, 1);
      writeDb(db);
      return { affectedRows: 1 };
    }
    return { affectedRows: 0 };
  }

  // 8. INSERT INTO papers
  if (normalizedSql.match(/INSERT INTO papers/i)) {
    const [title, faculty, department, academicYear, semester, filePath, isLocked, uploadedBy] = params;
    const newId = db.papers.length > 0 ? Math.max(...db.papers.map((p: any) => p.id)) + 1 : 1;
    const newPaper: Paper = {
      id: newId,
      title,
      faculty,
      department,
      academic_year: academicYear,
      semester,
      file_path: filePath,
      is_locked: isLocked === 1 || isLocked === true,
      uploaded_by: parseInt(uploadedBy),
      uploaded_at: new Date().toISOString()
    };
    db.papers.push(newPaper);
    writeDb(db);
    return { insertId: newId, affectedRows: 1 };
  }

  // 9. UPDATE papers SET is_locked = ?, title = ? ...
  if (normalizedSql.match(/UPDATE papers SET/i)) {
    // title=?, faculty=?, department=?, academic_year=?, semester=?, is_locked=? where id=?
    const [title, faculty, department, academicYear, semester, isLocked, id] = params;
    const paper = db.papers.find((p: any) => p.id === parseInt(id));
    if (paper) {
      paper.title = title;
      paper.faculty = faculty;
      paper.department = department;
      paper.academic_year = academicYear;
      paper.semester = semester;
      paper.is_locked = isLocked === 1 || isLocked === true;
      writeDb(db);
      return { affectedRows: 1 };
    }
  }

  // 10. DELETE FROM papers WHERE id = ?
  if (normalizedSql.match(/DELETE FROM papers WHERE id = \?/i)) {
    const id = parseInt(params[0]);
    const index = db.papers.findIndex((p: any) => p.id === id);
    if (index !== -1) {
      db.papers.splice(index, 1);
      writeDb(db);
      return { affectedRows: 1 };
    }
    return { affectedRows: 0 };
  }

  // 11. INSERT INTO activity_logs
  if (normalizedSql.match(/INSERT INTO activity_logs/i)) {
    const [userId, actionType, targetId, ipAddress] = params;
    const newId = db.activity_logs.length > 0 ? Math.max(...db.activity_logs.map((l: any) => l.id)) + 1 : 1;
    const newLog: ActivityLog = {
      id: newId,
      user_id: userId ? parseInt(userId) : null,
      action_type: actionType,
      target_id: targetId ? parseInt(targetId) : null,
      ip_address: ipAddress || null,
      timestamp: new Date().toISOString()
    };
    db.activity_logs.push(newLog);
    writeDb(db);
    return { insertId: newId, affectedRows: 1 };
  }

  // 12. SELECT FROM activity_logs (with optional date range filter)
  if (normalizedSql.match(/SELECT \* FROM activity_logs/i) || normalizedSql.match(/SELECT l\.\* FROM activity_logs/i)) {
    // We want to return joined user names and target paper titles for a richer display
    return db.activity_logs.map((log: any) => {
      const user = db.users.find((u: any) => u.id === log.user_id);
      let target_name = null;
      if (log.action_type === 'download' || log.action_type === 'upload' || log.action_type === 'delete_paper' || log.action_type === 'edit_paper') {
        const paper = db.papers.find((p: any) => p.id === log.target_id);
        target_name = paper ? paper.title : `Paper ID ${log.target_id}`;
      } else if (log.action_type === 'restrict_student' || log.action_type === 'unrestrict_student' || log.action_type === 'create_user' || log.action_type === 'update_user' || log.action_type === 'delete_user') {
        const targetUser = db.users.find((u: any) => u.id === log.target_id);
        target_name = targetUser ? `${targetUser.name} (${targetUser.email})` : `User ID ${log.target_id}`;
      }
      
      return {
        ...log,
        user_name: user ? user.name : 'Unknown User',
        user_email: user ? user.email : '',
        user_role: user ? user.role : '',
        target_name: target_name
      };
    }).sort((a: any, b: any) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  }

  return [];
}
