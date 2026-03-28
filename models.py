from sqlalchemy import Column, Integer, String, Text, DateTime, ForeignKey, Boolean
from sqlalchemy.sql import func
from database import Base
from datetime import datetime

class User(Base):
    __tablename__ = "users"
    id = Column(Integer, primary_key=True)
    name = Column(String, unique=True, index=True)
    email = Column(String, unique=True, index=True)
    role = Column(String)
    hashed_password = Column(String, nullable=True) # Nullable for seeded users initially

class Task(Base):
    __tablename__ = "tasks"
    id = Column(Integer, primary_key=True)
    title = Column(String, index=True)
    description = Column(Text)
    owner = Column(String, nullable=True)
    deadline = Column(DateTime, nullable=True)
    priority = Column(String, default="normal")
    status = Column(String, default="todo") # todo, in_progress, done, delayed, escalated, approval_required
    confidence = Column(String, nullable=True) # From extraction agent
    requires_human_approval = Column(Boolean, default=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

class Workflow(Base):
    __tablename__ = "workflows"
    id = Column(Integer, primary_key=True)
    name = Column(String)
    status = Column(String, default="active")
    created_at = Column(DateTime, default=datetime.utcnow)

class AuditLog(Base):
    __tablename__ = "audit_logs"
    id = Column(Integer, primary_key=True)
    task_id = Column(Integer, nullable=True)
    agent_name = Column(String)
    event_type = Column(String) # TASK_CREATED, OWNER_ASSIGNED, DELAY_DETECTED, ESCALATION_TRIGGERED
    details = Column(Text)
    timestamp = Column(DateTime(timezone=True), server_default=func.now())

class EventQueue(Base):
    __tablename__ = "event_queue"
    id = Column(Integer, primary_key=True)
    event_type = Column(String, index=True)
    payload_json = Column(Text)
    status = Column(String, default="pending") # pending, processed, failed
    created_at = Column(DateTime(timezone=True), server_default=func.now())
