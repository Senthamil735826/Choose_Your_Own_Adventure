from typing import Any, Dict, List, Optional
from datetime import datetime
from pydantic import BaseModel, ConfigDict, Field


class ComicPanelSchema(BaseModel):
    panel_number: int = 1
    camera_angle: str = "Medium shot"
    visual_description: str = ""
    narration: Optional[str] = None
    dialogue_speaker: Optional[str] = None
    dialogue: Optional[str] = None
    dialogue_type: str = "speech"
    sfx: Optional[str] = None
    effect: Optional[str] = "none"
    image_url: Optional[str] = None


class CharacterProfileSchema(BaseModel):
    name: Optional[str] = None
    appearance: Optional[str] = None
    hairstyle: Optional[str] = None
    clothing: Optional[str] = None
    accessories: Optional[str] = None
    personality: Optional[str] = None
    relationships: Optional[str] = None


class StoryOptionalSchema(BaseModel):
    text: str
    node_id: Optional[int] = None


class StoryNodeBase(BaseModel):
    chapter_title: Optional[str] = None
    content: str
    panels: List[ComicPanelSchema] = []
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


class PanelImageRequest(BaseModel):
    style_mode: str = Field(default="classic_manga", pattern="^(classic_manga|color_manhwa)$")


class PanelImageResponse(BaseModel):
    status: str
    image_url: Optional[str] = None
    cached: bool = False
    style_mode: str
    error: Optional[str] = None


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
    character_profile: Optional[Dict[str, Any]] = None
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
