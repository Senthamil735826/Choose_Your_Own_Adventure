import json
import logging
import re
import time
from typing import Any, Dict, List, Optional, cast

from dotenv import load_dotenv
from langchain_core.output_parsers import PydanticOutputParser
from langchain_core.prompts import ChatPromptTemplate
from langchain_google_genai import ChatGoogleGenerativeAI
from sqlalchemy.orm import Session

from core.config import settings
from core.models import StoryLLMResponse, StoryNodeLLM
from core.prompts import CONTINUE_PROMPT, STORY_PROMPT
from models.story import Story, StoryHistory, StoryNode

load_dotenv()
logger = logging.getLogger(__name__)


class StoryGenerationError(Exception):
    """Raised when AI story generation fails with a user-safe message."""


class StoryGenerator:

    @classmethod
    def _get_llm(cls):
        if not settings.GEMINI_API_KEY:
            raise StoryGenerationError(
                "Gemini API key is not configured. Please set GEMINI_API_KEY in backend/.env."
            )
        return ChatGoogleGenerativeAI(
            model=settings.GEMINI_MODEL,
            google_api_key=settings.GEMINI_API_KEY,
            timeout=60,
            max_retries=1,
        )

    @staticmethod
    def _extract_response_text(raw_response: Any) -> str:
        response_text = (
            raw_response.content
            if hasattr(raw_response, "content")
            else str(raw_response)
        )

        if isinstance(response_text, list):
            parts = []
            for part in response_text:
                if isinstance(part, str):
                    parts.append(part)
                elif isinstance(part, dict) and "text" in part:
                    parts.append(part["text"])
                else:
                    parts.append(str(part))
            response_text = "".join(parts)

        if not isinstance(response_text, str):
            response_text = str(response_text)

        text = response_text.strip()
        if not text:
            raise StoryGenerationError("AI returned an empty response. Please try again.")

        fence_match = re.search(r"```(?:json)?\s*([\s\S]*?)```", text, re.IGNORECASE)
        if fence_match:
            text = fence_match.group(1).strip()

        return text

    @classmethod
    def _format_api_error(cls, exc: Exception) -> str:
        msg = str(exc)
        lowered = msg.lower()
        if "401" in msg or "unauthenticated" in lowered or "api key not valid" in lowered:
            return (
                "Gemini API authentication failed. Please verify that GEMINI_API_KEY "
                "is a valid Google AI Studio API key."
            )
        if "429" in msg or "rate limit" in lowered or "quota" in lowered or "resource_exhausted" in lowered:
            return "AI rate limit or quota exceeded. Please wait a moment and try again."
        if "503" in msg or "unavailable" in lowered or "high demand" in lowered:
            return "Gemini AI is temporarily busy (503 high demand). Please try again in a few moments."
        if "timeout" in lowered or "timed out" in lowered:
            return "AI request timed out. Please try again."
        return "Story generation failed due to an AI service error. Please try again."

    @staticmethod
    def _normalize_panels(node_data: StoryNodeLLM) -> List[Dict[str, Any]]:
        if node_data.panels:
            normalized = []
            for idx, panel in enumerate(node_data.panels, start=1):
                p = panel if isinstance(panel, dict) else panel.model_dump()
                normalized.append(
                    {
                        "panel_number": p.get("panelNumber") or p.get("panel_number") or idx,
                        "camera_angle": p.get("cameraAngle") or p.get("camera_angle") or "Medium shot",
                        "visual_description": p.get("visualDescription") or p.get("visual_description") or node_data.content,
                        "narration": p.get("narration"),
                        "dialogue_speaker": p.get("dialogueSpeaker") or p.get("dialogue_speaker"),
                        "dialogue": p.get("dialogue"),
                        "dialogue_type": p.get("dialogueType") or p.get("dialogue_type") or "speech",
                        "sfx": p.get("sfx"),
                        "effect": p.get("effect") or "none",
                        "image_url": p.get("image_url"),
                    }
                )
            return normalized

        # Fallback: convert plain prose node into structured comic panels
        sentences = [s.strip() for s in re.split(r"(?<=[.!?])\s+", node_data.content.strip()) if s.strip()]
        if not sentences:
            sentences = [node_data.content]
        angles = ["Wide establishing shot", "Medium shot", "Dramatic close-up", "Over-the-shoulder shot"]
        return [
            {
                "panel_number": idx + 1,
                "camera_angle": angles[idx % len(angles)],
                "visual_description": sentence,
                "narration": sentence,
                "dialogue_speaker": None,
                "dialogue": None,
                "dialogue_type": "speech",
                "sfx": None,
                "effect": "screentone" if idx == 0 else "none",
                "image_url": None,
            }
            for idx, sentence in enumerate(sentences[:4])
        ]

    @classmethod
    def generate_story(
        cls,
        db: Session,
        session_id: str,
        theme: str = "fantasy",
        config: Optional[Dict[str, Any]] = None,
    ) -> Story:
        cfg = config or {}
        title_hint = cfg.get("title") or "Create a fitting, memorable title"
        genre = cfg.get("genre") or "Fantasy"
        character_name = cfg.get("character_name") or "An adventurous protagonist"
        character_personality = cfg.get("character_personality") or "Resourceful, curious, and courageous"
        environment = cfg.get("environment") or f"An atmospheric world inspired by {theme}"
        difficulty = cfg.get("difficulty") or "Medium"
        custom_instructions = cfg.get("custom_instructions") or "None"

        llm = cls._get_llm()
        story_parser = PydanticOutputParser(pydantic_object=StoryLLMResponse)

        prompt = ChatPromptTemplate.from_messages(
            [
                ("system", STORY_PROMPT),
                (
                    "human",
                    "Create an interactive {genre} manga story with the theme '{theme}'. "
                    "Protagonist: {character_name}. Setting: {environment}.",
                ),
            ]
        ).partial(format_instructions=story_parser.get_format_instructions())

        formatted_prompt = prompt.invoke(
            {
                "title": title_hint,
                "genre": genre,
                "theme": theme,
                "character_name": character_name,
                "character_personality": character_personality,
                "environment": environment,
                "difficulty": difficulty,
                "custom_instructions": custom_instructions,
            }
        )

        last_error: Optional[Exception] = None
        story_structure: Optional[StoryLLMResponse] = None

        for attempt in range(2):
            try:
                raw_response = llm.invoke(formatted_prompt)
                response_text = cls._extract_response_text(raw_response)
                story_structure = story_parser.parse(response_text)
                break
            except StoryGenerationError:
                raise
            except Exception as exc:
                last_error = exc
                logger.warning("Story generation attempt %s failed: %s", attempt + 1, exc)
                if "401" in str(exc) or "UNAUTHENTICATED" in str(exc):
                    raise StoryGenerationError(cls._format_api_error(exc)) from exc
                if attempt == 0:
                    time.sleep(2)

        if story_structure is None:
            raise StoryGenerationError(cls._format_api_error(last_error or Exception("Unknown error")))

        final_title = cfg.get("title") or story_structure.title

        char_profile = None
        if story_structure.characterProfile:
            char_profile = story_structure.characterProfile.model_dump()
        else:
            char_profile = {
                "name": cfg.get("character_name") or "Protagonist",
                "appearance": "Expressive eyes and determined posture",
                "hairstyle": "Distinctive windswept hair",
                "clothing": f"Practical {genre.lower()} attire suited for {environment}",
                "accessories": "Traveler's satchel",
                "personality": character_personality,
                "relationships": "Solo traveler",
            }

        story_db = Story(
            title=final_title,
            session_id=session_id,
            genre=genre,
            theme=theme,
            character_name=cfg.get("character_name") or char_profile.get("name"),
            character_personality=cfg.get("character_personality") or char_profile.get("personality"),
            character_profile=char_profile,
            environment=environment,
            difficulty=difficulty,
            custom_instructions=cfg.get("custom_instructions"),
            status="in_progress",
            is_completed=False,
        )

        db.add(story_db)
        db.flush()

        root_node = story_structure.rootNode
        if isinstance(root_node, dict):
            root_node = StoryNodeLLM.model_validate(root_node)

        root_db_node = cls._process_story_node(
            db=db,
            story_id=cast(int, story_db.id),
            node_data=root_node,
            is_root=True,
        )

        story_db.current_node_id = root_db_node.id
        db.add(
            StoryHistory(
                story_id=story_db.id,
                node_id=root_db_node.id,
                choice_text="Chapter 1 began",
                step_number=1,
            )
        )

        db.commit()
        db.refresh(story_db)

        return story_db

    @classmethod
    def continue_story(
        cls,
        db: Session,
        story: Story,
        current_node: StoryNode,
        chosen_option_text: str,
        history_items: List[StoryHistory],
    ) -> StoryNode:
        """Dynamically generate the next manga scene when an option has no pre-generated child node."""
        llm = cls._get_llm()
        node_parser = PydanticOutputParser(pydantic_object=StoryNodeLLM)

        history_lines = []
        for item in history_items[-6:]:
            if item.choice_text:
                history_lines.append(f"- Step {item.step_number}: {item.choice_text}")
        history_summary = "\n".join(history_lines) if history_lines else "Opening scene."

        profile_str = json.dumps(
            story.character_profile or {"name": story.character_name or "Protagonist"}
        )

        prompt = ChatPromptTemplate.from_messages(
            [
                ("system", CONTINUE_PROMPT),
                ("human", "Continue the manga chapter now."),
            ]
        ).partial(format_instructions=node_parser.get_format_instructions())

        formatted_prompt = prompt.invoke(
            {
                "title": story.title,
                "genre": story.genre or "Fantasy",
                "theme": story.theme or "adventure",
                "character_profile": profile_str,
                "environment": story.environment or "An immersive world",
                "history_summary": history_summary,
                "current_scene": current_node.content,
                "chosen_option": chosen_option_text,
            }
        )

        try:
            raw_response = llm.invoke(formatted_prompt)
            response_text = cls._extract_response_text(raw_response)
            next_node_data = node_parser.parse(response_text)
        except StoryGenerationError:
            raise
        except Exception as exc:
            logger.error("Dynamic continuation failed: %s", exc)
            raise StoryGenerationError(cls._format_api_error(exc)) from exc

        return cls._process_story_node(
            db=db,
            story_id=cast(int, story.id),
            node_data=next_node_data,
            is_root=False,
        )

    @classmethod
    def _process_story_node(
        cls,
        db: Session,
        story_id: int,
        node_data: StoryNodeLLM,
        is_root: bool = False,
    ) -> StoryNode:
        panels = cls._normalize_panels(node_data)

        node = StoryNode(
            story_id=story_id,
            chapter_title=node_data.chapterTitle,
            content=node_data.content,
            panels=cast(Any, panels),
            is_root=is_root,
            is_ending=node_data.isEnding,
            is_winning_ending=node_data.isWinningEnding,
            options=[],
        )

        db.add(node)
        db.flush()

        if (
            not node.is_ending
            and hasattr(node_data, "options")
            and node_data.options
        ):
            options_list = []

            for option_data in node_data.options:
                next_node = option_data.nextNode

                if next_node is None:
                    options_list.append(
                        {
                            "text": option_data.text,
                            "node_id": None,
                        }
                    )
                    continue

                if isinstance(next_node, dict):
                    next_node = StoryNodeLLM.model_validate(next_node)

                child_node = cls._process_story_node(
                    db=db,
                    story_id=story_id,
                    node_data=next_node,
                    is_root=False,
                )

                options_list.append(
                    {
                        "text": option_data.text,
                        "node_id": cast(int, child_node.id),
                    }
                )

            node.options = cast(Any, options_list)
            db.flush()

        return node
