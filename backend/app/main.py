import uuid
from fastapi import FastAPI, Depends, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from sqlalchemy.orm import Session
from .database import Base, engine, get_db
from . import models, schemas, auth

Base.metadata.create_all(bind=engine)

app = FastAPI(title="MediCore AI - Complete Clinic OS", version="2.1.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class MedicineCreate(BaseModel):
    name: str
    category: str
    stock_quantity: int
    unit_price: float
    expiry_date: str
    supplier: str

class LabTestCreate(BaseModel):
    patient_id: int
    test_name: str
    category: str = "Pathology"
    result_summary: str = "Sample collected, awaiting results"
    status: str = "pending"

class LabTestUpdate(BaseModel):
    status: str
    result_summary: str

class AppointmentStatusUpdate(BaseModel):
    status: str

class AIChatRequest(BaseModel):
    message: str

# =========================================================
# AUTO-SEED REALISTIC CLINIC DATA ON FIRST STARTUP
# =========================================================
@app.on_event("startup")
def seed_initial_clinic_data():
    db = next(get_db())

    if not db.query(models.User).filter(models.User.email == "admin@medicore.ai").first():
        db.add(models.User(
            full_name="Super Admin",
            email="admin@medicore.ai",
            phone="0300-1112223",
            hashed_password=auth.hash_password("admin123"),
            role="admin"
        ))
        db.commit()

    if db.query(models.DoctorProfile).count() == 0:
        doctors_seed = [
            {
                "full_name": "Dr. Saad Qazi",
                "email": "saad.doctor@medicore.ai",
                "phone": "0301-4455667",
                "specialization": "Cardiologist & Internal Medicine",
                "qualification": "MBBS, FCPS (Cardiology)",
                "experience_years": 8,
                "consultation_fee": 2500.0,
                "available_days": "Mon, Tue, Wed, Thu, Fri",
                "available_time": "10:00 AM - 04:00 PM",
                "bio": "Senior Consultant Cardiologist specializing in preventive heart care."
            },
            {
                "full_name": "Dr. Ayesha Tariq",
                "email": "ayesha@medicore.ai",
                "phone": "0321-7788990",
                "specialization": "Dermatologist",
                "qualification": "MBBS, MCPS (Dermatology)",
                "experience_years": 6,
                "consultation_fee": 2000.0,
                "available_days": "Mon, Wed, Fri, Sat",
                "available_time": "12:00 PM - 06:00 PM",
                "bio": "Clinical & cosmetic skin specialist."
            },
            {
                "full_name": "Dr. Hamza Malik",
                "email": "hamza@medicore.ai",
                "phone": "0333-9988776",
                "specialization": "Neurologist",
                "qualification": "MBBS, MD (Neurology)",
                "experience_years": 10,
                "consultation_fee": 3000.0,
                "available_days": "Tue, Thu, Sat",
                "available_time": "02:00 PM - 08:00 PM",
                "bio": "Specialist in migraine and neuro-rehabilitation."
            }
        ]
        created_docs = []
        for d in doctors_seed:
            u = models.User(
                full_name=d["full_name"], email=d["email"], phone=d["phone"],
                hashed_password=auth.hash_password("doctor123"), role="doctor"
            )
            db.add(u)
            db.flush()
            prof = models.DoctorProfile(
                user_id=u.id, specialization=d["specialization"], qualification=d["qualification"],
                experience_years=d["experience_years"], consultation_fee=d["consultation_fee"],
                available_days=d["available_days"], available_time=d["available_time"], bio=d["bio"]
            )
            db.add(prof)
            db.flush()
            created_docs.append(prof)

        patients_seed = [
            {"full_name": "Ali Raza", "email": "ali@medicore.ai", "phone": "0302-1234567", "code": "PT-1001", "age": 34, "gender": "Male", "blood_group": "B+", "allergies": "Penicillin", "history": "Mild Hypertension"},
            {"full_name": "Zainab Fatima", "email": "zainab@medicore.ai", "phone": "0312-7654321", "code": "PT-1002", "age": 27, "gender": "Female", "blood_group": "O+", "allergies": "Dust & Pollen", "history": "Seasonal Asthma"},
            {"full_name": "Usman Ghani", "email": "usman@medicore.ai", "phone": "0345-5544332", "code": "PT-1003", "age": 45, "gender": "Male", "blood_group": "A+", "allergies": "None", "history": "Type 2 Diabetes"}
        ]
        created_pts = []
        for p in patients_seed:
            u = models.User(
                full_name=p["full_name"], email=p["email"], phone=p["phone"],
                hashed_password=auth.hash_password("patient123"), role="patient"
            )
            db.add(u)
            db.flush()
            prof = models.PatientProfile(
                user_id=u.id, unique_patient_code=p["code"], age=p["age"], gender=p["gender"],
                blood_group=p["blood_group"], allergies=p["allergies"], medical_history=p["history"]
            )
            db.add(prof)
            db.flush()
            created_pts.append(prof)

        appt1 = models.Appointment(doctor_id=created_docs[0].id, patient_id=created_pts[0].id, appointment_date="2026-12-08", appointment_time="11:00 AM", reason="Chest tightness and elevated BP", status="completed")
        appt2 = models.Appointment(doctor_id=created_docs[0].id, patient_id=created_pts[2].id, appointment_date="2026-12-09", appointment_time="01:30 PM", reason="Routine ECG and cardiac follow-up", status="pending")
        appt3 = models.Appointment(doctor_id=created_docs[1].id, patient_id=created_pts[1].id, appointment_date="2026-12-09", appointment_time="03:00 PM", reason="Skin rash and allergic reaction", status="confirmed")
        db.add_all([appt1, appt2, appt3])
        db.flush()

        db.add(models.EMRRecord(
            appointment_id=appt1.id,
            diagnosis="Stage 1 Essential Hypertension",
            doctor_notes="BP 145/92 mmHg. Advised low-sodium diet.",
            prescription="Tab. Concor 5mg (1-0-0) for 30 days\nTab. Ascard 75mg (0-1-0)",
            treatment_plan="Recheck BP after 2 weeks"
        ))

        db.add_all([
            models.Invoice(patient_id=created_pts[0].id, appointment_id=appt1.id, consultation_fee=2500, medicine_charges=850, lab_charges=1200, total_amount=4550, payment_status="paid"),
            models.Invoice(patient_id=created_pts[2].id, appointment_id=appt2.id, consultation_fee=2500, total_amount=2500, payment_status="pending"),
            models.Invoice(patient_id=created_pts[1].id, appointment_id=appt3.id, consultation_fee=2000, total_amount=2000, payment_status="paid"),
        ])

        db.add_all([
            models.Medicine(name="Concor 5mg Tablets", category="Cardiology", stock_quantity=120, unit_price=45.0, expiry_date="2027-08-15", supplier="Merck Pharma"),
            models.Medicine(name="Augmentin 625mg", category="Antibiotic", stock_quantity=14, unit_price=85.0, expiry_date="2027-03-10", supplier="GSK Pakistan"),
            models.Medicine(name="Panadol Extra 500mg", category="Analgesic", stock_quantity=250, unit_price=12.0, expiry_date="2028-01-20", supplier="Haleon"),
            models.Medicine(name="Risek 40mg Capsules", category="Gastro", stock_quantity=9, unit_price=60.0, expiry_date="2027-05-01", supplier="Getz Pharma"),
        ])

        db.add_all([
            models.LabTest(patient_id=created_pts[0].id, doctor_id=created_docs[0].id, test_name="Complete Lipid Profile", category="Biochemistry", status="completed", result_summary="Total Cholesterol: 215 mg/dL (Borderline High)"),
            models.LabTest(patient_id=created_pts[2].id, doctor_id=created_docs[0].id, test_name="HbA1c & Fasting Glucose", category="Pathology", status="pending", result_summary="Sample collected, processing in analyzer"),
        ])
        db.commit()


# ==========================================
# SMART CONVERSATIONAL AI ASSISTANT (ROMAN URDU + ENGLISH + LIVE DB)
# ==========================================
@app.post("/api/ai/chat")
def ai_assistant_chat(
    payload: AIChatRequest,
    current_user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(get_db)
):
    q = payload.message.strip().lower()
    name = current_user.full_name

    # Live DB stats
    total_pts = db.query(models.PatientProfile).count()
    total_docs = db.query(models.DoctorProfile).count()
    pending_appts = db.query(models.Appointment).filter(models.Appointment.status == "pending").count()
    low_meds = db.query(models.Medicine).filter(models.Medicine.stock_quantity < 15).all()
    invoices = db.query(models.Invoice).all()
    paid_rev = sum(i.total_amount for i in invoices if i.payment_status == "paid")

    # 1. Medical Guardrail (No independent diagnosis/prescription)
    if any(w in q for w in ["diagnos", "prescri", "medicine suggest", "konsi dawai", "dawai btao", "tablet", "bukhar", "fever", "dard", "pain"]):
        return {
            "reply": (
                f"Clinical Safety Policy: Main doctor ki jagah khud diagnosis ya dawai prescribe nahi kar sakta, {name}. "
                "Aap 'Find Doctors' ya 'Appointments' tab se specialist doctor ke sath visit book kar sakte hain taake doctor aapko proper prescription de sakein."
            )
        }

    # 2. Natural Greetings (Roman Urdu & English)
    if any(w in q for w in ["kia hal", "kya hal", "kesy ho", "kaise ho", "salam", "assalam", "hello", "hi ", "hey", "how are you"]):
        return {
            "reply": (
                f"Walaikum Assalam / Hello {name}! Main bilkul theek hoon. "
                f"MediCore AI mein aapka khush-amdeed! Abhi clinic mein {total_docs} specialists, {total_pts} registered patients, "
                f"aur {pending_appts} pending appointments hain. Bataiye main aapki kya madad kar sakta hoon?"
            )
        }

    # 3. Doctors & Timings
    if any(w in q for w in ["doctor", "specialist", "timing", "schedule", "fee", "saad", "ayesha", "hamza"]):
        docs = db.query(models.DoctorProfile).all()
        doc_lines = [f"• {d.user.full_name} ({d.specialization}) — Fee: Rs. {d.consultation_fee}, Timings: {d.available_time}" for d in docs]
        return {
            "reply": "Hamare clinic ke available specialists yeh hain:\n" + "\n".join(doc_lines)
        }

    # 4. Revenue, Analytics & Low Stock
    if any(w in q for w in ["revenue", "earning", "paisa", "report", "analytics", "stock", "pharmacy", "medicine"]):
        low_names = ", ".join([m.name for m in low_meds]) if low_meds else "None"
        return {
            "reply": (
                f"Live Clinic Analytics:\n"
                f"• Collected Revenue: Rs. {paid_rev}\n"
                f"• Total Patients: {total_pts} | Total Doctors: {total_docs}\n"
                f"• Low-Stock Pharmacy Alerts: {low_names}"
            )
        }

    # 5. Default Helpful Conversational Response
    return {
        "reply": (
            f"Ji {name}, main aapki baat samajh gaya! Aap mujhse clinic ke doctors ki timings, fees, "
            f"appointments ({pending_appts} pending), pharmacy stock, ya revenue stats ke baare mein pooch sakte hain."
        )
    }


# ==========================================
# AUTHENTICATION ENDPOINTS
# ==========================================
def _authenticate_by_role(payload: schemas.LoginRequest, expected_role: str, db: Session):
    user = db.query(models.User).filter(models.User.email == payload.email).first()
    if not user or not auth.verify_password(payload.password, user.hashed_password):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    if user.role != expected_role:
        raise HTTPException(status_code=403, detail=f"This portal is only for {expected_role.upper()} accounts.")
    token = auth.create_access_token({"sub": str(user.id), "role": user.role})
    return {
        "access_token": token,
        "token_type": "bearer",
        "user": {"id": user.id, "full_name": user.full_name, "email": user.email, "role": user.role}
    }

@app.post("/api/auth/login/admin")
def admin_login(payload: schemas.LoginRequest, db: Session = Depends(get_db)):
    return _authenticate_by_role(payload, "admin", db)

@app.post("/api/auth/login/doctor")
def doctor_login(payload: schemas.LoginRequest, db: Session = Depends(get_db)):
    return _authenticate_by_role(payload, "doctor", db)

@app.post("/api/auth/login/patient")
def patient_login(payload: schemas.LoginRequest, db: Session = Depends(get_db)):
    return _authenticate_by_role(payload, "patient", db)

@app.post("/api/auth/register/doctor")
def register_doctor(payload: schemas.DoctorRegister, db: Session = Depends(get_db)):
    if db.query(models.User).filter(models.User.email == payload.email).first():
        raise HTTPException(status_code=400, detail="Email already registered")
    user = models.User(
        full_name=payload.full_name, email=payload.email, phone=payload.phone,
        hashed_password=auth.hash_password(payload.password), role="doctor"
    )
    db.add(user)
    db.flush()
    db.add(models.DoctorProfile(
        user_id=user.id, specialization=payload.specialization, qualification=payload.qualification,
        experience_years=payload.experience_years, consultation_fee=payload.consultation_fee,
        available_days=payload.available_days, available_time=payload.available_time, bio=payload.bio
    ))
    db.commit()
    token = auth.create_access_token({"sub": str(user.id), "role": "doctor"})
    return {"message": "Doctor registered", "access_token": token, "role": "doctor"}

@app.post("/api/auth/register/patient")
def register_patient(payload: schemas.PatientRegister, db: Session = Depends(get_db)):
    if db.query(models.User).filter(models.User.email == payload.email).first():
        raise HTTPException(status_code=400, detail="Email already registered")
    user = models.User(
        full_name=payload.full_name, email=payload.email, phone=payload.phone,
        hashed_password=auth.hash_password(payload.password), role="patient"
    )
    db.add(user)
    db.flush()
    unique_code = f"PT-{uuid.uuid4().hex[:4].upper()}"
    db.add(models.PatientProfile(
        user_id=user.id, unique_patient_code=unique_code, age=payload.age,
        gender=payload.gender, blood_group=payload.blood_group,
        allergies=payload.allergies, medical_history=payload.medical_history
    ))
    db.commit()
    token = auth.create_access_token({"sub": str(user.id), "role": "patient"})
    return {"message": "Patient registered", "patient_code": unique_code, "access_token": token, "role": "patient"}


# ==========================================
# ADMIN, PHARMACY, LAB & BILLING ENDPOINTS
# ==========================================
@app.get("/api/admin/overview")
def admin_overview(current_user: models.User = Depends(auth.require_role("admin")), db: Session = Depends(get_db)):
    invoices = db.query(models.Invoice).all()
    return {
        "total_patients": db.query(models.PatientProfile).count(),
        "total_doctors": db.query(models.DoctorProfile).count(),
        "total_appointments": db.query(models.Appointment).count(),
        "pending_appointments": db.query(models.Appointment).filter(models.Appointment.status == "pending").count(),
        "completed_appointments": db.query(models.Appointment).filter(models.Appointment.status == "completed").count(),
        "total_revenue": sum(i.total_amount for i in invoices if i.payment_status == "paid"),
        "pending_payments": sum(i.total_amount for i in invoices if i.payment_status == "pending"),
    }

@app.get("/api/admin/doctors")
def admin_all_doctors(current_user: models.User = Depends(auth.require_role("admin")), db: Session = Depends(get_db)):
    return [
        {
            "doctor_id": d.id, "full_name": d.user.full_name, "email": d.user.email, "phone": d.user.phone,
            "specialization": d.specialization, "qualification": d.qualification,
            "consultation_fee": d.consultation_fee, "available_days": d.available_days,
            "available_time": d.available_time, "rating": d.rating
        }
        for d in db.query(models.DoctorProfile).all()
    ]

@app.get("/api/admin/patients")
def admin_all_patients(current_user: models.User = Depends(auth.require_role("admin")), db: Session = Depends(get_db)):
    return [
        {
            "patient_id": p.id, "patient_code": p.unique_patient_code, "full_name": p.user.full_name,
            "email": p.user.email, "phone": p.user.phone, "age": p.age, "gender": p.gender,
            "blood_group": p.blood_group, "allergies": p.allergies, "medical_history": p.medical_history
        }
        for p in db.query(models.PatientProfile).all()
    ]

@app.get("/api/admin/appointments")
def admin_all_appointments(current_user: models.User = Depends(auth.require_role("admin")), db: Session = Depends(get_db)):
    return [
        {
            "appointment_id": a.id, "doctor_name": a.doctor.user.full_name,
            "specialization": a.doctor.specialization, "patient_name": a.patient.user.full_name,
            "patient_code": a.patient.unique_patient_code, "appointment_date": a.appointment_date,
            "appointment_time": a.appointment_time, "status": a.status, "reason": a.reason
        }
        for a in db.query(models.Appointment).order_by(models.Appointment.created_at.desc()).all()
    ]

@app.patch("/api/appointments/{appointment_id}/status")
def update_appointment_status(
    appointment_id: int,
    payload: AppointmentStatusUpdate,
    current_user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(get_db)
):
    appt = db.query(models.Appointment).filter(models.Appointment.id == appointment_id).first()
    if not appt:
        raise HTTPException(status_code=404, detail="Appointment not found")
    appt.status = payload.status
    db.commit()
    return {"message": f"Appointment marked as {payload.status}"}

@app.get("/api/pharmacy/medicines")
def list_medicines(current_user: models.User = Depends(auth.get_current_user), db: Session = Depends(get_db)):
    return db.query(models.Medicine).all()

@app.post("/api/pharmacy/medicines")
def add_medicine(payload: MedicineCreate, current_user: models.User = Depends(auth.require_role("admin")), db: Session = Depends(get_db)):
    db.add(models.Medicine(**payload.dict()))
    db.commit()
    return {"message": "Medicine added"}

@app.patch("/api/pharmacy/medicines/{med_id}/restock")
def restock_medicine(med_id: int, current_user: models.User = Depends(auth.require_role("admin")), db: Session = Depends(get_db)):
    med = db.query(models.Medicine).filter(models.Medicine.id == med_id).first()
    if not med:
        raise HTTPException(status_code=404, detail="Medicine not found")
    med.stock_quantity += 50
    db.commit()
    return {"message": "Restocked +50 units"}

@app.get("/api/lab/tests")
def list_lab_tests(current_user: models.User = Depends(auth.get_current_user), db: Session = Depends(get_db)):
    tests = db.query(models.LabTest).all()
    res = []
    for t in tests:
        pt = db.query(models.PatientProfile).filter(models.PatientProfile.id == t.patient_id).first()
        if current_user.role == "patient" and pt and pt.user_id != current_user.id:
            continue
        res.append({
            "id": t.id, "patient_name": pt.user.full_name if pt else "Unknown",
            "patient_code": pt.unique_patient_code if pt else "", "test_name": t.test_name,
            "category": t.category, "status": t.status, "result_summary": t.result_summary
        })
    return res

@app.post("/api/lab/tests")
def create_lab_test(payload: LabTestCreate, current_user: models.User = Depends(auth.get_current_user), db: Session = Depends(get_db)):
    db.add(models.LabTest(**payload.dict()))
    db.commit()
    return {"message": "Lab test created"}

@app.patch("/api/lab/tests/{test_id}")
def complete_lab_test(test_id: int, payload: LabTestUpdate, current_user: models.User = Depends(auth.get_current_user), db: Session = Depends(get_db)):
    test = db.query(models.LabTest).filter(models.LabTest.id == test_id).first()
    if not test:
        raise HTTPException(status_code=404, detail="Lab test not found")
    test.status = payload.status
    test.result_summary = payload.result_summary
    db.commit()
    return {"message": "Lab report updated"}

@app.get("/api/billing/invoices")
def list_invoices(current_user: models.User = Depends(auth.get_current_user), db: Session = Depends(get_db)):
    invoices = db.query(models.Invoice).all()
    res = []
    for inv in invoices:
        pt = db.query(models.PatientProfile).filter(models.PatientProfile.id == inv.patient_id).first()
        if current_user.role == "patient" and pt and pt.user_id != current_user.id:
            continue
        res.append({
            "id": inv.id, "patient_name": pt.user.full_name if pt else "Unknown",
            "patient_code": pt.unique_patient_code if pt else "", "consultation_fee": inv.consultation_fee,
            "medicine_charges": inv.medicine_charges, "lab_charges": inv.lab_charges,
            "total_amount": inv.total_amount, "payment_status": inv.payment_status
        })
    return res

@app.patch("/api/billing/invoices/{invoice_id}/pay")
def mark_invoice_paid(invoice_id: int, current_user: models.User = Depends(auth.require_role("admin")), db: Session = Depends(get_db)):
    inv = db.query(models.Invoice).filter(models.Invoice.id == invoice_id).first()
    if not inv:
        raise HTTPException(status_code=404, detail="Invoice not found")
    inv.payment_status = "paid"
    db.commit()
    return {"message": "Invoice marked as PAID"}


# ==========================================
# DOCTOR & PATIENT ENDPOINTS
# ==========================================
@app.get("/api/doctor/my-patients")
def doctor_assigned_patients(current_user: models.User = Depends(auth.require_role("doctor")), db: Session = Depends(get_db)):
    doc_profile = current_user.doctor_profile
    appointments = db.query(models.Appointment).filter(models.Appointment.doctor_id == doc_profile.id).order_by(models.Appointment.created_at.desc()).all()
    return [
        {
            "appointment_id": appt.id, "appointment_date": appt.appointment_date,
            "appointment_time": appt.appointment_time, "status": appt.status, "reason": appt.reason,
            "patient": {
                "patient_id": appt.patient.id, "patient_code": appt.patient.unique_patient_code,
                "full_name": appt.patient.user.full_name, "phone": appt.patient.user.phone,
                "age": appt.patient.age, "gender": appt.patient.gender,
                "blood_group": appt.patient.blood_group, "allergies": appt.patient.allergies,
                "medical_history": appt.patient.medical_history
            },
            "emr": {
                "diagnosis": appt.emr.diagnosis, "prescription": appt.emr.prescription,
                "treatment_plan": appt.emr.treatment_plan
            } if appt.emr else None
        }
        for appt in appointments
    ]

@app.post("/api/doctor/emr")
def create_or_update_emr(payload: schemas.EMRCreate, current_user: models.User = Depends(auth.require_role("doctor")), db: Session = Depends(get_db)):
    doc_profile = current_user.doctor_profile
    appt = db.query(models.Appointment).filter(models.Appointment.id == payload.appointment_id, models.Appointment.doctor_id == doc_profile.id).first()
    if not appt:
        raise HTTPException(status_code=404, detail="Appointment not found")
    if appt.emr:
        appt.emr.diagnosis = payload.diagnosis
        appt.emr.doctor_notes = payload.doctor_notes
        appt.emr.prescription = payload.prescription
        appt.emr.treatment_plan = payload.treatment_plan
    else:
        db.add(models.EMRRecord(
            appointment_id=appt.id, diagnosis=payload.diagnosis, doctor_notes=payload.doctor_notes,
            prescription=payload.prescription, treatment_plan=payload.treatment_plan
        ))
    appt.status = "completed"
    db.commit()
    return {"message": "EMR saved"}

@app.get("/api/patient/doctors")
def patient_browse_doctors(current_user: models.User = Depends(auth.require_role("patient")), db: Session = Depends(get_db)):
    return [
        {
            "doctor_id": d.id, "full_name": d.user.full_name, "specialization": d.specialization,
            "qualification": d.qualification, "experience_years": d.experience_years,
            "consultation_fee": d.consultation_fee, "available_days": d.available_days,
            "available_time": d.available_time, "rating": d.rating, "bio": d.bio
        }
        for d in db.query(models.DoctorProfile).filter(models.DoctorProfile.is_available == True).all()
    ]

@app.post("/api/patient/book-appointment")
def patient_book_appointment(payload: schemas.AppointmentCreate, current_user: models.User = Depends(auth.require_role("patient")), db: Session = Depends(get_db)):
    pt_profile = current_user.patient_profile
    doctor = db.query(models.DoctorProfile).filter(models.DoctorProfile.id == payload.doctor_id).first()
    if not doctor:
        raise HTTPException(status_code=404, detail="Doctor not found")
    appt = models.Appointment(
        doctor_id=doctor.id, patient_id=pt_profile.id,
        appointment_date=payload.appointment_date, appointment_time=payload.appointment_time,
        reason=payload.reason, status="pending"
    )
    db.add(appt)
    db.flush()
    db.add(models.Invoice(
        patient_id=pt_profile.id, appointment_id=appt.id,
        consultation_fee=doctor.consultation_fee, total_amount=doctor.consultation_fee, payment_status="pending"
    ))
    db.commit()
    return {"message": "Appointment booked"}

@app.get("/api/patient/my-appointments")
def patient_my_appointments(current_user: models.User = Depends(auth.require_role("patient")), db: Session = Depends(get_db)):
    pt_profile = current_user.patient_profile
    return [
        {
            "appointment_id": a.id, "doctor_name": a.doctor.user.full_name,
            "specialization": a.doctor.specialization, "appointment_date": a.appointment_date,
            "appointment_time": a.appointment_time, "status": a.status, "reason": a.reason,
            "prescription": a.emr.prescription if a.emr else None,
            "diagnosis": a.emr.diagnosis if a.emr else None
        }
        for a in db.query(models.Appointment).filter(models.Appointment.patient_id == pt_profile.id).order_by(models.Appointment.created_at.desc()).all()
    ]