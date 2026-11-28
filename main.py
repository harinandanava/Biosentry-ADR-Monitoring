from fastapi import FastAPI, HTTPException, Body
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional
from ai_engine import ai_engine 

# Initialize FastAPI
app = FastAPI(
    title="BioSentry API",
    description="Backend for BioSentry ADR Monitoring System",
    version="1.0.0"
)

# CORS (Allow frontend access)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Allow specific domains in production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# --- Pydantic Models for Input Validation --- #

class PatientProfile(BaseModel):
    name: str
    age: int
    gender: str
    weight: float
    pregnancy: str = "No" # Yes/No/NA
    medication: str
    medical_conditions: Optional[str] = None

class VitalsInput(BaseModel):
    heart_rate: int
    spo2: int
    bp_sys: int
    bp_dia: int
    temp: float
    visual_symptoms: int = 0 # 0=None, 1=Detected

class AnalysisRequest(BaseModel):
    profile: PatientProfile
    vitals: VitalsInput

# --- Routes --- #

@app.get("/")
def read_root():
    return {"status": "online", "message": "BioSentry AI Backend is Running"}

@app.post("/analyze")
def analyze_risk(data: AnalysisRequest):
    """
    Receives Patient Profile + Vitals.
    Returns AI Risk Prediction.
    """
    print(f"Analyzing Data for: {data.profile.name}")
    
    # Prepare data for AI Engine (Flat dictionary matching CSV columns)
    # Columns: Age,Gender,Weight,Pregnancy,Medication,HeartRate,SpO2,BP_Sys,BP_Dia,BodyTemp,VisualSymptoms
    
    ai_input = {
        "Age": data.profile.age,
        "Gender": data.profile.gender,
        "Weight": data.profile.weight,
        "Pregnancy": data.profile.pregnancy,
        "Medication": data.profile.medication,
        "HeartRate": data.vitals.heart_rate,
        "SpO2": data.vitals.spo2,
        "BP_Sys": data.vitals.bp_sys,
        "BP_Dia": data.vitals.bp_dia,
        "BodyTemp": data.vitals.temp,
        "VisualSymptoms": data.vitals.visual_symptoms
    }
    
    result = ai_engine.predict_risk(ai_input)
    
    if result.get("status") == "error":
        raise HTTPException(status_code=500, detail=result.get("message"))
        
    return {
        "patient": data.profile.name,
        "ai_analysis": result,
        "action_required": result['risk_level'] in ['High', 'Medium']
    }

@app.get("/train")
def force_retrain():
    """Endpoint to manually trigger model retraining"""
    ai_engine.train_model()
    if ai_engine.is_trained:
        return {"status": "success", "message": "Model Retrained"}
    return {"status": "error", "message": "Training Failed"}

# --- Run Command Instructions ---
# Run with: uvicorn main:app --reload
