import base64
import logging
import uuid
from datetime import datetime, timedelta, timezone
from typing import List, Optional

from fastapi import APIRouter, BackgroundTasks, Cookie, Depends, HTTPException, Query, Response
from sqlalchemy.orm import Session

from core.image_generator import ComicImageGenerator
from core.storage import NeonObjectStorage
from core.story_generator import StoryGenerationError, StoryGenerator
from db.database import SessionLocal, get_db
from models.job import StoryJob
from models.story import ComicImage, Story, StoryHistory, StoryNode
from schemas.job import StoryJobResponse
from schemas.story import (
    CompleteStoryNodeResponse,
    CompleteStoryResponse,
    CreateStoryRequest,
    PanelImageRequest,
    PanelImageResponse,
    StoryChoiceRequest,
    StoryHistoryItemResponse,
    StorySummaryResponse,
)

logger = logging.getLogger(__name__)

router = APIRouter(
    prefix="/stories",
    tags=["stories"],
)


def get_session_id(session_id: Optional[str] = Cookie(None)):
    if not session_id:
        session_id = str(uuid.uuid4())
    return session_id


@router.post("/create", response_model=StoryJobResponse)
def create_story(
    request: CreateStoryRequest,
    background_tasks: BackgroundTasks,
    response: Response,
    session_id: str = Depends(get_session_id),
    db: Session = Depends(get_db),
):
    response.set_cookie(
        key="session_id",
        value=session_id,
        httponly=True,
        samesite="lax",
    )

    config_payload = {
        "title": request.title.strip() if request.title else None,
        "genre": (request.genre or "Fantasy").strip(),
        "theme": request.theme.strip(),
        "character_name": request.character_name.strip() if request.character_name else None,
        "character_personality": request.character_personality.strip() if request.character_personality else None,
        "environment": request.environment.strip() if request.environment else None,
        "difficulty": (request.difficulty or "Medium").strip(),
        "custom_instructions": request.custom_instructions.strip() if request.custom_instructions else None,
    }

    # Prevent duplicate job creation on accidental double-submit or immediate retry
    recent_cutoff = datetime.now(timezone.utc) - timedelta(seconds=15)
    existing_job = (
        db.query(StoryJob)
        .filter(
            StoryJob.session_id == session_id,
            StoryJob.theme == config_payload["theme"],
            StoryJob.status.in_(["pending", "processing"]),
            StoryJob.created_at >= recent_cutoff,
        )
        .order_by(StoryJob.created_at.desc())
        .first()
    )
    if existing_job:
        return existing_job

    job_id = str(uuid.uuid4())
    job = StoryJob(
        job_id=job_id,
        session_id=session_id,
        theme=config_payload["theme"],
        config=config_payload,
        status="pending",
        progress_message="Queued for AI story generation...",
    )
    db.add(job)
    db.commit()
    db.refresh(job)

    background_tasks.add_task(
        generate_story_task,
        job_id=job_id,
        theme=config_payload["theme"],
        session_id=session_id,
        config=config_payload,
    )

    return job


def generate_story_task(
    job_id: str,
    theme: str,
    session_id: str,
    config: Optional[dict] = None,
):
    db = SessionLocal()

    try:
        job = db.query(StoryJob).filter(StoryJob.job_id == job_id).first()
        if not job:
            return

        try:
            job.status = "processing"
            job.progress_message = "Crafting your branching adventure with Gemini AI..."
            db.commit()

            story = StoryGenerator.generate_story(
                db=db,
                session_id=session_id,
                theme=theme,
                config=config,
            )

            job.story_id = story.id
            job.status = "completed"
            job.progress_message = "Story ready!"
            job.completed_at = datetime.now(timezone.utc)
            db.commit()
        except StoryGenerationError as exc:
            job.status = "failed"
            job.completed_at = datetime.now(timezone.utc)
            job.error = str(exc)
            job.progress_message = "Generation failed."
            db.commit()
        except Exception as exc:
            logger.exception("Unexpected error in generate_story_task for job %s", job_id)
            job.status = "failed"
            job.completed_at = datetime.now(timezone.utc)
            job.error = "An unexpected error occurred while generating your story. Please try again."
            job.progress_message = "Generation failed."
            db.commit()
    finally:
        db.close()


@router.get("", response_model=List[StorySummaryResponse])
def list_stories(
    include_all: bool = Query(default=False),
    session_id: Optional[str] = Cookie(None),
    db: Session = Depends(get_db),
):
    query = db.query(Story)
    if session_id and not include_all:
        session_stories = (
            query.filter(Story.session_id == session_id)
            .order_by(Story.created_at.desc())
            .limit(30)
            .all()
        )
        if session_stories:
            return session_stories

    return query.order_by(Story.created_at.desc()).limit(30).all()


@router.get("/{story_id}/complete", response_model=CompleteStoryResponse)
def get_complete_story(story_id: int, db: Session = Depends(get_db)):
    story = db.query(Story).filter(Story.id == story_id).first()
    if not story:
        raise HTTPException(status_code=404, detail="Story not found")

    return build_complete_story_tree(db, story)


@router.post("/{story_id}/choose", response_model=CompleteStoryResponse)
def choose_story_option(
    story_id: int,
    choice: StoryChoiceRequest,
    db: Session = Depends(get_db),
):
    story = db.query(Story).filter(Story.id == story_id).first()
    if not story:
        raise HTTPException(status_code=404, detail="Story not found")

    current_node = (
        db.query(StoryNode)
        .filter(StoryNode.id == choice.node_id, StoryNode.story_id == story_id)
        .first()
    )
    if not current_node:
        raise HTTPException(status_code=404, detail="Story scene not found")

    options = list(current_node.options or [])
    selected_option = None
    selected_index = None

    if choice.option_index is not None and 0 <= choice.option_index < len(options):
        selected_index = choice.option_index
        selected_option = options[selected_index]
    elif choice.target_node_id is not None:
        for idx, opt in enumerate(options):
            if opt.get("node_id") == choice.target_node_id:
                selected_index = idx
                selected_option = opt
                break
    elif choice.option_text is not None:
        for idx, opt in enumerate(options):
            if opt.get("text") == choice.option_text:
                selected_index = idx
                selected_option = opt
                break

    if selected_option is None:
        raise HTTPException(status_code=400, detail="Invalid choice selected for this scene")

    target_node_id = selected_option.get("node_id")
    chosen_text = selected_option.get("text") or choice.option_text or "Continued adventure"

    history_items = (
        db.query(StoryHistory)
        .filter(StoryHistory.story_id == story_id)
        .order_by(StoryHistory.step_number.asc())
        .all()
    )

    if target_node_id is None:
        try:
            new_node = StoryGenerator.continue_story(
                db=db,
                story=story,
                current_node=current_node,
                chosen_option_text=chosen_text,
                history_items=history_items,
            )
        except StoryGenerationError as exc:
            raise HTTPException(status_code=502, detail=str(exc)) from exc

        target_node_id = new_node.id
        options[selected_index] = {**selected_option, "node_id": target_node_id}
        current_node.options = options
    else:
        new_node = (
            db.query(StoryNode)
            .filter(StoryNode.id == target_node_id, StoryNode.story_id == story_id)
            .first()
        )
        if not new_node:
            raise HTTPException(status_code=404, detail="Target scene not found")

    next_step = (history_items[-1].step_number + 1) if history_items else 1
    db.add(
        StoryHistory(
            story_id=story_id,
            node_id=new_node.id,
            choice_text=chosen_text,
            step_number=next_step,
        )
    )

    story.current_node_id = new_node.id
    story.is_completed = bool(new_node.is_ending)
    story.status = "completed" if new_node.is_ending else "in_progress"

    db.commit()
    db.refresh(story)

    return build_complete_story_tree(db, story)


@router.post("/{story_id}/restart", response_model=CompleteStoryResponse)
def restart_story(story_id: int, db: Session = Depends(get_db)):
    story = db.query(Story).filter(Story.id == story_id).first()
    if not story:
        raise HTTPException(status_code=404, detail="Story not found")

    root_node = (
        db.query(StoryNode)
        .filter(StoryNode.story_id == story_id, StoryNode.is_root == True)  # noqa: E712
        .first()
    )
    if not root_node:
        raise HTTPException(status_code=500, detail="Story root node not found")

    db.query(StoryHistory).filter(StoryHistory.story_id == story_id).delete()
    db.add(
        StoryHistory(
            story_id=story_id,
            node_id=root_node.id,
            choice_text="Adventure restarted",
            step_number=1,
        )
    )

    story.current_node_id = root_node.id
    story.is_completed = False
    story.status = "in_progress"
    db.commit()
    db.refresh(story)

    return build_complete_story_tree(db, story)


@router.delete("/{story_id}")
def delete_story(story_id: int, db: Session = Depends(get_db)):
    story = db.query(Story).filter(Story.id == story_id).first()
    if not story:
        raise HTTPException(status_code=404, detail="Story not found")

    db.delete(story)
    db.commit()
    return {"deleted": True, "story_id": story_id}


@router.post("/{story_id}/nodes/{node_id}/panels/{panel_index}/image", response_model=PanelImageResponse)
def generate_panel_image(
    story_id: int,
    node_id: int,
    panel_index: int,
    payload: PanelImageRequest,
    db: Session = Depends(get_db),
):
    story = db.query(Story).filter(Story.id == story_id).first()
    if not story:
        raise HTTPException(status_code=404, detail="Story not found")

    node = (
        db.query(StoryNode)
        .filter(StoryNode.id == node_id, StoryNode.story_id == story_id)
        .first()
    )
    if not node:
        raise HTTPException(status_code=404, detail="Story scene not found")

    panels = list(node.panels or [])
    if panel_index < 0 or panel_index >= len(panels):
        raise HTTPException(status_code=404, detail="Comic panel not found")

    result = ComicImageGenerator.get_or_generate_panel_image(
        db=db,
        panel=panels[panel_index],
        character_profile=story.character_profile,
        environment=story.environment,
        genre=story.genre,
        style_mode=payload.style_mode,
    )

    if result["status"] == "ready" and result["image_url"]:
        panels[panel_index] = {**panels[panel_index], "image_url": result["image_url"]}
        node.panels = panels
        db.commit()

    return PanelImageResponse(**result)


@router.get("/images/{cache_key}")
def get_cached_panel_image(cache_key: str, db: Session = Depends(get_db)):
    record = db.query(ComicImage).filter(ComicImage.cache_key == cache_key).first()
    if not record:
        raise HTTPException(status_code=404, detail="Panel image not found")

    raw_bytes = None
    if record.storage_key:
        raw_bytes = NeonObjectStorage.download_bytes(record.storage_key)
    if raw_bytes is None and record.image_b64:
        raw_bytes = base64.b64decode(record.image_b64)
    if raw_bytes is None:
        raise HTTPException(status_code=404, detail="Panel image payload not found")

    return Response(
        content=raw_bytes,
        media_type=record.mime_type or "image/png",
        headers={"Cache-Control": "public, max-age=31536000"},
    )


def build_complete_story_tree(db: Session, story: Story) -> CompleteStoryResponse:
    nodes = db.query(StoryNode).filter(StoryNode.story_id == story.id).all()

    node_dict = {}
    for node in nodes:
        node_response = CompleteStoryNodeResponse(
            id=node.id,
            chapter_title=node.chapter_title,
            content=node.content,
            panels=node.panels or [],
            is_ending=node.is_ending,
            is_winning_ending=node.is_winning_ending,
            options=node.options or [],
        )
        node_dict[node.id] = node_response

    root_node = next((node for node in nodes if node.is_root), None)
    if not root_node:
        raise HTTPException(status_code=500, detail="Story root node not found")

    history_rows = (
        db.query(StoryHistory)
        .filter(StoryHistory.story_id == story.id)
        .order_by(StoryHistory.step_number.asc())
        .all()
    )
    history = [StoryHistoryItemResponse.model_validate(row) for row in history_rows]

    return CompleteStoryResponse(
        id=story.id,
        title=story.title,
        session_id=story.session_id,
        genre=story.genre,
        theme=story.theme,
        character_name=story.character_name,
        character_personality=story.character_personality,
        character_profile=story.character_profile,
        environment=story.environment,
        difficulty=story.difficulty,
        custom_instructions=story.custom_instructions,
        status=story.status or ("completed" if story.is_completed else "in_progress"),
        current_node_id=story.current_node_id or root_node.id,
        is_completed=bool(story.is_completed),
        created_at=story.created_at,
        root_node=node_dict[root_node.id],
        all_nodes=node_dict,
        history=history,
    )
