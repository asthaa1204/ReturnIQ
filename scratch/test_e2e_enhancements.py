import sys
import os

# Add project root to sys.path
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
PROJECT_ROOT = os.path.dirname(BASE_DIR) if os.path.basename(BASE_DIR) == "scratch" else BASE_DIR
sys.path.insert(0, PROJECT_ROOT)

from backend.database import SessionLocal, engine, Base, init_db
from backend.models import DatasetMeta, PreprocessingSummary
from backend.services.dataset_service import generate_sample_paysim, save_uploaded_dataset
from backend.services.preprocessing_service import get_data_quality_report, preprocess_paysim
from backend.services.heatmap_service import HeatmapService
from backend.services.fraud_service import FraudService

def run_tests():
    print("=== STARTING DIRECT SERVICE VERIFICATION OF NEW RETURNIQ CAPABILITIES ===")
    init_db()
    db = SessionLocal()
    try:
        # 1. Test PaySim sample generation
        print("\n1. Testing PaySim Sample Generation...")
        file_path = generate_sample_paysim(n_samples=3000)
        with open(file_path, "rb") as f:
            paysim_meta = save_uploaded_dataset(f, "sample_paysim.csv", db)
        preprocess_paysim(paysim_meta, db)
        print(f"   -> Generated & Preprocessed PaySim dataset: ID={paysim_meta.id}, Records={paysim_meta.total_records}, Type={paysim_meta.dataset_type}")
        assert paysim_meta.id is not None
        assert paysim_meta.total_records > 0

        # 2. Test Data Quality Report
        print(f"\n2. Testing Data Quality Report for Dataset ID {paysim_meta.id}...")
        dq = get_data_quality_report(paysim_meta, db)
        print(f"   -> Total records: {dq['total_records']}, Valid: {dq['valid_records']}, Duplicates: {dq['duplicate_records']}")
        print(f"   -> Completeness: {dq['data_completeness_pct']:.1f}%")
        print(f"   -> Columns audited: {len(dq['column_types'])}")
        assert dq["total_records"] > 0
        assert "data_completeness_pct" in dq

        # 3. Test Heatmap Patterns for IEEE-CIS and PaySim
        print("\n3. Testing Heatmap Patterns for IEEE-CIS & PaySim...")
        ieee_heat = HeatmapService.get_pattern_analysis(dataset_id=None, dataset_type="ieee_fraud", db=db)
        print(f"   -> IEEE Heatmap available: {ieee_heat['available']}, Total records: {ieee_heat.get('total_records_analyzed')}")
        print(f"   -> Insights: {ieee_heat.get('summary_insights')}")
        assert len(ieee_heat["hour_day_matrix"]) == 168

        pay_heat = HeatmapService.get_pattern_analysis(dataset_id=paysim_meta.id, dataset_type="paysim", db=db)
        print(f"   -> PaySim Heatmap available: {pay_heat['available']}, Matrix items: {len(pay_heat.get('hour_day_matrix', []))}")
        assert len(pay_heat["hour_day_matrix"]) == 168

        # 4. Test Multi-Model Benchmarking (LR, RF, XGB, IsoForest)
        print("\n4. Testing Multi-Model Benchmarking (LR, RF, XGB, IsoForest)...")
        summary = db.query(PreprocessingSummary).filter(
            PreprocessingSummary.dataset_type == "ieee_fraud"
        ).order_by(PreprocessingSummary.created_at.desc()).first()
        assert summary is not None, "IEEE-CIS Fraud preprocessed dataset required"
        
        comp = FraudService.compare_models(file_path=summary.cleaned_file_path, db=db, test_size=0.2)
        print(f"   -> Evaluated models count: {len(comp['models'])}")
        for row in comp["models"]:
            print(f"      * {row['algorithm']}: Acc={row['accuracy']:.3f}, Prec={row['precision']:.3f}, Rec={row['recall']:.3f}, F1={row['f1_score']:.3f}, PR-AUC={row['pr_auc']:.3f}")
        assert len(comp["models"]) == 4

        # 5. Test What-If Counterfactual Simulation
        print("\n5. Testing What-If Fraud Simulator...")
        baseline = {
            "TransactionAmt": 50.0,
            "TransactionHour": 14,
            "TransactionDay": 2,
            "C1": 1.0,
            "C2": 1.0,
            "ProductCD": "W",
            "card4": "visa"
        }
        modified = {
            "TransactionAmt": 3500.0,
            "TransactionHour": 3,
            "TransactionDay": 6,
            "C1": 25.0,
            "C2": 30.0,
            "ProductCD": "C",
            "card4": "discover"
        }
        whatif = FraudService.simulate_what_if(algorithm="Random Forest", baseline_features=baseline, modified_features=modified)
        print(f"   -> Baseline Prob: {whatif['baseline']['fraud_probability']:.3f}")
        print(f"   -> Modified Prob: {whatif['modified']['fraud_probability']:.3f}")
        print(f"   -> Delta Risk: {whatif['delta_risk_score']}%")
        print(f"   -> Impact: {whatif['plain_language_impact']}")
        assert len(whatif["changed_attributes"]) > 0

        # 6. Test SHAP Explanation & Flagged Transactions
        print("\n6. Testing Explainable SHAP and Flagged Transactions...")
        flagged = FraudService.get_flagged_transactions(file_path=summary.cleaned_file_path, algorithm="Random Forest", limit=5)
        print(f"   -> Flagged count: {len(flagged)}")
        if flagged:
            print(f"   -> Top flagged txn ID: {flagged[0]['transaction_id']}, Risk: {flagged[0]['risk_score']}%, Label: {flagged[0]['prediction_label']}")
            print(f"   -> Top contributing features: {flagged[0]['top_features']}")

        exp = FraudService.explain_prediction(algorithm="Random Forest", input_features=baseline, transaction_id="TEST-1001")
        print(f"   -> SHAP method: {exp.get('explanation_method')}")
        print(f"   -> Top contributing features count: {len(exp.get('top_contributing_features', []))}")
        print(f"   -> Plain explanation: {exp.get('plain_language_explanation')[:90]}...")
        assert "plain_language_explanation" in exp

        print("\n=== ALL DIRECT SERVICE CAPABILITY TESTS PASSED WITH 100% SUCCESS! ===")
    finally:
        db.close()

if __name__ == "__main__":
    run_tests()
