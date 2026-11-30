from sqlalchemy import Column, Integer, String, DateTime, Boolean, ForeignKey, JSON, Text
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship

from db.database import Base


class Story(Base):
    __tablename__ = "stories"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String, index=True)
    session_id = Column(String, index=True)
    genre = Column(String, nullable=True, default="Fantasy")
    theme = Column(String, nullable=True)
    character_name = Column(String, nullable=True)
    character_personality = Column(String, nullable=True)
    character_profile = Column(JSON, nullable=True)
    environment = Column(String, nullable=True)
    difficulty = Column(String, nullable=True, default="Medium")
    custom_instructions = Column(Text, nullable=True)
    status = Column(String, default="in_progress")
    current_node_id = Column(Integer, nullable=True)
    is_completed = Column(Boolean, default=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())

    nodes = relationship("StoryNode", back_populates="story", cascade="all, delete-orphan")
    history = relationship("StoryHistory", back_populates="story", cascade="all, delete-orphan", order_by="StoryHistory.step_number")


class StoryNode(Base):
    __tablename__ = "story_nodes"

    id = Column(Integer, primary_key=True, index=True)
    story_id = Column(Integer, ForeignKey("stories.id", ondelete="CASCADE"), index=True)
    chapter_title = Column(String, nullable=True)
    content = Column(Text)
    panels = Column(JSON, default=list)
    is_root = Column(Boolean, default=False)
    is_ending = Column(Boolean, default=False)
    is_winning_ending = Column(Boolean, default=False)
    options = Column(JSON, default=list)

    story = relationship("Story", back_populates="nodes")


class StoryHistory(Base):
    __tablename__ = "story_history"

    id = Column(Integer, primary_key=True, index=True)
    story_id = Column(Integer, ForeignKey("stories.id", ondelete="CASCADE"), index=True)
    node_id = Column(Integer, ForeignKey("story_nodes.id", ondelete="CASCADE"), index=True)
    choice_text = Column(String, nullable=True)
    step_number = Column(Integer, default=1)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    story = relationship("Story", back_populates="history")


class ComicImage(Base):
    __tablename__ = "comic_images"

    id = Column(Integer, primary_key=True, index=True)
    cache_key = Column(String, unique=True, index=True, nullable=False)
    mime_type = Column(String, default="image/png", nullable=False)
    storage_key = Column(String, nullable=True)
    image_b64 = Column(Text, nullable=True)
    style_mode = Column(String, default="classic_manga")
    prompt_used = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
