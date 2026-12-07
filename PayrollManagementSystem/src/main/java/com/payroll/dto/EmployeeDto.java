package com.payroll.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.math.BigDecimal;
import java.time.LocalDate;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class EmployeeDto {
    private Long employeeId;
    
    @NotNull
    private Long userId;
    
    @NotBlank
    private String firstName;
    
    @NotBlank
    private String lastName;
    
    private LocalDate dateOfBirth;
    @Pattern(regexp = "^$|^[0-9]{10}$", message = "Phone number must contain exactly 10 digits")
    private String phoneNumber;
    @Size(max = 500, message = "Address cannot exceed 500 characters")
    private String address;
    
    @NotNull
    private LocalDate hireDate;
    
    private Long departmentId;
    private String departmentName;
    private Long jobId;
    private String jobTitle;
    private Integer leaveBalance;
    private Boolean active = true;
    private BigDecimal jobBaseSalary;
    private String faceDescriptor;

    @JsonProperty("isActive")
    public Boolean getActive() {
        return active;
    }

    @JsonProperty("isActive")
    public void setActive(Boolean active) {
        this.active = active;
    }
}
