// LeaveServiceImpl.java
package com.payroll.service.impl;

import com.payroll.dto.LeaveRequestDto;
import com.payroll.exception.ResourceNotFoundException;
import com.payroll.model.Employee;
import com.payroll.model.LeaveRequest;
import com.payroll.repository.EmployeeRepository;
import com.payroll.repository.LeaveRequestRepository;
import com.payroll.service.LeaveService;
import com.payroll.service.SmartMessageService;
import com.payroll.service.RecentActivityService;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

@Service
public class LeaveServiceImpl implements LeaveService {
	
	private final SmartMessageService smartMessageService;
    private final LeaveRequestRepository leaveRequestRepository;
    private final EmployeeRepository employeeRepository;
    private final RecentActivityService recentActivityService;

    public LeaveServiceImpl(LeaveRequestRepository leaveRequestRepository, EmployeeRepository employeeRepository, 
                            SmartMessageService smartMessageService, RecentActivityService recentActivityService) {
        this.leaveRequestRepository = leaveRequestRepository;
        this.employeeRepository = employeeRepository;
        this.smartMessageService = smartMessageService;
        this.recentActivityService = recentActivityService;
    }

    @Override
    public List<LeaveRequestDto> getAllLeaveRequests() {
        return leaveRequestRepository.findAll().stream()
                .map(this::convertToDto)
                .collect(Collectors.toList());
    }

    @Override
    public List<LeaveRequestDto> getLeaveRequestsByEmployee(Long employeeId) {
        Employee employee = employeeRepository.findById(employeeId)
                .orElseThrow(() -> new ResourceNotFoundException("Employee not found with id: " + employeeId));
        
        return leaveRequestRepository.findByEmployee(employee).stream()
                .map(this::convertToDto)
                .collect(Collectors.toList());
    }

    @Override
    public List<LeaveRequestDto> getPendingLeaveRequests() {
        return leaveRequestRepository.findByStatus(LeaveRequest.LeaveStatus.PENDING).stream()
                .map(this::convertToDto)
                .collect(Collectors.toList());
    }

    @Override
    public LeaveRequestDto getLeaveRequestById(Long id) {
        LeaveRequest leaveRequest = leaveRequestRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Leave request not found with id: " + id));
        return convertToDto(leaveRequest);
    }

    @Override
    @Transactional
    public LeaveRequestDto createLeaveRequest(LeaveRequestDto leaveRequestDto) {
        if (leaveRequestDto.getEndDate().isBefore(leaveRequestDto.getStartDate())) {
            throw new IllegalArgumentException("End date must be on or after the start date");
        }
        Employee employee = employeeRepository.findById(leaveRequestDto.getEmployeeId())
                .orElseThrow(() -> new ResourceNotFoundException("Employee not found with id: " + leaveRequestDto.getEmployeeId()));
        
        long requestedDays = java.time.temporal.ChronoUnit.DAYS.between(
                leaveRequestDto.getStartDate(), leaveRequestDto.getEndDate()) + 1;
        if (employee.getLeaveBalance() == null || employee.getLeaveBalance() < requestedDays) {
            throw new IllegalArgumentException("Insufficient leave balance for this request");
        }
        
        LeaveRequest leaveRequest = new LeaveRequest();
        leaveRequest.setEmployee(employee);
        leaveRequest.setStartDate(leaveRequestDto.getStartDate());
        leaveRequest.setEndDate(leaveRequestDto.getEndDate());
        leaveRequest.setLeaveType(LeaveRequest.LeaveType.valueOf(leaveRequestDto.getLeaveType()));
        leaveRequest.setReason(leaveRequestDto.getReason());
        
        LeaveRequest savedLeaveRequest = leaveRequestRepository.save(leaveRequest);
        recentActivityService.logActivity(employee.getFirstName() + " requested " + leaveRequestDto.getLeaveType() + " leave", "LEAVE");
        return convertToDto(savedLeaveRequest);
    }

    @Override
    @Transactional
    public LeaveRequestDto updateLeaveRequestStatus(Long id, String status, Long processedBy, String processedByUsername) {
        LeaveRequest leaveRequest = leaveRequestRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Leave request not found with id: " + id));

        if (leaveRequest.getStatus() != LeaveRequest.LeaveStatus.PENDING) {
            throw new IllegalStateException("This leave request has already been processed");
        }
        
        Employee processor = processedBy == null ? null : employeeRepository.findById(processedBy)
                .orElseThrow(() -> new ResourceNotFoundException("Employee not found with id: " + processedBy));
        
        LeaveRequest.LeaveStatus newStatus;
        try {
            newStatus = LeaveRequest.LeaveStatus.valueOf(status);
        } catch (IllegalArgumentException exception) {
            throw new IllegalArgumentException("Leave status must be APPROVED or REJECTED");
        }
        if (newStatus == LeaveRequest.LeaveStatus.PENDING) {
            throw new IllegalArgumentException("A processed leave request cannot return to PENDING");
        }
        leaveRequest.setStatus(newStatus);
        leaveRequest.setProcessedBy(processor);
        leaveRequest.setProcessedByUsername(processedByUsername);
        leaveRequest.setProcessedDate(LocalDateTime.now());
        
        // If approved, deduct leave balance
        if (newStatus == LeaveRequest.LeaveStatus.APPROVED) {
            Employee employee = leaveRequest.getEmployee();
            long daysRequested = java.time.temporal.ChronoUnit.DAYS.between(
                leaveRequest.getStartDate(), leaveRequest.getEndDate()) + 1;
            
            if (employee.getLeaveBalance() < daysRequested) {
                throw new RuntimeException("Insufficient leave balance for approval");
            }
            
            employee.setLeaveBalance(employee.getLeaveBalance() - (int) daysRequested);
            employeeRepository.save(employee);
        }
        
        LeaveRequest updatedLeaveRequest = leaveRequestRepository.save(leaveRequest);
        recentActivityService.logActivity("Leave " + status.toLowerCase() + " for " + leaveRequest.getEmployee().getFirstName(), "LEAVE");
        return convertToDto(updatedLeaveRequest);
    }

    @Override
    public void deleteLeaveRequest(Long id) {
        LeaveRequest leaveRequest = leaveRequestRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Leave request not found with id: " + id));
        leaveRequestRepository.delete(leaveRequest);
        recentActivityService.logActivity("Leave request deleted for " + leaveRequest.getEmployee().getFirstName(), "LEAVE");
    }

    private LeaveRequestDto convertToDto(LeaveRequest leaveRequest) {
        LeaveRequestDto dto = new LeaveRequestDto();
        dto.setLeaveId(leaveRequest.getLeaveId());
        dto.setEmployeeId(leaveRequest.getEmployee().getEmployeeId());
        dto.setEmployeeName(
                leaveRequest.getEmployee().getFirstName() + " " + 
                leaveRequest.getEmployee().getLastName()
            );
        dto.setStartDate(leaveRequest.getStartDate());
        dto.setEndDate(leaveRequest.getEndDate());
        dto.setLeaveType(leaveRequest.getLeaveType().name());
        dto.setReason(leaveRequest.getReason());
        dto.setStatus(leaveRequest.getStatus().name());
        dto.setAppliedDate(leaveRequest.getAppliedDate());
        dto.setProcessedDate(leaveRequest.getProcessedDate());
        
        // 🤖 ADD AI MESSAGE HERE
        dto.setAiMessage(smartMessageService.generateLeaveStatusMessage(leaveRequest));
        
        if (leaveRequest.getProcessedBy() != null) {
            dto.setProcessedBy(leaveRequest.getProcessedBy().getEmployeeId());
        }
        dto.setProcessedByUsername(leaveRequest.getProcessedByUsername());
        
        return dto;
    }
}
