from typing import Any, Dict, List, Optional
from pydantic import BaseModel, Field


class CharacterProfileLLM(BaseModel):
    name: str = Field(description="Protagonist's full name")
    appearance: str = Field(description="Face, build, eyes, and distinguishing physical features")
    hairstyle: str = Field(description="Hair color, length, and style")
    clothing: str = Field(description="Signature outfit and colors/textures")
    accessories: Optional[str] = Field(default=None, description="Key items, weapons, or trinkets carried")
    personality: str = Field(description="Core temperament and demeanor")
    relationships: Optional[str] = Field(default=None, description="Key allies, rivals, or companions")


class ComicPanelLLM(BaseModel):
    panelNumber: int = Field(description="Sequential panel number starting at 1")
    cameraAngle: str = Field(description="Shot framing e.g. Wide cinematic shot, Close-up, Low-angle shot, Over-the-shoulder")
    visualDescription: str = Field(description="Detailed visual scene description with character pose, expression, and setting")
    narration: Optional[str] = Field(default=None, description="Narrator caption box text, if any")
    dialogueSpeaker: Optional[str] = Field(default=None, description="Name of the speaking character, if any")
    dialogue: Optional[str] = Field(default=None, description="Speech or thought bubble text")
    dialogueType: str = Field(default="speech", description="speech or thought")
    sfx: Optional[str] = Field(default=None, description="Manga sound effect typography e.g. FWOOOOSH!")
    effect: Optional[str] = Field(default="none", description="Visual effect: none, speed_lines, impact, or screentone")


class StoryOptionalLLM(BaseModel):
    text: str = Field(..., description="The text of the option shown to the user")
    nextNode: Optional[Dict[str, Any]] = Field(None, description="The next node that this option leads to")


class StoryNodeLLM(BaseModel):
    chapterTitle: Optional[str] = Field(default=None, description="Short chapter/scene title e.g. The Whispering Gate")
    content: str = Field(description="The narrative summary/prose of this story scene")
    panels: Optional[List[ComicPanelLLM]] = Field(default=None, description="3 to 4 illustrated manga panels depicting this scene")
    isEnding: bool = Field(description="Whether this node is an ending node")
    isWinningEnding: bool = Field(description="Whether this node is a winning ending node")
    options: Optional[List[StoryOptionalLLM]] = Field(None, description="The options available at this node")


class StoryLLMResponse(BaseModel):
    title: str = Field(description="The title of the story")
    characterProfile: Optional[CharacterProfileLLM] = Field(default=None, description="Consistent character reference sheet")
    rootNode: StoryNodeLLM = Field(description="The root node of the story")
