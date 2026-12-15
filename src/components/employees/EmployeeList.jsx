import React, { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { employeeService } from '../../services/employeeService'
import LoadingSpinner from '../common/LoadingSpinner'
import ConfirmModal from '../common/ConfirmModal'
import { formatDate, getErrorMessage, filterBy, sortBy } from '../../utils/helpers'

const EmployeeList = () => {
  const [employees, setEmployees] = useState([])
  const [filteredEmployees, setFilteredEmployees] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [searchTerm, setSearchTerm] = useState('')
  const [departmentFilter, setDepartmentFilter] = useState('')
  const [jobTitleFilter, setJobTitleFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('ACTIVE')
  const [statusModal, setStatusModal] = useState({ show: false, employee: null, nextActive: false })
  const [sortConfig, setSortConfig] = useState({ key: 'firstName', direction: 'asc' })

  const navigate = useNavigate()
  const departmentOptions = [...new Set(employees.map(employee => employee.departmentName).filter(Boolean))].sort()
  const jobTitleOptions = [...new Set(employees.map(employee => employee.jobTitle).filter(Boolean))].sort()
  const visibleEmployees = filteredEmployees

  useEffect(() => {
    loadEmployees()
  }, [])

  useEffect(() => {
    let filtered = filterBy(employees, searchTerm, ['firstName', 'lastName', 'email', 'departmentName', 'jobTitle'])
    if (departmentFilter) filtered = filtered.filter(employee => employee.departmentName === departmentFilter)
    if (jobTitleFilter) filtered = filtered.filter(employee => employee.jobTitle === jobTitleFilter)
    if (statusFilter === 'ACTIVE') filtered = filtered.filter(employee => employee.isActive !== false)
    if (statusFilter === 'INACTIVE') filtered = filtered.filter(employee => employee.isActive === false)
    filtered = sortBy(filtered, sortConfig.key, sortConfig.direction)
    setFilteredEmployees(filtered)
  }, [employees, searchTerm, departmentFilter, jobTitleFilter, statusFilter, sortConfig])

  const loadEmployees = async () => {
    try {
      setLoading(true)
      setError('')
      const data = await employeeService.getAllEmployees()
      setEmployees(data)
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  const handleSort = (key) => {
    let direction = 'asc'
    if (sortConfig.key === key && sortConfig.direction === 'asc') {
      direction = 'desc'
    }
    setSortConfig({ key, direction })
  }

  const handleStatusChange = async () => {
    const { employee, nextActive } = statusModal
    if (!employee) return

    try {
      const updatedEmployee = await employeeService.updateStatus(employee.employeeId, nextActive)
      setEmployees(current => current.map(item =>
        item.employeeId === updatedEmployee.employeeId ? { ...item, ...updatedEmployee } : item
      ))
      setStatusModal({ show: false, employee: null, nextActive: false })
    } catch (err) {
      setError(getErrorMessage(err))
    }
  }

  const getSortIcon = (columnKey) => {
    if (sortConfig.key !== columnKey) return 'bi-arrow-down-up'
    return sortConfig.direction === 'asc' ? 'bi-arrow-up' : 'bi-arrow-down'
  }

  if (loading) {
    return <LoadingSpinner text="Loading employees..." />
  }

  return (
    <div className="page-transition">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h1 className="h3 mb-0 text-gradient">Employee Management</h1>
        <Link to="/employees/new" className="btn btn-primary">
          <i className="bi bi-person-plus me-2"></i>
          Add Employee
        </Link>
      </div>

      {error && (
        <div className="alert alert-danger alert-dismissible" role="alert">
          {error}
          <button type="button" className="btn-close" onClick={() => setError('')}></button>
        </div>
      )}

      <div className="card">
        <div className="card-header">
          <div className="row align-items-center g-3">
            <div className="col-md-6">
              <h5 className="card-title mb-0">
                <i className="bi bi-people me-2"></i>
                Employees ({visibleEmployees.length})
              </h5>
            </div>
            <div className="col-md-6">
              <div className="input-group">
                <span className="input-group-text"><i className="bi bi-search"></i></span>
                <input
                  type="text"
                  className="form-control"
                  placeholder="Search employees..."
                  value={searchTerm}
                  onChange={(event) => setSearchTerm(event.target.value)}
                />
              </div>
              <div className="row g-2 mt-1">
                <div className="col-sm-4">
                  <select className="form-select form-select-sm" aria-label="Filter by department" value={departmentFilter} onChange={event => setDepartmentFilter(event.target.value)}>
                    <option value="">All departments</option>
                    {departmentOptions.map(department => <option key={department} value={department}>{department}</option>)}
                  </select>
                </div>
                <div className="col-sm-4">
                  <select className="form-select form-select-sm" aria-label="Filter by job title" value={jobTitleFilter} onChange={event => setJobTitleFilter(event.target.value)}>
                    <option value="">All job titles</option>
                    {jobTitleOptions.map(jobTitle => <option key={jobTitle} value={jobTitle}>{jobTitle}</option>)}
                  </select>
                </div>
                <div className="col-sm-4">
                  <select className="form-select form-select-sm" aria-label="Filter by employee status" value={statusFilter} onChange={event => setStatusFilter(event.target.value)}>
                    <option value="ACTIVE">Active employees</option>
                    <option value="INACTIVE">Inactive employees</option>
                    <option value="ALL">All statuses</option>
                  </select>
                </div>
              </div>
            </div>
          </div>
        </div>
        <div className="card-body p-0">
          {visibleEmployees.length === 0 ? (
            <div className="text-center py-5">
              <i className="bi bi-people fs-1 text-muted d-block mb-3"></i>
              <h5>No employees found</h5>
              <p className="text-muted">
                'Try changing the search term or filters, or add a new employee.'
              </p>
              <Link to="/employees/new" className="btn btn-primary">
                <i className="bi bi-person-plus me-2"></i>
                Add Employee
              </Link>
            </div>
          ) : (
            <div className="table-responsive">
              <table className="table table-hover mb-0">
                <thead>
                  <tr>
                    <th className="cursor-pointer user-select-none" onClick={() => handleSort('firstName')}>
                      Name <i className={`bi ${getSortIcon('firstName')} ms-1`}></i>
                    </th>
                    <th className="cursor-pointer user-select-none" onClick={() => handleSort('departmentName')}>
                      Department <i className={`bi ${getSortIcon('departmentName')} ms-1`}></i>
                    </th>
                    <th className="cursor-pointer user-select-none" onClick={() => handleSort('jobTitle')}>
                      Job Title <i className={`bi ${getSortIcon('jobTitle')} ms-1`}></i>
                    </th>
                    <th className="cursor-pointer user-select-none" onClick={() => handleSort('hireDate')}>
                      Hire Date <i className={`bi ${getSortIcon('hireDate')} ms-1`}></i>
                    </th>
                    <th className="cursor-pointer user-select-none" onClick={() => handleSort('leaveBalance')}>
                      Leave Balance <i className={`bi ${getSortIcon('leaveBalance')} ms-1`}></i>
                    </th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {visibleEmployees.map((employee) => {
                    const active = employee.isActive !== false
                    return (
                      <tr key={employee.employeeId} className={active ? '' : 'table-secondary'}>
                        <td>
                          <div className="d-flex align-items-center">
                            <div className="avatar bg-primary text-white rounded-circle d-flex align-items-center justify-content-center me-3"
                                 style={{ width: '40px', height: '40px' }}>
                              {(employee.firstName || 'E').charAt(0)}{(employee.lastName || '').charAt(0)}
                            </div>
                            <div>
                              <div className="fw-semibold">{employee.firstName} {employee.lastName}</div>
                              <small className="text-muted">ID: {employee.employeeId}</small>
                            </div>
                          </div>
                        </td>
                        <td><span className="badge bg-light text-dark">{employee.departmentName || 'No Department'}</span></td>
                        <td>{employee.jobTitle || 'No Job Title'}</td>
                        <td>{formatDate(employee.hireDate)}</td>
                        <td>
                          <span className={`badge ${employee.leaveBalance > 10 ? 'bg-success' : employee.leaveBalance > 5 ? 'bg-warning' : 'bg-danger'}`}>
                            {employee.leaveBalance} days
                          </span>
                        </td>
                        <td><span className={`badge ${active ? 'bg-success' : 'bg-secondary'}`}>{active ? 'Active' : 'Inactive'}</span></td>
                        <td>
                          <div className="btn-group btn-group-sm">
                            <button className="btn btn-outline-info" aria-label={`View ${employee.firstName}`} title="View profile"
                              onClick={() => navigate(`/employees/profile/${employee.employeeId}`)}>
                              <i className="bi bi-eye"></i>
                            </button>
                            <button className="btn btn-outline-primary" aria-label={`Edit ${employee.firstName}`} title="Edit profile"
                              onClick={() => navigate(`/employees/edit/${employee.employeeId}`)}>
                              <i className="bi bi-pencil"></i>
                            </button>
                            <button
                              className={`btn ${active ? 'btn-outline-warning' : 'btn-outline-success'}`}
                              aria-label={`${active ? 'Deactivate' : 'Reactivate'} ${employee.firstName}`}
                              title={active ? 'Deactivate employee' : 'Reactivate employee'}
                              onClick={() => setStatusModal({ show: true, employee, nextActive: !active })}
                            >
                              <i className={`bi ${active ? 'bi-person-x' : 'bi-person-check'}`}></i>
                            </button>
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      <ConfirmModal
        show={statusModal.show}
        onHide={() => setStatusModal({ show: false, employee: null, nextActive: false })}
        onConfirm={handleStatusChange}
        title={statusModal.nextActive ? 'Reactivate Employee' : 'Deactivate Employee'}
        message={statusModal.nextActive
          ? `Reactivate ${statusModal.employee?.firstName} ${statusModal.employee?.lastName}?`
          : `Deactivate ${statusModal.employee?.firstName} ${statusModal.employee?.lastName}? Their attendance and payroll history will be kept, and the profile can be reactivated later.`}
        confirmText={statusModal.nextActive ? 'Reactivate' : 'Deactivate'}
        variant={statusModal.nextActive ? 'success' : 'warning'}
      />
    </div>
  )
}

export default EmployeeList
