from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api import balance, groups, transactions, users
from app.api.report import router as report_router, users_router as report_users_router

app = FastAPI(title="Shary API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(users.router, prefix="/api")
app.include_router(groups.router, prefix="/api")
app.include_router(transactions.router, prefix="/api")
app.include_router(balance.router, prefix="/api")
app.include_router(report_router, prefix="/api")
app.include_router(report_users_router, prefix="/api")


@app.get("/health")
def health():
    return {"status": "ok"}
