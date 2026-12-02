import { randomUUID } from 'node:crypto';
import { Router } from 'express';
import { pool } from '../db.js';
import { allowRoles, requireSession } from '../auth.js';

const router = Router();

function apiError(status, code, message, fields = {}) {
  const error = new Error(message);
  error.status = status;
  error.code = code;
  error.fields = fields;
  return error;
}

function normalizeStudent(row) {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    phone: row.phone,
    enrollmentDate: row.enrollmentDate,
    status: row.status,
    classId: row.classId,
    section: row.section || 'Unassigned',
    courses: row.courses || [],
    courseIds: row.courseIds || [],
  };
}

function studentScope(auth) {
  if (auth.role === 'admin') return { sql: '', values: [] };
  if (auth.role === 'student') return { sql: ' AND st.user_id = $2', values: [auth.id] };
  return {
    sql: ` AND st.class_id IN (
      SELECT ta.class_id FROM teacher_assignments ta
      JOIN teachers t ON t.id = ta.teacher_id AND t.school_id = ta.school_id
      WHERE ta.school_id = $1 AND t.user_id = $2
    )`,
    values: [auth.id],
  };
}

const studentSelect = `
  SELECT st.id, st.full_name AS name, st.email, st.phone,
         st.enrollment_date::text AS "enrollmentDate", st.status,
         st.class_id AS "classId", c.name AS section,
         COALESCE(array_remove(array_agg(DISTINCT co.name), NULL), ARRAY[]::text[]) AS courses,
         COALESCE(array_remove(array_agg(DISTINCT co.id), NULL), ARRAY[]::uuid[]) AS "courseIds"
    FROM students st
    LEFT JOIN classes c ON c.id = st.class_id AND c.school_id = st.school_id
    LEFT JOIN student_courses sc ON sc.student_id = st.id AND sc.school_id = st.school_id
    LEFT JOIN courses co ON co.id = sc.course_id AND co.school_id = sc.school_id`;

router.get('/', requireSession, async (request, response, next) => {
  try {
    const page = Math.max(1, Number.parseInt(request.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, Number.parseInt(request.query.limit, 10) || 10));
    const search = String(request.query.search || '').trim().slice(0, 120);
    const scope = studentScope(request.auth);
    const values = [request.auth.schoolId, ...scope.values];
    let where = `WHERE st.school_id = $1${scope.sql}`;
    if (search) {
      values.push(`%${search}%`);
      const searchIndex = values.length;
      where += ` AND (st.full_name ILIKE $${searchIndex} OR st.email ILIKE $${searchIndex} OR st.phone ILIKE $${searchIndex} OR c.name ILIKE $${searchIndex})`;
    }
    const count = await pool.query(
      `SELECT count(DISTINCT st.id)::int AS total FROM students st LEFT JOIN classes c ON c.id = st.class_id AND c.school_id = st.school_id ${where}`,
      values,
    );
    const total = count.rows[0].total;
    values.push(limit, (page - 1) * limit);
    const result = await pool.query(
      `${studentSelect} ${where}
       GROUP BY st.id, c.name
       ORDER BY st.created_at DESC, st.full_name ASC
       LIMIT $${values.length - 1} OFFSET $${values.length}`,
      values,
    );
    response.json({ data: result.rows.map(normalizeStudent), total, page, limit });
  } catch (error) {
    next(error);
  }
});

router.post('/', requireSession, allowRoles('admin'), async (request, response, next) => {
  const body = request.body || {};
  const name = String(body.name || '').trim();
  const email = String(body.email || '').trim().toLowerCase();
  const phone = String(body.phone || '').trim();
  const status = body.status || 'Active';
  const courseIds = Array.isArray(body.courseIds) ? [...new Set(body.courseIds)] : [];
  if (!name || !email.includes('@') || !['Active', 'Inactive', 'Graduated'].includes(status)) {
    return next(apiError(400, 'VALIDATION_ERROR', 'Enter a name, valid email, and valid status.', { name: !name, email: !email.includes('@') }));
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const classId = body.classId || null;
    if (classId) {
      const assigned = await client.query(
        `SELECT count(*)::int AS total FROM unnest($3::uuid[]) requested(id)
         JOIN class_courses cc ON cc.course_id = requested.id AND cc.class_id = $2 AND cc.school_id = $1`,
        [request.auth.schoolId, classId, courseIds],
      );
      const validClass = await client.query('SELECT 1 FROM classes WHERE id = $1 AND school_id = $2', [classId, request.auth.schoolId]);
      if (!validClass.rowCount || assigned.rows[0].total !== courseIds.length) {
        throw apiError(400, 'INVALID_ASSIGNMENT', 'Choose a valid class and subjects assigned to that class.');
      }
    } else if (courseIds.length) {
      throw apiError(400, 'INVALID_ASSIGNMENT', 'Choose a class before assigning subjects.');
    }

    const id = randomUUID();
    const studentNumber = `STU-${id.slice(0, 8).toUpperCase()}`;
    const inserted = await client.query(
      `INSERT INTO students (id, school_id, class_id, student_number, full_name, email, phone, enrollment_date, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       RETURNING id, full_name AS name, email, phone, enrollment_date::text AS "enrollmentDate", status, class_id AS "classId"`,
      [id, request.auth.schoolId, classId, studentNumber, name, email, phone, body.enrollmentDate || null, status],
    );
    if (courseIds.length) {
      await client.query(
        `INSERT INTO student_courses (school_id, student_id, course_id)
         SELECT $1, $2, requested.id FROM unnest($3::uuid[]) requested(id)`,
        [request.auth.schoolId, id, courseIds],
      );
    }
    await client.query('COMMIT');
    const record = await pool.query(`${studentSelect} WHERE st.id = $1 AND st.school_id = $2 GROUP BY st.id, c.name`, [id, request.auth.schoolId]);
    return response.status(201).json({ data: normalizeStudent(record.rows[0] || inserted.rows[0]), studentNumber });
  } catch (error) {
    await client.query('ROLLBACK');
    if (error.code === '23505') return next(apiError(409, 'DUPLICATE_RECORD', 'A student record with this number already exists.'));
    return next(error);
  } finally {
    client.release();
  }
});

router.get('/:id', requireSession, async (request, response, next) => {
  try {
    const scope = studentScope(request.auth);
    const result = await pool.query(
      `${studentSelect} WHERE st.school_id = $1 AND st.id = $2${scope.sql.replaceAll('$2', '$3')} GROUP BY st.id, c.name`,
      [request.auth.schoolId, request.params.id, ...scope.values],
    );
    if (!result.rowCount) return response.status(404).json({ error: { code: 'NOT_FOUND', message: 'Student not found.' } });
    return response.json({ data: normalizeStudent(result.rows[0]) });
  } catch (error) {
    return next(error);
  }
});

router.patch('/:id', requireSession, allowRoles('admin'), async (request, response, next) => {
  const body = request.body || {};
  const name = String(body.name || '').trim();
  const email = String(body.email || '').trim().toLowerCase();
  const status = body.status || 'Active';
  const courseIds = Array.isArray(body.courseIds) ? [...new Set(body.courseIds)] : [];
  if (!name || !email.includes('@') || !['Active', 'Inactive', 'Graduated'].includes(status)) {
    return next(apiError(400, 'VALIDATION_ERROR', 'Enter a name, valid email, and valid status.'));
  }
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const classId = body.classId || null;
    if (classId) {
      const validClass = await client.query('SELECT 1 FROM classes WHERE id = $1 AND school_id = $2', [classId, request.auth.schoolId]);
      if (!validClass.rowCount) throw apiError(400, 'INVALID_ASSIGNMENT', 'Choose a class from your school.');
    }
    if (classId && courseIds.length) {
      const assigned = await client.query(
        `SELECT count(*)::int AS total FROM unnest($3::uuid[]) requested(id)
         JOIN class_courses cc ON cc.course_id = requested.id AND cc.class_id = $2 AND cc.school_id = $1`,
        [request.auth.schoolId, classId, courseIds],
      );
      if (assigned.rows[0].total !== courseIds.length) throw apiError(400, 'INVALID_ASSIGNMENT', 'Choose subjects assigned to the selected class.');
    }
    if (!classId && courseIds.length) throw apiError(400, 'INVALID_ASSIGNMENT', 'Choose a class before assigning subjects.');
    const updated = await client.query(
      `UPDATE students SET class_id = $3, full_name = $4, email = $5, phone = $6,
         enrollment_date = $7, status = $8, updated_at = now()
       WHERE id = $1 AND school_id = $2
       RETURNING id`,
      [request.params.id, request.auth.schoolId, classId, name, email, String(body.phone || '').trim(), body.enrollmentDate || null, status],
    );
    if (!updated.rowCount) {
      await client.query('ROLLBACK');
      return response.status(404).json({ error: { code: 'NOT_FOUND', message: 'Student not found.' } });
    }
    await client.query('DELETE FROM student_courses WHERE student_id = $1 AND school_id = $2', [request.params.id, request.auth.schoolId]);
    if (courseIds.length) {
      await client.query(
        `INSERT INTO student_courses (school_id, student_id, course_id)
         SELECT $1, $2, requested.id FROM unnest($3::uuid[]) requested(id)`,
        [request.auth.schoolId, request.params.id, courseIds],
      );
    }
    await client.query('COMMIT');
    const result = await pool.query(`${studentSelect} WHERE st.id = $1 AND st.school_id = $2 GROUP BY st.id, c.name`, [request.params.id, request.auth.schoolId]);
    return response.json({ data: normalizeStudent(result.rows[0]) });
  } catch (error) {
    await client.query('ROLLBACK');
    if (error.code === '23505') return next(apiError(409, 'DUPLICATE_RECORD', 'A student with this email or student number already exists.'));
    return next(error);
  } finally {
    client.release();
  }
});

router.delete('/:id', requireSession, allowRoles('admin'), async (request, response, next) => {
  try {
    const result = await pool.query('DELETE FROM students WHERE id = $1 AND school_id = $2', [request.params.id, request.auth.schoolId]);
    if (!result.rowCount) return response.status(404).json({ error: { code: 'NOT_FOUND', message: 'Student not found.' } });
    return response.status(204).end();
  } catch (error) {
    return next(error);
  }
});

export default router;
