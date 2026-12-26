import os
os.environ.setdefault("LOKY_MAX_CPU_COUNT", "4")

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from .database import engine, Base, init_db
from .routers import datasets, preprocessing, fraud, returns, customers, patterns, overview, qa, heatmap

# Create SQLite database tables and apply schema updates
init_db()

app = FastAPI(
    title="ReturnIQ API",
    description="E-Commerce Return & Fraud Pattern Analysis System Backend API",
    version="1.0.0"
)

# Enable CORS for local React development
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include all route modules
app.include_router(overview.router)
app.include_router(datasets.router)
app.include_router(preprocessing.router)
app.include_router(fraud.router)
app.include_router(returns.router)
app.include_router(customers.router)
app.include_router(patterns.router)
app.include_router(qa.router)
app.include_router(heatmap.router)

@app.get("/")
def root():
    return {
        "system": "ReturnIQ – E-Commerce Return & Fraud Pattern Analysis System",
        "status": "operational",
        "version": "1.0.0",
        "endpoints": {
            "overview": "/api/overview/dashboard",
            "datasets": "/api/datasets/",
            "preprocessing": "/api/preprocessing/all",
            "fraud_models": "/api/fraud/models",
            "returns": "/api/returns/analysis",
            "customers": "/api/customers/segmentation",
            "patterns": "/api/patterns/rules"
        }
    }
