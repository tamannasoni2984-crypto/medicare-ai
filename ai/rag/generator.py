
from dotenv import load_dotenv
from google import genai
from google.genai import errors

load_dotenv()

client = genai.Client()


def generate_answer(prompt):
    models_to_try = ["gemini-3.5-flash", "gemini-flash-lite-latest", "gemini-3.8-flash"]
    
    for model_name in models_to_try:
        try:
            response = client.models.generate_content(
                model=model_name,
                contents=prompt
            )
            return response.text

        except errors.APIError as error:
            print(f"Gemini API Error on {model_name}: {error.code} - {error.message}")
            if error.code == 503:
                # Try next model in list if 503 high demand
                continue
            return "Unable to generate an answer right now."
        except Exception as e:
            print(f"Error calling {model_name}: {e}")
            continue

    return "Gemini is temporarily busy across all models. Please try again in a few minutes."
