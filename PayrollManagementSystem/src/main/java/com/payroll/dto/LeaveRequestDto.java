package com.payroll.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import jakarta.validation.constraints.FutureOrPresent;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class LeaveRequestDto {
    private Long leaveId;
    @NotNull(message = "Employee is required")
    private Long employeeId;
    private String employeeName;
    @NotNull(message = "Start date is required")
    @FutureOrPresent(message = "Start date cannot be in the past")
    private LocalDate startDate;
    @NotNull(message = "End date is required")
    @FutureOrPresent(message = "End date cannot be in the past")
    private LocalDate endDate;
    @NotBlank(message = "Leave type is required")
    @Pattern(regexp = "SICK|CASUAL|PAID|UNPAID", message = "Choose a valid leave type")
    private String leaveType;
    @NotBlank(message = "Reason is required")
    @Size(max = 500, message = "Reason cannot exceed 500 characters")
    private String reason;
    private String status;
    private LocalDateTime appliedDate;
    private LocalDateTime processedDate;
    private String aiMessage;
    private Long processedBy;
    private String processedByUsername;
}
