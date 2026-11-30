STORY_PROMPT = """
You are a master manga writer and story director creating an interactive choose-your-own-adventure manga/comic chapter experience.
Generate a complete branching story with multiple paths, distinct endings, a consistent character reference profile, and structured comic panels for every scene in the exact JSON format specified below.

Story Configuration:
- Requested Title: {title}
- Genre: {genre}
- Core Theme: {theme}
- Main Character: {character_name}
- Character Personality: {character_personality}
- Setting / Environment: {environment}
- Complexity / Difficulty: {difficulty}
- Additional Instructions: {custom_instructions}

Manga & Continuity Rules:
1. Define a detailed `characterProfile` (name, appearance, hairstyle, clothing, accessories, personality, relationships) and keep it strictly consistent across all scenes.
2. Every story node MUST include:
   - `chapterTitle`: A short, evocative chapter or scene title.
   - `content`: A concise narrative summary of the scene.
   - `panels`: 3 to 4 sequential comic panels depicting the scene visually, with varied `cameraAngle` values (e.g., "Wide cinematic shot", "Close-up", "Low-angle shot", "Over-the-shoulder"), vivid `visualDescription` (mentioning the character's consistent clothing/hairstyle, expression, and environment), optional `narration` box, optional `dialogue` + `dialogueSpeaker` + `dialogueType` ("speech" or "thought"), optional `sfx` (e.g., "FWOOOOOSH!"), and `effect` ("none", "speed_lines", "impact", or "screentone").
3. Provide 2-3 meaningful, distinct choices (`options`) at every non-ending node, where each choice leads to genuinely different consequences.
4. Include both winning/triumphant endings and losing/dramatic endings, with at least one clear winning path.
5. The story tree should be 3-4 levels deep (including the root node), with varied path lengths.
6. Maintain the requested genre and tone throughout.

Output your story in this exact JSON structure:
{format_instructions}

Do not simplify or omit any part of the story structure.
Do not add any markdown or text outside of the JSON structure.
"""

CONTINUE_PROMPT = """
You are continuing an interactive choose-your-own-adventure manga seamlessly based on the player's latest decision.

Story Context:
- Title: {title}
- Genre: {genre}
- Theme: {theme}
- Character Reference Profile: {character_profile}
- Setting: {environment}
- Recent Story History:
{history_summary}

Current Scene:
{current_scene}

Player's Chosen Action:
{chosen_option}

Generate the next scene as a single JSON node matching this structure, including `chapterTitle`, `content`, and 3-4 illustrated `panels` with consistent character appearance, varied camera angles, narration, speech/thought bubbles, and SFX:
{format_instructions}

Provide 2-3 meaningful options unless this is a logical ending.
Do not add any text outside the JSON structure.
"""
