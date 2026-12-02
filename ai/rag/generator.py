import os
from dotenv import load_dotenv
from google import genai
from google.genai import errors

load_dotenv()

_client = None


def _get_genai_client():
    global _client
    if _client is not None:
        return _client
    api_key = os.getenv("GEMINI_API_KEY") or os.getenv("GOOGLE_API_KEY")
    if not api_key:
        return None
    _client = genai.Client(api_key=api_key)
    return _client


def generate_answer(prompt):
    client = _get_genai_client()
    if client is None:
        return "Gemini API key is not configured on the server."

    models_to_try = ["gemini-3.5-flash", "gemini-flash-lite-latest", "gemini-3.8-flash", "gemini-2.5-flash"]

    for model_name in models_to_try:
        try:
            response = client.models.generate_content(
                model=model_name,
                contents=prompt
            )
            return response.text

        except errors.APIError as error:
            print(f"Gemini API Error on {model_name}: {error.code} - {error.message}")
            if error.code in (404, 503):
                continue
            return "Unable to generate an answer right now."
        except Exception as e:
            print(f"Error calling {model_name}: {e}")
            continue

    return "Gemini is temporarily busy across all models. Please try again in a few minutes."
