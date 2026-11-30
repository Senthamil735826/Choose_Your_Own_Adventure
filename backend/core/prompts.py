STORY_PROMPT = """
You are a master interactive fiction author creating a personalized choose-your-own-adventure game.
Generate a complete, immersive branching story with multiple paths and distinct endings in the exact JSON format specified below.

Story Configuration:
- Requested Title: {title}
- Genre: {genre}
- Core Theme: {theme}
- Main Character: {character_name}
- Character Personality: {character_personality}
- Setting / Environment: {environment}
- Complexity / Difficulty: {difficulty}
- Additional Instructions: {custom_instructions}

Quality & Continuity Rules:
1. Maintain consistent character identity, personality, environment, and timeline across every branch.
2. Make the opening scene vivid and engaging, immediately immersing the player in the setting and stakes.
3. Provide 2-3 meaningful, distinct choices at every non-ending node, where each choice leads to genuinely different consequences.
4. Avoid repetitive scenes or sudden unexplained contradictions.
5. Include both winning/triumphant endings and losing/dramatic endings, with at least one clear winning path.
6. The story tree should be 3-4 levels deep (including the root node), with varied path lengths.
7. Maintain the requested genre and tone throughout.

Output your story in this exact JSON structure:
{format_instructions}

Do not simplify or omit any part of the story structure.
Do not add any markdown or text outside of the JSON structure.
"""

CONTINUE_PROMPT = """
You are continuing an interactive choose-your-own-adventure story seamlessly based on the player's latest decision.

Story Context:
- Title: {title}
- Genre: {genre}
- Theme: {theme}
- Main Character: {character_name} ({character_personality})
- Setting: {environment}
- Recent Story History:
{history_summary}

Current Scene:
{current_scene}

Player's Chosen Action:
{chosen_option}

Generate the next scene as a single JSON node matching this structure:
{format_instructions}

Ensure full continuity with previous events, character traits, and the player's decision. Provide 2-3 meaningful options unless this is a logical ending.
Do not add any text outside the JSON structure.
"""
