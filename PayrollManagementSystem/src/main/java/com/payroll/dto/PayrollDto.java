package com.payroll.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class PayrollDto {
    private Long payrollId;
    @NotNull(message = "Employee is required")
    private Long employeeId;
    private String employeeName;
    @NotNull(message = "Payroll month is required")
    @Min(value = 1, message = "Payroll month must be between 1 and 12")
    @Max(value = 12, message = "Payroll month must be between 1 and 12")
    private Integer month;
    @NotNull(message = "Payroll year is required")
    @Min(value = 2000, message = "Payroll year must be between 2000 and 2100")
    @Max(value = 2100, message = "Payroll year must be between 2000 and 2100")
    private Integer year;
    @DecimalMin(value = "0.0", message = "Base salary cannot be negative")
    private BigDecimal baseSalary;
    @DecimalMin(value = "0.0", message = "Allowances cannot be negative")
    private BigDecimal allowances;
    @DecimalMin(value = "0.0", message = "Deductions cannot be negative")
    private BigDecimal deductions;
    private BigDecimal netSalary;
    private String status;
    private LocalDateTime generatedDate;
    private LocalDateTime processedDate;
}
