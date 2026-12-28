/**
 * @swagger
 * tags:
 *   - name: Auth
 *     description: Authentication endpoints
 *   - name: Employees
 *     description: Employee management
 *   - name: Attendance
 *     description: Attendance tracking
 *   - name: Leaves
 *     description: Leave management
 *   - name: Projects
 *     description: Project management
 *   - name: Tasks
 *     description: Task management
 *   - name: Dashboard
 *     description: Dashboard data
 *   - name: Reports
 *     description: Reports and exports
 *   - name: Notifications
 *     description: Realtime notifications
 *   - name: Settings
 *     description: System settings
 *
 * /auth/login:
 *   post:
 *     tags: [Auth]
 *     summary: User login
 *     security: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [username, password]
 *             properties:
 *               username:
 *                 type: string
 *               password:
 *                 type: string
 *     responses:
 *       200:
 *         description: Login successful
 *       401:
 *         description: Invalid credentials
 *
 * /auth/employees:
 *   post:
 *     tags: [Auth]
 *     summary: Create employee (Admin)
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required: [name, email, employeeId]
 *             properties:
 *               name:
 *                 type: string
 *               email:
 *                 type: string
 *               phone:
 *                 type: string
 *               department:
 *                 type: string
 *               role:
 *                 type: string
 *                 enum: [admin, employee]
 *               designation:
 *                 type: string
 *               employeeId:
 *                 type: string
 *               joiningDate:
 *                 type: string
 *                 format: date
 *               profileImage:
 *                 type: string
 *                 format: binary
 *     responses:
 *       201:
 *         description: Employee created
 *
 * /attendance/check-in:
 *   post:
 *     tags: [Attendance]
 *     summary: Check in for today
 *     responses:
 *       200:
 *         description: Checked in successfully
 *
 * /attendance/lunch-out:
 *   post:
 *     tags: [Attendance]
 *     summary: Mark lunch out
 *     responses:
 *       200:
 *         description: Lunch out recorded
 *
 * /attendance/lunch-in:
 *   post:
 *     tags: [Attendance]
 *     summary: Mark lunch in
 *     responses:
 *       200:
 *         description: Lunch in recorded
 *
 * /attendance/check-out:
 *   post:
 *     tags: [Attendance]
 *     summary: Check out for today
 *     responses:
 *       200:
 *         description: Checked out successfully
 *
 * /leaves:
 *   post:
 *     tags: [Leaves]
 *     summary: Apply for leave
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [leaveType, reason, fromDate, toDate]
 *             properties:
 *               leaveType:
 *                 type: string
 *                 enum: [casual, sick, permission, wfh]
 *               reason:
 *                 type: string
 *               fromDate:
 *                 type: string
 *                 format: date
 *               toDate:
 *                 type: string
 *                 format: date
 *     responses:
 *       201:
 *         description: Leave applied
 *
 * /tasks:
 *   get:
 *     tags: [Tasks]
 *     summary: List tasks
 *     parameters:
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Task list
 *   post:
 *     tags: [Tasks]
 *     summary: Create task (Admin)
 *     responses:
 *       201:
 *         description: Task created
 *
 * /dashboard/admin:
 *   get:
 *     tags: [Dashboard]
 *     summary: Admin dashboard data
 *     responses:
 *       200:
 *         description: Dashboard data
 *
 * /dashboard/employee:
 *   get:
 *     tags: [Dashboard]
 *     summary: Employee dashboard data
 *     responses:
 *       200:
 *         description: Dashboard data
 *
 * /reports/export/{type}/{format}:
 *   get:
 *     tags: [Reports]
 *     summary: Export report
 *     parameters:
 *       - in: path
 *         name: type
 *         required: true
 *         schema:
 *           type: string
 *           enum: [attendance, tasks, leaves, performance, projects]
 *       - in: path
 *         name: format
 *         required: true
 *         schema:
 *           type: string
 *           enum: [csv, excel, pdf]
 *     responses:
 *       200:
 *         description: File download
 */
