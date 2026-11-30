import base64
import hashlib
import logging
from typing import Any, Dict, Optional

from google import genai
from google.genai import types
from sqlalchemy.orm import Session

from core.config import settings
from core.storage import NeonObjectStorage
from models.story import ComicImage

logger = logging.getLogger(__name__)


class ComicImageGenerator:
    """Configurable, cached comic panel image generator using Google Gemini / Imagen."""

    @staticmethod
    def build_panel_prompt(
        panel: Dict[str, Any],
        character_profile: Optional[Dict[str, Any]] = None,
        environment: Optional[str] = None,
        genre: Optional[str] = None,
        style_mode: str = "classic_manga",
    ) -> str:
        char_parts = []
        if character_profile:
            if character_profile.get("name"):
                char_parts.append(f"Character: {character_profile['name']}")
            if character_profile.get("appearance"):
                char_parts.append(f"Appearance: {character_profile['appearance']}")
            if character_profile.get("hairstyle"):
                char_parts.append(f"Hairstyle: {character_profile['hairstyle']}")
            if character_profile.get("clothing"):
                char_parts.append(f"Clothing: {character_profile['clothing']}")
            if character_profile.get("accessories"):
                char_parts.append(f"Accessories: {character_profile['accessories']}")

        char_block = ". ".join(char_parts) if char_parts else "Original protagonist"
        camera = panel.get("camera_angle") or "Cinematic medium shot"
        visual = panel.get("visual_description") or "Dramatic story scene"
        effect = panel.get("effect") or "none"

        style_instructions = (
            "Original Japanese manga panel illustration, crisp black-and-white ink linework, "
            "halftone screentone shading, dramatic contrast, expressive character acting, "
            "no speech bubbles, no text, no watermarks."
            if style_mode == "classic_manga"
            else "Original full-color fantasy manhwa webtoon panel illustration, rich cinematic lighting, "
            "detailed linework, atmospheric depth, expressive character acting, "
            "no speech bubbles, no text, no watermarks."
        )

        effect_hint = ""
        if effect == "speed_lines":
            effect_hint = " Dynamic manga speed lines around the action."
        elif effect == "impact":
            effect_hint = " Dramatic impact burst lines and high-tension framing."

        return (
            f"{style_instructions} Genre: {genre or 'Fantasy'}. "
            f"Setting: {environment or 'Atmospheric fantasy world'}. "
            f"Character consistency sheet: {char_block}. "
            f"Camera angle: {camera}. Scene: {visual}.{effect_hint}"
        )

    @staticmethod
    def compute_cache_key(prompt: str, style_mode: str) -> str:
        digest = hashlib.sha256(f"{style_mode}::{prompt}".encode("utf-8")).hexdigest()
        return digest[:40]

    @classmethod
    def get_or_generate_panel_image(
        cls,
        db: Session,
        panel: Dict[str, Any],
        character_profile: Optional[Dict[str, Any]] = None,
        environment: Optional[str] = None,
        genre: Optional[str] = None,
        style_mode: str = "classic_manga",
    ) -> Dict[str, Any]:
        prompt = cls.build_panel_prompt(
            panel=panel,
            character_profile=character_profile,
            environment=environment,
            genre=genre,
            style_mode=style_mode,
        )
        cache_key = cls.compute_cache_key(prompt, style_mode)

        existing = db.query(ComicImage).filter(ComicImage.cache_key == cache_key).first()
        if existing:
            return {
                "status": "ready",
                "image_url": f"{settings.API_PREFIX}/stories/images/{cache_key}",
                "cached": True,
                "style_mode": style_mode,
                "error": None,
            }

        if settings.IMAGE_PROVIDER == "disabled":
            return {
                "status": "unavailable",
                "image_url": None,
                "cached": False,
                "style_mode": style_mode,
                "error": "Image generation is disabled (IMAGE_PROVIDER=disabled).",
            }

        if not settings.GEMINI_API_KEY:
            return {
                "status": "unavailable",
                "image_url": None,
                "cached": False,
                "style_mode": style_mode,
                "error": "GEMINI_API_KEY is not configured. Set a valid Google AI Studio key in backend/.env to generate manga panel artwork.",
            }

        try:
            client = genai.Client(api_key=settings.GEMINI_API_KEY)
            model_name = settings.IMAGE_MODEL

            image_bytes: Optional[bytes] = None
            mime_type = "image/png"

            if model_name.startswith("imagen-"):
                result = client.models.generate_images(
                    model=model_name,
                    prompt=prompt,
                    config=types.GenerateImagesConfig(
                        number_of_images=1,
                        aspect_ratio="16:9",
                    ),
                )
                if result.generated_images:
                    image_bytes = result.generated_images[0].image.image_bytes
            else:
                result = client.models.generate_content(
                    model=model_name,
                    contents=prompt,
                    config=types.GenerateContentConfig(
                        response_modalities=["IMAGE"],
                    ),
                )
                for candidate in getattr(result, "candidates", []) or []:
                    for part in getattr(candidate.content, "parts", []) or []:
                        inline = getattr(part, "inline_data", None)
                        if inline and getattr(inline, "data", None):
                            image_bytes = inline.data
                            mime_type = getattr(inline, "mime_type", None) or "image/png"
                            break
                    if image_bytes:
                        break

            if not image_bytes:
                return {
                    "status": "unavailable",
                    "image_url": None,
                    "cached": False,
                    "style_mode": style_mode,
                    "error": "Image model did not return image bytes for this panel.",
                }

            ext = "jpg" if "jpeg" in mime_type or "jpg" in mime_type else "png"
            storage_key = f"panels/{cache_key}.{ext}"
            stored_in_s3 = NeonObjectStorage.upload_bytes(
                key=storage_key,
                data=image_bytes,
                content_type=mime_type,
            )

            encoded = None if stored_in_s3 else base64.b64encode(image_bytes).decode("ascii")
            record = ComicImage(
                cache_key=cache_key,
                mime_type=mime_type,
                storage_key=storage_key if stored_in_s3 else None,
                image_b64=encoded,
                style_mode=style_mode,
                prompt_used=prompt,
            )
            db.add(record)
            db.commit()

            return {
                "status": "ready",
                "image_url": f"{settings.API_PREFIX}/stories/images/{cache_key}",
                "cached": False,
                "style_mode": style_mode,
                "error": None,
            }
        except Exception as exc:
            msg = str(exc)
            lowered = msg.lower()
            logger.warning("Panel image generation failed: %s", msg)
            if "401" in msg or "unauthenticated" in lowered or "api key not valid" in lowered:
                user_msg = (
                    "Gemini image generation requires a valid Google AI Studio GEMINI_API_KEY "
                    "in backend/.env."
                )
            elif "429" in msg or "quota" in lowered or "rate limit" in lowered:
                user_msg = "Image generation quota exceeded. Please try again shortly."
            else:
                user_msg = "Panel illustration could not be generated right now."
            return {
                "status": "unavailable",
                "image_url": None,
                "cached": False,
                "style_mode": style_mode,
                "error": user_msg,
            }
