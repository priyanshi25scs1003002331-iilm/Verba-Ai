
import os
from flask import Flask, render_template, request, jsonify
from dotenv import load_dotenv
from google import genai

# Load environment variables
load_dotenv()

app = Flask(__name__)

# Gemini configuration
API_KEY = os.getenv("GEMINI_API_KEY")
MODEL = os.getenv("GEMINI_MODEL", "gemini-2.5-flash")

client = genai.Client(api_key=API_KEY) if API_KEY else None


# Home page
@app.route("/")
def home():
    return render_template("index.html")


# AI writing instructions
def get_prompt(action, text, tone="Professional"):

    prompts = {
        "correct": """
        Correct all grammar, spelling and punctuation mistakes.
        Preserve the original meaning and writing style.
        Return only the corrected text.
        """,

        "rewrite": """
        Rewrite the following text to improve clarity,
        sentence structure, vocabulary and readability.
        Preserve its original meaning.
        Return only the rewritten text.
        """,

        "tone": f"""
        Rewrite the following text in a {tone} tone.
        Maintain its original meaning and intent.
        Return only the rewritten text.
        """,

        "simplify": """
        Simplify the following text using easy,
        understandable language.
        Avoid unnecessary complicated words.
        Preserve all important information.
        Return only the simplified text.
        """,

        "analyze": """
        Analyze the writing and provide useful feedback.

        Include:
        1. Overall writing quality
        2. Clarity and readability
        3. Sentence structure
        4. Vocabulary usage
        5. Specific suggestions for improvement

        Be constructive and concise.
        Do not rewrite the entire text.
        """
    }

    return f"""
    You are Verba, a professional writing assistant.

    Task:
    {prompts[action]}

    User's text:
    {text}
    """


# Main AI processing API
@app.route("/api/process", methods=["POST"])
def process_text():

    try:
        data = request.get_json(silent=True) or {}

        text = data.get("text", "").strip()
        action = data.get("action", "")
        tone = data.get("tone", "Professional")

        if not text:
            return jsonify({"error": "Please enter some text."}), 400

        if len(text) > 10000:
            return jsonify({
                "error": "Text cannot exceed 10,000 characters."
            }), 400

        allowed_actions = [
            "correct",
            "rewrite",
            "tone",
            "simplify",
            "analyze"
        ]

        if action not in allowed_actions:
            return jsonify({"error": "Invalid operation selected."}), 400

        allowed_tones = [
            "Professional",
            "Casual",
            "Academic",
            "Friendly",
            "Formal"
        ]

        if tone not in allowed_tones:
            return jsonify({"error": "Invalid writing tone."}), 400

        if not client:
            return jsonify({
                "error": "Gemini API key is not configured."
            }), 500

        prompt = get_prompt(action, text, tone)

        response = client.models.generate_content(
            model=MODEL,
            contents=prompt
        )

        result = response.text

        if not result:
            return jsonify({
                "error": "The AI did not return a result. Please try again."
            }), 502

        return jsonify({
            "success": True,
            "result": result.strip(),
            "action": action
        })

    except Exception as e:
        print("AI Processing Error:", str(e))

        return jsonify({
            "error": "Something went wrong while processing your text. Please try again."
        }), 500


# Run locally
if __name__ == "__main__":
    app.run(debug=True)
