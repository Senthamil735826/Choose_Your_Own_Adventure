from typing import List, Optional, Dict
from datetime import datetime
from pydantic import BaseModel, ConfigDict, Field


class StoryOptionalSchema(BaseModel):
    text: str
    node_id: Optional[int] = None


class StoryNodeBase(BaseModel):
    content: str
    is_ending: bool = False
    is_winning_ending: bool = False


class CompleteStoryNodeResponse(StoryNodeBase):
    id: int
    options: List[StoryOptionalSchema] = []

    model_config = ConfigDict(from_attributes=True)


class StoryHistoryItemResponse(BaseModel):
    id: int
    node_id: int
    choice_text: Optional[str] = None
    step_number: int
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class StoryBase(BaseModel):
    title: str
    session_id: Optional[str] = None

    model_config = ConfigDict(from_attributes=True)


class CreateStoryRequest(BaseModel):
    title: Optional[str] = Field(default=None, max_length=150)
    genre: Optional[str] = Field(default="Fantasy", max_length=60)
    theme: str = Field(..., min_length=1, max_length=500)
    character_name: Optional[str] = Field(default=None, max_length=80)
    character_personality: Optional[str] = Field(default=None, max_length=150)
    environment: Optional[str] = Field(default=None, max_length=150)
    difficulty: Optional[str] = Field(default="Medium", max_length=40)
    custom_instructions: Optional[str] = Field(default=None, max_length=1000)


class StoryChoiceRequest(BaseModel):
    node_id: int
    option_index: Optional[int] = None
    option_text: Optional[str] = None
    target_node_id: Optional[int] = None


class StorySummaryResponse(BaseModel):
    id: int
    title: str
    genre: Optional[str] = None
    theme: Optional[str] = None
    character_name: Optional[str] = None
    difficulty: Optional[str] = None
    status: Optional[str] = "in_progress"
    is_completed: bool = False
    current_node_id: Optional[int] = None
    created_at: datetime
    updated_at: Optional[datetime] = None

    model_config = ConfigDict(from_attributes=True)


class CompleteStoryResponse(StoryBase):
    id: int
    genre: Optional[str] = None
    theme: Optional[str] = None
    character_name: Optional[str] = None
    character_personality: Optional[str] = None
    environment: Optional[str] = None
    difficulty: Optional[str] = None
    custom_instructions: Optional[str] = None
    status: Optional[str] = "in_progress"
    current_node_id: Optional[int] = None
    is_completed: bool = False
    created_at: datetime
    root_node: CompleteStoryNodeResponse
    all_nodes: Dict[int, CompleteStoryNodeResponse]
    history: List[StoryHistoryItemResponse] = []

    model_config = ConfigDict(from_attributes=True)
