from typing import Optional
from pydantic import BaseModel, EmailStr

class LoginRequest(BaseModel):
    email: EmailStr
    password: str

class DoctorRegister(BaseModel):
    full_name: str
    email: EmailStr
    password: str
    phone: Optional[str] = None
    specialization: str
    qualification: Optional[str] = "MBBS, FCPS"
    experience_years: Optional[int] = 1
    consultation_fee: float = 1500.0
    available_days: Optional[str] = "Mon, Tue, Wed, Thu, Fri"
    available_time: Optional[str] = "09:00 AM - 05:00 PM"
    bio: Optional[str] = None

class PatientRegister(BaseModel):
    full_name: str
    email: EmailStr
    password: str
    phone: Optional[str] = None
    age: Optional[int] = None
    gender: Optional[str] = None
    blood_group: Optional[str] = None
    address: Optional[str] = None
    allergies: Optional[str] = "None"
    medical_history: Optional[str] = "No major history"

class AppointmentCreate(BaseModel):
    doctor_id: int
    appointment_date: str
    appointment_time: str
    reason: Optional[str] = None

class EMRCreate(BaseModel):
    appointment_id: int
    diagnosis: str
    doctor_notes: Optional[str] = None
    prescription: str
    treatment_plan: Optional[str] = None