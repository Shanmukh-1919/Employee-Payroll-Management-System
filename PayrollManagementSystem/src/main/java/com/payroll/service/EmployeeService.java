package com.payroll.service;

import com.payroll.dto.EmployeeDto;
import java.util.List;

public interface EmployeeService {
    List<EmployeeDto> getAllEmployees();
    EmployeeDto getEmployeeById(Long id);
    EmployeeDto getEmployeeByUserId(Long userId);
    EmployeeDto createEmployee(EmployeeDto employeeDto);
    EmployeeDto updateEmployee(Long id, EmployeeDto employeeDto);
    EmployeeDto updateEmployeeStatus(Long id, boolean active);
    void deleteEmployee(Long id);
    void uploadFace(Long id, org.springframework.web.multipart.MultipartFile file);
}
