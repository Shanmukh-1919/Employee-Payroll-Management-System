import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import DashboardCard from './DashboardCard'
import LoadingSpinner from '../common/LoadingSpinner'
import CalendarModal from '../common/CalendarModal'
import { employeeService } from '../../services/employeeService'
import { leaveService } from '../../services/leaveService'
import { payrollService } from '../../services/payrollService'
import api, { API_BASE_URL } from '../../services/api'
import { formatDate, getErrorMessage } from '../../utils/helpers'

const AdminDashboard = () => {
  const [dashboardData, setDashboardData] = useState({
    totalEmployees: 0,
    pendingLeaves: 0,
    recentPayrolls: 0,
    activeEmployees: 0
  })
  const [recentActivities, setRecentActivities] = useState([])
  const [attendanceTrend, setAttendanceTrend] = useState([])
  const [payrollSummary, setPayrollSummary] = useState({ totalNet: 0, records: 0 })
  const [aiWelcomeMessage, setAiWelcomeMessage] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [showCalendar, setShowCalendar] = useState(false)

  const navigate = useNavigate()

  useEffect(() => {
    loadDashboardData()
    fetchAIWelcome()
  }, [])

  const fetchAIWelcome = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/auth/welcome-message`, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`,
          'Accept': 'text/plain'
        }
      });

      console.log('Response status:', response.status);
      console.log('Response headers:', Object.fromEntries(response.headers.entries()));

      const text = await response.text();
      console.log('Raw response:', text);

      if (response.ok) {
        setAiWelcomeMessage(text);
      } else {
        throw new Error(`HTTP ${response.status}: ${text}`);
      }
    } catch (error) {
      console.error('Failed to fetch AI message:', error);
      // Fallback message based on time of day
      const hour = new Date().getHours();
      let greeting = "Good day!";
      if (hour < 12) greeting = "Good morning!";
      else if (hour < 17) greeting = "Good afternoon!";
      else greeting = "Good evening!";

      setAiWelcomeMessage(`${greeting} Ready to make today productive?`);
    }
  };

  const loadDashboardData = async () => {
    setLoading(true)
    setError('')
    const failures = []
    const days = Array.from({ length: 7 }, (_, index) => {
      const day = new Date()
      day.setDate(day.getDate() - (6 - index))
      const date = `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, '0')}-${String(day.getDate()).padStart(2, '0')}`
      return { date, label: day.toLocaleDateString('en-US', { weekday: 'short' }) }
    })

    try {
      const results = await Promise.allSettled([
        employeeService.getAllEmployees(),
        leaveService.getPendingLeaveRequests(),
        payrollService.getAllPayrolls(),
        fetch(`${API_BASE_URL}/activities/recent`, {
          headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
        }),
        ...days.map(({ date }) => api.get('/attendance/daily', { params: { date } }))
      ])

      const getValue = (result, label, fallback) => {
        if (result.status === 'fulfilled') return result.value
        failures.push(label)
        return fallback
      }

      const employeeRows = getValue(results[0], 'employee totals', [])
      const pendingLeaves = getValue(results[1], 'pending leave requests', [])
      const payrollRows = getValue(results[2], 'payroll totals', [])
      const activitiesResponse = getValue(results[3], 'recent activities', null)
      let activities = []

      if (activitiesResponse) {
        if (!activitiesResponse.ok) {
          failures.push('recent activities')
        } else {
          try {
            const result = await activitiesResponse.json()
            activities = Array.isArray(result) ? result : []
          } catch {
            failures.push('recent activities')
          }
        }
      }

      const employees = Array.isArray(employeeRows) ? employeeRows : []
      const leaves = Array.isArray(pendingLeaves) ? pendingLeaves : []
      const payrolls = Array.isArray(payrollRows) ? payrollRows : []
      const activeEmployees = employees.filter(employee => employee.isActive !== false)
      const cutoff = Date.now() - 30 * 24 * 60 * 60 * 1000
      const attendanceResults = results.slice(4)
      const trend = days.map((day, index) => {
        const attendanceResult = attendanceResults[index]
        if (attendanceResult?.status !== 'fulfilled') {
          failures.push('attendance trend')
          return { ...day, count: 0 }
        }
        const rows = Array.isArray(attendanceResult.value.data) ? attendanceResult.value.data : []
        return { ...day, count: rows.filter(row => row.status === 'PRESENT').length }
      })
      const monthPayrolls = payrolls.filter(payroll => payroll.month === new Date().getMonth() + 1 && payroll.year === new Date().getFullYear())

      setDashboardData({
        totalEmployees: employees.length,
        pendingLeaves: leaves.length,
        recentPayrolls: payrolls.filter(payroll => payroll.generatedDate && new Date(payroll.generatedDate) > cutoff).length,
        activeEmployees: activeEmployees.length
      })
      setRecentActivities(activities)
      setAttendanceTrend(trend)
      setPayrollSummary({
        totalNet: monthPayrolls.reduce((sum, payroll) => sum + Number(payroll.netSalary || 0), 0),
        records: monthPayrolls.length
      })

      if (failures.length > 0) {
        setError(`Some dashboard information could not load (${[...new Set(failures)].join(', ')}). Check the services and try again.`)
      }
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return <LoadingSpinner text="Loading dashboard..." />
  }


  return (
    <div className="page-transition">
      {error && (
        <div className="alert alert-warning d-flex justify-content-between align-items-center" role="alert">
          <span>{error}</span>
          <button className="btn btn-sm btn-outline-dark ms-3" onClick={loadDashboardData}>Try again</button>
        </div>
      )}
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h1 className="h3 mb-0 text-gradient">Welcome Admin</h1>
          <p className="text-muted mb-0">Admin Only</p>
        </div>
        <div className="text-muted" style={{ cursor: 'pointer' }} onClick={() => setShowCalendar(true)}>
          <i className="bi bi-calendar3 me-2 text-primary"></i>
          <span className="text-decoration-underline-hover" title="Click to view calendar">
            {formatDate(new Date())}
          </span>
        </div>
      </div>

      <CalendarModal show={showCalendar} onClose={() => setShowCalendar(false)} />

      {aiWelcomeMessage && (
        <div className="row mb-4">
          <div className="col-12">
            <div className="alert alert-info border-0" style={{
              background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
              color: 'white'
            }}>
              <div className="d-flex align-items-center">
                <i className="bi bi-robot me-3" style={{ fontSize: '1.5rem' }}></i>
                <div>
                  <h6 className="mb-1">🤖 AI Assistant</h6>
                  <p className="mb-0">{aiWelcomeMessage}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="row g-4 mb-4">
        <div className="col-md-3">
          <DashboardCard
            title="Total Employees"
            value={dashboardData.totalEmployees}
            icon="bi-people-fill"
            color="primary"
            onClick={() => navigate('/employees')}
            trend={{ positive: true, value: 12 }}
          />
        </div>
        <div className="col-md-3">
          <DashboardCard
            title="Pending Leaves"
            value={dashboardData.pendingLeaves}
            icon="bi-calendar-check"
            color="warning"
            onClick={() => navigate('/leaves/approval')}
            subtitle="Awaiting approval"
          />
        </div>
        <div className="col-md-3">
          <DashboardCard
            title="Recent Payrolls"
            value={dashboardData.recentPayrolls}
            icon="bi-cash-stack"
            color="success"
            onClick={() => navigate('/payroll')}
            subtitle="Last 30 days"
          />
        </div>
        <div className="col-md-3">
          <DashboardCard
            title="Active Employees"
            value={dashboardData.activeEmployees}
            icon="bi-person-check"
            color="info"
            subtitle="Currently active"
          />
        </div>
      </div>

      <div className="row g-4 mb-4">
        <div className="col-lg-7">
          <div className="card h-100">
            <div className="card-header"><h5 className="card-title mb-0"><i className="bi bi-bar-chart me-2"></i>Attendance trend · 7 days</h5></div>
            <div className="card-body">
              <div className="d-flex align-items-end gap-2" style={{ height: 150 }} aria-label="Daily present employee counts for the last seven days">
                {attendanceTrend.map(day => {
                  const maxCount = Math.max(1, ...attendanceTrend.map(item => item.count))
                  const height = Math.max(day.count > 0 ? 12 : 4, Math.round((day.count / maxCount) * 110))
                  return (
                    <div key={day.date} className="flex-fill text-center d-flex flex-column justify-content-end h-100">
                      <small className="text-muted mb-1">{day.count}</small>
                      <div className="rounded-top bg-primary mx-auto" style={{ width: 'min(100%, 42px)', height, minHeight: 4 }} title={`${day.date}: ${day.count} present`} />
                      <small className="text-muted mt-2">{day.label}</small>
                    </div>
                  )
                })}
              </div>
              <small className="text-muted">Count of employees marked PRESENT each day.</small>
            </div>
          </div>
        </div>
        <div className="col-lg-5">
          <div className="card h-100">
            <div className="card-header"><h5 className="card-title mb-0"><i className="bi bi-cash-coin me-2"></i>This month payroll</h5></div>
            <div className="card-body d-flex flex-column justify-content-center">
              <div className="display-6 fw-bold text-success">₹{payrollSummary.totalNet.toLocaleString('en-IN', { maximumFractionDigits: 2 })}</div>
              <p className="text-muted mb-0">Net salary across {payrollSummary.records} payroll record{payrollSummary.records === 1 ? '' : 's'} for this month.</p>
              <button className="btn btn-outline-primary align-self-start mt-3" onClick={() => navigate('/payroll')}>View payroll</button>
            </div>
          </div>
        </div>
      </div>

      <div className="row g-4">
        <div className="col-lg-8">
          <div className="card h-100">
            <div className="card-header">
              <h5 className="card-title mb-0">
                <i className="bi bi-graph-up me-2"></i>
                Quick Actions
              </h5>
            </div>
            <div className="card-body">
              <div className="row g-3">
                <div className="col-md-6">
                  <button
                    className="btn btn-outline-primary w-100 p-3"
                    onClick={() => navigate('/employees/new')}
                  >
                    <i className="bi bi-person-plus-fill fs-4 d-block mb-2"></i>
                    Add New Employee
                  </button>
                </div>
                <div className="col-md-6">
                  <button
                    className="btn btn-outline-success w-100 p-3"
                    onClick={() => navigate('/payroll/new')}
                  >
                    <i className="bi bi-cash-stack fs-4 d-block mb-2"></i>
                    Generate Payroll
                  </button>
                </div>
                <div className="col-md-6">
                  <button
                    className="btn btn-outline-warning w-100 p-3"
                    onClick={() => navigate('/leaves/approval')}
                  >
                    <i className="bi bi-check-circle fs-4 d-block mb-2"></i>
                    Approve Leaves
                  </button>
                </div>
                <div className="col-md-6">
                  <button
                    className="btn btn-outline-info w-100 p-3"
                    onClick={() => navigate('/departments/new')}
                  >
                    <i className="bi bi-building-add fs-4 d-block mb-2"></i>
                    Add Department
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="col-lg-4">
          <div className="card h-100">
            <div className="card-header">
              <h5 className="card-title mb-0">
                <i className="bi bi-clock-history me-2"></i>
                Recent Activities
              </h5>
            </div>
            <div className="card-body">
              {recentActivities.length > 0 ? (
                <div className="list-group list-group-flush">
                  {recentActivities.map((activity) => {
                    const type = activity.type ? activity.type.toUpperCase() : 'UNKNOWN';
                    let badgeColor = 'secondary';
                    let icon = 'bi-activity';

                    switch (type) {
                      case 'LEAVE':
                        badgeColor = 'warning';
                        icon = 'bi-calendar-event';
                        break;
                      case 'PAYROLL':
                        badgeColor = 'success';
                        icon = 'bi-cash';
                        break;
                      case 'EMPLOYEE':
                        badgeColor = 'primary';
                        icon = 'bi-person-badge';
                        break;
                      case 'ATTENDANCE':
                        badgeColor = 'info';
                        icon = 'bi-check-circle';
                        break;
                      default:
                        badgeColor = 'primary';
                        icon = 'bi-info-circle';
                    }

                    return (
                      <div key={activity.id} className="list-group-item border-0 px-0 py-3">
                        <div className="d-flex align-items-start">
                          <div className={`badge bg-${badgeColor} me-3 mt-1`}>
                            <i className={`bi ${icon}`}></i>
                          </div>
                          <div className="flex-grow-1">
                            <p className="mb-1">{activity.message}</p>
                            <small className="text-muted">{formatDate(activity.time)}</small>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="text-center text-muted py-4">
                  <i className="bi bi-inbox fs-1 d-block mb-3 opacity-50"></i>
                  <p>No recent activities</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default AdminDashboard

