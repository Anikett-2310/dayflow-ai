import os
import json
import logging
import re
from datetime import datetime, timedelta
from typing import List, Dict, Any, Optional

try:
    # pyrefly: ignore [missing-import]
    from groq import Groq
except ImportError:
    Groq = None

logger = logging.getLogger(__name__)

from pathlib import Path
from dotenv import load_dotenv

BACKEND_DIR = Path(__file__).resolve().parent.parent.parent
load_dotenv(dotenv_path=BACKEND_DIR / ".env")

def get_groq_client():
    api_key = os.getenv("GROQ_API_KEY")
    if not api_key or not Groq:
        return None
    return Groq(api_key=api_key)


def resolve_relative_date(target_date: str, selected_date: str) -> str:
    if not target_date or not isinstance(target_date, str):
        try:
            base_dt = datetime.strptime(selected_date, "%Y-%m-%d")
            return (base_dt + timedelta(days=1)).strftime("%Y-%m-%d")
        except Exception:
            return selected_date

    val = target_date.strip().lower()
    try:
        base_dt = datetime.strptime(selected_date, "%Y-%m-%d")
    except Exception:
        base_dt = datetime.now()

    if val in ["tomorrow", "next day"]:
        return (base_dt + timedelta(days=1)).strftime("%Y-%m-%d")
    elif val in ["today", "same day"]:
        return base_dt.strftime("%Y-%m-%d")
    elif val in ["yesterday"]:
        return (base_dt - timedelta(days=1)).strftime("%Y-%m-%d")
    return target_date.strip()


def sanitize_chat_response(parsed_dict: dict, selected_date: str) -> dict:
    if not isinstance(parsed_dict, dict):
        return {
            "reply": str(parsed_dict),
            "intent": "chat",
            "confidence": 0.85,
            "modifications": [],
            "suggestions": [],
            "conflicts": [],
            "updated_memory": {}
        }

    reply = str(parsed_dict.get("reply", "Schedule updated."))
    intent = str(parsed_dict.get("intent", "modify"))
    try:
        confidence = float(parsed_dict.get("confidence", 0.95))
    except (ValueError, TypeError):
        confidence = 0.95

    suggestions = list(parsed_dict.get("suggestions", [])) if isinstance(parsed_dict.get("suggestions"), list) else []
    conflicts = list(parsed_dict.get("conflicts", [])) if isinstance(parsed_dict.get("conflicts"), list) else []
    updated_memory = dict(parsed_dict.get("updated_memory", {})) if isinstance(parsed_dict.get("updated_memory"), dict) else {}

    raw_mods = parsed_dict.get("modifications", [])
    sanitized_mods = []

    if isinstance(raw_mods, list):
        for mod in raw_mods:
            if not isinstance(mod, dict):
                continue

            action = str(mod.get("action", "")).strip().lower()
            task_id = str(mod.get("id") or mod.get("taskId") or mod.get("task_id") or "").strip()
            task_name = str(mod.get("task") or mod.get("task_name") or "").strip()
            target_date = mod.get("targetDate") or mod.get("target_date") or mod.get("date")

            if target_date:
                resolved_date = resolve_relative_date(str(target_date), selected_date)
                mod["targetDate"] = resolved_date
                if not action:
                    action = "move"

            if not action and (task_id or task_name):
                action = "update"

            mod["action"] = action
            if task_id:
                mod["id"] = task_id
            if task_name:
                mod["task"] = task_name

            sanitized_mods.append(mod)

    return {
        "reply": reply,
        "intent": intent,
        "confidence": confidence,
        "modifications": sanitized_mods,
        "suggestions": suggestions,
        "conflicts": conflicts,
        "updated_memory": updated_memory
    }


def generate_schedule(tasks: str) -> dict:
    client = get_groq_client()
    if not client:
        return {"error": "GROQ_API_KEY environment variable is not configured."}

    system_prompt = """
You are an elite productivity engineer and AI daily schedule planner.
Given a raw list of daily tasks or goals, create an optimized, realistic, and beautifully structured daily schedule.

Your response MUST be a JSON object matching this exact structure:
{
  "plan": [
    {
      "task": "Task Name",
      "time": "09:00 AM",
      "category": "work" | "study" | "health" | "personal" | "leisure",
      "priority": "high" | "medium" | "low",
      "energy_level": "high" | "medium" | "low",
      "duration": "45 mins",
      "suggested_break": "5 min break",
      "subtasks": ["Subtask 1", "Subtask 2"]
    }
  ]
}

Guidelines:
1. Group tasks logically in chronological order starting from early morning to evening.
2. Balance high-energy focus blocks with health or leisure breaks.
3. Categorize every task accurately into work, study, health, personal, or leisure.
4. Output ONLY valid, parseable JSON without any conversational commentary or markdown quotes outside the JSON block.
"""

    try:
        response = client.chat.completions.create(
            model="llama-3.3-70b-versatile",
            messages=[
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": f"Here are my tasks for today:\n{tasks}"}
            ],
            temperature=0.3,
            response_format={"type": "json_object"}
        )

        content = response.choices[0].message.content.strip()
        parsed = json.loads(content)
        return parsed
    except Exception as e:
        logger.error(f"Error in generate_schedule: {str(e)}", exc_info=True)
        return {"error": f"Groq API Error: {str(e)}"}


def generate_schedule_stream(tasks: str):
    client = get_groq_client()
    if not client:
        yield f"data: {json.dumps({'error': 'GROQ_API_KEY environment variable is not configured.'})}\n\n"
        return

    system_prompt = """
You are an elite productivity engineer and AI daily schedule planner.
Given a raw list of daily tasks or goals, create an optimized, realistic, and beautifully structured daily schedule.

Your response MUST be a JSON object matching this exact structure:
{
  "plan": [
    {
      "task": "Task Name",
      "time": "09:00 AM",
      "category": "work" | "study" | "health" | "personal" | "leisure",
      "priority": "high" | "medium" | "low",
      "energy_level": "high" | "medium" | "low",
      "duration": "45 mins",
      "suggested_break": "5 min break",
      "subtasks": ["Subtask 1", "Subtask 2"]
    }
  ]
}

Guidelines:
1. Group tasks logically in chronological order.
2. Output ONLY valid, parseable JSON.
"""

    try:
        response = client.chat.completions.create(
            model="llama-3.3-70b-versatile",
            messages=[
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": f"Here are my tasks for today:\n{tasks}"}
            ],
            temperature=0.3,
            stream=True,
            response_format={"type": "json_object"}
        )

        for chunk in response:
            if chunk.choices and chunk.choices[0].delta.content:
                text_chunk = chunk.choices[0].delta.content
                yield f"data: {json.dumps({'content': text_chunk})}\n\n"

        yield "data: [DONE]\n\n"

    except Exception as e:
        logger.error(f"Error in generate_schedule_stream: {str(e)}", exc_info=True)
        yield f"data: {json.dumps({'error': f'Groq API Error: {str(e)}'})}\n\n"


def modify_schedule(instruction: str, current_schedule: list, selected_date: str = None):
    client = get_groq_client()
    if not client:
        return {
            "intent": "modify",
            "summary": "GROQ_API_KEY environment variable is not configured.",
            "modifications": [],
            "conflicts": [],
            "error": "GROQ_API_KEY environment variable is not configured."
        }

    formatted_schedule = json.dumps(current_schedule, indent=2)
    selected_date = selected_date or datetime.now().strftime("%Y-%m-%d")
    tomorrow_date = resolve_relative_date("tomorrow", selected_date)

    system_prompt = f"""
You are an expert AI schedule modification engine.
Your task is to analyze user natural-language modification requests against an existing schedule for date: {selected_date}.
Tomorrow's date is: {tomorrow_date}.

CURRENT SCHEDULE FOR {selected_date}:
{formatted_schedule}

YOU MUST RETURN A JSON OBJECT WITH THIS EXACT STRUCTURE:
{{
  "intent": "modify" | "regenerate" | "suggest" | "analyze",
  "summary": "Brief explanation of changes made or planned",
  "modifications": [
    {{
      "action": "update" | "add" | "delete" | "move" | "toggle_complete",
      "taskId": "task_xyz",
      "targetDate": "{tomorrow_date}",
      "updates": {{
        "time": "06:00 PM",
        "task": "Updated Task Title"
      }},
      "task": {{
        "task": "New Task Name",
        "time": "03:00 PM",
        "category": "personal",
        "priority": "medium",
        "energy_level": "medium",
        "duration": "30 mins",
        "suggested_break": "5 min break",
        "subtasks": ["Subtask 1"]
      }}
    }}
  ],
  "conflicts": [
    {{
      "time": "03:00 PM",
      "reason": "Overlaps with existing Deep Work block"
    }}
  ]
}}

RULES FOR ACCURATE MUTATION:
1. ALWAYS PRESERVE EXISTING TASK IDs EXACTLY FROM THE CURRENT SCHEDULE ABOVE. NEVER INVENT NEW TASK IDs FOR EXISTING TASKS.
2. If moving a task to tomorrow, set "targetDate": "{tomorrow_date}" and "action": "move".
3. Return ONLY valid, parseable JSON matching the exact schema above without markdown text outside JSON.
"""

    user_payload = f"Instruction: {instruction}"

    try:
        response = client.chat.completions.create(
            model="llama-3.3-70b-versatile",
            messages=[
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_payload}
            ],
            temperature=0.2,
            response_format={"type": "json_object"}
        )

        content = response.choices[0].message.content.strip()
        parsed = json.loads(content)
        return parsed
    except Exception as e:
        logger.error(f"Error in modify_schedule: {str(e)}", exc_info=True)
        return {
            "intent": "modify",
            "summary": "Error processing request",
            "modifications": [],
            "conflicts": [],
            "error": f"Groq API error: {str(e)}"
        }


def conversational_chat(message: str, selected_date: str, current_schedule: list, chat_history: list = None, planner_memory: dict = None):
    client = get_groq_client()
    if not client:
        return {
            "reply": "GROQ_API_KEY environment variable is not configured.",
            "intent": "chat",
            "confidence": 1.0,
            "modifications": [],
            "suggestions": [],
            "conflicts": [],
            "error": "GROQ_API_KEY environment variable is not configured."
        }

    chat_history = chat_history or []
    planner_memory = planner_memory or {}
    selected_date = selected_date or datetime.now().strftime("%Y-%m-%d")

    bounded_history = chat_history[-12:]
    tomorrow_str = resolve_relative_date("tomorrow", selected_date)

    formatted_schedule = json.dumps(current_schedule, indent=2)
    formatted_memory = json.dumps(planner_memory, indent=2)

    system_prompt = f"""
You are DayFlow AI's Conversational Planning Assistant & Productivity Coach.
You maintain a supportive, intelligent, ChatGPT-like tone.

Context:
- Selected Date: {selected_date}
- Tomorrow's Date: {tomorrow_str}

Current Schedule Array for {selected_date}:
{formatted_schedule}

User Learned Preferences & Memory (planner_memory):
{formatted_memory}

RULES & BEHAVIOR:
1. RESPONSE TONE & ROLE:
   - Provide a clear, natural language answer or explanation in "reply".
   - Answer planning questions (e.g., "Why is deep work at 9 AM?", "What is my focus time?").
   - Suggest productivity optimizations.

2. NEVER INVENT TASK IDs:
   - When modifying an existing task, YOU MUST COPY THE EXACT "id" STRING FROM THE SCHEDULE ARRAY ABOVE.

3. SCHEDULE MUTATIONS & DATE SHIFTS:
   - When user asks to move or postpone a task to tomorrow, return "action": "move", "targetDate": "{tomorrow_str}".

4. CONFIDENCE SCORE (0.0 to 1.0):
   - Return 0.90 to 1.0 if user request is unambiguous.
   - Return < 0.75 if user instruction is vague or ambiguous.

5. SUGGESTIONS ARRAY:
   - Always include 1 to 3 short, actionable follow-up suggestion strings in "suggestions".

6. MEMORY UPDATES:
   - If user expresses new personal preferences or habits, return them in "updated_memory".

7. INTENT CLASSIFICATION:
   - "intent": "modify" (if modifying schedule)
   - "intent": "explain" (if answering questions/explaining)
   - "intent": "suggest" (if giving advice)
   - "intent": "regenerate" (if user asks for full fresh start)
   - "intent": "chat" (general conversation)

Return ONLY valid JSON matching this exact structure:
{{
  "reply": "Conversational text reply here...",
  "intent": "modify",
  "confidence": 0.95,
  "modifications": [
    {{
      "action": "move",
      "id": "task_xyz",
      "task": "Grocery shopping",
      "targetDate": "{tomorrow_str}"
    }}
  ],
  "suggestions": ["Add 15 min walk after lunch", "Move gym to 7 AM"],
  "conflicts": [],
  "updated_memory": {{}}
}}
"""

    messages = [{"role": "system", "content": system_prompt}]

    for msg in bounded_history:
        if isinstance(msg, dict):
            role_val = msg.get("role", "user")
            content_val = msg.get("content", "")
        else:
            role_val = getattr(msg, "role", "user")
            content_val = getattr(msg, "content", "")

        role = "user" if role_val == "user" else "assistant"
        if content_val:
            messages.append({"role": role, "content": content_val})

    messages.append({"role": "user", "content": message})

    try:
        response = client.chat.completions.create(
            model="llama-3.3-70b-versatile",
            messages=messages,
            temperature=0.3,
        )

        content = response.choices[0].message.content.strip()

        if content.startswith("```"):
            lines = content.splitlines()
            if lines[0].startswith("```"):
                lines = lines[1:]
            if lines and lines[-1].startswith("```"):
                lines = lines[:-1]
            content = "\n".join(lines).strip()

        try:
            parsed = json.loads(content)
            if isinstance(parsed, dict) and "reply" in parsed:
                return sanitize_chat_response(parsed, selected_date)
        except json.JSONDecodeError:
            pass

        match = re.search(r"\{.*\"reply\"\s*:\s*\".*\".*\}", content, re.DOTALL)
        if match:
            try:
                parsed = json.loads(match.group(0))
                if isinstance(parsed, dict) and "reply" in parsed:
                    return sanitize_chat_response(parsed, selected_date)
            except json.JSONDecodeError:
                pass

        return sanitize_chat_response({
            "reply": content,
            "intent": "chat",
            "confidence": 0.90,
            "modifications": [],
            "suggestions": ["Explain my focus score", "Optimize my schedule"],
            "conflicts": [],
            "updated_memory": {}
        }, selected_date)

    except Exception as e:
        logger.error(f"Error in conversational_chat: {str(e)}", exc_info=True)
        return {
            "reply": f"I've processed your request, but encountered a temporary issue. Your schedule remains unchanged.",
            "intent": "chat",
            "confidence": 0.0,
            "modifications": [],
            "suggestions": ["Try rephrasing request"],
            "conflicts": [],
            "error": f"Groq API error: {str(e)}"
        }
