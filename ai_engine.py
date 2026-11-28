import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.ensemble import RandomForestClassifier
from sklearn.preprocessing import LabelEncoder
import joblib
import os

class BioSentryAI:
    def __init__(self, dataset_path="dataset.csv"):
        self.dataset_path = dataset_path
        self.model = None
        self.encoders = {}
        self.is_trained = False
        
        # Load and Train immediately if dataset exists
        if os.path.exists(self.dataset_path):
            self.train_model()
        else:
            print(f"Warning: Dataset not found at {self.dataset_path}")

    def train_model(self):
        print("Training BioSentry AI Model...")
        try:
            df = pd.read_csv(self.dataset_path)
            
            # Preprocessing
            # Encode Categorical Variables
            categorical_cols = ['Gender', 'Pregnancy', 'Medication', 'Risk_Level']
            
            for col in categorical_cols:
                le = LabelEncoder()
                df[col] = le.fit_transform(df[col].astype(str))
                self.encoders[col] = le
            
            # Features & Target
            X = df.drop('Risk_Level', axis=1)
            y = df['Risk_Level']
            
            # Train
            self.model = RandomForestClassifier(n_estimators=100, random_state=42)
            self.model.fit(X, y)
            self.is_trained = True
            
            # Calculate simple accuracy (on entire set for prototype speed)
            acc = self.model.score(X, y)
            print(f"Model Trained Successfully. Accuracy: {acc:.2f}")
            
        except Exception as e:
            print(f"Error training model: {e}")
            self.is_trained = False

    def predict_risk(self, patient_data):
        """
        patient_data: dict of values matching csv columns (except Risk_Level)
        """
        if not self.is_trained:
            return "Error: AI Model not trained."
            
        try:
            # Create DataFrame for single prediction
            input_df = pd.DataFrame([patient_data])
            
            # Encode inputs using saved encoders
            # Note: Unseen labels will crash this simple encoder. 
            # Ideally use OneHot or handle unknowns for prod.
            # For prototype, we'll map unknowns to a default or try/except.
            
            for col, le in self.encoders.items():
                if col == 'Risk_Level': continue
                
                # Check if input label exists in encoder classes
                val = str(patient_data[col])
                if val in le.classes_:
                    input_df[col] = le.transform([val])
                else:
                    # Fallback to first class or specific "Unknown" if trained
                    # Here we just use 0 (often 'Female' or 'No') to prevent crash
                    print(f"Warning: Unknown label '{val}' for '{col}'. Using default.")
                    input_df[col] = 0 
            
            # Predict
            prediction_encoded = self.model.predict(input_df)[0]
            
            # Decode Result
            risk_label = self.encoders['Risk_Level'].inverse_transform([prediction_encoded])[0]
            
            # Probability
            probs = self.model.predict_proba(input_df)[0]
            confidence = max(probs)
            
            return {
                "risk_level": risk_label,
                "confidence": float(f"{confidence:.2f}"),
                "status": "success"
            }
            
        except Exception as e:
            print(f"Prediction Error: {e}")
            return {"status": "error", "message": str(e)}

# Singleton Instance for Import
ai_engine = BioSentryAI()
