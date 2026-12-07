package com.payroll.service;

import com.payroll.dto.PayrollDto;
import com.payroll.model.Attendance;
import com.payroll.model.Employee;
import com.payroll.model.LeaveRequest;
import com.payroll.model.Payroll;
import com.payroll.model.User;
import com.payroll.repository.AttendanceRepository;
import com.payroll.repository.EmployeeRepository;
import com.payroll.repository.LeaveRequestRepository;
import com.payroll.repository.PayrollRepository;
import com.payroll.service.impl.PayrollServiceImpl;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class PayrollCalculationTest {
    private static final Long EMPLOYEE_ID = 7L;

    @Mock private PayrollRepository payrollRepository;
    @Mock private EmployeeRepository employeeRepository;
    @Mock private LeaveRequestRepository leaveRequestRepository;
    @Mock private AttendanceRepository attendanceRepository;
    @Mock private RecentActivityService recentActivityService;

    @InjectMocks private PayrollServiceImpl payrollService;

    private Employee employee;
    private List<Attendance> attendance;
    private List<LeaveRequest> approvedLeaves;

    @BeforeEach
    void setUp() {
        User user = new User();
        user.setUserId(12L);
        user.setUsername("employee-one");
        user.setEmail("employee@example.com");
        user.setRole(User.Role.EMPLOYEE);

        employee = new Employee();
        employee.setEmployeeId(EMPLOYEE_ID);
        employee.setFirstName("Employee");
        employee.setLastName("One");
        employee.setUser(user);

        attendance = new ArrayList<>();
        approvedLeaves = new ArrayList<>();
        when(employeeRepository.findById(EMPLOYEE_ID)).thenReturn(Optional.of(employee));
    }

    @Test
    void countsHalfDaysAndOverlappingPaidLeaveOnlyOnce() {
        stubPeriodAndSave(6, 2026);
        when(attendanceRepository.findByEmployeeAndDateBetween(eq(employee), any(), any())).thenAnswer(invocation -> attendance);
        when(leaveRequestRepository.findByEmployeeAndStatusAndDateRange(
                eq(employee), eq(LeaveRequest.LeaveStatus.APPROVED), any(), any())).thenAnswer(invocation -> approvedLeaves);
        attendance.add(attendance(LocalDate.of(2026, 6, 1), Attendance.AttendanceStatus.PRESENT));
        attendance.add(attendance(LocalDate.of(2026, 6, 2), Attendance.AttendanceStatus.HALF_DAY));
        attendance.add(attendance(LocalDate.of(2026, 6, 3), Attendance.AttendanceStatus.LATE));
        approvedLeaves.add(leave(LocalDate.of(2026, 6, 2), LocalDate.of(2026, 6, 4), LeaveRequest.LeaveType.PAID));

        PayrollDto result = payrollService.createPayroll(payroll(3000, 100, 50));

        assertMoney("2650.00", result.getDeductions());
        assertMoney("450.00", result.getNetSalary());
    }

    @Test
    void paysHalfDayAsHalfDayWhenNoPaidLeaveCoversIt() {
        stubPeriodAndSave(6, 2026);
        when(attendanceRepository.findByEmployeeAndDateBetween(eq(employee), any(), any())).thenAnswer(invocation -> attendance);
        attendance.add(attendance(LocalDate.of(2026, 6, 1), Attendance.AttendanceStatus.HALF_DAY));

        PayrollDto result = payrollService.createPayroll(payroll(3000, 0, 0));

        assertMoney("2950.00", result.getDeductions());
        assertMoney("50.00", result.getNetSalary());
    }

    @Test
    void fullAttendanceInA31DayMonthDoesNotPayMoreThanMonthlyBaseSalary() {
        for (int day = 1; day <= 31; day++) {
            attendance.add(attendance(LocalDate.of(2026, 1, day), Attendance.AttendanceStatus.PRESENT));
        }
        stubPeriodAndSave(1, 2026);
        when(attendanceRepository.findByEmployeeAndDateBetween(eq(employee), any(), any())).thenAnswer(invocation -> attendance);

        PayrollDto result = payrollService.createPayroll(payroll(3000, 0, 0, 1, 2026));

        assertMoney("3000.00", result.getNetSalary());
        assertMoney("0.00", result.getDeductions());
    }

    @Test
    void doesNotCreatePayrollForAnAdminAccount() {
        employee.getUser().setRole(User.Role.ADMIN);

        assertThrows(IllegalArgumentException.class, () -> payrollService.createPayroll(payroll(3000, 0, 0)));
        verify(payrollRepository, never()).save(any(Payroll.class));
    }

    private PayrollDto payroll(int base, int allowances, int deductions) {
        return payroll(base, allowances, deductions, 6, 2026);
    }

    private void stubPeriodAndSave(int month, int year) {
        when(payrollRepository.findByEmployeeAndMonthAndYear(employee, month, year)).thenReturn(Optional.empty());
        when(payrollRepository.save(any(Payroll.class))).thenAnswer(invocation -> invocation.getArgument(0));
    }

    private PayrollDto payroll(int base, int allowances, int deductions, int month, int year) {
        PayrollDto dto = new PayrollDto();
        dto.setEmployeeId(EMPLOYEE_ID);
        dto.setMonth(month);
        dto.setYear(year);
        dto.setBaseSalary(BigDecimal.valueOf(base));
        dto.setAllowances(BigDecimal.valueOf(allowances));
        dto.setDeductions(BigDecimal.valueOf(deductions));
        return dto;
    }

    private Attendance attendance(LocalDate date, Attendance.AttendanceStatus status) {
        Attendance record = new Attendance();
        record.setEmployee(employee);
        record.setDate(date);
        record.setStatus(status);
        return record;
    }

    private LeaveRequest leave(LocalDate start, LocalDate end, LeaveRequest.LeaveType type) {
        LeaveRequest request = new LeaveRequest();
        request.setEmployee(employee);
        request.setStartDate(start);
        request.setEndDate(end);
        request.setLeaveType(type);
        request.setStatus(LeaveRequest.LeaveStatus.APPROVED);
        return request;
    }

    private void assertMoney(String expected, BigDecimal actual) {
        assertEquals(0, new BigDecimal(expected).compareTo(actual));
    }
}
