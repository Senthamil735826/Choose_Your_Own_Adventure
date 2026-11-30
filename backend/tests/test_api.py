import json
import sys
import unittest
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import patch

from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from db.database import Base, get_db  # noqa: E402
from main import app  # noqa: E402
from core.story_generator import StoryGenerator  # noqa: E402


TEST_DB_PATH = BACKEND_DIR / "tests" / "test_storyverse.db"
TEST_ENGINE = create_engine(
    f"sqlite:///{TEST_DB_PATH}",
    connect_args={"check_same_thread": False},
)
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=TEST_ENGINE)


SAMPLE_STORY_JSON = json.dumps(
    {
        "title": "Echoes of the Clockwork Spire",
        "characterProfile": {
            "name": "Lyra",
            "appearance": "Sharp amber eyes, determined expression",
            "hairstyle": "Short silver-streaked bob",
            "clothing": "Brass-buttoned navy coat",
            "accessories": "Pocket chronometer",
            "personality": "Observant",
            "relationships": "Apprentice to Master Vance",
        },
        "rootNode": {
            "chapterTitle": "The Brass Gates",
            "content": "You stand before the brass gates of the Clockwork Spire.",
            "panels": [
                {
                    "panelNumber": 1,
                    "cameraAngle": "Wide cinematic shot",
                    "visualDescription": "Lyra stands before towering brass gates in mist.",
                    "narration": "Beyond the forgotten city, the spire hummed.",
                    "dialogueSpeaker": "Lyra",
                    "dialogue": "Where does this mechanism lead?",
                    "dialogueType": "speech",
                    "sfx": "CLANK!",
                    "effect": "screentone",
                }
            ],
            "isEnding": False,
            "isWinningEnding": False,
            "options": [
                {
                    "text": "Inspect the gear lock",
                    "nextNode": {
                        "chapterTitle": "The Inner Sanctum",
                        "content": "You align the hidden gears and unlock the inner sanctum!",
                        "isEnding": True,
                        "isWinningEnding": True,
                        "options": [],
                    },
                },
                {
                    "text": "Force the gate open",
                    "nextNode": {
                        "chapterTitle": "Alarm Triggered",
                        "content": "An alarm triggers and traps you in the courtyard.",
                        "isEnding": True,
                        "isWinningEnding": False,
                        "options": [],
                    },
                },
            ],
        },
    }
)


class FakeLLM:
    def invoke(self, _prompt):
        return SimpleNamespace(content=SAMPLE_STORY_JSON)


class StoryVerseAPITests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        if TEST_DB_PATH.exists():
            TEST_DB_PATH.unlink()
        Base.metadata.create_all(bind=TEST_ENGINE)

        def override_get_db():
            db = TestingSessionLocal()
            try:
                yield db
            finally:
                db.close()

        app.dependency_overrides[get_db] = override_get_db
        cls.client = TestClient(app)

    @classmethod
    def tearDownClass(cls):
        app.dependency_overrides.clear()
        TEST_ENGINE.dispose()
        if TEST_DB_PATH.exists():
            TEST_DB_PATH.unlink()

    def test_01_health_endpoint(self):
        res = self.client.get("/")
        self.assertEqual(res.status_code, 200)
        self.assertIn("running", res.json()["message"].lower())

    def test_02_invalid_create_story_request(self):
        res = self.client.post("/api/stories/create", json={"theme": ""})
        self.assertEqual(res.status_code, 422)

    def test_03_job_not_found(self):
        res = self.client.get("/api/jobs/nonexistent-job-id")
        self.assertEqual(res.status_code, 404)

    def test_04_story_not_found(self):
        res = self.client.get("/api/stories/99999/complete")
        self.assertEqual(res.status_code, 404)

    def test_05_full_story_lifecycle(self):
        db = TestingSessionLocal()
        try:
            with patch.object(StoryGenerator, "_get_llm", return_value=FakeLLM()):
                story = StoryGenerator.generate_story(
                    db=db,
                    session_id="test-session-1",
                    theme="Clockwork mystery",
                    config={
                        "title": "Echoes of the Clockwork Spire",
                        "genre": "Mystery",
                        "character_name": "Lyra",
                        "character_personality": "Observant",
                        "environment": "Clockwork tower",
                        "difficulty": "Medium",
                    },
                )
            story_id = story.id
        finally:
            db.close()

        # List stories
        list_res = self.client.get("/api/stories?include_all=true")
        self.assertEqual(list_res.status_code, 200)
        self.assertTrue(any(item["id"] == story_id for item in list_res.json()))

        # Get complete story
        get_res = self.client.get(f"/api/stories/{story_id}/complete")
        self.assertEqual(get_res.status_code, 200)
        data = get_res.json()
        self.assertEqual(data["title"], "Echoes of the Clockwork Spire")
        self.assertEqual(data["genre"], "Mystery")
        self.assertEqual(data["character_profile"]["name"], "Lyra")
        self.assertEqual(data["root_node"]["chapter_title"], "The Brass Gates")
        self.assertEqual(len(data["root_node"]["panels"]), 1)
        self.assertFalse(data["is_completed"])
        root_id = data["root_node"]["id"]

        # Panel image endpoint (graceful handling when key is invalid/missing or cached)
        img_res = self.client.post(
            f"/api/stories/{story_id}/nodes/{root_id}/panels/0/image",
            json={"style_mode": "classic_manga"},
        )
        self.assertEqual(img_res.status_code, 200)
        self.assertIn(img_res.json()["status"], ["ready", "unavailable"])

        # Choose winning option (index 0)
        choose_res = self.client.post(
            f"/api/stories/{story_id}/choose",
            json={"node_id": root_id, "option_index": 0},
        )
        self.assertEqual(choose_res.status_code, 200)
        updated = choose_res.json()
        self.assertTrue(updated["is_completed"])
        self.assertEqual(updated["status"], "completed")
        self.assertEqual(len(updated["history"]), 2)

        # Invalid choice index
        bad_choice = self.client.post(
            f"/api/stories/{story_id}/choose",
            json={"node_id": root_id, "option_index": 99},
        )
        self.assertEqual(bad_choice.status_code, 400)

        # Restart story
        restart_res = self.client.post(f"/api/stories/{story_id}/restart")
        self.assertEqual(restart_res.status_code, 200)
        restarted = restart_res.json()
        self.assertFalse(restarted["is_completed"])
        self.assertEqual(restarted["current_node_id"], root_id)
        self.assertEqual(len(restarted["history"]), 1)

        # Delete story
        del_res = self.client.delete(f"/api/stories/{story_id}")
        self.assertEqual(del_res.status_code, 200)
        self.assertTrue(del_res.json()["deleted"])

        # Verify 404 after delete
        after_del = self.client.get(f"/api/stories/{story_id}/complete")
        self.assertEqual(after_del.status_code, 404)


if __name__ == "__main__":
    unittest.main(verbosity=2)
