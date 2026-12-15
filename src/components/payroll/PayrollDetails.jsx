import React, { useState, useEffect, useCallback } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { payrollService } from '../../services/payrollService'
import { employeeService } from '../../services/employeeService'
import LoadingSpinner from '../common/LoadingSpinner'
import { formatDate, formatCurrency, getStatusBadgeClass, getErrorMessage, getMonthName } from '../../utils/helpers'

const PayrollDetails = () => {
  const { id } = useParams()
  const navigate = useNavigate()

  const [payroll, setPayroll] = useState(null)
  const [employee, setEmployee] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [pdfError, setPdfError] = useState('')
  const [pdfLoading, setPdfLoading] = useState(false)

  const loadPayrollDetails = useCallback(async () => {
    try {
      setLoading(true)
      const payrollData = await payrollService.getPayrollById(id)
      const employeeData = await employeeService.getEmployeeById(payrollData.employeeId)
      
      setPayroll(payrollData)
      setEmployee(employeeData)
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }, [id])

  useEffect(() => {
    loadPayrollDetails()
  }, [loadPayrollDetails])

  const handlePrint = () => {
    window.print()
  }

  const handleDownloadPdf = async () => {
    if (!payroll || !employee) return

    setPdfLoading(true)
    setPdfError('')
    try {
      const { jsPDF } = await import('jspdf')
      const doc = new jsPDF({ unit: 'mm', format: 'a4' })
      const pageWidth = doc.internal.pageSize.getWidth()
      const rightEdge = pageWidth - 20
      const safeText = value => String(value ?? 'Not assigned').replace(/[₹]/g, 'INR ')
      const amountText = value => `INR ${new Intl.NumberFormat('en-IN', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
      }).format(Number(value) || 0)}`
      const writeRow = (label, value, y, options = {}) => {
        doc.setFont('helvetica', 'bold')
        doc.setTextColor(71, 85, 105)
        doc.text(label, 20, y)
        doc.setFont('helvetica', options.bold ? 'bold' : 'normal')
        doc.setTextColor(31, 41, 55)
        const lines = doc.splitTextToSize(safeText(value), 105)
        doc.text(lines, 82, y)
        return y + Math.max(8, lines.length * 5)
      }

      doc.setFillColor(79, 70, 229)
      doc.rect(0, 0, pageWidth, 43, 'F')
      doc.setTextColor(255, 255, 255)
      doc.setFont('helvetica', 'bold')
      doc.setFontSize(18)
      doc.text('PAYROLL MANAGEMENT SYSTEM', 20, 19)
      doc.setFontSize(11)
      doc.text('SALARY SLIP', 20, 30)
      doc.setFont('helvetica', 'normal')
      doc.text(`${getMonthName(payroll.month)} ${payroll.year}`, rightEdge, 30, { align: 'right' })

      doc.setFontSize(10)
      doc.setTextColor(31, 41, 55)
      doc.setFont('helvetica', 'bold')
      doc.text('EMPLOYEE INFORMATION', 20, 56)
      doc.setDrawColor(226, 232, 240)
      doc.line(20, 60, rightEdge, 60)

      let y = 69
      y = writeRow('Employee ID', employee.employeeId, y)
      y = writeRow('Name', `${employee.firstName || ''} ${employee.lastName || ''}`.trim(), y)
      y = writeRow('Department', employee.departmentName, y)
      y = writeRow('Position', employee.jobTitle, y)
      y = writeRow('Hire date', formatDate(employee.hireDate), y)

      y += 4
      doc.setFont('helvetica', 'bold')
      doc.setTextColor(31, 41, 55)
      doc.text('PAYROLL INFORMATION', 20, y)
      y += 4
      doc.line(20, y, rightEdge, y)
      y += 9
      y = writeRow('Payroll ID', payroll.payrollId, y)
      y = writeRow('Status', payroll.status, y)
      y = writeRow('Generated', formatDate(payroll.generatedDate), y)
      if (payroll.processedDate) y = writeRow('Processed', formatDate(payroll.processedDate), y)

      y += 2
      doc.setFont('helvetica', 'bold')
      doc.text('SALARY BREAKDOWN', 20, y)
      y += 5
      doc.line(20, y, rightEdge, y)
      y += 9
      const salaryRows = [
        ['Basic salary', amountText(payroll.baseSalary)],
        ['Allowances', `+ ${amountText(payroll.allowances)}`],
        ['Deductions', `- ${amountText(payroll.deductions)}`]
      ]
      salaryRows.forEach(([label, value]) => {
        doc.setFont('helvetica', 'normal')
        doc.text(label, 20, y)
        doc.text(value, rightEdge, y, { align: 'right' })
        y += 9
      })
      doc.setFillColor(238, 242, 255)
      doc.roundedRect(20, y, pageWidth - 40, 17, 2, 2, 'F')
      doc.setFont('helvetica', 'bold')
      doc.setFontSize(12)
      doc.setTextColor(67, 56, 202)
      doc.text('NET SALARY', 25, y + 11)
      doc.text(amountText(payroll.netSalary), rightEdge - 5, y + 11, { align: 'right' })

      doc.setFont('helvetica', 'normal')
      doc.setFontSize(8)
      doc.setTextColor(100, 116, 139)
      doc.text('Computer-generated payslip. No signature is required.', 20, 278)
      doc.text(`Payroll record #${payroll.payrollId}`, rightEdge, 278, { align: 'right' })

      const name = `${employee.firstName || 'employee'}-${employee.lastName || ''}`
        .trim().replace(/[^a-z0-9_-]+/gi, '-').replace(/^-|-$/g, '') || 'employee'
      doc.save(`payslip-${name}-${payroll.year}-${String(payroll.month).padStart(2, '0')}.pdf`)
    } catch (pdfGenerationError) {
      console.error('Unable to create payslip PDF:', pdfGenerationError)
      setPdfError('PDF download failed. Try Print / Save as PDF instead.')
    } finally {
      setPdfLoading(false)
    }
  }

  if (loading) {
    return <LoadingSpinner text="Loading payroll details..." />
  }

  if (error) {
    return (
      <div className="alert alert-danger" role="alert">
        {error}
        <button className="btn btn-link p-0 ms-2" onClick={loadPayrollDetails}>
          Try again
        </button>
      </div>
    )
  }

  if (!payroll || !employee) {
    return (
      <div className="text-center py-5">
        <h5>Payroll record not found</h5>
        <button className="btn btn-primary" onClick={() => navigate('/payroll')}>
          Back to Payroll
        </button>
      </div>
    )
  }

  return (
    <div className="page-transition">
      <div className="d-flex justify-content-between align-items-center mb-4 no-print">
        <h1 className="h3 mb-0 text-gradient">Payroll Details</h1>
        <div className="d-flex gap-2">
          <button className="btn btn-primary" onClick={handleDownloadPdf} disabled={pdfLoading}>
            {pdfLoading ? <span className="spinner-border spinner-border-sm me-2" role="status" /> : <i className="bi bi-download me-2"></i>}
            {pdfLoading ? 'Creating PDF...' : 'Download PDF'}
          </button>
          <button className="btn btn-outline-primary" onClick={handlePrint}>
            <i className="bi bi-printer me-2"></i>
            Print / Save as PDF
          </button>
          <button 
            className="btn btn-outline-secondary"
            onClick={() => navigate('/payroll')}
          >
            <i className="bi bi-arrow-left me-2"></i>
            Back to Payroll
          </button>
        </div>
      </div>
      {pdfError && <div className="alert alert-danger no-print" role="alert">{pdfError}</div>}
      <p className="text-muted small mb-3 no-print">In the print window, choose “Save as PDF” to download this payslip.</p>

      <div className="card payslip">
        <div className="card-header bg-primary text-white">
          <div className="row align-items-center">
            <div className="col-md-6">
              <h4 className="mb-0">
                <i className="bi bi-building-fill-check me-2"></i>
                Payroll Management System
              </h4>
              <p className="mb-0 opacity-75">Salary Slip</p>
            </div>
            <div className="col-md-6 text-md-end">
              <h5 className="mb-0">{getMonthName(payroll.month)} {payroll.year}</h5>
              <p className="mb-0 opacity-75">Generated: {formatDate(payroll.generatedDate)}</p>
            </div>
          </div>
        </div>

        <div className="card-body">
          <div className="row mb-4">
            <div className="col-md-6">
              <h5 className="text-primary mb-3">Employee Information</h5>
              <table className="table table-borderless">
                <tr>
                  <td className="fw-semibold">Employee ID:</td>
                  <td>{employee.employeeId}</td>
                </tr>
                <tr>
                  <td className="fw-semibold">Name:</td>
                  <td>{employee.firstName} {employee.lastName}</td>
                </tr>
                <tr>
                  <td className="fw-semibold">Department:</td>
                  <td>{employee.departmentName || 'Not assigned'}</td>
                </tr>
                <tr>
                  <td className="fw-semibold">Position:</td>
                  <td>{employee.jobTitle || 'Not assigned'}</td>
                </tr>
                <tr>
                  <td className="fw-semibold">Join Date:</td>
                  <td>{formatDate(employee.hireDate)}</td>
                </tr>
              </table>
            </div>
            <div className="col-md-6">
              <h5 className="text-primary mb-3">Payroll Information</h5>
              <table className="table table-borderless">
                <tr>
                  <td className="fw-semibold">Payroll ID:</td>
                  <td>{payroll.payrollId}</td>
                </tr>
                <tr>
                  <td className="fw-semibold">Pay Period:</td>
                  <td>{getMonthName(payroll.month)} {payroll.year}</td>
                </tr>
                <tr>
                  <td className="fw-semibold">Status:</td>
                  <td>
                    <span className={getStatusBadgeClass(payroll.status)}>
                      {payroll.status}
                    </span>
                  </td>
                </tr>
                <tr>
                  <td className="fw-semibold">Generated Date:</td>
                  <td>{formatDate(payroll.generatedDate)}</td>
                </tr>
                {payroll.processedDate && (
                  <tr>
                    <td className="fw-semibold">Processed Date:</td>
                    <td>{formatDate(payroll.processedDate)}</td>
                  </tr>
                )}
              </table>
            </div>
          </div>

          <div className="row">
            <div className="col-12">
              <h5 className="text-primary mb-3">Salary Breakdown</h5>
              <div className="table-responsive">
                <table className="table table-bordered">
                  <thead className="table-light">
                    <tr>
                      <th>Description</th>
                      <th className="text-end">Amount</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td className="fw-semibold">Basic Salary</td>
                      <td className="text-end fw-semibold">{formatCurrency(payroll.baseSalary)}</td>
                    </tr>
                    <tr>
                      <td>Allowances</td>
                      <td className="text-end text-success">+{formatCurrency(payroll.allowances)}</td>
                    </tr>
                    <tr>
                      <td>Deductions</td>
                      <td className="text-end text-danger">-{formatCurrency(payroll.deductions)}</td>
                    </tr>
                    <tr className="table-primary">
                      <td className="fw-bold fs-5">NET SALARY</td>
                      <td className="text-end fw-bold fs-5 text-success">
                        {formatCurrency(payroll.netSalary)}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          <div className="row mt-4">
            <div className="col-12">
              <div className="border-top pt-3">
                <p className="text-muted small mb-0">
                  <strong>Note:</strong> This is a computer-generated payslip. 
                  No signature is required. For any queries, please contact the HR department.
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="card-footer bg-light text-center">
          <small className="text-muted">
            © 2024 Payroll Management System. All rights reserved.
          </small>
        </div>
      </div>

    </div>
  )
}

export default PayrollDetails
