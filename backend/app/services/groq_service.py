import os
import json
import re
from groq import Groq
from dotenv import load_dotenv

load_dotenv()

def get_groq_client():
    api_key = os.getenv("GROQ_API_KEY")
    if not api_key:
        return None
    return Groq(api_key=api_key)

def generate_schedule(tasks: str):
    client = get_groq_client()
    if not client:
        return {
            "plan": [],
            "error": "GROQ_API_KEY environment variable is not configured."
        }

    prompt = f"""
You are an intelligent daily planner.
Convert the user's tasks into an optimized timeline schedule.

Tasks: {tasks}

Return ONLY a valid JSON object with no markdown formatting, no code blocks, and no extra text.
The JSON must follow this exact structure:
{{
  "plan": [
    {{
      "time": "07:00 AM",
      "task": "Wake up and meditate",
      "category": "personal"
    }}
  ]
}}

Categories must be strictly one of: personal, health, study, work, leisure.
"""

    try:
        response = client.chat.completions.create(
            model="llama-3.3-70b-versatile",
            messages=[{"role": "user", "content": prompt}],
            temperature=0.3,
        )
        
        content = response.choices[0].message.content.strip()
        
        # Strip markdown code fences if present
        if content.startswith("```"):
            lines = content.splitlines()
            if lines[0].startswith("```"):
                lines = lines[1:]
            if lines and lines[-1].startswith("```"):
                lines = lines[:-1]
            content = "\n".join(lines).strip()

        # Try standard JSON decode first
        try:
            parsed = json.loads(content)
            if isinstance(parsed, dict) and "plan" in parsed:
                return parsed
        except json.JSONDecodeError:
            pass

        # Fallback: Extract JSON using regex pattern if surrounded by other text
        match = re.search(r"\{.*\"plan\"\s*:\s*\[.*\].*\}", content, re.DOTALL)
        if match:
            try:
                parsed = json.loads(match.group(0))
                if isinstance(parsed, dict) and "plan" in parsed:
                    return parsed
            except json.JSONDecodeError:
                pass

        return {"plan": [], "raw": content}

    except Exception as e:
        return {
            "plan": [],
            "error": f"Groq API error: {str(e)}"
        }

