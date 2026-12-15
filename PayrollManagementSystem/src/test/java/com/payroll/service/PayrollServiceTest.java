package com.payroll.service;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import com.payroll.model.Employee;
import com.payroll.model.Payroll;
import com.payroll.model.User;
import com.payroll.repository.EmployeeRepository;
import com.payroll.repository.PayrollRepository;
import com.payroll.service.impl.PayrollServiceImpl;

import java.util.Arrays;
import java.util.Optional;

@ExtendWith(MockitoExtension.class)
class PayrollServiceTest {

    @Mock
    private PayrollRepository payrollRepository;
    
    @Mock
    private EmployeeRepository employeeRepository;

    @InjectMocks
    private PayrollServiceImpl payrollService;

    @Test
    void getAllPayrolls_Success() {
        // Arrange
        Payroll payroll = new Payroll();
        payroll.setPayrollId(1L);
        payroll.setMonth(6);
        payroll.setYear(2024);
        
        payroll.setEmployee(employee());
        
        when(payrollRepository.findAll()).thenReturn(Arrays.asList(payroll));

        // Act
        var result = payrollService.getAllPayrolls();

        // Assert
        assertEquals(1, result.size());
        assertEquals("Test Employee", result.get(0).getEmployeeName());
        verify(payrollRepository).findAll();
    }

    @Test
    void getPayrollById_Success() {
        // Arrange
        Payroll payroll = new Payroll();
        payroll.setPayrollId(1L);
        
        payroll.setEmployee(employee());
        
        when(payrollRepository.findById(1L)).thenReturn(Optional.of(payroll));

        // Act
        var result = payrollService.getPayrollById(1L);

        // Assert
        assertEquals(1L, result.getPayrollId());
        verify(payrollRepository).findById(1L);
    }

    private Employee employee() {
        User user = new User();
        user.setRole(User.Role.EMPLOYEE);

        Employee employee = new Employee();
        employee.setEmployeeId(1L);
        employee.setFirstName("Test");
        employee.setLastName("Employee");
        employee.setUser(user);
        return employee;
    }
}
