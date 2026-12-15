// PayrollServiceImpl.java
package com.payroll.service.impl;

import com.payroll.dto.PayrollDto;
import com.payroll.exception.ResourceNotFoundException;
import com.payroll.model.Employee;
import com.payroll.model.Payroll;
import com.payroll.repository.EmployeeRepository;
import com.payroll.repository.PayrollRepository;
import com.payroll.service.PayrollService;
import com.payroll.service.RecentActivityService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.YearMonth;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

@Service
public class PayrollServiceImpl implements PayrollService {
    private final PayrollRepository payrollRepository;
    private final EmployeeRepository employeeRepository;
    private final com.payroll.repository.LeaveRequestRepository leaveRequestRepository;
    private final com.payroll.repository.AttendanceRepository attendanceRepository;
    private final RecentActivityService recentActivityService;

    public PayrollServiceImpl(PayrollRepository payrollRepository, EmployeeRepository employeeRepository, 
                              com.payroll.repository.LeaveRequestRepository leaveRequestRepository,
                              com.payroll.repository.AttendanceRepository attendanceRepository,
                              RecentActivityService recentActivityService) {
        this.payrollRepository = payrollRepository;
        this.employeeRepository = employeeRepository;
        this.leaveRequestRepository = leaveRequestRepository;
        this.attendanceRepository = attendanceRepository;
        this.recentActivityService = recentActivityService;
    }

    @Override
    public List<PayrollDto> getAllPayrolls() {
        return payrollRepository.findAll().stream()
                .filter(this::belongsToEmployeeAccount)
                .map(this::convertToDto)
                .collect(Collectors.toList());
    }

    @Override
    public List<PayrollDto> getPayrollsByEmployee(Long employeeId) {
        Employee employee = employeeRepository.findById(employeeId)
                .orElseThrow(() -> new ResourceNotFoundException("Employee not found with id: " + employeeId));
        if (!belongsToEmployeeAccount(employee)) {
            throw new ResourceNotFoundException("Admin accounts do not have payroll records");
        }
        
        return payrollRepository.findByEmployee(employee).stream()
                .map(this::convertToDto)
                .collect(Collectors.toList());
    }

    @Override
    public List<PayrollDto> getPayrollsByMonthAndYear(Integer month, Integer year) {
        return payrollRepository.findByMonthAndYear(month, year).stream()
                .filter(this::belongsToEmployeeAccount)
                .map(this::convertToDto)
                .collect(Collectors.toList());
    }

    @Override
    public PayrollDto getPayrollById(Long id) {
        Payroll payroll = payrollRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Payroll not found with id: " + id));
        if (!belongsToEmployeeAccount(payroll)) {
            throw new ResourceNotFoundException("Payroll not found with id: " + id);
        }
        return convertToDto(payroll);
    }

    @Override
    @Transactional
    public PayrollDto createPayroll(PayrollDto payrollDto) {
        validatePayPeriod(payrollDto.getMonth(), payrollDto.getYear());
        Employee employee = employeeRepository.findById(payrollDto.getEmployeeId())
                .orElseThrow(() -> new ResourceNotFoundException("Employee not found with id: " + payrollDto.getEmployeeId()));

        if (employee.getUser() == null || employee.getUser().getRole() != com.payroll.model.User.Role.EMPLOYEE) {
            throw new IllegalArgumentException("Payroll can only be created for employee accounts");
        }
        if (!employee.getIsActive() || !employee.getUser().isEnabled()) {
            throw new IllegalArgumentException("Payroll cannot be created for an inactive employee");
        }
        
        // Check if payroll already exists for this employee and period
        if (payrollRepository.findByEmployeeAndMonthAndYear(employee, payrollDto.getMonth(), payrollDto.getYear()).isPresent()) {
            throw new RuntimeException("Payroll already exists for this employee and period");
        }
        
        // Auto-fetch Base Salary from Job Role if not provided
        BigDecimal baseSalary = payrollDto.getBaseSalary();
        if (baseSalary == null && employee.getJobRole() != null) {
            baseSalary = employee.getJobRole().getBaseSalary();
        }
        if (baseSalary == null) {
            throw new IllegalArgumentException("Enter a base salary or assign a job role with a salary");
        }
        if (baseSalary.signum() < 0) {
            throw new IllegalArgumentException("Base salary cannot be negative");
        }
        YearMonth yearMonth = YearMonth.of(payrollDto.getYear(), payrollDto.getMonth());
        LocalDate startOfMonth = yearMonth.atDay(1);
        LocalDate endOfMonth = yearMonth.atEndOfMonth();

        List<com.payroll.model.LeaveRequest> approvedLeaves = leaveRequestRepository.findByEmployeeAndStatusAndDateRange(
                employee,
                com.payroll.model.LeaveRequest.LeaveStatus.APPROVED,
                startOfMonth,
                endOfMonth
        );

        // Only deduct for an explicitly recorded absence/half-day or approved unpaid
        // leave. Missing attendance is not automatically an absence; that would
        // incorrectly remove most of a monthly salary when payroll is created early.
        Map<LocalDate, BigDecimal> deductionUnitsByDate = new HashMap<>();
        Set<LocalDate> workedDates = new HashSet<>();
        Set<LocalDate> paidLeaveDates = new HashSet<>();
        List<com.payroll.model.Attendance> attendanceRecords = attendanceRepository.findByEmployeeAndDateBetween(
                employee, startOfMonth, endOfMonth);
        for (com.payroll.model.Attendance attendance : attendanceRecords) {
            if (attendance.getStatus() == com.payroll.model.Attendance.AttendanceStatus.PRESENT
                    || attendance.getStatus() == com.payroll.model.Attendance.AttendanceStatus.LATE) {
                workedDates.add(attendance.getDate());
            } else if (attendance.getStatus() == com.payroll.model.Attendance.AttendanceStatus.HALF_DAY) {
                deductionUnitsByDate.merge(attendance.getDate(), new BigDecimal("0.5"), BigDecimal::max);
            } else if (attendance.getStatus() == com.payroll.model.Attendance.AttendanceStatus.ABSENT) {
                deductionUnitsByDate.merge(attendance.getDate(), BigDecimal.ONE, BigDecimal::max);
            }
        }

        for (com.payroll.model.LeaveRequest leave : approvedLeaves) {
            LocalDate effectiveStart = leave.getStartDate().isBefore(startOfMonth) ? startOfMonth : leave.getStartDate();
            LocalDate effectiveEnd = leave.getEndDate().isAfter(endOfMonth) ? endOfMonth : leave.getEndDate();
            for (LocalDate date = effectiveStart; !date.isAfter(effectiveEnd); date = date.plusDays(1)) {
                if (leave.getLeaveType() == com.payroll.model.LeaveRequest.LeaveType.UNPAID) {
                    deductionUnitsByDate.merge(date, BigDecimal.ONE, BigDecimal::max);
                } else {
                    paidLeaveDates.add(date);
                }
            }
        }

        BigDecimal totalDeductionDays = deductionUnitsByDate.entrySet().stream()
                .filter(entry -> !workedDates.contains(entry.getKey()) && !paidLeaveDates.contains(entry.getKey()))
                .map(Map.Entry::getValue)
                .reduce(BigDecimal.ZERO, BigDecimal::add)
                .min(new BigDecimal("30"));
        BigDecimal dailySalary = baseSalary.divide(new BigDecimal("30"), 8, java.math.RoundingMode.HALF_UP);
        BigDecimal allowances = payrollDto.getAllowances() != null ? payrollDto.getAllowances() : BigDecimal.ZERO;
        BigDecimal manualDeductions = payrollDto.getDeductions() != null ? payrollDto.getDeductions() : BigDecimal.ZERO;
        if (allowances.signum() < 0 || manualDeductions.signum() < 0) {
            throw new IllegalArgumentException("Allowances and deductions cannot be negative");
        }

        BigDecimal attendancePenalty = dailySalary.multiply(totalDeductionDays)
                .setScale(2, java.math.RoundingMode.HALF_UP);
        BigDecimal totalDeductions = manualDeductions.add(attendancePenalty);
        BigDecimal grossSalary = baseSalary.add(allowances);
        if (totalDeductions.compareTo(grossSalary) > 0) {
            throw new IllegalArgumentException("Total deductions cannot exceed gross salary");
        }
        BigDecimal netSalary = grossSalary.subtract(totalDeductions);

        Payroll payroll = new Payroll();
        payroll.setEmployee(employee);
        payroll.setMonth(payrollDto.getMonth());
        payroll.setYear(payrollDto.getYear());
        payroll.setBaseSalary(baseSalary);
        payroll.setAllowances(allowances);
        payroll.setDeductions(totalDeductions);
        payroll.setNetSalary(netSalary);
        
        Payroll savedPayroll = payrollRepository.save(payroll);
        recentActivityService.logActivity("Payroll generated for " + employee.getFirstName() + " " + employee.getLastName(), "PAYROLL");
        return convertToDto(savedPayroll);
    }

    @Override
    @Transactional
    public List<PayrollDto> generateAllPayrolls(Integer month, Integer year) {
        validatePayPeriod(month, year);
        List<Employee> employees = employeeRepository.findAll();
        List<PayrollDto> generatedPayrolls = new java.util.ArrayList<>();

        for (Employee employee : employees) {
            if (employee.getUser() == null
                    || employee.getUser().getRole() != com.payroll.model.User.Role.EMPLOYEE
                    || !employee.getIsActive()
                    || !employee.getUser().isEnabled()) {
                continue;
            }
            // Check if payroll already exists
            if (payrollRepository.findByEmployeeAndMonthAndYear(employee, month, year).isPresent()) {
                continue; 
            }

            try {
                PayrollDto payrollDto = new PayrollDto();
                payrollDto.setEmployeeId(employee.getEmployeeId());
                payrollDto.setMonth(month);
                payrollDto.setYear(year);
                payrollDto.setBaseSalary(employee.getJobRole() != null ? employee.getJobRole().getBaseSalary() : BigDecimal.ZERO);
                payrollDto.setAllowances(BigDecimal.ZERO);
                payrollDto.setDeductions(BigDecimal.ZERO);

                generatedPayrolls.add(createPayroll(payrollDto));
            } catch (Exception e) {
                // Log error and continue with next employee
                System.err.println("Error generating payroll for employee " + employee.getEmployeeId() + ": " + e.getMessage());
            }
        }
        
        return generatedPayrolls;
    }

    @Override
    @Transactional
    public PayrollDto processPayroll(Long id) {
        Payroll payroll = payrollRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Payroll not found with id: " + id));
        
        payroll.setStatus(Payroll.PayrollStatus.PROCESSED);
        payroll.setProcessedDate(LocalDateTime.now());
        
        Payroll processedPayroll = payrollRepository.save(payroll);
        recentActivityService.logActivity("Payroll processed for " + payroll.getEmployee().getFirstName() + " " + payroll.getEmployee().getLastName(), "PAYROLL");
        return convertToDto(processedPayroll);
    }

    @Override
    public void deletePayroll(Long id) {
        Payroll payroll = payrollRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Payroll not found with id: " + id));
        payrollRepository.delete(payroll);
        recentActivityService.logActivity("Payroll deleted for " + payroll.getEmployee().getFirstName() + " " + payroll.getEmployee().getLastName(), "PAYROLL");
    }

    private PayrollDto convertToDto(Payroll payroll) {
        PayrollDto dto = new PayrollDto();
        dto.setPayrollId(payroll.getPayrollId());
        dto.setEmployeeId(payroll.getEmployee().getEmployeeId());
        dto.setEmployeeName(payroll.getEmployee().getFirstName() + " " + payroll.getEmployee().getLastName());
        dto.setMonth(payroll.getMonth());
        dto.setYear(payroll.getYear());
        dto.setBaseSalary(payroll.getBaseSalary());
        dto.setAllowances(payroll.getAllowances());
        dto.setDeductions(payroll.getDeductions());
        dto.setNetSalary(payroll.getNetSalary());
        dto.setStatus(payroll.getStatus().name());
        dto.setGeneratedDate(payroll.getGeneratedDate());
        dto.setProcessedDate(payroll.getProcessedDate());
        return dto;
    }

    private boolean belongsToEmployeeAccount(Payroll payroll) {
        return belongsToEmployeeAccount(payroll.getEmployee());
    }

    private boolean belongsToEmployeeAccount(Employee employee) {
        return employee.getUser() != null
                && employee.getUser().getRole() == com.payroll.model.User.Role.EMPLOYEE;
    }

    private void validatePayPeriod(Integer month, Integer year) {
        if (month == null || month < 1 || month > 12) {
            throw new IllegalArgumentException("Payroll month must be between 1 and 12");
        }
        if (year == null || year < 2000 || year > 2100) {
            throw new IllegalArgumentException("Payroll year must be between 2000 and 2100");
        }
    }

}
